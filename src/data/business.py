"""Match business goals to historical values without treating forecasts as observations."""
import re
import numpy as np
import pandas as pd

TECHNICAL = {"prediction", "business_prediction", "predicted", "forecast", "lower", "upper", "yhat", "yhat_lower", "yhat_upper", "error", "absolute_error", "percentage_error", "is_observed", "model_input"}

def technical_column(name):
    normalized = str(name).strip().lower()
    return normalized in TECHNICAL or normalized.startswith("component_")


def business_columns(frame, date_column=None):
    columns = []
    for name in frame.columns:
        key = re.sub(r"[^a-z0-9]", "", str(name).lower())
        if name == date_column or technical_column(name) or key in {"date", "ds", "timestamp", "year", "month", "day"}:
            continue
        if re.search(r"(^|[_ ])id($|[_ ])", str(name), re.I) or key in {"storeid", "productid", "customerid", "invoice", "invoiceno", "sku"}:
            continue
        if not np.isfinite(pd.to_numeric(frame[name], errors="coerce")).any():
            continue
        if any(word in key for word in ("stock", "onhand", "inventory", "reorder")):
            continue  # stock balances are snapshots, not units sold
        if any(word in key for word in ("price", "cost", "margin", "profit")):
            kind = "metric"
        elif any(word in key for word in ("unit", "quantity", "qty", "itemssold", "volumesold")):
            kind = "units"
        elif any(word in key for word in ("sales", "revenue", "turnover", "amount", "gross", "netvalue")):
            kind = "revenue"
        else:
            kind = "metric"
        label = re.sub(r"([a-z])([A-Z])", r"\1 \2", str(name)).replace("_", " ").strip()
        label = label[:1].upper() + label[1:]
        columns.append({"name": str(name), "label": label, "kind": kind})
    names = {str(name).strip().lower() for name in frame.columns}
    exported = {"prediction", "lower", "upper"}.issubset(names) and not columns
    return {"target_columns": columns, "forecast_export": exported}
