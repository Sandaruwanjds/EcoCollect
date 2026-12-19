"""API validation, database persistence and end-to-end simulation tests."""

from __future__ import annotations

import pytest


def test_health_bins_and_validation(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["bins"] == 10

    r = client.get("/api/bins")
    assert r.status_code == 200
    assert r.json()["count"] == 10

    r = client.get("/api/bins/BIN-001")
    assert r.status_code == 200
    assert r.json()["fill_level"] == 95.0
    assert r.json()["condition"] == "CRITICAL"

    # Unknown bin -> 404
    assert client.get("/api/bins/BIN-999").status_code == 404

    # Invalid fill_level -> 422
    assert client.patch("/api/bins/BIN-001", json={"fill_level": 150}).status_code == 422
    assert client.patch("/api/bins/BIN-001", json={"odor_risk": -10}).status_code == 422

    # Valid update persists
    upd = client.patch("/api/bins/BIN-003", json={"fill_level": 88.0, "odor_risk": 82.0})
    assert upd.status_code == 200
    assert upd.json()["fill_level"] == 88.0
    assert upd.json()["condition"] == "HIGH"
    assert upd.json()["collection_required"] is True


def test_end_to_end_simulation_and_persistence(client):
    r = client.post("/api/simulation/run", json={})
    assert r.status_code == 200
    data = r.json()
    run_id = data["run_ids"][0]
    latest = data["latest_run"]
    assert latest["status"] == "COMPLETED"
    assert latest["collected_bins"] == 6
    assert latest["deferred_bins"] == 0
    assert latest["total_distance"] > 0

    # Verify messages were persisted and cover full protocol
    msgs = client.get(f"/api/agents/messages?simulation_id={run_id}").json()["items"]
    performatives = {m["performative"] for m in msgs}
    assert {"INFORM", "PROPOSE", "ACCEPT", "REQUEST", "CONFIRM"}.issubset(performatives)
    assert all(m["delivered"] and m["processed"] for m in msgs)

    # Verify route, metrics, history, collections, dashboard, export
    assert client.get(f"/api/simulation/{run_id}/route").status_code == 200
    metrics = client.get(f"/api/simulation/{run_id}/metrics").json()["metrics"]
    assert metrics["proposed"]["urgent_coverage_pct"] == 100.0
    assert metrics["baseline_a"]["collection_stops"] == 10
    assert metrics["proposed"]["collection_stops"] == 6

    assert client.get("/api/simulation/history").json()["count"] == 1
    assert client.get("/api/collections").json()["count"] == 6
    assert client.get("/api/dashboard").json()["kpis"]["collected_bins"] == 6

    # Export JSON and CSV
    assert client.get(f"/api/reports/export?format=json&simulation_id={run_id}").status_code == 200
    csv_resp = client.get(f"/api/reports/export?format=csv&simulation_id={run_id}")
    assert csv_resp.status_code == 200
    assert "BIN-001" in csv_resp.text


def test_step_by_step_simulation_and_reset(client):
    for i in range(12):
        r = client.post("/api/simulation/step")
        assert r.status_code == 200
        body = r.json()
        assert body["stage"]["index"] == i + 1
        assert body["completed"] is (i == 11)

    # Reset restores default fill levels
    r = client.post("/api/simulation/reset", json={"clear_history": False})
    assert r.status_code == 200
    bin1 = client.get("/api/bins/BIN-001").json()
    assert bin1["fill_level"] == 95.0


def test_deferred_bins_reconsidered_next_cycle(client):
    # Limited truck capacity scenario (800 L)
    r1 = client.post("/api/simulation/run", json={"scenario": "limited_capacity"})
    assert r1.status_code == 200
    run1 = r1.json()["latest_run"]
    assert run1["deferred_bins"] > 0
    assert run1["collected_volume"] <= 800.0

    # Run a second cycle immediately: previously deferred bins should now be collected
    r2 = client.post("/api/simulation/run", json={})
    assert r2.status_code == 200
    run2 = r2.json()["latest_run"]
    assert run2["collected_bins"] > 0


def test_all_below_threshold_and_randomize_and_advance(client):
    r = client.post("/api/simulation/run", json={"scenario": "all_below_threshold"})
    assert r.status_code == 200
    run = r.json()["latest_run"]
    assert run["collected_bins"] == 0
    assert run["total_distance"] == 0.0

    # Randomize is deterministic for same seed
    a = client.post("/api/simulation/randomize", json={"seed": 123}).json()["bins"]
    b = client.post("/api/simulation/randomize", json={"seed": 123}).json()["bins"]
    assert [x["fill_level"] for x in a] == [x["fill_level"] for x in b]

    # Advance increases fill levels
    before = [x["fill_level"] for x in client.get("/api/bins").json()["items"]]
    after = [x["fill_level"] for x in client.post("/api/simulation/advance", json={"hours": 10}).json()["bins"]]
    assert any(a_val > b_val for a_val, b_val in zip(after, before))


def test_settings_update_and_unknown_scenario(client):
    r = client.put("/api/settings", json={"truck_capacity_litres": 1800, "collection_threshold": 70})
    assert r.status_code == 200
    assert r.json()["settings"]["truck_capacity_litres"] == 1800.0
    assert r.json()["truck"]["capacity_litres"] == 1800.0

    assert client.post("/api/simulation/run", json={"scenario": "does_not_exist"}).status_code == 400
