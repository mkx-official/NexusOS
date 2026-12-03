# NexusOS: one-command local run.  docker build -t nexusos . && docker run -p 3000:3000 -e SESSION_SECRET=$(openssl rand -hex 32) -e INSECURE_COOKIES=1 nexusos
FROM node:22-slim
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ENV DATABASE_URL="file:/data/nexusos.db"
RUN npx prisma generate && SESSION_SECRET=build-time-placeholder-secret npm run build

RUN mkdir -p /data
VOLUME /data
EXPOSE 3000
ENV NODE_ENV=production PORT=3000

# Creates the schema on first start and (with SEED_DEMO=1) loads the two demo tenants.
CMD ["sh", "-c", "npx prisma db push --skip-generate && if [ \"$SEED_DEMO\" = \"1\" ]; then npx tsx prisma/seed.ts; fi && npm start"]
