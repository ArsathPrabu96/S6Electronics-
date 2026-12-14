import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.ratelimit import rate_limit
from app.core.security import DUMMY_HASH, create_access_token, hash_password, hash_token, new_reset_token, verify_password
from app.db import get_db
from app.deps import current_user
from app.models import PasswordResetToken, Role, User
from app.schemas import ChangePasswordIn, ForgotIn, LoginIn, RegisterIn, ResetIn
from app.serializers import user_out

router = APIRouter(prefix="/auth", tags=["auth"])
log = logging.getLogger("syn6.auth")


def set_session(resp: Response, user: User) -> None:
    s = get_settings()
    resp.set_cookie(
        s.cookie_name,
        create_access_token(user.id, user.role_name, user.token_version),
        max_age=s.jwt_expire_minutes * 60,
        httponly=True,
        secure=s.cookie_secure,
        samesite="lax",
        path="/",
    )


@router.post("/register", status_code=201, dependencies=[Depends(rate_limit("register", 5, 600))])
def register(data: RegisterIn, response: Response, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "An account with this email already exists. Sign in instead.")
    role = db.scalar(select(Role).where(Role.name == "customer"))
    user = User(name=data.name, email=email, phone=data.phone, password_hash=hash_password(data.password), role=role)
    db.add(user)
    db.commit()
    set_session(response, user)
    return user_out(user)


@router.post("/login", dependencies=[Depends(rate_limit("login", 10, 300))])
def login(data: LoginIn, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    ok = verify_password(data.password, user.password_hash if user else DUMMY_HASH)
    if not user or not ok or not user.is_active:
        raise HTTPException(401, "Email or password is incorrect.")
    set_session(response, user)
    return user_out(user)


@router.post("/logout", status_code=204)
def logout(response: Response):
    response.delete_cookie(get_settings().cookie_name, path="/")


@router.get("/me")
def me(user: User = Depends(current_user)):
    return user_out(user)


@router.post("/forgot-password", dependencies=[Depends(rate_limit("forgot", 5, 900))])
def forgot_password(data: ForgotIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if user and user.is_active:
        raw, hashed = new_reset_token()
        db.add(PasswordResetToken(user_id=user.id, token_hash=hashed, expires_at=datetime.now(timezone.utc) + timedelta(minutes=30)))
        db.commit()
        link = f"{get_settings().frontend_url}/reset-password?token={raw}"
        # No email provider is configured yet. In development the link is written to the
        # server log; connect an email service (see docs/DEPLOYMENT.md) before launch.
        if not get_settings().is_production:
            log.warning("Password reset link for %s: %s", user.email, link)
    # same response whether or not the account exists
    return {"message": "If an account exists for that email, a reset link has been sent."}


@router.post("/reset-password", dependencies=[Depends(rate_limit("reset", 10, 900))])
def reset_password(data: ResetIn, db: Session = Depends(get_db)):
    tok = db.scalar(select(PasswordResetToken).where(PasswordResetToken.token_hash == hash_token(data.token)))
    now = datetime.now(timezone.utc)
    if not tok or tok.used_at or tok.expires_at.replace(tzinfo=tok.expires_at.tzinfo or timezone.utc) < now:
        raise HTTPException(400, "This reset link is invalid or has expired. Request a new one.")
    user = db.get(User, tok.user_id)
    user.password_hash = hash_password(data.password)
    user.token_version += 1  # sign out other sessions
    tok.used_at = now
    db.commit()
    return {"message": "Password updated. Sign in with your new password."}


@router.post("/change-password")
def change_password(data: ChangePasswordIn, response: Response, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(400, "Current password is incorrect.")
    user.password_hash = hash_password(data.new_password)
    user.token_version += 1
    db.commit()
    set_session(response, user)  # keep this session, drop the others
    return {"message": "Password changed."}
