import secrets

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

import auth
import models
from database import get_db
from routers.deps import get_buddy, reset_stale_repeats

router = APIRouter(prefix="/buddy", tags=["buddy"])


@router.post("/invite")
def create_invite(
    current_user=Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    if get_buddy(current_user.id, db):
        raise HTTPException(400, "You already have a buddy")
    # Invalidate any previous unused invite from this user
    db.query(models.BuddyInvite).filter(
        models.BuddyInvite.sender_id == current_user.id,
        models.BuddyInvite.used == False
    ).delete()
    invite = models.BuddyInvite(
        code=secrets.token_urlsafe(8),
        sender_id=current_user.id
    )
    db.add(invite)
    db.commit()
    db.refresh(invite)
    return {"code": invite.code}


class AcceptSchema(BaseModel):
    code: str


@router.post("/accept")
def accept_invite(
    body: AcceptSchema,
    current_user=Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    if get_buddy(current_user.id, db):
        raise HTTPException(400, "You already have a buddy")
    invite = db.query(models.BuddyInvite).filter(
        models.BuddyInvite.code == body.code,
        models.BuddyInvite.used == False
    ).first()
    if not invite:
        raise HTTPException(404, "Invalid or expired invite code")
    if invite.sender_id == current_user.id:
        raise HTTPException(400, "You cannot accept your own invite")
    if get_buddy(invite.sender_id, db):
        raise HTTPException(400, "That user already has a buddy")

    link = models.BuddyLink(user_a_id=invite.sender_id, user_b_id=current_user.id)
    invite.used = True
    db.add(link)
    db.commit()

    sender = db.query(models.User).filter(models.User.id == invite.sender_id).first()
    return {"message": "Buddy linked!", "buddy": sender.username}


@router.get("")
def get_my_buddy(
    current_user=Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    buddy = get_buddy(current_user.id, db)
    if not buddy:
        return {"buddy": None}
    return {"buddy": {"id": buddy.id, "username": buddy.username}}


@router.delete("")
def unlink_buddy(
    current_user=Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    link = db.query(models.BuddyLink).filter(
        (models.BuddyLink.user_a_id == current_user.id) |
        (models.BuddyLink.user_b_id == current_user.id)
    ).first()
    if not link:
        raise HTTPException(404, "No buddy to unlink")
    db.delete(link)
    db.commit()
    return {"message": "Buddy unlinked"}


@router.get("/tasks")
def get_buddy_tasks(
    current_user=Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    buddy = get_buddy(current_user.id, db)
    if not buddy:
        raise HTTPException(404, "No buddy linked")
    tasks = db.query(models.Task).filter(
        models.Task.user_id == buddy.id,
        models.Task.is_private == False,
        models.Task.is_shared == False
    ).all()
    return reset_stale_repeats(tasks, db)


@router.get("/shared")
def get_buddy_shared_tasks(
    current_user=Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    buddy = get_buddy(current_user.id, db)
    if not buddy:
        return []
    tasks = db.query(models.Task).filter(
        models.Task.user_id == buddy.id,
        models.Task.is_shared == True
    ).all()
    return reset_stale_repeats(tasks, db)
