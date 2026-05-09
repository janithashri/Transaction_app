from datetime import datetime, timedelta

from fastapi import HTTPException
from sqlalchemy import and_
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.account import Account
from app.models.transaction import Transaction
from app.models.user import User
from app.schemas.transaction import TransactionCreate


def _detect_suspicious(db: Session, account_id: int, amount: float, description: str | None) -> bool:
    if amount >= settings.large_tx_threshold:
        return True

    window_start = datetime.utcnow() - timedelta(minutes=settings.rapid_window_minutes)
    recent_count = db.query(Transaction).filter(
        and_(Transaction.account_id == account_id, Transaction.created_at >= window_start)
    ).count()
    if recent_count >= settings.rapid_repeat_count:
        return True

    desc = (description or "").strip().lower()
    if not desc or "unknown" in desc:
        return True

    return False


def create_transaction(db: Session, current_user: User, payload: TransactionCreate):
    account = (
        db.query(Account)
        .filter(Account.id == payload.account_id, Account.user_id == current_user.id)
        .first()
    )
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    if payload.type == "debit" and float(account.balance) < payload.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")

    suspicious = _detect_suspicious(db, payload.account_id, payload.amount, payload.description)
    tx = Transaction(
        account_id=payload.account_id,
        amount=payload.amount,
        type=payload.type,
        category=payload.category,
        description=payload.description,
        is_suspicious=suspicious,
    )
    db.add(tx)

    if payload.type == "debit":
        account.balance = float(account.balance) - payload.amount
    else:
        account.balance = float(account.balance) + payload.amount

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(status_code=400, detail="Transaction failed")
    db.refresh(tx)
    return tx


def list_transactions(
    db: Session,
    current_user: User,
    category: str | None,
    min_amount: float | None,
    max_amount: float | None,
    tx_type: str | None,
    suspicious: bool | None,
    page: int,
    limit: int,
):
    query = db.query(Transaction).join(Account).filter(Account.user_id == current_user.id)

    if category:
        query = query.filter(Transaction.category == category)
    if min_amount is not None:
        query = query.filter(Transaction.amount >= min_amount)
    if max_amount is not None:
        query = query.filter(Transaction.amount <= max_amount)
    if tx_type:
        query = query.filter(Transaction.type == tx_type)
    if suspicious is not None:
        query = query.filter(Transaction.is_suspicious == suspicious)

    total = query.count()
    items = query.order_by(Transaction.created_at.desc()).offset((page - 1) * limit).limit(limit).all()
    return {"page": page, "limit": limit, "total": total, "items": items}