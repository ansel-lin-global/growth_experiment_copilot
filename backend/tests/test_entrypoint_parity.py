"""The REST endpoints and the chat agent must return identical numbers for the same input.

The LLM report writer is replaced with a fake so no network calls are made.
"""

import asyncio

import pytest
from fastapi.testclient import TestClient

from app.api import analysis_ab_test, analysis_causal
from app.main import app
from app.services.agent_orchestrator import GrowthExperimentAgent


class FakeReportWriter:
    def write_ab_test_report(self, **kwargs):
        return "report"

    def write_did_report(self, did_results):
        return "report"


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(analysis_ab_test, "ReportWriterAgent", FakeReportWriter)
    monkeypatch.setattr(analysis_causal, "ReportWriterAgent", FakeReportWriter)
    return TestClient(app)


@pytest.fixture
def agent():
    agent = GrowthExperimentAgent.__new__(GrowthExperimentAgent)  # skip LLM client construction
    agent.report_writer = FakeReportWriter()
    return agent


VARIANTS = [
    {"name": "control", "users": 10_000, "orders": 500, "revenue": 25_000.0},
    {"name": "treatment", "users": 10_000, "orders": 600, "revenue": 27_000.0},
]


@pytest.mark.parametrize("metric", ["cvr", "revenue_per_user"])
def test_ab_test_parity(client, agent, metric):
    api = client.post("/api/analyze-ab-test", json={"variants": VARIANTS, "overall_metric_type": metric})
    assert api.status_code == 200, api.text

    chat = asyncio.run(
        agent._handle_ab_test_analysis({"variants": VARIANTS, "metric_type": metric, "_user_explicit_metric": True})
    )

    assert chat["detected_intent"] == "ab_test_analysis"
    assert chat["extra"]["comparisons"] == api.json()["structured_results"]["comparisons"]
    assert chat["extra"]["warnings"] == api.json()["warnings"]


def test_did_parity(client, agent):
    cells = {
        ("treatment", "pre"): (1000, 100),
        ("treatment", "post"): (1000, 150),
        ("control", "pre"): (1000, 100),
        ("control", "post"): (1000, 110),
    }
    api = client.post(
        "/api/analyze-causal",
        json={
            "mode": "did",
            "did_data": {
                "metric_type": "proportion",
                "data": [{"group": g, "period": t, "users": n, "outcome": y} for (g, t), (n, y) in cells.items()],
            },
        },
    )
    assert api.status_code == 200, api.text

    params = {"metric_type": "cvr"}
    for (g, t), (n, y) in cells.items():
        params[f"{g}_{t}_users"] = n
        params[f"{g}_{t}_outcome"] = y
    chat = asyncio.run(agent._handle_causal_analysis(params))

    numeric = api.json()["numeric_results"]
    assert chat["extra"]["did_estimate"] == numeric["did_estimate"]
    assert chat["extra"]["p_value"] == numeric["p_value"]


def test_causal_missing_payload_is_400_not_500(client):
    assert client.post("/api/analyze-causal", json={"mode": "did"}).status_code == 400
