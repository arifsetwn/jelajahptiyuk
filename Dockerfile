FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY server/package*.json ./server/
RUN npm ci --prefix server --omit=dev --no-audit --no-fund
COPY index.html vite.config.ts tsconfig*.json ./
COPY src ./src
COPY public ./public
COPY scripts ./scripts
COPY server ./server
RUN node --test server/check.mjs server/live-check.mjs
RUN npm test -- --pool=threads --maxWorkers=2
ARG BASE_PATH=/
RUN npm run build -- --base="$BASE_PATH" --sourcemap=false

FROM nginx:stable-alpine
ARG BASE_PATH=/
RUN apk add --no-cache nodejs && node -e 'require("node:sqlite")' && mkdir -p /data && chown nginx:nginx /data
COPY --from=build /app/server /srv/board
ENV BOARD_DB=/data/menfess.sqlite
VOLUME /data
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/
RUN if [ "$BASE_PATH" = "/" ]; then sed -i 's@/$1 last;@/$1 permanent;@' /etc/nginx/nginx.conf; fi
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=4s --start-period=5s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
ENTRYPOINT ["sh", "/srv/board/start.sh"]
