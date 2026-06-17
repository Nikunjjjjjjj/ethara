from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.exceptions import conflict, not_found
from app.models import Customer, Order, OrderItem, Product
from app.schemas.order import OrderCreate


def create_order(db: Session, order_data: OrderCreate) -> Order:
    customer = db.get(Customer, order_data.customer_id)
    if not customer:
        raise not_found("Customer")

    product_ids = [item.product_id for item in order_data.items]
    if len(product_ids) != len(set(product_ids)):
        raise conflict("Duplicate products in the same order are not allowed")

    products = (
        db.execute(select(Product).where(Product.id.in_(product_ids)).with_for_update())
        .scalars()
        .all()
    )
    product_map = {product.id: product for product in products}

    if len(product_map) != len(product_ids):
        raise not_found("Product")

    line_items: list[tuple[Product, int, Decimal, Decimal]] = []
    total_amount = Decimal("0.00")

    for item in order_data.items:
        product = product_map[item.product_id]
        if product.quantity < item.quantity:
            raise conflict(f"Insufficient stock for product '{product.name}'")
        line_total = product.price * item.quantity
        total_amount += line_total
        line_items.append((product, item.quantity, product.price, line_total))

    order = Order(customer_id=order_data.customer_id, total_amount=total_amount, status="active")
    db.add(order)
    db.flush()

    for product, quantity, unit_price, line_total in line_items:
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=product.id,
                quantity=quantity,
                unit_price=unit_price,
                line_total=line_total,
            )
        )
        product.quantity -= quantity

    db.commit()
    db.refresh(order)
    return order


def cancel_order(db: Session, order_id: int) -> Order:
    order = (
        db.execute(
            select(Order).where(Order.id == order_id).options(selectinload(Order.items))
        )
        .scalar_one_or_none()
    )
    if not order:
        raise not_found("Order")
    if order.status == "cancelled":
        raise conflict("Order is already cancelled")

    product_ids = [item.product_id for item in order.items]
    products = (
        db.execute(select(Product).where(Product.id.in_(product_ids)).with_for_update())
        .scalars()
        .all()
    )
    product_map = {product.id: product for product in products}

    for item in order.items:
        product = product_map[item.product_id]
        product.quantity += item.quantity

    order.status = "cancelled"
    db.commit()
    db.refresh(order)
    return order
