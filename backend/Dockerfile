# ==============================================================================
# Production Dockerfile for MM School Management System — Backend (FastAPI)
# Multi-worker ASGI architecture with non-root security and health verification
# ==============================================================================
FROM python:3.12-slim AS runtime

# Set environment variables for Python in container
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PORT=8000

# Install runtime system packages and build essentials for psycopg2
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    libpq5 \
    libpq-dev \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Create dedicated non-root application user and group
RUN groupadd -r appgroup && useradd -r -g appgroup -u 1001 -m -s /bin/bash appuser

WORKDIR /app

# Install Python dependencies first for optimal Docker layer caching
COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r requirements.txt \
    && apt-get purge -y --auto-remove gcc libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy application source code and configurations
COPY app /app/app
COPY main.py gunicorn_conf.py entrypoint.sh /app/

# Ensure entrypoint is executable and set directory permissions
RUN chmod +x /app/entrypoint.sh \
    && mkdir -p /app/uploads /app/backups \
    && chown -R appuser:appgroup /app

# Switch to non-root execution context
USER appuser

EXPOSE 8000

# Container Healthcheck (Phase 10 Deep Health Verification)
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD curl -f http://localhost:8000/api/v1/health || exit 1

ENTRYPOINT ["/app/entrypoint.sh"]

# Default production command using Gunicorn multi-worker ASGI server
CMD ["gunicorn", "-c", "gunicorn_conf.py", "main:app"]

