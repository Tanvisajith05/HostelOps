# ---------- Build frontend ----------
FROM node:20 AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# ---------- Production ----------
FROM node:20

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY server.ts ./
COPY --from=builder /app/dist ./dist

RUN npm install -g tsx

ENV NODE_ENV=production

EXPOSE 3000

CMD ["tsx", "server.ts"]