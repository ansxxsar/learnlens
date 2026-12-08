# One image for the LearnLens API (web) and the code execution worker.
# Used by docker-compose.yml for a complete local stack; Render does not use it.

# 1. Build the frontend.
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2. The Django app, serving the built frontend through WhiteNoise.
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1
WORKDIR /app/backend

# The docker CLI only: the worker starts one runner container per test through the
# host's Docker daemon. The daemon socket is mounted into the worker alone, never
# into the web container (see docker-compose.yml).
COPY --from=docker:29-cli /usr/local/bin/docker /usr/local/bin/docker

COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./
COPY --from=frontend /app/frontend/dist /app/frontend/dist

# collectstatic only needs some secret key; the real one comes from the environment.
RUN DJANGO_SECRET_KEY=build-only python manage.py collectstatic --noinput

RUN useradd --system --uid 10001 --home-dir /app learnlens \
    && mkdir -p /app/media && chown learnlens /app/media
USER learnlens

EXPOSE 8000
CMD ["sh", "-c", "python manage.py migrate --noinput && exec gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 2 --timeout 30"]
