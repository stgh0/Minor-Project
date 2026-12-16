"""Plain-language forecast evidence, calculated only from observed targets."""
import numpy as np
import pandas as pd

from src.features.time_features import default_seasonal_period
from src.forecasting.common import future_dates
from src.utils.serialization import json_safe


def forecast_guidance(dataset):
    n = len(dataset.series)
    unit = "weeks" if dataset.frequency.startswith("W") else "months" if dataset.frequency == "MS" else "days"
    starter = 12 if unit == "weeks" else 6 if unit == "months" else 30
    test_size = min(starter, max(2, n // 5), max(2, n - 14))
    period = default_seasonal_period(dataset.frequency)
    train = n - test_size
    models = ["ARIMA"] if train >= 12 else []
    if train >= max(20, 2 * period):
        models.append("SARIMA")
    if train >= 20:
        models.append("Prophet")
    ready = dataset.model_ready and n >= 16 and dataset.observed_series.iloc[-test_size:].notna().sum() >= 2
    return json_safe({"unit": unit, "maximum": 366, "recommended": test_size, "test_size": test_size,
        "can_forecast": bool(ready), "available_models": models, "seasonal_period": period,
        "recommended_end": future_dates(dataset.series, test_size)[-1],
        "maximum_end": future_dates(dataset.series, 366)[-1],
        "reason": "Start with a short window we can also test on your recent history. This is a starting point, not a proven safe limit."})


def detailed_statistics(dataset):
    series = dataset.observed_series.dropna()
    if series.empty:
        return {}
    window = min(30 if dataset.frequency == "D" else 12 if dataset.frequency.startswith("W") else 6, len(dataset.observed_series) // 2)
    recent = dataset.observed_series.iloc[-window:] if window else series.iloc[:0]
    previous = dataset.observed_series.iloc[-2 * window:-window] if window else series.iloc[:0]
    change = None
    if window and recent.notna().all() and previous.notna().all() and previous.mean() > 0:
        change = float((recent.mean() / previous.mean() - 1) * 100)
    monthly = []
    for month, values in dataset.observed_series.groupby(dataset.observed_series.index.to_period("M")):
        monthly.append({"Month": str(month), "Sum of observed periods": values.sum(min_count=1), "Average": values.mean(), "Observed periods": int(values.notna().sum()), "Missing periods": int(values.isna().sum())})
    weekday = []
    if dataset.frequency == "D":
        for day, values in dataset.observed_series.groupby(dataset.observed_series.index.dayofweek):
            weekday.append({"Day": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][day], "Average": values.mean(), "Observed periods": int(values.notna().sum())})
    return json_safe({"median": series.median(), "standard_deviation": series.std(ddof=0),
        "p10": series.quantile(.1), "p90": series.quantile(.9), "zero_periods": int((series == 0).sum()),
        "negative_periods": int((series < 0).sum()), "best_date": series.idxmax(), "worst_date": series.idxmin(),
        "recent_average": recent.mean(), "previous_average": previous.mean(), "change_pct": change,
        "comparison_periods": window, "monthly": monthly, "weekday": weekday})


def forecast_reliability(dataset, evaluation, forecast):
    if evaluation is None or forecast is None or forecast.model not in evaluation.predictions:
        return None
    table = evaluation.predictions[forecast.model]
    observed = table.loc[table["actual"].notna()].copy()
    observed = observed.loc[np.isfinite(observed["actual"]) & np.isfinite(observed["prediction"])]
    metrics = evaluation.metrics_for(forecast.model)
    scale = observed["actual"].abs().mean()
    relative = float(metrics["MAE"] / scale * 100) if scale > 0 else None
    interval = observed.dropna(subset=["lower", "upper"])
    covered = int(((interval.actual >= interval.lower) & (interval.actual <= interval.upper)).sum())
    count = len(interval)
    baseline = float((observed.actual - dataset.series.iloc[-evaluation.test_size-1]).abs().mean()) if len(observed) else None
    warnings = []
    if forecast.horizon > evaluation.test_size:
        warnings.append(f"You requested {forecast.horizon} future periods. The past test covered only {evaluation.test_size}; later periods have not been tested at that distance.")
    if len(observed) < 10:
        warnings.append("Fewer than 10 observed periods were scored. Treat this test as limited evidence.")
    if baseline is not None and metrics["MAE"] > baseline:
        warnings.append("Repeating the last known value made smaller average errors in this test. Review the model comparison before acting.")
    if count and covered / count < float(forecast.configuration.get("interval_width", .95)) - .1:
        warnings.append("The model range missed more past observations than its nominal level suggests.")
    if dataset.observed_series.isna().any():
        warnings.append("Missing dates were filled for fitting. Error statistics score only genuine observations.")
    warnings.extend(forecast.warnings)
    return json_safe({"mae": metrics["MAE"], "rmse": metrics["RMSE"], "bias": metrics["Bias"],
        "relative_error_pct": relative, "scored_periods": len(observed), "test_periods": evaluation.test_size,
        "test_start": evaluation.test_start, "test_end": evaluation.test_end,
        "nominal_interval_pct": float(forecast.configuration.get("interval_width", .95)) * 100,
        "covered_periods": covered, "interval_scored_periods": count, "coverage_pct": covered / count * 100 if count else None,
        "naive_mae": baseline, "beyond_tested_horizon": forecast.horizon > evaluation.test_size,
        "warnings": list(dict.fromkeys(warnings)),
        "meaning": "Past test errors describe one historical window. Model ranges depend on assumptions and do not guarantee future accuracy."})


def business_outlook(dataset, forecast):
    """Compare matched windows; never turn a revenue forecast into a stock balance."""
    if forecast is None:
        return None
    count = min(len(dataset.observed_series), len(forecast.predictions))
    recent = dataset.observed_series.iloc[-count:]
    future = forecast.predictions.iloc[:count]
    complete = bool(count and recent.notna().all())
    baseline = float(recent.mean()) if complete else None
    expected = float(future["prediction"].mean()) if count else None
    growth = (expected / baseline - 1) * 100 if baseline is not None and baseline > 0 else None
    return json_safe({"growth_pct": growth, "recent_average": baseline, "forecast_average": expected,
        "comparison_periods": count, "history_start": recent.index[0], "history_end": recent.index[-1],
        "forecast_start": future.iloc[0]["date"], "forecast_end": future.iloc[-1]["date"],
        "complete_history": complete, "covers_full_forecast": count == len(forecast.predictions),
        "meaning": "Expected change in the average recorded value versus the recent matching window. This comparison depends on the forecast."})
