"""Pydantic models for experiment design requests and responses."""

from pydantic import BaseModel, Field


class ExperimentDesignRequest(BaseModel):
    """Request model for experiment design endpoint."""

    description: str = Field(..., description="Natural language description of the experiment")
    baseline_rate: float | None = Field(None, ge=0, le=1, description="Baseline conversion rate (0-1)")
    minimum_detectable_effect: float | None = Field(
        None, gt=0, description="Minimum detectable effect (relative or absolute)"
    )
    alpha: float = Field(0.05, ge=0, le=1, description="Significance level")
    power: float = Field(0.8, ge=0, le=1, description="Statistical power")
    expected_daily_traffic: int | None = Field(None, gt=0, description="Expected daily traffic/users")


class ExperimentDesignCard(BaseModel):
    """Structured experiment design card response."""

    goal: str = Field(..., description="Short plain English summary of the experiment goal")
    hypothesis: str = Field(..., description="H0 and H1 in natural language")
    primary_metrics: list[str] = Field(..., description="List of primary metrics")
    secondary_metrics: list[str] = Field(default_factory=list, description="List of secondary metrics")
    design_type: str = Field(..., description="Experiment type: A/B, A/B/n, or AA")
    variants: str = Field(..., description="Suggested number of variants and naming")
    population: str | None = Field(None, description="Target population or segment")
    randomization_unit: str | None = Field(None, description="Unit of randomization (e.g., user, session)")
    traffic_allocation: str | None = Field(None, description="Traffic split across variants")
    sample_size_per_variant: int | None = Field(None, description="Required sample size per variant")
    estimated_duration_days: int | None = Field(None, description="Estimated experiment duration in days")
    guardrail_metrics: list[str] = Field(default_factory=list, description="List of guardrail metrics to monitor")
    notes: list[str] = Field(default_factory=list, description="Important design considerations")


class ExperimentDesignResponse(BaseModel):
    """Response model for experiment design endpoint."""

    design_card: ExperimentDesignCard
    llm_explanation: str = Field(..., description="Natural language explanation from LLM")
