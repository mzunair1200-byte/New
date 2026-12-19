# Build from the repository root so the shared content file is included:
#   docker build -f backend/Dockerfile -t company-api .
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    CONTENT_PATH=/srv/content/company.json \
    DATABASE_URL=sqlite:////srv/data/app.db

WORKDIR /srv/backend

COPY backend/requirements.txt .
RUN pip install -r requirements.txt

COPY backend/app ./app
COPY content /srv/content

# Run as a non-root user; the database lives in a volume.
RUN useradd --create-home --uid 1000 app && mkdir -p /srv/data && chown -R app /srv/data
USER app
VOLUME ["/srv/data"]

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health')"
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
