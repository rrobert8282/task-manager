from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

import models
from database import engine, get_db
from routers import auth_routes, buddy_routes, comments_routes, store_routes, tasks_routes, ws_routes
from routers.store_routes import seed_sprite_packs, seed_store

models.Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_routes.router)
app.include_router(tasks_routes.router)
app.include_router(comments_routes.router)
app.include_router(store_routes.router)
app.include_router(buddy_routes.router)
app.include_router(ws_routes.router)


@app.get("/health", include_in_schema=False)
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "ok"}


@app.on_event("startup")
def _seed_catalog():
    seed_store()
    seed_sprite_packs()
