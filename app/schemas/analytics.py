from pydantic import BaseModel


class DashboardResponse(BaseModel):
    total_balance: float
    monthly_spend: float
    suspicious_count: int
    category_breakdown: dict[str, float]