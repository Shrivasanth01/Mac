import time
import threading
from typing import Dict, List, Tuple, Optional
from collections import defaultdict


class InMemoryRateLimiter:
    """
    Thread-safe in-memory sliding-window rate limiter for brute-force defense
    and request throttling without requiring external cache infrastructure.
    """
    def __init__(self):
        self._lock = threading.Lock()
        self._requests: Dict[str, List[float]] = defaultdict(list)
        self._lockouts: Dict[str, float] = {}  # identifier -> unlock_timestamp

    def is_locked_out(self, identifier: str) -> Tuple[bool, int]:
        """Check if an identifier (e.g. IP or username) is currently locked out."""
        with self._lock:
            now = time.time()
            unlock_time = self._lockouts.get(identifier)
            if unlock_time:
                if now < unlock_time:
                    retry_after = int(unlock_time - now) + 1
                    return True, retry_after
                else:
                    del self._lockouts[identifier]
            return False, 0

    def check_rate_limit(
        self,
        key: str,
        max_requests: int = 5,
        window_seconds: int = 60
    ) -> Tuple[bool, int]:
        """
        Check and record a request in the sliding window.
        Returns: (is_allowed, retry_after_seconds)
        """
        with self._lock:
            now = time.time()
            cutoff = now - window_seconds
            
            # Filter out timestamps outside the active window
            self._requests[key] = [t for t in self._requests[key] if t > cutoff]
            
            if len(self._requests[key]) >= max_requests:
                earliest = self._requests[key][0]
                retry_after = int(earliest + window_seconds - now) + 1
                return False, max(1, retry_after)
            
            self._requests[key].append(now)
            return True, 0

    def record_failed_attempt(
        self,
        identifier: str,
        max_failures: int = 5,
        window_seconds: int = 60,
        lockout_seconds: int = 900
    ) -> Tuple[bool, int]:
        """
        Record a failed authentication attempt. If threshold exceeded, lock out the identifier.
        Returns: (is_locked_out, retry_after_seconds)
        """
        with self._lock:
            now = time.time()
            cutoff = now - window_seconds
            
            self._requests[identifier] = [t for t in self._requests[identifier] if t > cutoff]
            self._requests[identifier].append(now)
            
            if len(self._requests[identifier]) >= max_failures:
                unlock_time = now + lockout_seconds
                self._lockouts[identifier] = unlock_time
                self._requests[identifier].clear()
                return True, lockout_seconds
            
            return False, 0

    def clear(self, identifier: str) -> None:
        """Clear recorded attempts and lockouts upon successful authentication."""
        with self._lock:
            if identifier in self._requests:
                del self._requests[identifier]
            if identifier in self._lockouts:
                del self._lockouts[identifier]

    def reset_all(self) -> None:
        """Reset all rate limiter states (primarily for testing suites)."""
        with self._lock:
            self._requests.clear()
            self._lockouts.clear()


# Global singleton instance
rate_limiter = InMemoryRateLimiter()

