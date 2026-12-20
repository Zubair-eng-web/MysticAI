from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.database.session import get_db
from app.models.user import User
from app.services.cleanup import cleanup_old_data

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/cleanup")
def run_cleanup(db: Session = Depends(get_db), _: User = Depends(require_admin)) -> dict:
    return {"removed": cleanup_old_data(db)}