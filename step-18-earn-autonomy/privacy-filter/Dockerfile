FROM node:24-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# The weights are built into the image: a cold start never downloads them.
ENV PRIVACY_FILTER_CACHE_DIR=/app/models
RUN node scripts/download-model.mjs

EXPOSE 7860
CMD ["node", "src/main.ts"]
