"""Small in-memory sliding-window rate limiter.

Good for a single API process. When running several workers or servers,
put the limit in a shared store (Redis) or at the reverse proxy instead.
"""
import time
from collections import defaultdict, deque
from threading import Lock

from fastapi import HTTPException, Request

_hits: dict[str, deque[float]] = defaultdict(deque)
_lock = Lock()


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def rate_limit(name: str, limit: int, window_seconds: int):
    def dependency(request: Request) -> None:
        key = f"{name}:{client_ip(request)}"
        now = time.monotonic()
        with _lock:
            q = _hits[key]
            while q and now - q[0] > window_seconds:
                q.popleft()
            if len(q) >= limit:
                retry = int(window_seconds - (now - q[0])) + 1
                raise HTTPException(429, f"Too many attempts. Try again in {retry} seconds.", headers={"Retry-After": str(retry)})
            q.append(now)

    return dependency


def reset_limits() -> None:  # used by tests
    with _lock:
        _hits.clear()
