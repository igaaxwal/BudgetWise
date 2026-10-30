
from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class TransactionCreate(BaseModel):
    description: str = Field(min_length=1, max_length=200)
    amount_cents: int = Field(gt=0, strict=True)
    category: str = Field(min_length=1, max_length=100)
    transaction_type: Literal["income", "expense"]
    transaction_date: date = Field(default_factory=date.today)


class TransactionResponse(TransactionCreate):
    id: int

    model_config = ConfigDict(from_attributes=True)
