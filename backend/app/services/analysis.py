"""Deterministic experiment analysis shared by the REST endpoints and the chat agent.

Pure functions: no LLM calls, no FastAPI. Both the `/api/*` routes and
`GrowthExperimentAgent` go through this module so the same inputs always
produce the same numbers.

Sign convention: differences are treatment - control.
"""

import math
from dataclasses import dataclass, field
from typing import Literal

from scipy import stats as scipy_stats

from app.core.config import settings
from app.models.analysis_inputs import DiDDataPoint, VariantData
from app.models.analysis_outputs import ComparisonResult, DiDResult, VariantResult
from app.services.causal_analyzer import calculate_did
from app.services.stats_calculator import (
    calculate_proportion_difference,
    calculate_sample_size_proportion,
    check_sample_ratio_mismatch,
    estimate_experiment_duration,
)

ABMetric = Literal["ctr", "cvr", "revenue_per_user", "custom"]

SIGNIFICANCE_ALPHA = 0.05


@dataclass
class ABTestResult:
    variants: list[VariantResult]
    comparisons: list[ComparisonResult]
    warnings: list[str] = field(default_factory=list)
    trade_off_notes: str = ""
    has_srm: bool = False
    srm_p_value: float | None = None


def analyze_ab_test(
    variants: list[VariantData],
    metric: ABMetric,
    expected_allocation: list[float] | None = None,
) -> ABTestResult:
    """Compute per-variant metrics, SRM check and treatment-vs-control comparisons.

    The control is the variant named "control" (case-insensitive), else the first one.
    Metric "custom" yields no comparisons. Raises ValueError for fewer than two variants.
    """
    if len(variants) < 2:
        raise ValueError("At least two variants (control and treatment) are required.")

    results = [_variant_metrics(v) for v in variants]
    warnings: list[str] = []

    has_srm, srm_p_value, srm_message = check_sample_ratio_mismatch(
        observed_counts=[v.users for v in results],
        expected_ratios=expected_allocation,
    )
    if has_srm:
        warnings.append(srm_message)

    min_users = min(v.users for v in results)
    if min_users < settings.MIN_SAMPLE_SIZE_WARNING:
        warnings.append(f"Low sample size detected: minimum {min_users} users. Results may be unreliable.")

    control = next((v for v in results if v.name.lower() == "control"), results[0])
    comparisons = []
    for treatment in results:
        if treatment.name == control.name:
            continue
        comparison = _compare(control, treatment, metric, warnings)
        if comparison is not None:
            comparisons.append(comparison)

    if len(comparisons) > 1:
        warnings.append(
            "Multiple comparisons detected. Consider adjusting for multiple testing (e.g., Bonferroni correction)."
        )

    return ABTestResult(
        variants=results,
        comparisons=comparisons,
        warnings=warnings,
        trade_off_notes=_trade_off_notes(results, control),
        has_srm=bool(has_srm),
        srm_p_value=float(srm_p_value) if has_srm else None,
    )


def analyze_did(points: list[DiDDataPoint], metric_type: Literal["proportion", "mean"]) -> DiDResult:
    """Aggregate group x period data points into cells and estimate Difference-in-Differences.

    For "proportion", `outcome` is an event count; for "mean", `outcome` is the mean per user
    for that data point (weighted by `users` when several points share a cell).
    """
    sums: dict[tuple[str, str], float] = {}
    counts: dict[tuple[str, str], int] = {}
    for p in points:
        key = (p.group, p.period)
        contribution = p.outcome if metric_type == "proportion" else p.outcome * p.users
        sums[key] = sums.get(key, 0.0) + contribution
        counts[key] = counts.get(key, 0) + p.users

    def cell(group: str, period: str) -> tuple[float, int]:
        n = counts.get((group, period), 0)
        return (sums[(group, period)] / n if n > 0 else 0.0), n

    t_pre, t_pre_n = cell("treatment", "pre")
    t_post, t_post_n = cell("treatment", "post")
    c_pre, c_pre_n = cell("control", "pre")
    c_post, c_post_n = cell("control", "post")

    return DiDResult(
        **calculate_did(
            treatment_pre=t_pre,
            treatment_post=t_post,
            control_pre=c_pre,
            control_post=c_post,
            treatment_pre_n=t_pre_n,
            treatment_post_n=t_post_n,
            control_pre_n=c_pre_n,
            control_post_n=c_post_n,
            metric_type=metric_type,
        )
    )


def plan_sample_size(
    baseline_rate: float | None,
    minimum_detectable_effect: float | None,
    alpha: float,
    power: float,
    expected_daily_traffic: int | None,
    num_variants: int = 2,
) -> tuple[int | None, int | None]:
    """Return (sample size per variant, estimated duration in days) for a relative-MDE proportion test.

    Either value is None when the inputs needed for it are missing.
    """
    if baseline_rate is None or minimum_detectable_effect is None:
        return None, None
    sample_size = calculate_sample_size_proportion(
        baseline_rate=baseline_rate,
        minimum_detectable_effect=minimum_detectable_effect,
        alpha=alpha,
        power=power,
        effect_type="relative",
    )
    duration = None
    if expected_daily_traffic:
        duration = estimate_experiment_duration(
            sample_size_per_variant=sample_size,
            num_variants=num_variants,
            expected_daily_traffic=expected_daily_traffic,
        )
    return sample_size, duration


def _variant_metrics(v: VariantData) -> VariantResult:
    return VariantResult(
        name=v.name,
        users=v.users,
        clicks=v.clicks,
        orders=v.orders,
        revenue=v.revenue,
        ctr=v.clicks / v.users if v.clicks is not None else None,
        cvr=v.orders / v.users if v.orders is not None else None,
        arpu=v.revenue / v.users if v.revenue is not None else None,
        aov=v.revenue / v.orders if v.revenue is not None and v.orders else None,
    )


def _compare(
    control: VariantResult, treatment: VariantResult, metric: ABMetric, warnings: list[str]
) -> ComparisonResult | None:
    if metric in ("ctr", "cvr"):
        attr = "clicks" if metric == "ctr" else "orders"
        x_c, x_t = getattr(control, attr), getattr(treatment, attr)
        if x_c is None or x_t is None:
            return None
        abs_diff, rel_uplift, (ci_lower, ci_upper), p_value, stat_warnings = calculate_proportion_difference(
            n1=control.users, x1=x_c, n2=treatment.users, x2=x_t, alpha=SIGNIFICANCE_ALPHA
        )
        warnings.extend(stat_warnings)
        metric_name = metric.upper()
    elif metric == "revenue_per_user":
        if control.arpu is None or treatment.arpu is None:
            return None
        abs_diff, rel_uplift, (ci_lower, ci_upper), p_value = _rpu_test(
            control.arpu, control.users, treatment.arpu, treatment.users
        )
        warnings.append(
            "RPU statistical test uses approximate variance estimation from aggregate data. "
            "For precise inference, use individual-level transaction data."
        )
        metric_name = "Revenue per User"
    else:
        return None

    return ComparisonResult(
        treatment_name=treatment.name,
        control_name=control.name,
        metric_name=metric_name,
        absolute_difference=float(abs_diff),
        relative_uplift_percent=float(rel_uplift),
        p_value=float(p_value),
        ci_lower=float(ci_lower),
        ci_upper=float(ci_upper),
        is_significant=bool(p_value < SIGNIFICANCE_ALPHA),
    )


def _rpu_test(rpu_c: float, n_c: int, rpu_t: float, n_t: int) -> tuple[float, float, tuple[float, float], float]:
    """Approximate z-test for revenue per user from aggregates only.

    Without per-user revenue the variance is unknown; we assume a coefficient of
    variation of 1 (Var(revenue per user) ~= RPU^2), which is conservative for typical
    heavy-tailed revenue data.
    """
    abs_diff = rpu_t - rpu_c
    rel_uplift = abs_diff / rpu_c * 100 if rpu_c > 0 else 0.0
    se = math.sqrt(rpu_c**2 / n_c + rpu_t**2 / n_t)
    z = scipy_stats.norm.ppf(1 - SIGNIFICANCE_ALPHA / 2)
    p_value = 2 * (1 - scipy_stats.norm.cdf(abs(abs_diff / se))) if se > 0 else 1.0
    return abs_diff, rel_uplift, (abs_diff - z * se, abs_diff + z * se), p_value


def _trade_off_notes(results: list[VariantResult], control: VariantResult) -> str:
    """e.g. "**treatment**: CVR up +30.0%, AOV down -5.0%, RPU up +23.0%"."""
    notes = []
    for treatment in results:
        if treatment.name == control.name:
            continue
        parts = []
        for label, attr in (("CVR", "cvr"), ("AOV", "aov"), ("RPU", "arpu")):
            t_val, c_val = getattr(treatment, attr), getattr(control, attr)
            if t_val is not None and c_val:
                change = (t_val - c_val) / c_val * 100
                parts.append(f"{label} {'up' if change > 0 else 'down'} {change:+.1f}%")
        if parts:
            notes.append(f"**{treatment.name}**: " + ", ".join(parts))
    return "\n".join(notes)
