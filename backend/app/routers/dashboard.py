from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import Customer, Order, Product
from app.schemas.dashboard import DashboardStats, LowStockProduct

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardStats)
def get_dashboard(db: Session = Depends(get_db)):
    settings = get_settings()
    total_products = db.execute(select(func.count(Product.id))).scalar_one()
    total_customers = db.execute(select(func.count(Customer.id))).scalar_one()
    total_orders = db.execute(select(func.count(Order.id))).scalar_one()

    low_stock = db.execute(
        select(Product)
        .where(Product.quantity <= settings.low_stock_threshold)
        .order_by(Product.quantity, Product.name)
    ).scalars().all()

    return DashboardStats(
        total_products=total_products,
        total_customers=total_customers,
        total_orders=total_orders,
        low_stock_products=[LowStockProduct.model_validate(p) for p in low_stock],
    )
