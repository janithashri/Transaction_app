from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class AccountCreate(BaseModel):
    account_type: Literal["bank", "investment", "wallet"]
    initial_balance: float = Field(ge=0, default=0)


class AccountOut(BaseModel):
    id: int
    account_type: str
    balance: float
    created_at: datetime

    model_config = {"from_attributes": True}
from datetime import datetime
from pydantic import BaseModel, Field
from typing import Literal


class AccountCreate(BaseModel):
    account_type: Literal["bank", "investment", "wallet"]
    initial_balance: float = Field(ge=0, default=0)


class AccountOut(BaseModel):
    id: int
    account_type: str
    balance: float
    created_at: datetime

    model_config = {"from_attributes": True}