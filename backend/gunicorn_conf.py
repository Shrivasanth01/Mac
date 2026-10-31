import os
import multiprocessing

# Bind socket
bind = os.getenv("GUNICORN_BIND", "0.0.0.0:8000")

# Worker process configuration
# Default to (2 * CPU) + 1, capped between 2 and 8 workers for container environments
default_workers = min(max((2 * multiprocessing.cpu_count()) + 1, 2), 8)
workers = int(os.getenv("WEB_CONCURRENCY", default_workers))
worker_class = "uvicorn.workers.UvicornWorker"

# Timeouts & Keepalive
timeout = int(os.getenv("GUNICORN_TIMEOUT", "60"))
graceful_timeout = int(os.getenv("GUNICORN_GRACEFUL_TIMEOUT", "30"))
keepalive = int(os.getenv("GUNICORN_KEEPALIVE", "5"))

# Request Limits
max_requests = int(os.getenv("GUNICORN_MAX_REQUESTS", "1000"))
max_requests_jitter = int(os.getenv("GUNICORN_MAX_REQUESTS_JITTER", "100"))

# Logging
loglevel = os.getenv("LOG_LEVEL", "info").lower()
accesslog = "-"
errorlog = "-"
access_log_format = '%(h)s %(l)s %(u)s %(t)s "%(r)s" %(s)s %(b)s "%(f)s" "%(a)s" %(D)sµs'

def on_starting(server):
    server.log.info("Starting MM School Management System Gunicorn master process...")

def on_exit(server):
    server.log.info("Shutting down MM School Management System Gunicorn workers cleanly.")

