# syntax=docker/dockerfile:1
# tdm155ai-bot-ensemble on Railway: one long-lived socket-mode Node process
# with ffmpeg/ffprobe available for the transcriber bot.

FROM node:24-slim

# ffmpeg provides both `ffmpeg` and `ffprobe` (src/lib/media/ffmpeg.js).
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# pnpm, pinned to the version in package.json's "packageManager" field.
RUN corepack enable && corepack prepare pnpm@10.12.1 --activate

ENV NODE_ENV=production
WORKDIR /app

# Install deps first so this layer is cached until the lockfile changes.
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod

COPY . .

# The transcriber writes downloads, chunks and transcripts under
# AUDIO_TRANSCRIPTION_DIR (default _temp/transcriptions); img2md uses
# os.tmpdir(). Run as the unprivileged `node` user with both writable.
RUN mkdir -p _temp/transcriptions && chown -R node:node /app
USER node

CMD ["node", "app.js"]
