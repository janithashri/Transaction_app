from datetime import datetime
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.models.account import Account
from app.models.transaction import Transaction
from app.models.user import User


def get_dashboard(db: Session, current_user: User):
    total_balance = db.query(func.coalesce(func.sum(Account.balance), 0)).filter(
        Account.user_id == current_user.id
    ).scalar() or 0

    now = datetime.utcnow()
    month_start = datetime(now.year, now.month, 1)

    monthly_spend = db.query(func.coalesce(func.sum(Transaction.amount), 0)).join(Account).filter(
        Account.user_id == current_user.id,
        Transaction.type == "debit",
        Transaction.created_at >= month_start
    ).scalar() or 0

    suspicious_count = db.query(Transaction).join(Account).filter(
        Account.user_id == current_user.id,
        Transaction.is_suspicious == True
    ).count()

    rows = db.query(Transaction.category, func.sum(Transaction.amount)).join(Account).filter(
        Account.user_id == current_user.id
    ).group_by(Transaction.category).all()
    category_breakdown = {cat: float(amount) for cat, amount in rows}

    return {
        "total_balance": float(total_balance),
        "monthly_spend": float(monthly_spend),
        "suspicious_count": suspicious_count,
        "category_breakdown": category_breakdown
    }