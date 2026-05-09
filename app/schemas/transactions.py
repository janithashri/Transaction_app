from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class TransactionCreate(BaseModel):
    account_id: int
    amount: float = Field(gt=0)   
    type: Literal["debit", "credit"]
    category: str = Field(min_length=1, max_length=50)
    description: str | None = None


class TransactionOut(BaseModel):
    id: int
    account_id: int
    amount: float
    type: str
    category: str
    description: str | None
    is_suspicious: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TransactionListResponse(BaseModel):
    page: int
    limit: int
    total: int
    items: list[TransactionOut]