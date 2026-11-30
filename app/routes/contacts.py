from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.dependencies import get_db, get_current_user
from app.models.contact import Contact
from app.models.user import User
from app.schemas.contact import ContactCreate, ContactResponse

router = APIRouter(prefix="/contacts", tags=["Contacts"])


# ADD CONTACT
@router.post("/", response_model=ContactResponse)
def add_contact(
    contact: ContactCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    email = str(contact.contact_email).lower().strip()

    if email == current_user.email.lower():
        raise HTTPException(
            status_code=400,
            detail="You cannot add yourself as a contact"
        )

    receiver = db.query(User).filter(
        User.email == email
    ).first()

    if not receiver:
        raise HTTPException(
            status_code=404,
            detail="PayFlow user not found"
        )

    existing = db.query(Contact).filter(
        Contact.user_id == current_user.id,
        Contact.contact_email == email
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Contact already exists"
        )

    new_contact = Contact(
        user_id=current_user.id,
        contact_name=contact.contact_name.strip(),
        contact_email=email
    )

    db.add(new_contact)
    db.commit()
    db.refresh(new_contact)

    return new_contact


# GET ALL CONTACTS
@router.get("/", response_model=list[ContactResponse])
def get_contacts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    contacts = db.query(Contact).filter(
        Contact.user_id == current_user.id
    ).order_by(Contact.contact_name.asc()).all()

    return contacts


# DELETE CONTACT
@router.delete("/{contact_id}")
def delete_contact(
    contact_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    contact = db.query(Contact).filter(
        Contact.id == contact_id,
        Contact.user_id == current_user.id
    ).first()

    if not contact:
        raise HTTPException(
            status_code=404,
            detail="Contact not found"
        )

    db.delete(contact)
    db.commit()

    return {
        "message": "Contact deleted successfully"
    }