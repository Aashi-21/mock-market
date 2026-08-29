FROM node:22-bookworm-slim
WORKDIR /app

COPY api/package.json ./api/
COPY web/package.json ./web/

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
RUN cd api && pnpm install
RUN cd web && pnpm install

COPY data ./data
COPY api ./api
COPY web ./web

RUN cd web && pnpm build
RUN cd api && pnpm build

ENV PORT=8080
EXPOSE 8080
WORKDIR /app/api
CMD ["node", "dist/index.js"]
