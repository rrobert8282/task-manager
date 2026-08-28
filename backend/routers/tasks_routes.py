from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

import auth
import models
from database import get_db
from routers.deps import get_state, notify_task_change, reset_stale_repeats, user_can_modify_task

router = APIRouter(prefix="/tasks", tags=["tasks"])


class TaskCreate(BaseModel):
    title: str
    description: str = ""
    task_type: models.TaskType = models.TaskType.daily
    repeats: bool = False
    due_date: Optional[date] = None
    is_private: bool = False
    is_shared: bool = False
    client_id: Optional[str] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    done: Optional[bool] = None
    repeats: Optional[bool] = None
    due_date: Optional[date] = None
    is_private: Optional[bool] = None
    is_shared: Optional[bool] = None


@router.get("")
def get_tasks(
    task_type: Optional[str] = None,
    is_shared: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    query = db.query(models.Task).filter(models.Task.user_id == current_user.id)
    if task_type:
        query = query.filter(models.Task.task_type == task_type)
    if is_shared is not None:
        query = query.filter(models.Task.is_shared == is_shared)
    tasks = query.all()
    return reset_stale_repeats(tasks, db)


@router.post("", status_code=201)
async def create_task(
    task: TaskCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # If this client-created task was already synchronized,
    # return the existing server row instead of creating a duplicate.
    if task.client_id:
        existing = (
            db.query(models.Task)
            .filter(
                models.Task.user_id == current_user.id,
                models.Task.client_id == task.client_id,
            )
            .first()
        )
        if existing:
            return existing

    new_task = models.Task(
        **task.dict(),
        user_id=current_user.id,
    )
    db.add(new_task)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        # Handles two identical requests reaching the server at nearly the same time.
        if task.client_id:
            existing = (
                db.query(models.Task)
                .filter(
                    models.Task.user_id == current_user.id,
                    models.Task.client_id == task.client_id,
                )
                .first()
            )
            if existing:
                return existing
        raise

    db.refresh(new_task)
    await notify_task_change(current_user.id, db)
    return new_task


@router.patch("/{task_id}")
async def update_task(
    task_id: int,
    task: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    if not user_can_modify_task(db_task, current_user, db):
        raise HTTPException(status_code=403, detail="Not authorized to modify this task")
    for key, value in task.dict(exclude_unset=True).items():
        setattr(db_task, key, value)
    db.commit()
    db.refresh(db_task)
    await notify_task_change(current_user.id, db)
    return db_task


@router.patch("/{task_id}/complete")
async def complete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    if not user_can_modify_task(db_task, current_user, db):
        raise HTTPException(status_code=403, detail="Not authorized to modify this task")
    db_task.done = True
    db_task.last_completed = date.today()
    state = get_state(current_user.id, db)
    state.coins += 10
    db.commit()
    db.refresh(db_task)
    await notify_task_change(current_user.id, db)
    return {"task": {"id": db_task.id, "done": db_task.done}, "coins_earned": 10, "total_coins": state.coins}


@router.delete("/{task_id}", status_code=204)
async def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    if not user_can_modify_task(db_task, current_user, db):
        raise HTTPException(status_code=403, detail="Not authorized to modify this task")
    owner_id = db_task.user_id
    db.delete(db_task)
    db.commit()
    await notify_task_change(owner_id, db)
