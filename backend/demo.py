"""Deterministic analysis demo: no API key, no server. Run: uv run python demo.py"""

from app.models.analysis_inputs import DiDDataPoint, VariantData
from app.services.analysis import analyze_ab_test, analyze_did, plan_sample_size


def ab(control_users: int, treatment_users: int):
    return analyze_ab_test(
        [
            VariantData(name="control", users=control_users, orders=400, revenue=40000),
            VariantData(name="treatment", users=treatment_users, orders=468, revenue=44000),
        ],
        "cvr",
    )


def did(metric_type: str, cells: dict[tuple[str, str], float]):
    points = [DiDDataPoint(group=g, period=p, users=5000, outcome=o) for (g, p), o in cells.items()]
    return analyze_did(points, metric_type)


n, days = plan_sample_size(0.04, 0.10, 0.05, 0.8, 5000)
print(f"plan: baseline CVR 4%, MDE +10% relative -> {n:,} users per variant, {days} days at 5,000 users/day")

result = ab(10000, 10000)
c = result.comparisons[0]
print(
    f"{c.treatment_name} vs {c.control_name} {c.metric_name}: {c.absolute_difference:+.4f} abs, "
    f"{c.relative_uplift_percent:+.1f}% rel, 95% CI [{c.ci_lower:+.4f}, {c.ci_upper:+.4f}], "
    f"p={c.p_value:.4f}, significant={c.is_significant}"
)
print(result.trade_off_notes)

skewed = ab(10000, 9000)
print(f"\nSRM check, 10,000 vs 9,000 users: has_srm={skewed.has_srm}, p={skewed.srm_p_value:.2e}")

prop = did(
    "proportion",
    {("treatment", "pre"): 500, ("treatment", "post"): 620, ("control", "pre"): 490, ("control", "post"): 520},
)
mean = did(
    "mean",
    {("treatment", "pre"): 10.0, ("treatment", "post"): 11.5, ("control", "pre"): 10.1, ("control", "post"): 10.4},
)
print(
    "\nDiD proportion: "
    f"estimate={prop.did_estimate:+.4f}, 95% CI [{prop.ci_lower:+.4f}, {prop.ci_upper:+.4f}], p={prop.p_value:.4f}"
)
print(
    f"DiD mean:       estimate={mean.did_estimate:+.4f}, ci_lower={mean.ci_lower}, ci_upper={mean.ci_upper}, p_value={mean.p_value}"
)
