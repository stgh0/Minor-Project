"""Tests for genuine held-out evidence and the guided HTTP workflow."""
from types import SimpleNamespace
import numpy as np
import pandas as pd
from fastapi.testclient import TestClient
from src.web.app import create_app
from src.evaluation.forecast_guidance import forecast_guidance, forecast_reliability
from src.reports.report_generator import ReportContext
from src.database.db_manager import DatabaseManager


def test_evidence_ignores_imputed_actuals_and_flags_long_horizon():
    dates = pd.date_range("2026-01-01", periods=30)
    observed = pd.Series(np.arange(30.) + 10, index=dates)
    observed.iloc[-2] = np.nan
    dataset = SimpleNamespace(series=observed.ffill(), observed_series=observed, frequency="D", model_ready=True)
    table = pd.DataFrame({"actual": [36., 37., np.nan, 39.], "prediction": [35., 36., 9999., 40.], "lower": [34., 35., 0., 38.], "upper": [38., 39., 1., 42.]})
    evaluation = SimpleNamespace(predictions={"ARIMA": table}, metrics_for=lambda name: {"MAE": 1., "RMSE": 1., "Bias": -1/3}, test_size=4, test_start=dates[-4], test_end=dates[-1])
    forecast = SimpleNamespace(model="ARIMA", horizon=12, configuration={"interval_width": .95}, warnings=[])
    evidence = forecast_reliability(dataset, evaluation, forecast)
    assert evidence["scored_periods"] == 3
    assert evidence["covered_periods"] == 3
    assert evidence["coverage_pct"] == 100
    assert evidence["beyond_tested_horizon"] is True
    assert len(evidence["warnings"]) >= 3
    assert "accuracy" not in evidence
    guidance = forecast_guidance(dataset)
    assert guidance["recommended"] == 6
    assert guidance["maximum"] == 366
    assert guidance["unit"] == "days"


def test_guided_forecast_and_report_snapshots(tmp_path, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    dates = pd.date_range("2026-01-01", periods=90)
    frame = pd.DataFrame({"Date": dates, "Sales": 100 + np.arange(90) * .3 + 8 * np.sin(np.arange(90)), "Store": ["North"]*45+["South"]*45})
    database_path = tmp_path / "guided.sqlite3"
    with TestClient(create_app(database_path)) as client:
        source = client.post("/api/upload", files={"file": ("shop.csv", frame.to_csv(index=False).encode())}).json()
        assert source["source"]["filter_options"]["Store"] == ["North", "South"]
        prepared = client.post("/api/prepare", json={"date": "Date", "sales": "Sales"}).json()
        assert prepared["dataset"]["guidance"]["can_forecast"]
        assert len(prepared["dataset"]["details"]["weekday"]) == 7
        assert client.post("/api/guided-forecast", json={"horizon": 367}).status_code == 422
        response = client.post("/api/guided-forecast", json={"model": "ARIMA", "horizon": 35, "interval_width": .9})
        assert response.status_code == 200, response.text
        result = response.json()
        assert len(result["forecast"]["predictions"]) == 35
        assert result["reliability"]["nominal_interval_pct"] == 90
        assert result["reliability"]["scored_periods"] == 18
        assert result["reliability"]["beyond_tested_horizon"]
        snapshot = DatabaseManager(database_path).get_report(result["forecast"]["run_id"])
        assert snapshot.forecast_evidence == result["reliability"]
        assert snapshot.metadata["business_outlook"] == result["outlook"]
        assert ReportContext.from_payload(snapshot.to_payload()).detailed_statistics == snapshot.detailed_statistics
        assert client.get("/api/download/excel").content.startswith(b"PK")
        pdf = client.get("/api/download/pdf")
        assert pdf.status_code == 200 and pdf.content.startswith(b"%PDF")
        replaced = client.post("/api/upload", files={"file": ("new.csv", frame.to_csv(index=False).encode())}).json()
        assert replaced["reliability"] is None
