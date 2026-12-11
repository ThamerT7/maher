# المرحلة 1: بناء الواجهة
FROM node:20-slim AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN node scripts/fetch-fonts.mjs && npm run build

# المرحلة 2: خادم Python مع محرك التعرّف القرآني
FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 ASR_WORKERS=2 ASR_ENGINE=ctc
COPY asr/requirements.txt asr/requirements.txt
RUN pip install --no-cache-dir -r asr/requirements.txt
COPY asr/fetch_model.py asr/fetch_model.py
RUN python asr/fetch_model.py /app/asr/model-ctc && python asr/fetch_model.py --tashkeel /app/asr/model-tashkeel
COPY asr/server.py asr/tashkeel.py asr/
COPY --from=web /app/dist ./dist
EXPOSE 8080
CMD ["sh", "-c", "python -m uvicorn asr.server:app --host 0.0.0.0 --port ${PORT:-8080} --ws-max-size 2000000"]
