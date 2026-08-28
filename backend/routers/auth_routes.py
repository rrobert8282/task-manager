import os

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from pydantic import BaseModel
from sqlalchemy.orm import Session

import auth
import models
from database import get_db
from routers.deps import get_state

GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "")

router = APIRouter(prefix="/auth", tags=["auth"])


class RegisterSchema(BaseModel):
    email: str
    password: str
    username: str


class TokenSchema(BaseModel):
    access_token: str
    token_type: str
    username: str
    email: str


class GoogleAuthSchema(BaseModel):
    credential: str  # the ID token from Google Identity Services


@router.post("/register", response_model=TokenSchema)
def register(data: RegisterSchema, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user = models.User(
        email=data.email,
        username=data.username,
        hashed_password=auth.hash_password(data.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    get_state(user.id, db)
    token = auth.create_access_token({"sub": user.username})
    return {"access_token": token, "token_type": "bearer", "username": user.username, "email": user.email}


@router.post("/login", response_model=TokenSchema)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form.username).first()
    if not user or not auth.verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = auth.create_access_token({"sub": user.username})
    return {"access_token": token, "token_type": "bearer", "username": user.username, "email": user.email}


@router.post("/google", response_model=TokenSchema)
def google_auth(data: GoogleAuthSchema, db: Session = Depends(get_db)):
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Google OAuth is not configured on this server")
    try:
        idinfo = google_id_token.verify_oauth2_token(
            data.credential, google_requests.Request(), GOOGLE_CLIENT_ID
        )
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid Google credential")

    google_sub = idinfo["sub"]
    email = idinfo.get("email")
    email_verified = idinfo.get("email_verified", False)
    name = idinfo.get("name") or (email.split("@")[0] if email else "user")

    # 1. Already linked to this exact Google account
    user = db.query(models.User).filter(models.User.google_sub == google_sub).first()

    if not user and email and email_verified:
        # 2. Auto-link to an existing account with a matching VERIFIED email
        existing = db.query(models.User).filter(models.User.email == email).first()
        if existing:
            existing.google_sub = google_sub
            db.commit()
            db.refresh(existing)
            user = existing

    if not user:
        # 3. Brand new account, Google-only (no local password)
        if not email:
            raise HTTPException(status_code=400, detail="Google account has no email")
        user = models.User(
            email=email,
            username=name,
            hashed_password=None,
            google_sub=google_sub,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        get_state(user.id, db)

    token = auth.create_access_token({"sub": user.username})
    return {"access_token": token, "token_type": "bearer", "username": user.username, "email": user.email}


@router.get("/me")
def me(current_user: models.User = Depends(auth.get_current_user)):
    return {"id": current_user.id, "email": current_user.email, "username": current_user.username}
