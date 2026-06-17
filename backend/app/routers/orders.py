from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.exceptions import not_found
from app.models import Customer, Order
from app.models.order import OrderItem
from app.schemas.order import OrderCreate, OrderItemResponse, OrderListItem, OrderResponse
from app.services.order_service import cancel_order, create_order

router = APIRouter(prefix="/orders", tags=["orders"])


def _load_order(db: Session, order_id: int) -> Order | None:
    return db.execute(
        select(Order)
        .where(Order.id == order_id)
        .options(
            selectinload(Order.items).selectinload(OrderItem.product),
            selectinload(Order.customer),
        )
    ).scalar_one_or_none()


def _to_order_response(order: Order) -> OrderResponse:
    return OrderResponse(
        id=order.id,
        customer_id=order.customer_id,
        customer_name=order.customer.full_name,
        total_amount=order.total_amount,
        status=order.status,
        created_at=order.created_at,
        items=[
            OrderItemResponse(
                id=item.id,
                product_id=item.product_id,
                product_name=item.product.name,
                quantity=item.quantity,
                unit_price=item.unit_price,
                line_total=item.line_total,
            )
            for item in order.items
        ],
    )


@router.post("", response_model=OrderResponse, status_code=201)
def create_order_endpoint(order_in: OrderCreate, db: Session = Depends(get_db)):
    order = create_order(db, order_in)
    loaded = _load_order(db, order.id)
    return _to_order_response(loaded)


@router.get("", response_model=list[OrderListItem])
def list_orders(db: Session = Depends(get_db)):
    rows = db.execute(
        select(
            Order.id,
            Order.customer_id,
            Customer.full_name,
            Order.total_amount,
            Order.status,
            Order.created_at,
            func.count(OrderItem.id).label("item_count"),
        )
        .join(Customer, Customer.id == Order.customer_id)
        .outerjoin(OrderItem, OrderItem.order_id == Order.id)
        .group_by(Order.id, Customer.full_name)
        .order_by(Order.id.desc())
    ).all()

    return [
        OrderListItem(
            id=row.id,
            customer_id=row.customer_id,
            customer_name=row.full_name,
            total_amount=row.total_amount,
            status=row.status,
            item_count=row.item_count,
            created_at=row.created_at,
        )
        for row in rows
    ]


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(order_id: int, db: Session = Depends(get_db)):
    order = _load_order(db, order_id)
    if not order:
        raise not_found("Order")
    return _to_order_response(order)


@router.delete("/{order_id}", response_model=OrderResponse)
def delete_order(order_id: int, db: Session = Depends(get_db)):
    order = cancel_order(db, order_id)
    loaded = _load_order(db, order.id)
    return _to_order_response(loaded)
