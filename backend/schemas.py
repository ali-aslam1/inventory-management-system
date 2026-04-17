from datetime import datetime
from decimal import Decimal
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --- Auth & users ---
class UserCreate(BaseModel):
    username: str = Field(max_length=50)
    email: EmailStr
    password: str = Field(min_length=1)


class UserOut(BaseModel):
    id: int
    username: str
    email: EmailStr
    role: Literal["admin", "staff"]
    is_active: bool
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    username: str


# --- Categories ---
class CategoryCreate(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = None


class CategoryOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class CategoryListItem(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    created_at: Optional[datetime] = None
    product_count: int

    model_config = ConfigDict(from_attributes=True)


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = None


# --- Suppliers ---
class SupplierCreate(BaseModel):
    name: str = Field(max_length=150)
    contact_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, max_length=30)


class SupplierOut(BaseModel):
    id: int
    name: str
    contact_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class SupplierUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    contact_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, max_length=30)


# --- Product–supplier link ---
class ProductSupplierCreate(BaseModel):
    supplier_id: int
    unit_cost: Optional[Decimal] = Field(default=None, ge=0)
    lead_time_days: Optional[int] = None
    is_preferred: bool = False


class ProductSupplierOut(BaseModel):
    supplier_id: int
    supplier: SupplierOut
    unit_cost: Optional[Decimal] = None
    lead_time_days: Optional[int] = None
    is_preferred: bool = False

    model_config = ConfigDict(from_attributes=True)


# --- Products ---
class ProductCreate(BaseModel):
    name: str = Field(max_length=200)
    sku: str = Field(max_length=50)
    description: Optional[str] = None
    price: Decimal = Field(ge=0)
    quantity_in_stock: int = Field(ge=0, default=0)
    low_stock_threshold: int = Field(default=10)
    category_id: int


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    sku: Optional[str] = Field(default=None, max_length=50)
    description: Optional[str] = None
    price: Optional[Decimal] = Field(default=None, ge=0)
    quantity_in_stock: Optional[int] = Field(default=None, ge=0)
    low_stock_threshold: Optional[int] = None
    category_id: Optional[int] = None


class ProductOut(BaseModel):
    id: int
    name: str
    sku: str
    description: Optional[str] = None
    price: Decimal
    quantity_in_stock: int
    low_stock_threshold: int
    category_id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    category: CategoryOut
    suppliers: list[ProductSupplierOut]

    model_config = ConfigDict(from_attributes=True)


# --- Stock logs ---
class StockLogCreate(BaseModel):
    product_id: int
    change_type: Literal["restock", "sale", "adjustment", "return"]
    quantity_change: int
    note: Optional[str] = None


class StockLogOut(BaseModel):
    id: int
    product_id: int
    change_type: str
    quantity_change: int
    quantity_after: int
    note: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
