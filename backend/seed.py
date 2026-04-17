"""One-time seed when the users table is empty."""

from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from auth import hash_password
from models import Category, Product, ProductSupplier, StockLog, Supplier, User


def seed_db(db: Session) -> None:
    n = db.scalar(select(func.count()).select_from(User))
    if n and n > 0:
        return

    cat_electronics = Category(name="Electronics", description=None)
    cat_furniture = Category(name="Furniture", description=None)
    cat_stationery = Category(name="Stationery", description=None)
    db.add_all([cat_electronics, cat_furniture, cat_stationery])
    db.flush()

    sup_tech = Supplier(
        name="TechSource Ltd",
        contact_name="Ali Hassan",
        email="ali@techsource.com",
        phone=None,
    )
    sup_office = Supplier(
        name="OfficePlus",
        contact_name="Sara Khan",
        email="sara@officeplus.com",
        phone=None,
    )
    sup_furn = Supplier(
        name="FurnishCo",
        contact_name="Umar Farooq",
        email="umar@furnishco.com",
        phone=None,
    )
    db.add_all([sup_tech, sup_office, sup_furn])
    db.flush()

    admin = User(
        username="admin",
        email="admin@inventory.com",
        hashed_password=hash_password("admin123"),
        role="admin",
        is_active=True,
    )
    db.add(admin)
    db.flush()

    p_laptop = Product(
        name="Laptop Pro 15",
        sku="LAP-001",
        description=None,
        price=Decimal("120000.00"),
        quantity_in_stock=25,
        low_stock_threshold=10,
        category_id=cat_electronics.id,
    )
    p_chair = Product(
        name="Office Chair",
        sku="CHR-001",
        description=None,
        price=Decimal("15000.00"),
        quantity_in_stock=8,
        low_stock_threshold=10,
        category_id=cat_furniture.id,
    )
    p_mouse = Product(
        name="Wireless Mouse",
        sku="MOU-001",
        description=None,
        price=Decimal("3500.00"),
        quantity_in_stock=50,
        low_stock_threshold=10,
        category_id=cat_electronics.id,
    )
    p_paper = Product(
        name="A4 Paper Ream",
        sku="PAP-001",
        description=None,
        price=Decimal("800.00"),
        quantity_in_stock=3,
        low_stock_threshold=10,
        category_id=cat_stationery.id,
    )
    db.add_all([p_laptop, p_chair, p_mouse, p_paper])
    db.flush()

    db.add_all(
        [
            ProductSupplier(
                product_id=p_laptop.id,
                supplier_id=sup_tech.id,
                unit_cost=Decimal("115000.00"),
                lead_time_days=7,
                is_preferred=True,
            ),
            ProductSupplier(
                product_id=p_laptop.id,
                supplier_id=sup_office.id,
                unit_cost=Decimal("118000.00"),
                lead_time_days=14,
                is_preferred=False,
            ),
            ProductSupplier(
                product_id=p_chair.id,
                supplier_id=sup_furn.id,
                unit_cost=Decimal("12000.00"),
                lead_time_days=10,
                is_preferred=True,
            ),
            ProductSupplier(
                product_id=p_mouse.id,
                supplier_id=sup_tech.id,
                unit_cost=Decimal("3000.00"),
                lead_time_days=5,
                is_preferred=True,
            ),
            ProductSupplier(
                product_id=p_paper.id,
                supplier_id=sup_office.id,
                unit_cost=Decimal("650.00"),
                lead_time_days=3,
                is_preferred=True,
            ),
        ]
    )

    db.add_all(
        [
            StockLog(
                product_id=p_laptop.id,
                change_type="restock",
                quantity_change=30,
                quantity_after=30,
                note="Initial inbound shipment",
                created_by=admin.id,
            ),
            StockLog(
                product_id=p_laptop.id,
                change_type="sale",
                quantity_change=-5,
                quantity_after=25,
                note="Customer order #1042",
                created_by=admin.id,
            ),
            StockLog(
                product_id=p_chair.id,
                change_type="adjustment",
                quantity_change=8,
                quantity_after=8,
                note="Year-end inventory correction",
                created_by=admin.id,
            ),
            StockLog(
                product_id=p_mouse.id,
                change_type="restock",
                quantity_change=50,
                quantity_after=50,
                note="Bulk restock from preferred supplier",
                created_by=admin.id,
            ),
            StockLog(
                product_id=p_paper.id,
                change_type="return",
                quantity_change=3,
                quantity_after=3,
                note="Returned stock from cancelled school order",
                created_by=admin.id,
            ),
        ]
    )

    db.commit()
