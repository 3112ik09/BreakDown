# BreakDown — one image that builds the client and serves it with the /api voice backend.
# Deploys on anything that runs a container (Render, Railway, Fly.io, Cloud Run).
#
# At runtime set SARVAM_API_KEY (and optionally SARVAM_SPEAKER). The host injects PORT;
# the server falls back to 8080. Never bake the key into the image — pass it as an env var.
FROM node:22-slim

WORKDIR /app

# Install all dependencies (dev deps are needed to build) with a reproducible lockfile.
COPY package.json package-lock.json ./
RUN npm ci

# Build the client bundle. The prebuild key guard fails the build if a secret is present.
COPY . .
RUN npm run build

ENV NODE_ENV=production
EXPOSE 8080
CMD ["npm", "start"]
