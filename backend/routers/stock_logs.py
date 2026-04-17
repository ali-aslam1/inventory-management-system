from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import Product, StockLog, User
from schemas import StockLogCreate, StockLogOut

router = APIRouter(prefix="/stock-logs", tags=["stock_logs"])


@router.get("/", response_model=list[StockLogOut])
def list_stock_logs(
    db: Session = Depends(get_db),
    product_id: Optional[int] = Query(None),
    limit: int = Query(50, ge=1, le=500),
):
    stmt = select(StockLog).order_by(StockLog.created_at.desc()).limit(limit)
    if product_id is not None:
        stmt = stmt.where(StockLog.product_id == product_id)
    return list(db.scalars(stmt).all())


@router.post("/", response_model=StockLogOut, status_code=status.HTTP_201_CREATED)
def create_stock_log(
    body: StockLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = db.get(Product, body.product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    new_qty = product.quantity_in_stock + body.quantity_change
    if new_qty < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Insufficient stock: quantity cannot go below zero",
        )

    product.quantity_in_stock = new_qty
    product.updated_at = datetime.now()

    log = StockLog(
        product_id=body.product_id,
        change_type=body.change_type,
        quantity_change=body.quantity_change,
        quantity_after=new_qty,
        note=body.note,
        created_by=current_user.id,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log
