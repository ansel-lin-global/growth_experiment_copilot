"""API endpoint for experiment design."""

from fastapi import APIRouter, HTTPException

from app.models.experiment_design import ExperimentDesignRequest, ExperimentDesignResponse
from app.services.agent_experiment_design import ExperimentDesignAgent
from app.services.analysis import plan_sample_size

router = APIRouter()


@router.post("/experiment-design", response_model=ExperimentDesignResponse)
async def design_experiment(request: ExperimentDesignRequest):
    """
    Design an experiment from a natural language description.

    Uses LLM to extract experiment parameters and calculates sample size if baseline and MDE are provided.
    """
    try:
        agent = ExperimentDesignAgent()

        sample_size, estimated_duration = plan_sample_size(
            baseline_rate=request.baseline_rate,
            minimum_detectable_effect=request.minimum_detectable_effect,
            alpha=request.alpha,
            power=request.power,
            expected_daily_traffic=request.expected_daily_traffic,
        )

        # Use agent to design experiment
        result = agent.design_experiment(
            description=request.description,
            baseline_rate=request.baseline_rate,
            minimum_detectable_effect=request.minimum_detectable_effect,
            alpha=request.alpha,
            power=request.power,
            expected_daily_traffic=request.expected_daily_traffic,
            sample_size=sample_size,
            estimated_duration=estimated_duration,
        )

        return ExperimentDesignResponse(design_card=result["design_card"], llm_explanation=result["llm_explanation"])

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error designing experiment: {str(e)}") from e
