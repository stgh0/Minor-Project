FROM node:24-bookworm-slim AS frontend
WORKDIR /build/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 MPLBACKEND=Agg \
    HOST=0.0.0.0 PORT=10000 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 \
    MKL_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1 SALESVISION_MODEL_CONCURRENCY=1 \
    SALESVISION_MAX_UPLOAD_MB=20 SALESVISION_MAX_SESSIONS=8
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 salesvision
COPY requirements-runtime.txt constraints.txt ./
RUN pip install --no-cache-dir -r requirements-runtime.txt
COPY --chown=salesvision:salesvision config/ config/
COPY --chown=salesvision:salesvision src/ src/
COPY --chown=salesvision:salesvision data/sample/ data/sample/
COPY --chown=salesvision:salesvision outputs/experiments/uci_daily/ outputs/experiments/uci_daily/
COPY --chown=salesvision:salesvision outputs/SalesVision_Faculty_Demonstration_and_User_Guide.pdf outputs/
COPY --chown=salesvision:salesvision notebooks/Sales_Forecasting_Experiments.ipynb notebooks/
COPY --chown=salesvision:salesvision serve_website.py ./
COPY --from=frontend --chown=salesvision:salesvision /build/web/dist/ web/dist/
RUN chown -R salesvision:salesvision /app
USER salesvision
EXPOSE 10000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s CMD python -c "import os,urllib.request; urllib.request.urlopen('http://127.0.0.1:'+os.environ.get('PORT','10000')+'/api/health',timeout=4)"
CMD ["python", "serve_website.py"]
