"""Business decisions, quantity accounting, and limits of inventory recommendations."""
from types import SimpleNamespace

import pandas as pd
import pytest

from src.reports.inventory import InventoryInputs, inventory_recommendation
from src.utils.exceptions import DataValidationError


def evidence(demand=100, rmse=5):
    dataset = SimpleNamespace(observed_series=pd.Series([100.0] * 30), metadata={"aggregation": "sum"})
    forecast = SimpleNamespace(run_id="run", evaluation_metrics={"RMSE": rmse}, predictions=pd.DataFrame({"date": pd.date_range("2026-12-15", periods=7), "prediction": [float(demand)] * 7}))
    return dataset, forecast


@pytest.mark.parametrize("demand,action", [(120, "increase"), (80, "reduce"), (100, "hold")])
def test_sales_signal_compares_averages(demand, action):
    dataset, forecast = evidence(demand)
    plan = inventory_recommendation(dataset, forecast)
    assert plan["action"] == action and plan["quantities"] is None


def test_replenishment_accounts_for_incoming_units_and_safety_stock():
    dataset, forecast = evidence()
    plan = inventory_recommendation(dataset, forecast, InventoryInputs(on_hand=10, incoming=15, safety_stock=5, lead_periods=1, review_periods=3, unit_price=10, scope_confirmed=True))
    assert plan["action"] == "increase"
    assert plan["quantities"]["expected_demand"] == 40
    assert plan["quantities"]["target_stock"] == 45
    assert plan["quantities"]["suggested_order"] == 20
    assert plan["quantities"]["stock_position"] == 25


def test_excess_stock_is_sold_through_without_emptying_the_buffer():
    dataset, forecast = evidence()
    plan = inventory_recommendation(dataset, forecast, InventoryInputs(basis="units", on_hand=1000, safety_stock=20, lead_periods=1, review_periods=3, scope_confirmed=True))
    assert plan["action"] == "reduce"
    assert plan["quantities"]["target_stock"] == 420
    assert plan["quantities"]["excess_units"] == 580
    assert plan["quantities"]["suggested_order"] == 0
    assert any("do not clear" in step for step in plan["steps"])


def test_stock_matching_target_is_held():
    dataset, forecast = evidence()
    plan = inventory_recommendation(dataset, forecast, InventoryInputs(basis="units", on_hand=400, lead_periods=1, review_periods=3, scope_confirmed=True))
    assert plan["action"] == "hold" and plan["quantities"]["suggested_order"] == 0


@pytest.mark.parametrize("inputs", [InventoryInputs(scope_confirmed=True), InventoryInputs(basis="units"), InventoryInputs(basis="units", scope_confirmed=True, lead_periods=6, review_periods=2), InventoryInputs(basis="units", scope_confirmed=True, on_hand=-1)])
def test_quantity_plan_requires_valid_scope_price_counts_and_horizon(inputs):
    dataset, forecast = evidence()
    with pytest.raises(DataValidationError):
        inventory_recommendation(dataset, forecast, inputs)


def test_average_aggregated_sales_cannot_be_treated_as_total_unit_demand():
    dataset, forecast = evidence()
    dataset.metadata["aggregation"] = "mean"
    with pytest.raises(DataValidationError):
        inventory_recommendation(dataset, forecast, InventoryInputs(basis="units", scope_confirmed=True))


@pytest.mark.parametrize("condition", ["negative", "high_error", "missing"])
def test_unreliable_evidence_requires_review(condition):
    dataset, forecast = evidence()
    if condition == "negative":
        forecast.predictions.loc[0, "prediction"] = -2
    elif condition == "high_error":
        forecast.evaluation_metrics["RMSE"] = 100
    else:
        dataset.observed_series.iloc[-5:] = float("nan")
    plan = inventory_recommendation(dataset, forecast, InventoryInputs(basis="units", scope_confirmed=True))
    assert plan["action"] == "review" and plan["warnings"]
    if condition == "negative":
        assert plan["quantities"] is None
