import time
import threading
from datetime import datetime, timezone
from typing import Dict, List, Any, Optional
from collections import defaultdict, deque

SLOW_REQUEST_THRESHOLD_MS = 1000.0  # Requests exceeding 1 second are flagged as slow
RING_BUFFER_CAPACITY = 50


class SystemMetricsCollector:
    """
    Thread-safe in-memory API metrics aggregator for high-performance system observability.
    Calculates uptime, throughput, error rates, p95 latency, and tracks slow queries.
    """

    def __init__(self):
        self._lock = threading.Lock()
        self.start_time = time.time()
        self.total_requests = 0
        self.successful_requests = 0
        self.client_errors = 0  # 4xx
        self.server_errors = 0  # 5xx
        self.requests_by_method: Dict[str, int] = defaultdict(int)
        self.requests_by_status: Dict[int, int] = defaultdict(int)
        self.requests_by_endpoint: Dict[str, int] = defaultdict(int)

        # Rolling window of the last 1,000 latencies (in milliseconds)
        self.latencies: deque = deque(maxlen=1000)

        # Ring buffers for recent events
        self.slow_requests: deque = deque(maxlen=RING_BUFFER_CAPACITY)
        self.recent_errors: deque = deque(maxlen=RING_BUFFER_CAPACITY)
        self.recent_warnings: deque = deque(maxlen=RING_BUFFER_CAPACITY)

    def record_request(
        self,
        method: str,
        path: str,
        status_code: int,
        duration_ms: float,
        request_id: Optional[str] = None,
        client_ip: Optional[str] = None,
        error_detail: Optional[str] = None
    ) -> None:
        """Record an API request into real-time metrics tracking."""
        with self._lock:
            self.total_requests += 1
            self.requests_by_method[method] += 1
            self.requests_by_status[status_code] += 1

            # Normalize route path to prevent high cardinality
            clean_path = path.split("?")[0]
            self.requests_by_endpoint[clean_path] += 1

            self.latencies.append(duration_ms)

            now_iso = datetime.now(timezone.utc).isoformat()

            # Categorize status code
            if 200 <= status_code < 400:
                self.successful_requests += 1
            elif 400 <= status_code < 500:
                self.client_errors += 1
            elif status_code >= 500:
                self.server_errors += 1

            event_data = {
                "timestamp": now_iso,
                "request_id": request_id or "unknown",
                "method": method,
                "path": clean_path,
                "status_code": status_code,
                "duration_ms": round(duration_ms, 2),
                "client_ip": client_ip or "unknown",
            }

            # Slow request tracking
            if duration_ms >= SLOW_REQUEST_THRESHOLD_MS:
                self.slow_requests.append(event_data)

            # Error tracking
            if status_code >= 400:
                error_entry = {**event_data, "error_detail": error_detail or f"HTTP {status_code}"}
                self.recent_errors.append(error_entry)

    def record_warning(self, message: str, context: Optional[Dict[str, Any]] = None) -> None:
        """Record an application-level recoverable warning."""
        with self._lock:
            self.recent_warnings.append({
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "message": message,
                "context": context or {}
            })

    def get_metrics_snapshot(self) -> Dict[str, Any]:
        """Generate a point-in-time metrics summary."""
        with self._lock:
            now = time.time()
            uptime_seconds = int(now - self.start_time)
            days = uptime_seconds // 86400
            hours = (uptime_seconds % 86400) // 3600
            minutes = (uptime_seconds % 3600) // 60
            seconds = uptime_seconds % 60
            uptime_formatted = f"{days}d {hours}h {minutes}m {seconds}s"

            # Latency calculations
            if self.latencies:
                sorted_lat = sorted(self.latencies)
                avg_lat = round(sum(self.latencies) / len(self.latencies), 2)
                min_lat = round(sorted_lat[0], 2)
                max_lat = round(sorted_lat[-1], 2)
                p95_idx = int(len(sorted_lat) * 0.95)
                p95_lat = round(sorted_lat[min(p95_idx, len(sorted_lat) - 1)], 2)
            else:
                avg_lat, min_lat, max_lat, p95_lat = 0.0, 0.0, 0.0, 0.0

            # Error rate calculation
            error_count = self.client_errors + self.server_errors
            error_rate_pct = round((error_count / self.total_requests * 100), 2) if self.total_requests > 0 else 0.0
            server_error_rate_pct = round((self.server_errors / self.total_requests * 100), 2) if self.total_requests > 0 else 0.0

            # Top 10 most visited endpoints
            top_endpoints = sorted(
                self.requests_by_endpoint.items(),
                key=lambda x: x[1],
                reverse=True
            )[:10]

            return {
                "uptime_seconds": uptime_seconds,
                "uptime_formatted": uptime_formatted,
                "total_requests": self.total_requests,
                "successful_requests": self.successful_requests,
                "client_errors_4xx": self.client_errors,
                "server_errors_5xx": self.server_errors,
                "error_rate_percentage": error_rate_pct,
                "server_error_rate_percentage": server_error_rate_pct,
                "latency_ms": {
                    "average": avg_lat,
                    "min": min_lat,
                    "max": max_lat,
                    "p95": p95_lat,
                },
                "slow_requests_count": len(self.slow_requests),
                "top_endpoints": dict(top_endpoints),
                "requests_by_status": dict(self.requests_by_status),
                "recent_slow_requests": list(self.slow_requests)[-10:],
                "recent_errors": list(self.recent_errors)[-10:],
                "recent_warnings": list(self.recent_warnings)[-10:],
            }

    def reset(self) -> None:
        """Reset metrics counters (primarily for testing suites)."""
        with self._lock:
            self.start_time = time.time()
            self.total_requests = 0
            self.successful_requests = 0
            self.client_errors = 0
            self.server_errors = 0
            self.requests_by_method.clear()
            self.requests_by_status.clear()
            self.requests_by_endpoint.clear()
            self.latencies.clear()
            self.slow_requests.clear()
            self.recent_errors.clear()
            self.recent_warnings.clear()


# Global singleton instance
metrics_collector = SystemMetricsCollector()

