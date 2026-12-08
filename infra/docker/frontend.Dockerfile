FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json tsconfig.base.json ./
COPY packages/contracts/package.json packages/contracts/
COPY frontend/package.json frontend/

RUN npm install --workspace=@cozyarn/contracts --workspace=@cozyarn/frontend --include-workspace-root=false

COPY packages/contracts packages/contracts
COPY frontend frontend

RUN npm run build --workspace=@cozyarn/contracts \
 && npm run build --workspace=@cozyarn/frontend

FROM nginx:1.27-alpine AS runner
COPY infra/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/frontend/dist /usr/share/nginx/html

EXPOSE 80
