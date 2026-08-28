"""
Helpers shared across more than one router. Kept separate from any single
router so importing one route group never drags in unrelated ones.
"""
from datetime import date

from fastapi import WebSocket
from sqlalchemy.orm import Session

import models


def get_state(user_id: int, db: Session) -> models.AppState:
    state = db.query(models.AppState).filter(models.AppState.user_id == user_id).first()
    if not state:
        state = models.AppState(coins=100, user_id=user_id)
        db.add(state)
        db.commit()
        db.refresh(state)
    return state


def get_buddy(user_id: int, db: Session):
    """Return the User object of user_id's buddy, or None."""
    link = db.query(models.BuddyLink).filter(
        (models.BuddyLink.user_a_id == user_id) |
        (models.BuddyLink.user_b_id == user_id)
    ).first()
    if not link:
        return None
    buddy_id = link.user_b_id if link.user_a_id == user_id else link.user_a_id
    return db.query(models.User).filter(models.User.id == buddy_id).first()


def user_can_modify_task(task: models.Task, current_user: models.User, db: Session) -> bool:
    """True if current_user owns the task, or the task belongs to their
    buddy and is marked shared."""
    if task.user_id == current_user.id:
        return True
    buddy = get_buddy(current_user.id, db)
    if buddy and task.user_id == buddy.id and task.is_shared:
        return True
    return False


def reset_stale_repeats(tasks: list, db: Session) -> list:
    """For repeating tasks marked done, reset done=False once their reset
    window has passed: daily tasks reset the day after completion, weekly
    tasks reset 7+ days after completion. Commits any changes made."""
    today = date.today()
    changed = False
    for task in tasks:
        if not task.repeats or not task.done or not task.last_completed:
            continue
        if task.task_type == models.TaskType.daily and task.last_completed < today:
            task.done = False
            changed = True
        elif task.task_type == models.TaskType.weekly and (today - task.last_completed).days >= 7:
            task.done = False
            changed = True
    if changed:
        db.commit()
    return tasks


class ConnectionManager:
    def __init__(self):
        # user_id -> list of active WebSocket connections (a user could have multiple tabs open)
        self.active: dict[int, list[WebSocket]] = {}

    async def connect(self, user_id: int, websocket: WebSocket):
        await websocket.accept()
        self.active.setdefault(user_id, []).append(websocket)

    def disconnect(self, user_id: int, websocket: WebSocket):
        conns = self.active.get(user_id, [])
        if websocket in conns:
            conns.remove(websocket)
        if not conns and user_id in self.active:
            del self.active[user_id]

    async def send_to_user(self, user_id: int, message: dict):
        for ws in self.active.get(user_id, []):
            try:
                await ws.send_json(message)
            except Exception:
                pass  # connection likely dead, will be cleaned up on disconnect


manager = ConnectionManager()


async def notify_task_change(user_id: int, db: Session):
    """Notify a user and their buddy (if connected) that task data changed."""
    await manager.send_to_user(user_id, {"type": "tasks_changed"})
    buddy = get_buddy(user_id, db)
    if buddy:
        await manager.send_to_user(buddy.id, {"type": "tasks_changed"})
