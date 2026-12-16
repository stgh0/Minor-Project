"""Business choices must refer to recorded history and honest matching windows."""
from types import SimpleNamespace
import numpy as np
import pandas as pd
from fastapi.testclient import TestClient
from src.data.business import business_columns
from src.evaluation.forecast_guidance import business_outlook
from src.web.app import create_app


def test_generated_output_is_not_a_business_target():
    frame=pd.DataFrame({"date":["2026-01-01","2026-01-02"],"prediction":[10,11],"lower":[8,9],"upper":[12,13],"component_trend":[9,10]})
    profile=business_columns(frame,"date")
    assert profile["forecast_export"] and profile["target_columns"]==[]
    frame["ActualSales"]=[10,12]
    profile=business_columns(frame,"date")
    assert not profile["forecast_export"]
    assert [column["name"] for column in profile["target_columns"]]==["ActualSales"]


def test_growth_matches_windows_and_refuses_missing_or_zero_baselines():
    observed=pd.Series([10.,20.,30.,40.],index=pd.date_range("2026-01-01",periods=4))
    dataset=SimpleNamespace(observed_series=observed)
    predictions=pd.DataFrame({"date":pd.date_range("2026-01-05",periods=6),"prediction":[25.,25.,25.,25.,1000.,1000.]})
    result=business_outlook(dataset,SimpleNamespace(predictions=predictions))
    assert result["comparison_periods"]==4 and not result["covers_full_forecast"]
    assert result["growth_pct"]==0 and result["forecast_average"]==25
    observed.iloc[-1]=np.nan
    assert business_outlook(dataset,SimpleNamespace(predictions=predictions))["growth_pct"] is None
    observed.iloc[:]=0
    assert business_outlook(dataset,SimpleNamespace(predictions=predictions))["growth_pct"] is None


def test_business_goals_http_mapping_units_and_export_recovery(tmp_path):
    dates=pd.date_range("2026-01-01",periods=50)
    frame=pd.DataFrame({"Date":dates,"Revenue":np.arange(50)+100.,"UnitsSold":np.arange(50)+10,"StockOnHand":200,"StoreId":5})
    with TestClient(create_app(tmp_path/"goals.sqlite3")) as client:
        source=client.post("/api/upload",files={"file":("sales.csv",frame.to_csv(index=False).encode())}).json()["source"]
        assert {column["name"] for column in source["target_columns"]}=={"Revenue","UnitsSold"}
        wrong=client.post("/api/prepare",json={"date":"Date","sales":"Revenue","business_goal":"inventory"})
        assert wrong.status_code==422 and "units sold" in wrong.json()["detail"]
        prepared=client.post("/api/prepare",json={"date":"Date","sales":"UnitsSold","business_goal":"inventory","currency":"INR"})
        assert prepared.status_code==200,prepared.text
        assert prepared.json()["dataset"]["metadata"]["currency"]==""
        assert prepared.json()["dataset"]["metadata"]["target_is_units"]
        forecast=client.post("/api/guided-forecast",json={"model":"ARIMA","horizon":10}).json()
        assert forecast["outlook"]["comparison_periods"]==10
        stock=client.post("/api/inventory-plan",json={"basis":"units","on_hand":0,"scope_confirmed":True,"lead_periods":1,"review_periods":1})
        assert stock.status_code==200,stock.text
        assert abs(stock.json()["inventory"]["quantities"]["expected_demand"]-sum(row["prediction"] for row in forecast["forecast"]["predictions"][:2]))<.01
        assert client.post("/api/prepare",json={"date":"Date","sales":"UnitsSold","business_goal":"inventory","method":"mean"}).status_code==422
        growth=client.post("/api/prepare",json={"date":"Date","sales":"Revenue","business_goal":"growth"})
        assert growth.status_code==200 and growth.json()["dataset"]["metadata"]["business_goal"]=="growth"
        exported=pd.DataFrame({"date":dates,"prediction":100.,"lower":90.,"upper":110.,"component_trend":95.})
        uploaded=client.post("/api/upload",files={"file":("forecast.csv",exported.to_csv(index=False).encode())}).json()
        assert uploaded["source"]["forecast_export"]
        error=client.post("/api/prepare",json={"date":"date","sales":"component_trend"})
        assert error.status_code==422 and error.json()["code"]=="original_data_required"
        assert "Change file" in error.json()["detail"]
        derived=client.post("/api/prepare",json={"date":"date","quantity":"component_trend","unit_price":"upper"})
        assert derived.status_code==422 and derived.json()["code"]=="original_data_required"


def test_partial_forecast_exports_are_identified_before_preparation():
    for values in ({"prediction":[10,11]}, {"component_trend":[10,11]}):
        frame=pd.DataFrame({"date":["2026-01-01","2026-01-02"],**values})
        assert business_columns(frame,"date")["forecast_export"]
        frame["Sales"]=[9,10]
        assert not business_columns(frame,"date")["forecast_export"]
