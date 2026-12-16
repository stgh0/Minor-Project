"""Serve the multipage website and the real forecasting workspace on one origin."""

import hashlib
import json
import logging
import os
import re
import secrets
import threading
import time
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Annotated, Any, Literal

import numpy as np
import pandas as pd
from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.middleware.gzip import GZipMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware

from config.settings import get_settings
from src.ai.gemini_client import GeminiClient
from src.ai.insight_generator import TOPICS, build_analytics_context, generate_insights
from src.data.business import business_columns, technical_column
from src.data.loader import LoadedDataset, load_dataset
from src.data.pipeline import process_dataset
from src.data.schema import AggregationOptions, CleaningOptions, ColumnMapping
from src.data.validator import convert_dates, detect_columns, validate_dataset
from src.database.db_manager import DatabaseManager
from src.evaluation.forecast_guidance import business_outlook, detailed_statistics, forecast_guidance, forecast_reliability
from src.evaluation.metrics import calculate_metrics
from src.evaluation.model_comparison import evaluate_models
from src.features.time_features import (
    default_seasonal_period,
    seasonal_decomposition,
    statistical_summary,
)
from src.forecasting.common import future_dates
from src.forecasting.forecast_service import generate_forecast
from src.forecasting.types import ModelConfig
from src.reports.inventory import InventoryInputs, inventory_recommendation
from src.reports.report_generator import (
    build_report_context,
    export_csv,
    generate_excel_report,
    generate_pdf_report,
)
from src.utils.exceptions import SalesVisionError
from src.utils.serialization import json_safe

ROOT = Path(__file__).resolve().parents[2]
LOGGER = logging.getLogger("salesvision.web")
MODEL_CAPACITY = threading.BoundedSemaphore(max(1, int(os.getenv("SALESVISION_MODEL_CONCURRENCY", "2"))))


def records(frame: pd.DataFrame) -> list[dict]:
    return json_safe(frame.to_dict(orient="records"))


def series_records(series: pd.Series) -> list[dict]:
    return records(series.rename("sales").rename_axis("date").reset_index())


@dataclass
class Workspace:
    identifier: str
    touched: float = field(default_factory=time.monotonic)
    loaded: LoadedDataset | None = None
    metadata: dict = field(default_factory=dict)
    dataset: Any = None
    evaluation: Any = None
    forecast: Any = None
    seasonal: Any = None
    insights: Any = None
    inventory: dict | None = None
    future_regressors: Any = None
    future_holidays: Any = None
    lock: Any = field(default_factory=threading.RLock)

    @property
    def owner_hash(self) -> str:
        return hashlib.sha256(self.identifier.encode()).hexdigest()

    def clear_analysis(self, include_dataset: bool = True) -> None:
        if include_dataset:
            self.dataset = None
        self.evaluation = self.forecast = self.seasonal = self.insights = None
        self.inventory = None
        self.future_regressors = self.future_holidays = None


class PrepareBody(BaseModel):
    date: str
    sales: str | None = None
    quantity: str | None = None
    unit_price: str | None = None
    holiday: str | None = None
    frequency: str = "D"
    method: str = "sum"
    missing_periods: str = "keep"
    invalid_rows: str = "reject"
    duplicates: str = "keep"
    missing_sales: str = "reject"
    negative_sales: str = "keep"
    date_format: str | None = None
    day_first: bool = False
    regressors: list[str] = Field(default_factory=list)
    filters: dict[str, list] = Field(default_factory=dict)
    date_range: tuple[str, str] | None = None
    currency: str | None = None
    business_goal: Literal["sales", "inventory", "growth", "other"] = "sales"
    target_is_units: bool = False


class EvaluateBody(BaseModel):
    models: list[str] = Field(default_factory=lambda: ["ARIMA", "SARIMA", "Prophet"])
    test_size: int = Field(default=30, ge=2, le=366)
    metric: str = "RMSE"
    backtest_folds: int = Field(default=0, ge=0, le=5)
    backtest_horizon: int = Field(default=14, ge=1, le=366)
    known_regressors: bool = False
    configurations: dict[str, dict] = Field(default_factory=dict)


class ForecastBody(BaseModel):
    model: str
    horizon: int = Field(default=30, ge=1, le=366)
    nonnegative: bool = False
    save_history: bool = True


class GuidedForecastBody(BaseModel):
    model: Literal["auto", "ARIMA", "SARIMA", "Prophet"] = "auto"
    horizon: int = Field(default=30, ge=1, le=366)
    interval_width: Literal[0.8, 0.9, 0.95] = 0.95


class InsightBody(BaseModel):
    topic: str = "Executive summary"
    question: str = Field(default="", max_length=1500)


class InventoryBody(BaseModel):
    basis: Literal["revenue", "units"] = "revenue"
    on_hand: int = Field(ge=0, le=1_000_000_000, strict=True)
    incoming: int = Field(default=0, ge=0, le=1_000_000_000, strict=True)
    safety_stock: int = Field(default=0, ge=0, le=1_000_000_000, strict=True)
    lead_periods: int = Field(default=1, ge=0, le=366, strict=True)
    review_periods: int = Field(default=1, ge=1, le=366, strict=True)
    unit_price: float | None = Field(default=None, gt=0, le=1_000_000_000, allow_inf_nan=False)
    scope_confirmed: bool = False


def source_metadata(path: Path | None, loaded: LoadedDataset) -> dict:
    metadata = {}
    if path is not None and path.with_suffix(".metadata.json").is_file():
        metadata = json.loads(path.with_suffix(".metadata.json").read_text(encoding="utf-8"))
    metadata.setdefault("name", loaded.filename)
    metadata.setdefault("kind", "synthetic" if "synthetic" in loaded.filename.lower() else "user-provided")
    metadata.update(filename=loaded.filename, source_sha256=loaded.sha256, dataset_file_sha256=loaded.sha256)
    return metadata


def baseline_scores(dataset, test_size: int) -> list[dict]:
    train = dataset.series.iloc[:-test_size]
    truth = dataset.observed_series.iloc[-test_size:]
    mask = truth.notna().to_numpy()
    forecasts = {"Last-value naive": np.repeat(train.iloc[-1], test_size)}
    period = default_seasonal_period(dataset.frequency)
    if len(train) >= period:
        forecasts[f"{period}-period seasonal naive"] = np.resize(train.iloc[-period:].to_numpy(), test_size)
    return [{"Model": name, **calculate_metrics(truth.iloc[np.flatnonzero(mask)], values[mask])} for name, values in forecasts.items()]


def forecast_payload(run) -> dict | None:
    if run is None:
        return None
    return json_safe({
        "run_id": run.run_id, "created_at": run.created_at, "model": run.model,
        "horizon": run.horizon, "frequency": run.frequency,
        "training_observations": run.training_observations, "training_end": run.training_end,
        "training_seconds": run.training_seconds, "configuration": run.configuration,
        "metrics": run.evaluation_metrics, "warnings": run.warnings,
        "predictions": records(run.predictions), "components": records(run.components),
    })


def workspace_payload(workspace: Workspace) -> dict:
    payload: dict[str, Any] = {"source": None, "dataset": None, "evaluation": None, "forecast": None, "seasonal": None, "insights": None}
    loaded = workspace.loaded
    if loaded is not None:
        mapping = detect_columns(loaded.frame)
        quality = None
        if mapping["date"] and (mapping["sales"] or (mapping["quantity"] and mapping["unit_price"])):
            try:
                quality = asdict(validate_dataset(loaded.frame, ColumnMapping(mapping["date"], mapping["sales"], mapping["quantity"], mapping["unit_price"])))
            except SalesVisionError:
                pass
        payload["source"] = {
            **business_columns(loaded.frame, mapping.get("date")),
            "filename": loaded.filename, "rows": len(loaded.frame), "columns": list(loaded.frame.columns),
            "size_bytes": loaded.size_bytes, "sha256": loaded.sha256, "mapping": mapping,
            "filter_options": {column: json_safe(loaded.frame[column].dropna().unique().tolist()) for column in loaded.frame.columns
                if any(token in column.lower() for token in ("product", "category", "store", "region", "sku", "branch"))
                and column not in {mapping.get("date"), mapping.get("sales"), mapping.get("quantity"), mapping.get("unit_price")}
                and 1 < loaded.frame[column].nunique() <= 100},
            "preview": records(loaded.frame.head(40)), "metadata": workspace.metadata, "quality": quality,
        }
    dataset = workspace.dataset
    if dataset is not None:
        dimensions = {}
        for column in dataset.records.columns:
            if column not in {"date", "sales", "_source_row"} and 1 < dataset.records[column].nunique() <= 50:
                grouped = dataset.records.groupby(column, dropna=False)["sales"].sum(min_count=1).reset_index()
                dimensions[column] = records(grouped)
        payload["dataset"] = {
            "fingerprint": dataset.fingerprint, "frequency": dataset.frequency, "metadata": dataset.metadata,
            "ready": dataset.model_ready, "statistics": statistical_summary(dataset.observed_series),
            "history": series_records(dataset.observed_series), "model_history": series_records(dataset.series),
            "operations": dataset.operations, "quality": asdict(dataset.quality),
            "rejected": records(dataset.rejected_records.head(100)), "outliers": records(dataset.outliers),
            "regressors": list(dataset.regressors.columns), "dimensions": dimensions,
            "guidance": forecast_guidance(dataset), "details": detailed_statistics(dataset),
        }
    evaluation = workspace.evaluation
    if evaluation is not None:
        payload["evaluation"] = {
            "comparison": records(evaluation.comparison), "best_model": evaluation.best_model,
            "metric": evaluation.ranking_metric, "train_size": evaluation.train_size,
            "test_size": evaluation.test_size, "test_start": evaluation.test_start, "test_end": evaluation.test_end,
            "predictions": {name: records(table) for name, table in evaluation.predictions.items()},
            "configurations": {name: config.to_dict() for name, config in evaluation.configurations.items()},
            "summaries": evaluation.summaries, "warnings": evaluation.warnings,
            "baselines": baseline_scores(dataset, evaluation.test_size),
            "backtest": {"comparison": records(evaluation.backtest.comparison), "folds": records(evaluation.backtest.folds)} if evaluation.backtest else None,
        }
    payload["forecast"] = forecast_payload(workspace.forecast)
    payload["outlook"] = business_outlook(dataset, workspace.forecast) if dataset is not None else None
    payload["reliability"] = forecast_reliability(dataset, evaluation, workspace.forecast) if dataset is not None else None
    payload["inventory"] = (workspace.inventory or inventory_recommendation(dataset, workspace.forecast)) if workspace.forecast is not None else None
    if workspace.seasonal is not None:
        result = workspace.seasonal
        payload["seasonal"] = {
            "period": result.period, "strength": result.strength, "amplitude": result.amplitude,
            "explanation": result.explanation,
            "components": records(result.components.rename_axis("date").reset_index()),
        }
    if workspace.insights is not None:
        payload["insights"] = asdict(workspace.insights)
    payload["future_inputs"] = {
        "regressors": len(workspace.future_regressors) if workspace.future_regressors is not None else 0,
        "holidays": len(workspace.future_holidays) if workspace.future_holidays is not None else 0,
    }
    return json_safe(payload)


def create_app(database_path: Path | None = None) -> FastAPI:
    settings = get_settings()
    settings.ensure_directories()
    application = FastAPI(title="SalesVision", version="2.0", docs_url="/api/docs", openapi_url="/api/openapi.json")
    application.add_middleware(GZipMiddleware, minimum_size=1000)
    hosts = os.getenv("SALESVISION_ALLOWED_HOSTS", "127.0.0.1,localhost,testserver").split(",")
    if os.getenv("RENDER_EXTERNAL_HOSTNAME"):
        hosts.append(os.environ["RENDER_EXTERNAL_HOSTNAME"])
    application.add_middleware(TrustedHostMiddleware, allowed_hosts=hosts)
    secure_cookie = os.getenv("SALESVISION_COOKIE_SECURE", "0") == "1"
    max_sessions = max(1, int(os.getenv("SALESVISION_MAX_SESSIONS", "16")))
    sessions: dict[str, Workspace] = {}
    sessions_lock = threading.Lock()
    database = DatabaseManager(database_path or settings.database_path)
    application.state.sessions = sessions

    @application.middleware("http")
    async def session_scope(request: Request, call_next):
        identifier = None
        if request.url.path.startswith("/api/") and request.url.path != "/api/health":
            with sessions_lock:
                now = time.monotonic()
                expired = [key for key, value in sessions.items() if now - value.touched > 3600]
                for key in expired:
                    del sessions[key]
                identifier = request.cookies.get("salesvision_session", "")
                if re.fullmatch(r"[A-Za-z0-9_-]{43}", identifier) is None:
                    identifier = secrets.token_urlsafe(32)
                if identifier not in sessions:
                    if len(sessions) >= max_sessions:
                        oldest = min(sessions, key=lambda key: sessions[key].touched)
                        del sessions[oldest]
                    sessions[identifier] = Workspace(identifier)
                request.state.workspace = sessions[identifier]
                request.state.workspace.touched = now
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        if identifier:
            response.set_cookie("salesvision_session", identifier, httponly=True, secure=secure_cookie, samesite="strict", max_age=30 * 86400)
        return response

    @application.exception_handler(SalesVisionError)
    async def service_error(request: Request, error: SalesVisionError):
        return JSONResponse({"detail": str(error)}, status_code=422)

    @application.exception_handler(Exception)
    async def unexpected_error(request: Request, error: Exception):
        LOGGER.exception("Website operation failed: %s", request.url.path)
        return JSONResponse({"detail": "This operation could not be completed. Review the dataset and selected settings."}, status_code=500)

    def require_dataset(request: Request):
        workspace = request.state.workspace
        if workspace.dataset is None:
            raise HTTPException(409, "Load and prepare a dataset first.")
        return workspace

    @application.get("/api/health")
    def health():
        return {"status": "ok", "name": "SalesVision", "version": "2.0"}

    @application.get("/api/state")
    def state(request: Request):
        with request.state.workspace.lock:
            return JSONResponse(workspace_payload(request.state.workspace))

    @application.post("/api/upload")
    def upload(request: Request, file: Annotated[UploadFile, File()]):
        content = file.file.read(settings.max_upload_mb * 1024**2 + 1)
        with request.state.workspace.lock:
            workspace = request.state.workspace
            workspace.loaded = load_dataset(content, file.filename, max_size_mb=settings.max_upload_mb)
            workspace.metadata = source_metadata(None, workspace.loaded)
            workspace.clear_analysis()
            return JSONResponse(workspace_payload(workspace))

    @application.post("/api/prepare")
    def prepare(request: Request, body: PrepareBody):
        with request.state.workspace.lock:
            workspace = request.state.workspace
            if workspace.loaded is None:
                raise HTTPException(409, "Upload your historical sales first.")
            if any(value and technical_column(value) for value in (body.sales, body.quantity, body.unit_price)):
                return JSONResponse({"detail": "This is a forecast-result column. Use Change file to upload your original sales history, then choose Sales or Units sold.",
                    "code": "original_data_required"}, status_code=422)
            if body.business_goal == "inventory":
                target = next((column for column in business_columns(workspace.loaded.frame, body.date)["target_columns"] if column["name"] == body.sales), None)
                if not target or (target["kind"] != "units" and not body.target_is_units):
                    raise HTTPException(422, "Inventory planning needs units sold. Choose the item-count column and confirm it contains units, not money.")
                if body.method != "sum":
                    raise HTTPException(422, "Choose total units per period for inventory planning.")
            metadata = dict(workspace.metadata)
            metadata["business_goal"] = body.business_goal
            metadata["target_is_units"] = body.business_goal == "inventory" and bool(body.target_is_units or (target and target["kind"] == "units"))
            if body.currency is not None:
                if body.currency not in {"", "GBP", "USD", "EUR", "INR"}:
                    raise HTTPException(422, "Choose a supported currency or unspecified units.")
                metadata["currency"] = body.currency
            if body.business_goal == "inventory":
                metadata["currency"] = ""
            dataset = process_dataset(
                workspace.loaded.frame,
                ColumnMapping(body.date, body.sales, body.quantity, body.unit_price, body.holiday),
                CleaningOptions(body.invalid_rows, body.duplicates, body.missing_sales, body.negative_sales, body.date_format, body.day_first),
                AggregationOptions(body.frequency, body.method, body.missing_periods, "auto", tuple(body.regressors)),
                metadata, body.filters, date_range=body.date_range,
            )
            workspace.clear_analysis()
            workspace.dataset = dataset
            return JSONResponse(workspace_payload(workspace))

    @application.post("/api/evaluate")
    def evaluate(request: Request, body: EvaluateBody):
        workspace = require_dataset(request)
        if not MODEL_CAPACITY.acquire(blocking=False):
            raise HTTPException(503, "Model capacity is busy. Try again shortly.")
        try:
            with workspace.lock:
                configs = []
                for name in body.models:
                    options = dict(body.configurations.get(name, {}))
                    for key in ("order", "seasonal_order", "regressor_columns"):
                        if key in options:
                            options[key] = tuple(options[key])
                    options.setdefault("seasonal_order", (0, 1, 1, default_seasonal_period(workspace.dataset.frequency)))
                    options.pop("name", None)
                    try:
                        configs.append(ModelConfig(name, **options))
                    except TypeError as error:
                        raise HTTPException(422, "The selected model configuration is invalid.") from error
                result = evaluate_models(workspace.dataset, configs, body.test_size, body.metric, body.backtest_folds, body.backtest_horizon, body.known_regressors)
                workspace.evaluation = result
                workspace.forecast = workspace.insights = None
                workspace.inventory = None
                return JSONResponse(workspace_payload(workspace))
        finally:
            MODEL_CAPACITY.release()

    @application.post("/api/guided-forecast")
    def guided_forecast(request: Request, body: GuidedForecastBody):
        workspace = require_dataset(request)
        if not MODEL_CAPACITY.acquire(blocking=False):
            raise HTTPException(503, "Model capacity is busy. Try again shortly.")
        try:
            with workspace.lock:
                guidance = forecast_guidance(workspace.dataset)
                if not guidance["can_forecast"]:
                    raise HTTPException(422, "Prepare at least 16 periods, resolve missing dates, and keep at least two observed values in the recent test window.")
                names = guidance["available_models"] if body.model == "auto" else [body.model]
                if any(name not in guidance["available_models"] for name in names):
                    raise HTTPException(422, "This model needs more history. Choose another model or upload more data.")
                configs = [ModelConfig(name, interval_width=body.interval_width,
                    seasonal_order=(0, 1, 1, guidance["seasonal_period"])) for name in names]
                evaluation = evaluate_models(workspace.dataset, configs, guidance["test_size"], "MAE")
                if evaluation.best_model is None:
                    raise HTTPException(422, "No model fitted successfully. Open advanced model settings or review your data.")
                model = evaluation.best_model
                run = generate_forecast(workspace.dataset, evaluation.configurations[model], body.horizon, evaluation.metrics_for(model))
                workspace.evaluation, workspace.forecast = evaluation, run
                workspace.insights = workspace.inventory = None
                database.save_forecast(run, build_report_context(workspace.dataset, evaluation, run, workspace.seasonal))
                database.assign_forecast_owner(run.run_id, workspace.owner_hash)
                return JSONResponse(workspace_payload(workspace))
        finally:
            MODEL_CAPACITY.release()

    @application.post("/api/future-inputs/{kind}")
    def future_inputs(request: Request, kind: str, file: Annotated[UploadFile, File()]):
        workspace = require_dataset(request)
        if kind not in {"regressors", "holidays"}:
            raise HTTPException(404, "Unknown future-input type.")
        loaded = load_dataset(file.file.read(settings.max_upload_mb * 1024**2 + 1), file.filename, max_size_mb=settings.max_upload_mb)
        with workspace.lock:
            frame = loaded.frame.copy()
            if kind == "regressors":
                date = detect_columns(frame)["date"]
                if date is None:
                    raise HTTPException(422, "Future regressors need a Date column.")
                frame.index = pd.DatetimeIndex(convert_dates(frame[date])).normalize()
                workspace.future_regressors = frame
            else:
                workspace.future_holidays = frame
            return JSONResponse(workspace_payload(workspace))

    @application.post("/api/forecast")
    def forecast(request: Request, body: ForecastBody):
        workspace = require_dataset(request)
        if workspace.evaluation is None or body.model not in workspace.evaluation.predictions:
            raise HTTPException(409, "Evaluate this model successfully before generating its final forecast.")
        if not MODEL_CAPACITY.acquire(blocking=False):
            raise HTTPException(503, "Model capacity is busy. Try again shortly.")
        try:
            with workspace.lock:
                evaluation = workspace.evaluation
                run = generate_forecast(workspace.dataset, evaluation.configurations[body.model], body.horizon,
                                        evaluation.metrics_for(body.model), workspace.future_regressors,
                                        workspace.future_holidays, "nonnegative" if body.nonnegative else "none")
                workspace.forecast = run
                workspace.insights = None
                workspace.inventory = None
                if body.save_history:
                    database.save_forecast(run, build_report_context(workspace.dataset, evaluation, run, workspace.seasonal, inventory_plan=workspace.inventory))
                    database.assign_forecast_owner(run.run_id, workspace.owner_hash)
                return JSONResponse(workspace_payload(workspace))
        finally:
            MODEL_CAPACITY.release()

    @application.get("/api/future-calendar")
    def future_calendar(request: Request, horizon: int = 30):
        workspace = require_dataset(request)
        return [value.isoformat() for value in future_dates(workspace.dataset.series, horizon)]

    @application.post("/api/inventory-plan")
    def inventory_plan(request: Request, body: InventoryBody):
        workspace = require_dataset(request)
        with workspace.lock:
            if workspace.forecast is None:
                raise HTTPException(409, "Generate a forecast before planning inventory.")
            workspace.inventory = inventory_recommendation(workspace.dataset, workspace.forecast, InventoryInputs(**body.model_dump()))
            if database.forecast_belongs_to(workspace.forecast.run_id, workspace.owner_hash):
                database.save_forecast(workspace.forecast, build_report_context(workspace.dataset, workspace.evaluation, workspace.forecast, workspace.seasonal, workspace.insights, inventory_plan=workspace.inventory))
            return JSONResponse(workspace_payload(workspace))

    @application.post("/api/seasonality")
    def seasonality(request: Request, body: dict):
        workspace = require_dataset(request)
        with workspace.lock:
            workspace.seasonal = seasonal_decomposition(workspace.dataset.series, body.get("period"))
            workspace.insights = None
            return JSONResponse(workspace_payload(workspace))

    @application.get("/api/insight-topics")
    def insight_topics():
        return list(TOPICS)

    @application.post("/api/insights")
    def insights(request: Request, body: InsightBody):
        workspace = require_dataset(request)
        with workspace.lock:
            context = build_analytics_context(workspace.dataset, workspace.evaluation, workspace.forecast, workspace.seasonal)
            with GeminiClient(api_key=settings.gemini_api_key, model=settings.gemini_model) as client:
                workspace.insights = generate_insights(context, body.topic, body.question, client)
            if workspace.forecast is not None:
                if database.forecast_belongs_to(workspace.forecast.run_id, workspace.owner_hash):
                    database.save_forecast(workspace.forecast, build_report_context(workspace.dataset, workspace.evaluation, workspace.forecast, workspace.seasonal, workspace.insights, inventory_plan=workspace.inventory))
            return JSONResponse(workspace_payload(workspace))

    @application.get("/api/download/{kind}")
    def download(request: Request, kind: str):
        workspace = require_dataset(request)
        with workspace.lock:
            if kind == "processed":
                frame = workspace.dataset.observed_series.rename("observed_sales").to_frame().assign(model_input=workspace.dataset.series).rename_axis("date").reset_index()
                content, mime, extension = export_csv(frame), "text/csv", "csv"
            elif kind == "forecast":
                if workspace.forecast is None:
                    raise HTTPException(409, "Generate a forecast before downloading it.")
                content, mime, extension = export_csv(workspace.forecast.predictions), "text/csv", "csv"
            elif kind in {"excel", "pdf"}:
                context = build_report_context(workspace.dataset, workspace.evaluation, workspace.forecast, workspace.seasonal, workspace.insights, inventory_plan=workspace.inventory)
                content = generate_excel_report(context) if kind == "excel" else generate_pdf_report(context)
                mime, extension = ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx") if kind == "excel" else ("application/pdf", "pdf")
            else:
                raise HTTPException(404, "That report format is unavailable.")
            return Response(content, media_type=mime, headers={"Content-Disposition": f'attachment; filename="salesvision_{kind}.{extension}"'})

    @application.get("/api/history")
    def history(request: Request):
        return JSONResponse(records(database.list_forecasts(owner_hash=request.state.workspace.owner_hash)))

    def require_history_owner(request: Request, run_id: str):
        if not database.forecast_belongs_to(run_id, request.state.workspace.owner_hash):
            raise HTTPException(404, "This saved execution is unavailable in this browser workspace.")

    @application.get("/api/history/{run_id}")
    def history_item(request: Request, run_id: str):
        require_history_owner(request, run_id)
        return JSONResponse(forecast_payload(database.get_forecast(run_id)))

    @application.get("/api/history/{run_id}/download/{kind}")
    def history_download(request: Request, run_id: str, kind: str):
        require_history_owner(request, run_id)
        if kind == "csv":
            content, mime = export_csv(database.get_forecast(run_id).predictions), "text/csv"
        elif kind == "pdf":
            content, mime = generate_pdf_report(database.get_report(run_id)), "application/pdf"
        else:
            raise HTTPException(404, "Choose CSV or PDF for a saved execution.")
        return Response(content, media_type=mime, headers={"Content-Disposition": f'attachment; filename="salesvision_saved.{kind}"'})

    @application.post("/api/history-compare")
    def compare_history(request: Request, body: dict):
        identifiers = body.get("run_ids", [])
        if not isinstance(identifiers, list) or not 2 <= len(identifiers) <= 4 or not all(isinstance(value, str) for value in identifiers):
            raise HTTPException(422, "Choose two to four history entries.")
        for run_id in identifiers:
            require_history_owner(request, run_id)
        return JSONResponse(records(database.compare_forecasts(identifiers)))

    distribution = ROOT / "web/dist"
    if (distribution / "assets").is_dir():
        application.mount("/assets", StaticFiles(directory=distribution / "assets"), name="assets")

    @application.get("/{path:path}")
    def website(path: str):
        if path.startswith("api/"):
            raise HTTPException(404, "This API route does not exist.")
        candidate = (distribution / path).resolve()
        if candidate.is_relative_to(distribution.resolve()) and candidate.is_file():
            return FileResponse(candidate)
        index = distribution / "index.html"
        if not index.is_file():
            raise HTTPException(503, "Build the website first: cd web and run npm install, then npm run build.")
        return FileResponse(index)

    return application
