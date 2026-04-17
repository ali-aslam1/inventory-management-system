from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base

if TYPE_CHECKING:
    pass

# Re-export for Alembic: `from models import Base`
__all__ = [
    "Base",
    "Category",
    "Product",
    "Supplier",
    "ProductSupplier",
    "User",
    "StockLog",
]


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=False), server_default=func.now()
    )

    products: Mapped[List["Product"]] = relationship(
        "Product", back_populates="category", passive_deletes=True
    )


class Product(Base):
    __tablename__ = "products"
    __table_args__ = (
        CheckConstraint("price >= 0", name="ck_products_price_non_negative"),
        CheckConstraint("quantity_in_stock >= 0", name="ck_products_quantity_non_negative"),
        Index("idx_products_sku", "sku", unique=True),
        Index("idx_products_category_id", "category_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    sku: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    quantity_in_stock: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    low_stock_threshold: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("10")
    )
    category_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("categories.id", ondelete="RESTRICT"),
        nullable=False,
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=False), server_default=func.now()
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=False), server_default=func.now(), onupdate=func.now()
    )

    category: Mapped["Category"] = relationship("Category", back_populates="products")
    stock_logs: Mapped[List["StockLog"]] = relationship(
        "StockLog", back_populates="product", passive_deletes=True
    )
    product_suppliers: Mapped[List["ProductSupplier"]] = relationship(
        "ProductSupplier",
        back_populates="product",
        passive_deletes=True,
    )

    @property
    def suppliers(self) -> List["ProductSupplier"]:
        """Alias for :attr:`product_suppliers` (Pydantic ``ProductOut.suppliers``)."""
        return self.product_suppliers


class Supplier(Base):
    __tablename__ = "suppliers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    contact_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String(150), nullable=True, unique=True)
    phone: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=False), server_default=func.now()
    )

    product_suppliers: Mapped[List["ProductSupplier"]] = relationship(
        "ProductSupplier",
        back_populates="supplier",
        passive_deletes=True,
    )


class ProductSupplier(Base):
    __tablename__ = "product_suppliers"
    __table_args__ = (
        CheckConstraint("unit_cost >= 0", name="ck_product_suppliers_unit_cost_non_negative"),
        Index("idx_product_suppliers_supplier", "supplier_id"),
    )

    product_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("products.id", ondelete="CASCADE"),
        primary_key=True,
    )
    supplier_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("suppliers.id", ondelete="CASCADE"),
        primary_key=True,
    )
    unit_cost: Mapped[Optional[float]] = mapped_column(Numeric(10, 2), nullable=True)
    lead_time_days: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    is_preferred: Mapped[Optional[bool]] = mapped_column(Boolean, server_default=text("false"))

    product: Mapped["Product"] = relationship("Product", back_populates="product_suppliers")
    supplier: Mapped["Supplier"] = relationship("Supplier", back_populates="product_suppliers")


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('admin', 'staff')", name="ck_users_role_allowed"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)
    email: Mapped[str] = mapped_column(String(150), nullable=False, unique=True)
    hashed_password: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False, server_default=text("'staff'"))
    is_active: Mapped[Optional[bool]] = mapped_column(Boolean, server_default=text("true"))
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=False), server_default=func.now()
    )

    stock_logs: Mapped[List["StockLog"]] = relationship(
        "StockLog",
        back_populates="created_by_user",
        passive_deletes=True,
    )


class StockLog(Base):
    __tablename__ = "stock_logs"
    __table_args__ = (
        CheckConstraint(
            "change_type IN ('restock','sale','adjustment','return')",
            name="ck_stock_logs_change_type_allowed",
        ),
        Index("idx_stock_logs_product_id", "product_id"),
        Index("idx_stock_logs_created_at", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    product_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False,
    )
    change_type: Mapped[str] = mapped_column(String(20), nullable=False)
    quantity_change: Mapped[int] = mapped_column(Integer, nullable=False)
    quantity_after: Mapped[int] = mapped_column(Integer, nullable=False)
    note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_by: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=False), server_default=func.now()
    )

    product: Mapped["Product"] = relationship("Product", back_populates="stock_logs")
    created_by_user: Mapped[Optional["User"]] = relationship(
        "User",
        back_populates="stock_logs",
        foreign_keys=[created_by],
    )
