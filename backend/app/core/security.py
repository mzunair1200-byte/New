"""Admin authentication: a bearer token compared in constant time."""

import hashlib
import hmac

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings

_bearer = HTTPBearer(auto_error=False)


def require_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    settings: Settings = Depends(get_settings),
) -> None:
    if settings.admin_token is None:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Admin API is disabled. Set ADMIN_TOKEN to enable it.")
    token = credentials.credentials if credentials else ""
    if not hmac.compare_digest(token.encode(), settings.admin_token.get_secret_value().encode()):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or missing admin token.", headers={"WWW-Authenticate": "Bearer"})


def hash_ip(ip: str, salt: str) -> str:
    """Store a one-way hash of the visitor's IP, never the IP itself."""
    return hashlib.sha256(f"{salt}:{ip}".encode()).hexdigest()[:32]
