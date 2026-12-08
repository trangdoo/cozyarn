FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json tsconfig.base.json ./
COPY packages/contracts/package.json packages/contracts/
COPY backend/package.json backend/

RUN npm install --workspace=@cozyarn/contracts --workspace=@cozyarn/backend --include-workspace-root=false

COPY packages/contracts packages/contracts
COPY backend backend

RUN npm run build --workspace=@cozyarn/contracts \
 && npm run build --workspace=@cozyarn/backend

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=builder /app/packages/contracts/package.json ./packages/contracts/package.json
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/package.json ./backend/package.json
COPY database ./database

EXPOSE 4000
CMD ["node", "backend/dist/server.js"]
