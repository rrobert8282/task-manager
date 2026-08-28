from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

import auth
import models
from database import get_db
from routers.deps import get_buddy

router = APIRouter(prefix="/tasks/{task_id}/comments", tags=["comments"])


class CommentSchema(BaseModel):
    emoji: str | None = None
    text: str | None = None


@router.post("")
def add_comment(
    task_id: int,
    body: CommentSchema,
    current_user=Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(404, "Task not found")
    buddy = get_buddy(current_user.id, db)
    # Can only comment on your buddy's public tasks
    if not buddy or task.user_id != buddy.id or task.is_private:
        raise HTTPException(403, "Cannot comment on this task")
    comment = models.TaskComment(
        task_id=task_id,
        author_id=current_user.id,
        emoji=body.emoji,
        text=body.text
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment


@router.get("")
def get_comments(
    task_id: int,
    current_user=Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(404, "Task not found")
    buddy = get_buddy(current_user.id, db)
    buddy_id = buddy.id if buddy else None
    # Must be your own task or your buddy's public task
    if task.user_id != current_user.id and (not buddy or task.user_id != buddy_id or task.is_private):
        raise HTTPException(403, "Cannot view comments on this task")
    return db.query(models.TaskComment).filter(
        models.TaskComment.task_id == task_id
    ).all()
