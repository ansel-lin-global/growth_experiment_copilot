"""Pydantic models for analysis response outputs."""

from typing import Any

from pydantic import BaseModel, Field


class VariantResult(BaseModel):
    """Results for a single variant."""

    name: str
    users: int
    clicks: int | None = None
    orders: int | None = None
    revenue: float | None = None
    ctr: float | None = None
    cvr: float | None = None
    arpu: float | None = None  # Revenue per user
    aov: float | None = None  # Average order value (revenue / orders)


class ComparisonResult(BaseModel):
    """Comparison between treatment and control."""

    treatment_name: str
    control_name: str
    metric_name: str
    absolute_difference: float
    relative_uplift_percent: float
    p_value: float
    ci_lower: float
    ci_upper: float
    is_significant: bool = Field(..., description="Whether result is statistically significant at 95% confidence")


class ABTestAnalysisResponse(BaseModel):
    """Response model for A/B test analysis."""

    structured_results: dict[str, Any] = Field(..., description="Structured numeric results")
    llm_report_markdown: str = Field(..., description="Human-friendly markdown report from LLM")
    warnings: list[str] = Field(default_factory=list, description="Warnings about sample size, power, etc.")


class DiDResult(BaseModel):
    """Results for Difference-in-Differences analysis."""

    treatment_pre: float
    treatment_post: float
    control_pre: float
    control_post: float
    pre_difference: float
    post_difference: float
    did_estimate: float
    ci_lower: float | None = None
    ci_upper: float | None = None
    p_value: float | None = None
    metric_type: str = "proportion"


class CausalDiDResponse(BaseModel):
    """Response model for DiD causal analysis."""

    numeric_results: DiDResult
    llm_report_markdown: str


class UpliftBucket(BaseModel):
    """Summary statistics for an uplift bucket."""

    bucket_name: str
    average_predicted_uplift: float
    fraction_of_users: float
    estimated_incremental_conversions: float | None = None


class CausalUpliftResponse(BaseModel):
    """Response model for uplift causal analysis."""

    numeric_results: dict[str, Any] = Field(..., description="Uplift modeling results")
    llm_report_markdown: str
