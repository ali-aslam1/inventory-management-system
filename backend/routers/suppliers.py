from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from auth import get_admin_user
from database import get_db
from models import Supplier, User
from schemas import SupplierCreate, SupplierOut, SupplierUpdate

router = APIRouter(prefix="/suppliers", tags=["suppliers"])


@router.get("/", response_model=list[SupplierOut])
def list_suppliers(db: Session = Depends(get_db)):
    return list(db.scalars(select(Supplier).order_by(Supplier.name)).all())


@router.post("/", response_model=SupplierOut, status_code=status.HTTP_201_CREATED)
def create_supplier(
    body: SupplierCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    if body.email and db.scalars(select(Supplier).where(Supplier.email == body.email)).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A supplier with this email already exists",
        )
    sup = Supplier(
        name=body.name,
        contact_name=body.contact_name,
        email=body.email,
        phone=body.phone,
    )
    db.add(sup)
    db.commit()
    db.refresh(sup)
    return sup


@router.put("/{supplier_id}", response_model=SupplierOut)
def update_supplier(
    supplier_id: int,
    body: SupplierUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    sup = db.get(Supplier, supplier_id)
    if not sup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found")
    data = body.model_dump(exclude_unset=True)
    if not data:
        return sup
    if "email" in data and data["email"] is not None and data["email"] != sup.email:
        if db.scalars(select(Supplier).where(Supplier.email == data["email"])).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A supplier with this email already exists",
            )
    for key, val in data.items():
        setattr(sup, key, val)
    db.commit()
    db.refresh(sup)
    return sup


@router.delete("/{supplier_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    sup = db.get(Supplier, supplier_id)
    if not sup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found")
    db.delete(sup)
    db.commit()
    return None
