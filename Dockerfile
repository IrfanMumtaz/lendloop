# Web app and tooling image: Node, npm, Next.js, Convex CLI, Vitest.
FROM node:24-bookworm-slim
ENV TZ=UTC NEXT_TELEMETRY_DISABLED=1
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
