# The Colyseus game server for Jump to Steal SCP Monsters (built and pushed by .github/workflows/deploy.yml).
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION
# Bloxity hosting gives PORT; 2567 when run on its own
ENV PORT=2567
EXPOSE 2567
CMD ["node", "src/index.js"]
