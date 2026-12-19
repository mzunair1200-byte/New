"""In-memory sliding-window rate limiter.

Simple explanation: for each visitor (by IP) and each kind of request, we keep
the times of their recent requests. If there are already too many inside the
time window, the request is refused with HTTP 429 and a Retry-After header.

This works for a single server process. When the site runs several processes
or servers, swap the store for Redis (same interface).
"""

import math
import time
from collections import defaultdict, deque
from threading import Lock

from fastapi import HTTPException, Request, status

from app.core.config import get_settings


def parse_rate(rule: str) -> tuple[int, int]:
    """Parse "5/600" into (5 requests, 600 seconds)."""
    count, _, seconds = rule.partition("/")
    return int(count), int(seconds)


def client_ip(request: Request) -> str:
    if get_settings().trust_proxy_headers:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


class SlidingWindowLimiter:
    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str, limit: int, window: int) -> float | None:
        """Record a hit. Returns None if allowed, or seconds to wait if limited."""
        now = time.monotonic()
        with self._lock:
            hits = self._hits[key]
            while hits and hits[0] <= now - window:
                hits.popleft()
            if len(hits) >= limit:
                return hits[0] + window - now
            hits.append(now)
            return None

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


limiter = SlidingWindowLimiter()


def rate_limit(bucket: str):
    """FastAPI dependency: `Depends(rate_limit("chat"))`."""

    def dependency(request: Request) -> None:
        settings = get_settings()
        rule = getattr(settings, f"rate_limit_{bucket}")
        limit, window = parse_rate(rule)
        wait = limiter.check(f"{bucket}:{client_ip(request)}", limit, window)
        if wait is not None:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait a moment and try again.",
                headers={"Retry-After": str(max(1, math.ceil(wait)))},
            )

    return dependency
