"""API endpoint for causal analysis (DiD and uplift)."""

from fastapi import APIRouter, HTTPException

from app.models.analysis_inputs import CausalAnalysisRequest
from app.models.analysis_outputs import CausalDiDResponse, CausalUpliftResponse
from app.services.agent_report_writer import ReportWriterAgent
from app.services.analysis import analyze_did
from app.services.causal_analyzer import calculate_uplift_model

router = APIRouter()


@router.post("/analyze-causal", response_model=CausalDiDResponse | CausalUpliftResponse)
async def analyze_causal(request: CausalAnalysisRequest):
    """
    Perform causal analysis using Difference-in-Differences or uplift modeling.
    """
    try:
        if request.mode == "did":
            if request.did_data is None:
                raise HTTPException(status_code=400, detail="did_data is required for DiD mode")

            did_result = analyze_did(request.did_data.data, request.did_data.metric_type)
            llm_report = ReportWriterAgent().write_did_report(did_result.model_dump())

            return CausalDiDResponse(numeric_results=did_result, llm_report_markdown=llm_report)

        elif request.mode == "uplift":
            if request.uplift_data is None:
                raise HTTPException(status_code=400, detail="uplift_data is required for uplift mode")

            # Convert to list of dicts
            data_list = [point.model_dump() for point in request.uplift_data.data]

            # Calculate uplift model
            uplift_results = calculate_uplift_model(data_list)

            # Generate report
            report_writer = ReportWriterAgent()
            llm_report = report_writer.write_uplift_report(uplift_results)

            return CausalUpliftResponse(numeric_results=uplift_results, llm_report_markdown=llm_report)

        else:
            raise HTTPException(status_code=400, detail=f"Unknown mode: {request.mode}")

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error in causal analysis: {str(e)}") from e
