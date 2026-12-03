# NexusOS: one-command local run against Postgres.
#   docker compose up --build
# Then open http://localhost:3000 and log in with admin@nexus.demo / NexusDemo#2026
FROM node:22-slim
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Prisma needs a URL at build time for `prisma generate`; no connection is opened.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build" DIRECT_URL="postgresql://build:build@localhost:5432/build"
RUN SESSION_SECRET=build-time-placeholder-secret npm run build

EXPOSE 3000
ENV NODE_ENV=production PORT=3000

# Creates the schema on first start and (with SEED_DEMO=1) loads the two demo tenants.
CMD ["sh", "-c", "npx prisma db push --skip-generate && if [ \"$SEED_DEMO\" = \"1\" ]; then npx tsx prisma/seed.ts; fi && npm start"]
