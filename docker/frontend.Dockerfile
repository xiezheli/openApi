FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./

COPY frontend/package*.json ./frontend/
COPY frontend/next.config.js ./frontend/
COPY frontend/tsconfig.json ./frontend/
COPY frontend/src ./frontend/src/

WORKDIR /app/frontend
RUN npm install
RUN npm run build

FROM node:20-alpine

WORKDIR /app

RUN npm install -g serve

COPY --from=builder /app/frontend/public ./frontend/public
COPY --from=builder /app/frontend/.next/standalone ./frontend/
COPY --from=builder /app/frontend/.next/static ./frontend/.next/static

WORKDIR /app/frontend

ENV NODE_ENV=production

EXPOSE 3000

CMD ["serve", "-s", ".", "-l", "3000"]
