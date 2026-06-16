# ---- Build stage -----------------------------------------------------------
FROM node:22-slim AS build
WORKDIR /app

# Install dependencies (including dev) against the lockfile.
COPY package.json package-lock.json ./
RUN npm ci

# Compile TypeScript → dist/.
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Drop dev dependencies for the runtime image.
RUN npm prune --omit=dev

# ---- Runtime stage ---------------------------------------------------------
FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

# Run as the non-root user that ships with the node image.
USER node

COPY --chown=node:node package.json ./
COPY --chown=node:node --from=build /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/dist ./dist

EXPOSE 3000
CMD ["node", "dist/server.js"]
