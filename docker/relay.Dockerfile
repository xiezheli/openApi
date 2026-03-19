FROM node:20-alpine AS builder

WORKDIR /app/relay

COPY package*.json ./
RUN npm ci

COPY relay/package*.json ./relay/
COPY relay/tsconfig.json ./relay/
COPY relay/src ./relay/src/
COPY backend/prisma ./backend/prisma/
COPY package*.json ./

RUN cd backend && npx prisma generate

WORKDIR /app/relay
RUN npm run build

FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache postgresql-client

COPY --from=builder /app/relay/node_modules ./relay/node_modules
COPY --from=builder /app/relay/dist ./relay/dist
COPY --from=builder /app/relay/node_modules/.prisma ./relay/node_modules/.prisma
COPY --from=builder /app/relay/package*.json ./relay/
COPY --from=builder /app/backend/node_modules/.prisma ./backend/node_modules/.prisma

WORKDIR /app/relay

ENV NODE_ENV=production

EXPOSE 3000

CMD ["node", "dist/index.js"]
