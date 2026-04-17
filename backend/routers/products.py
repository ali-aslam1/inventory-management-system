from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from auth import get_admin_user
from database import get_db
from models import Category, Product, ProductSupplier, StockLog, Supplier, User
from schemas import ProductCreate, ProductOut, ProductSupplierCreate, ProductUpdate

router = APIRouter(prefix="/products", tags=["products"])


def _product_load_options():
    return (
        selectinload(Product.category),
        selectinload(Product.product_suppliers).selectinload(ProductSupplier.supplier),
    )


@router.get("/", response_model=list[ProductOut])
def list_products(
    db: Session = Depends(get_db),
    search: Optional[str] = Query(None, description="Filter by name or SKU (case-insensitive)"),
    category_id: Optional[int] = Query(None),
    low_stock: Optional[bool] = Query(
        None,
        description="If true, only products where quantity_in_stock < low_stock_threshold",
    ),
):
    stmt = select(Product).options(*_product_load_options())
    if search:
        term = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(Product.name.ilike(term), Product.sku.ilike(term)),
        )
    if category_id is not None:
        stmt = stmt.where(Product.category_id == category_id)
    if low_stock is True:
        stmt = stmt.where(Product.quantity_in_stock < Product.low_stock_threshold)
    stmt = stmt.order_by(Product.name)
    return list(db.scalars(stmt).all())


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.scalars(
        select(Product)
        .where(Product.id == product_id)
        .options(*_product_load_options())
    ).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return product


@router.post("/", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(
    body: ProductCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    if not db.get(Category, body.category_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category not found")
    if db.scalars(select(Product).where(Product.sku == body.sku)).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A product with this SKU already exists",
        )
    product = Product(
        name=body.name,
        sku=body.sku,
        description=body.description,
        price=body.price,
        quantity_in_stock=body.quantity_in_stock,
        low_stock_threshold=body.low_stock_threshold,
        category_id=body.category_id,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    loaded = db.scalars(
        select(Product)
        .where(Product.id == product.id)
        .options(*_product_load_options())
    ).first()
    return loaded


@router.put("/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int,
    body: ProductUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    data = body.model_dump(exclude_unset=True)
    if not data:
        loaded = db.scalars(
            select(Product)
            .where(Product.id == product_id)
            .options(*_product_load_options())
        ).first()
        return loaded
    if "category_id" in data and data["category_id"] is not None:
        if not db.get(Category, data["category_id"]):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category not found")
    if "sku" in data and data["sku"] != product.sku:
        if db.scalars(select(Product).where(Product.sku == data["sku"])).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A product with this SKU already exists",
            )
    for key, val in data.items():
        setattr(product, key, val)
    db.commit()
    loaded = db.scalars(
        select(Product)
        .where(Product.id == product_id)
        .options(*_product_load_options())
    ).first()
    return loaded


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    n = db.scalar(
        select(func.count()).select_from(StockLog).where(StockLog.product_id == product_id)
    )
    if n and n > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete product: stock movement history exists for this product",
        )
    db.delete(product)
    db.commit()
    return None


@router.post(
    "/{product_id}/suppliers",
    response_model=ProductOut,
    status_code=status.HTTP_201_CREATED,
)
def link_supplier(
    product_id: int,
    body: ProductSupplierCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    if not db.get(Supplier, body.supplier_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Supplier not found")
    existing = db.get(ProductSupplier, (product_id, body.supplier_id))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This supplier is already linked to the product",
        )
    link = ProductSupplier(
        product_id=product_id,
        supplier_id=body.supplier_id,
        unit_cost=body.unit_cost,
        lead_time_days=body.lead_time_days,
        is_preferred=body.is_preferred,
    )
    db.add(link)
    db.commit()
    loaded = db.scalars(
        select(Product)
        .where(Product.id == product_id)
        .options(*_product_load_options())
    ).first()
    return loaded


@router.delete("/{product_id}/suppliers/{supplier_id}", response_model=ProductOut)
def unlink_supplier(
    product_id: int,
    supplier_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    link = db.get(ProductSupplier, (product_id, supplier_id))
    if not link:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Supplier link not found for this product",
        )
    db.delete(link)
    db.commit()
    loaded = db.scalars(
        select(Product).where(Product.id == product_id).options(*_product_load_options())
    ).first()
    return loaded
