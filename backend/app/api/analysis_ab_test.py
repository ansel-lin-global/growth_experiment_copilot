"""API endpoint for A/B test analysis."""

from fastapi import APIRouter, HTTPException

from app.models.analysis_inputs import ABTestAnalysisRequest
from app.models.analysis_outputs import ABTestAnalysisResponse
from app.services.agent_report_writer import ReportWriterAgent
from app.services.analysis import analyze_ab_test as run_ab_test

router = APIRouter()


@router.post("/analyze-ab-test", response_model=ABTestAnalysisResponse)
async def analyze_ab_test(request: ABTestAnalysisRequest):
    """
    Analyze an A/B or A/B/n test from aggregated variant data.

    Computes metrics (CTR, CVR, RPU, AOV), runs statistical tests and an SRM check,
    then generates a human-friendly report using the LLM.

    Sign convention: diff = treatment - control (positive = treatment better).
    """
    try:
        result = run_ab_test(request.variants, request.overall_metric_type, request.expected_allocation)

        variants = [v.model_dump() for v in result.variants]
        comparisons = [c.model_dump() for c in result.comparisons]
        llm_report = ReportWriterAgent().write_ab_test_report(
            variant_results=variants,
            comparisons=comparisons,
            warnings=result.warnings,
            trade_off_notes=result.trade_off_notes,
            primary_metric=request.overall_metric_type,
        )

        return ABTestAnalysisResponse(
            structured_results={
                "variants": variants,
                "comparisons": comparisons,
                "primary_metric": request.overall_metric_type,
                "has_srm": result.has_srm,
                "srm_p_value": result.srm_p_value,
            },
            llm_report_markdown=llm_report,
            warnings=result.warnings,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error analyzing A/B test: {str(e)}") from e
