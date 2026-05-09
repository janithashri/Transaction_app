from sqlalchemy.orm import Session

from app.models.account import Account
from app.models.user import User
from app.schemas.account import AccountCreate


def create_account(db: Session, current_user: User, payload: AccountCreate):
    account = Account(
        user_id=current_user.id,
        account_type=payload.account_type,
        balance=payload.initial_balance,
    )
    db.add(account)
    db.commit()
    db.refresh(account)
    return account


def list_accounts(db: Session, current_user: User):
    return db.query(Account).filter(Account.user_id == current_user.id).all()