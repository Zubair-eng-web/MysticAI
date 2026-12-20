from datetime import date

from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.numerology import NumerologyRequest, NumerologyResponse
from app.services.numerology import build_report

router = APIRouter(prefix="/numerology", tags=["numerology"])


@router.post("/calculate", response_model=NumerologyResponse)
def calculate_numerology(body: NumerologyRequest, _: User = Depends(get_current_user)) -> dict:
    year = body.target_year or date.today().year
    return build_report(body.full_name, body.birth_date, year)