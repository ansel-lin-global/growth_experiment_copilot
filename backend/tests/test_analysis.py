"""Tests for the shared analysis module (the interface both routes and the chat agent use)."""

import pytest

from app.models.analysis_inputs import DiDDataPoint, VariantData
from app.services.analysis import analyze_ab_test, analyze_did, plan_sample_size


def _variants():
    return [
        VariantData(name="control", users=10_000, clicks=1_200, orders=500, revenue=25_000.0),
        VariantData(name="treatment", users=10_000, clicks=1_300, orders=600, revenue=27_000.0),
    ]


def test_cvr_comparison_is_treatment_minus_control_and_significant():
    result = analyze_ab_test(_variants(), "cvr")

    [cmp] = result.comparisons
    assert cmp.metric_name == "CVR"
    assert cmp.absolute_difference == pytest.approx(0.01)
    assert cmp.relative_uplift_percent == pytest.approx(20.0)
    assert cmp.is_significant
    assert cmp.ci_lower < cmp.absolute_difference < cmp.ci_upper
    assert not result.has_srm


def test_variant_metrics_include_aov_and_trade_off_notes():
    result = analyze_ab_test(_variants(), "cvr")

    control = result.variants[0]
    assert control.cvr == pytest.approx(0.05)
    assert control.arpu == pytest.approx(2.5)
    assert control.aov == pytest.approx(50.0)
    assert result.trade_off_notes == "**treatment**: CVR up +20.0%, AOV down -10.0%, RPU up +8.0%"


def test_rpu_uses_conservative_variance():
    # CV=1 assumption: SE = sqrt(2.5^2/1e4 + 2.7^2/1e4) ~= 0.0368, so a 0.2 lift is significant
    # but its CI is far wider than the old CV=0.1 approximation.
    [cmp] = analyze_ab_test(_variants(), "revenue_per_user").comparisons
    assert cmp.absolute_difference == pytest.approx(0.2)
    assert cmp.ci_upper - cmp.ci_lower == pytest.approx(2 * 1.96 * 0.03680, rel=1e-3)


def test_control_is_found_by_name_regardless_of_order():
    variants = list(reversed(_variants()))
    [cmp] = analyze_ab_test(variants, "cvr").comparisons
    assert cmp.control_name == "control"
    assert cmp.treatment_name == "treatment"


def test_srm_is_flagged_first():
    variants = [
        VariantData(name="control", users=10_000, orders=500),
        VariantData(name="treatment", users=8_000, orders=500),
    ]
    result = analyze_ab_test(variants, "cvr")
    assert result.has_srm
    assert result.srm_p_value is not None
    assert "SRM" in result.warnings[0] or "Sample Ratio" in result.warnings[0]


def test_custom_metric_yields_no_comparisons():
    assert analyze_ab_test(_variants(), "custom").comparisons == []


def test_rejects_single_variant():
    with pytest.raises(ValueError):
        analyze_ab_test(_variants()[:1], "cvr")


def test_did_proportion_aggregates_counts_per_cell():
    points = [
        DiDDataPoint(group="treatment", period="pre", users=1000, outcome=100),
        DiDDataPoint(group="treatment", period="post", users=1000, outcome=150),
        DiDDataPoint(group="control", period="pre", users=1000, outcome=100),
        DiDDataPoint(group="control", period="post", users=500, outcome=55),
        DiDDataPoint(group="control", period="post", users=500, outcome=55),
    ]
    result = analyze_did(points, "proportion")
    assert result.treatment_post == pytest.approx(0.15)
    assert result.control_post == pytest.approx(0.11)
    assert result.did_estimate == pytest.approx(0.04)


def test_did_mean_weights_by_users():
    points = [
        DiDDataPoint(group="treatment", period="pre", users=100, outcome=10.0),
        DiDDataPoint(group="treatment", period="post", users=100, outcome=14.0),
        DiDDataPoint(group="control", period="pre", users=300, outcome=10.0),
        DiDDataPoint(group="control", period="pre", users=100, outcome=14.0),
        DiDDataPoint(group="control", period="post", users=100, outcome=12.0),
    ]
    result = analyze_did(points, "mean")
    assert result.control_pre == pytest.approx(11.0)
    assert result.did_estimate == pytest.approx(4.0 - 1.0)


def test_plan_sample_size():
    n, days = plan_sample_size(0.1, 0.2, alpha=0.05, power=0.8, expected_daily_traffic=1000)
    assert n is not None and 3000 < n < 5000
    assert days == pytest.approx(2 * n / 1000, abs=1)


def test_plan_sample_size_without_inputs():
    assert plan_sample_size(None, 0.2, 0.05, 0.8, 1000) == (None, None)
    n, days = plan_sample_size(0.1, 0.2, 0.05, 0.8, None)
    assert n is not None and days is None
