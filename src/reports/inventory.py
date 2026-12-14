"""Explain forecast-led stock decisions without treating revenue as stock units."""
import math
from dataclasses import asdict, dataclass

from src.utils.exceptions import DataValidationError


@dataclass(frozen=True)
class InventoryInputs:
    basis: str = "revenue"
    on_hand: int = 0
    incoming: int = 0
    safety_stock: int = 0
    lead_periods: int = 1
    review_periods: int = 1
    unit_price: float | None = None
    scope_confirmed: bool = False


def inventory_recommendation(dataset, forecast, inputs: InventoryInputs | None = None) -> dict:
    horizon = len(forecast.predictions)
    recent = dataset.observed_series.iloc[-horizon:]
    mean = float(recent.mean()) if recent.notna().any() else 0.0
    predicted = forecast.predictions["prediction"].astype(float)
    future_mean = float(predicted.mean())
    change = (future_mean / mean - 1) * 100 if mean > 0 else None
    rmse = forecast.evaluation_metrics.get("RMSE")
    weak = rmse is None or not math.isfinite(float(rmse)) or mean <= 0 or float(rmse) / mean > 0.5
    negative = bool(predicted.lt(0).any())
    incomplete = recent.notna().sum() < len(recent) * 0.8 or len(recent) < horizon
    warnings = []
    if weak:
        warnings.append("Holdout error is high relative to recent sales, or reliable error evidence is unavailable. Review the forecast before committing stock.")
    if incomplete:
        warnings.append("The comparison window has insufficient observed history. Missing or imputed sales are not evidence of demand.")
    if negative:
        warnings.append("The raw forecast contains negative values. Review returns and model suitability before converting this forecast to stock units.")
    action = "review" if warnings else "increase" if change >= 10 else "reduce" if change <= -10 else "hold"
    descriptions = {
        "review": ("Review before changing stock", "Check the forecast evidence before making a large inventory commitment."),
        "increase": ("Prepare for higher demand", "Forecast sales per period are above the recent average. Check stock coverage and supplier capacity before increasing purchases."),
        "reduce": ("Slow down replenishment", "Forecast sales per period are below the recent average. Reduce new commitments and focus on selling existing stock."),
        "hold": ("Keep replenishment steady", "Forecast sales are close to the recent average. Keep a buffer and review demand as new sales arrive."),
    }
    title, summary = descriptions[action]
    plan = {
        "run_id": forecast.run_id, "mode": "directional", "action": action, "title": title, "summary": summary,
        "evidence": {"recent_average": mean, "forecast_average": future_mean, "change_pct": change,
                     "compared_periods": horizon, "observed_periods": int(recent.notna().sum()), "holdout_rmse": rmse},
        "quantities": None, "inputs": None, "warnings": warnings,
        "steps": ["Review fast-moving and slow-moving products separately.",
                  "Keep a buffer for supplier delays and forecast error.",
                  "Update this plan as actual sales and supplier arrivals become known."],
        "assumptions": ["A 10% change in average sales is used as a planning signal, not a guarantee of demand.",
                        "A holdout RMSE above 50% of recent average sales, insufficient observations, or negative predictions triggers review.",
                        "Revenue alone does not show whether you have too much or too little stock. Add your stock details for a unit-based plan.",
                        "Avoid emptying all inventory on a sales forecast alone; check margins, ageing stock, shelf life, and service commitments."],
    }
    if inputs is None:
        return plan
    counts = (inputs.on_hand, inputs.incoming, inputs.safety_stock, inputs.lead_periods, inputs.review_periods)
    if any(type(value) is not int or value < 0 or value > 1_000_000_000 for value in counts) or inputs.review_periods < 1:
        raise DataValidationError("Stock counts must be nonnegative whole units, and the review window must contain at least one period.")
    periods = inputs.lead_periods + inputs.review_periods
    if periods > horizon:
        raise DataValidationError("Generate a longer forecast, or shorten lead time and review window so both fit inside the forecast horizon.")
    if not inputs.scope_confirmed:
        raise DataValidationError("Confirm that stock, incoming units, and the forecast cover the same product or common unit.")
    if inputs.basis not in {"revenue", "units"}:
        raise DataValidationError("Choose revenue or units as the forecast target.")
    if dataset.metadata.get("aggregation") != "sum":
        raise DataValidationError("Stock planning requires total sales per period. Prepare the dataset with sum aggregation and forecast again.")
    price = inputs.unit_price if inputs.basis == "revenue" else 1.0
    if price is None or not math.isfinite(price) or price <= 0:
        raise DataValidationError("Enter a positive average selling price to convert forecast revenue to units.")
    plan["mode"], plan["inputs"] = "stock", asdict(inputs)
    plan["assumptions"] = [
        "Stock and forecast cover the same product or a genuinely common unit; inbound stock is expected within this planning window.",
        "The target equals forecast demand during lead time plus the review window, plus your chosen safety stock.",
        "Safety stock is supplied by you. This is a planning estimate, not an optimized service-level or profit calculation.",
        "Period prediction bounds are not added into a total-demand confidence interval.",
    ]
    if inputs.basis == "revenue":
        plan["assumptions"].append("Revenue is divided by your average selling price. The estimate assumes stable prices, returns, and product mix.")
    if negative:
        return plan
    demand = float(predicted.iloc[:periods].sum()) / price
    lead_demand = float(predicted.iloc[:inputs.lead_periods].sum()) / price
    target = math.ceil(demand + inputs.safety_stock)
    position = inputs.on_hand + inputs.incoming
    order = max(0, target - position)
    surplus = max(0, position - target)
    plan["quantities"] = {"expected_demand": round(demand, 2), "target_stock": target, "stock_position": position,
                          "suggested_order": order, "excess_units": surplus, "planning_periods": periods,
                          "planning_end": str(forecast.predictions.iloc[periods - 1]["date"]),
                          "lead_time_demand": round(lead_demand, 2)}
    if warnings:
        plan["summary"] = "The quantities below show your assumptions, but the forecast needs review before you use them to place an order."
        return plan
    if order:
        plan.update(action="increase", title="Replenish the stock gap",
                    summary=f"Plan to order about {order:,} units for the selected window, including your safety stock.")
        plan["steps"] = ["Confirm supplier availability and incoming delivery dates before ordering.",
                         "Prioritize the products contributing to the forecast increase.",
                         "Review the order against actual sales before the next buying cycle."]
    elif surplus > max(1, target * 0.2):
        plan.update(action="reduce", title="Sell through excess stock",
                    summary=f"You have about {surplus:,} units above the planning target. Pause routine replenishment for this scope and review slow-moving stock.")
        plan["steps"] = ["Check stock age, shelf life, and margins before using targeted offers or bundles.",
                         "Retain the planned demand coverage and safety stock; do not clear every unit.",
                         "Reassess purchases after the excess begins to sell through."]
    else:
        plan.update(action="hold", title="Hold stock and monitor sales",
                    summary="Current and incoming stock cover the planning target. There is no additional order in this calculation.")
    if inputs.on_hand < math.ceil(lead_demand):
        plan["warnings"].append("On-hand stock alone is below expected demand during lead time. Check incoming delivery dates and consider an earlier delivery or transfer.")
    return plan
