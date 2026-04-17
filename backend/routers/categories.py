from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from auth import get_admin_user
from database import get_db
from models import Category, Product, User
from schemas import CategoryCreate, CategoryListItem, CategoryOut, CategoryUpdate

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("/", response_model=list[CategoryListItem])
def list_categories(db: Session = Depends(get_db)):
    stmt = (
        select(Category, func.count(Product.id).label("product_count"))
        .outerjoin(Product, Product.category_id == Category.id)
        .group_by(Category.id)
    )
    rows = db.execute(stmt).all()
    return [
        CategoryListItem(
            id=cat.id,
            name=cat.name,
            description=cat.description,
            created_at=cat.created_at,
            product_count=int(pc),
        )
        for cat, pc in rows
    ]


@router.post("/", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    body: CategoryCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    if db.scalars(select(Category).where(Category.name == body.name)).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A category with this name already exists",
        )
    cat = Category(name=body.name, description=body.description)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    body: CategoryUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    cat = db.get(Category, category_id)
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    data = body.model_dump(exclude_unset=True)
    if not data:
        return cat
    if "name" in data and data["name"] != cat.name:
        if db.scalars(select(Category).where(Category.name == data["name"])).first():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A category with this name already exists",
            )
        cat.name = data["name"]
    if "description" in data:
        cat.description = data["description"]
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    cat = db.get(Category, category_id)
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    n = db.scalar(
        select(func.count()).select_from(Product).where(Product.category_id == category_id)
    )
    if n and n > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete category: one or more products are assigned to it",
        )
    db.delete(cat)
    db.commit()
    return None
