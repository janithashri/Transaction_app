from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.schemas.transaction import TransactionCreate, TransactionOut, TransactionListResponse
from app.services.transaction_service import create_transaction, list_transactions

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.post("", response_model=TransactionOut, status_code=201)
def create_transaction_route(
    payload: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_transaction(db, current_user, payload)


@router.get("", response_model=TransactionListResponse)
def list_transactions_route(
    category: str | None = None,
    min_amount: float | None = None,
    max_amount: float | None = None,
    tx_type: str | None = Query(default=None, alias="type"),
    suspicious: bool | None = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_transactions(
        db, current_user, category, min_amount, max_amount, tx_type, suspicious, page, limit
    )