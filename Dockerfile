# 1) Construye el frontend
FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) App final: backend + frontend ya construido
FROM python:3.12-slim
WORKDIR /srv
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
COPY --from=web /web/dist ./frontend/dist
# Todo lo que se guarda (base de datos y fotos) va en /data: monta ahí un disco o volumen
ENV DB_URL=sqlite:////data/cobros.db FOTOS_DIR=/data/fotos
EXPOSE 8000
CMD ["sh", "-c", "uvicorn app.produccion:web --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'"]
