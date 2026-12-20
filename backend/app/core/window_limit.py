import time
from collections import defaultdict, deque

from fastapi import HTTPException


class WindowLimiter:
    """Small in-memory limiter: at most max_calls per key in the last `seconds`."""

    def __init__(self, max_calls: int, seconds: int, message: str = "Too many requests. Please try again later.") -> None:
        self.max_calls = max_calls
        self.seconds = seconds
        self.message = message
        self._hits: dict[str, deque] = defaultdict(deque)

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        q = self._hits[key]
        while q and now - q[0] > self.seconds:
            q.popleft()
        if len(q) >= self.max_calls:
            return False
        q.append(now)
        return True

    def check(self, key: str) -> None:
        if not self.allow(key):
            raise HTTPException(status_code=429, detail=self.message)

    def reset(self) -> None:
        self._hits.clear()