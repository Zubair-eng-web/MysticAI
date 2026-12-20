"""Small in-memory rate limiter for palm detection (live camera sends many frames)."""
import threading
import time
from collections import defaultdict, deque


class Throttle:
    def __init__(self, limit: int, window: float = 60.0) -> None:
        self.limit = limit
        self.window = window
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        with self._lock:
            q = self._hits[key]
            while q and now - q[0] > self.window:
                q.popleft()
            if len(q) >= self.limit:
                return False
            q.append(now)
            return True

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


# Fast mode (live frames, hand only) and full mode (lines + report).
FAST_THROTTLE = Throttle(240, 60.0)
FULL_THROTTLE = Throttle(40, 60.0)