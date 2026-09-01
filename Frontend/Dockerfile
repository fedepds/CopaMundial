FROM node:22-alpine AS build

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
RUN pnpm build

FROM node:22-alpine AS final

RUN npm i -g serve@14

COPY --from=build /app/dist /srv

EXPOSE 80

CMD ["serve", "-s", "/srv", "-l", "80"]
