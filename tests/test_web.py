"""HTTP workflow, isolation, and real-service integration for the website."""

from fastapi.testclient import TestClient

from src.web.app import create_app


def test_http_workflow_uses_real_services_and_session_isolation(tmp_path, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    application = create_app(tmp_path / "web.sqlite3")
    with TestClient(application) as client, TestClient(application) as another:
        assert client.get("/api/health").json()["status"] == "ok"
        sample = client.post("/api/sample", json={}).json()
        assert sample["source"]["rows"] == 305
        assert sample["dataset"] is None
        assert another.get("/api/state").json()["source"] is None
        assert client.post("/api/sample", json={"filename": "../../.env"}).status_code == 404
        prepared = client.post("/api/prepare", json={"date": "Date", "sales": "Sales", "missing_periods": "ffill"})
        assert prepared.status_code == 200, prepared.text
        assert prepared.json()["dataset"]["statistics"]["observations"] == 305
        assert prepared.json()["dataset"]["statistics"]["missing_periods"] == 69
        evaluated = client.post("/api/evaluate", json={"models": ["ARIMA"], "test_size": 30, "configurations": {"ARIMA": {"order": [0, 1, 0]}}})
        assert evaluated.status_code == 200, evaluated.text
        result = evaluated.json()["evaluation"]
        assert result["comparison"][0]["Scored Observations"] == 26
        assert len(result["baselines"]) == 2
        forecast = client.post("/api/forecast", json={"model": "ARIMA", "horizon": 7})
        assert forecast.status_code == 200, forecast.text
        assert len(forecast.json()["forecast"]["predictions"]) == 7
        assert len(client.get("/api/history").json()) == 1
        assert client.get("/api/download/forecast").headers["content-type"].startswith("text/csv")
        assert client.get("/api/download/excel").content.startswith(b"PK")
        assert client.get("/api/download/pdf").content.startswith(b"%PDF")
        insights = client.post("/api/insights", json={}).json()["insights"]
        assert insights["source"] == "Local analytics"
        client.post("/api/sample", json={})
        assert client.get("/api/state").json()["evaluation"] is None
        assert client.get("/api/state").json()["forecast"] is None


def test_http_upload_validation_and_real_public_evidence(tmp_path):
    with TestClient(create_app(tmp_path / "web.sqlite3")) as client:
        assert client.post("/api/forecast", json={"model": "ARIMA"}).status_code == 409
        assert client.post("/api/upload", files={"file": ("bad.csv", b"Date,Date\n1,2")}).status_code == 422
        demo = client.get("/api/demo").json()
        assert len(demo["history"]) == 305
        assert len(demo["forecast"]) == 30
        assert demo["statistics"]["total"] == 9747747.934
        assert client.get("/api/resources/sample.csv").status_code == 200
        assert client.get("/api/not-a-route").status_code == 404
