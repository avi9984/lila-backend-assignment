# Stage 1: Build the TypeScript module
FROM node:18-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY tsconfig.json ./
COPY src/ ./src/

RUN npm run build

# Stage 2: Nakama with the compiled module
FROM heroiclabs/nakama:3.22.0

WORKDIR /nakama

# Copy the compiled JS bundle into Nakama's data directory
COPY --from=builder /app/dist/index.js /nakama/data/dist/index.js

EXPOSE 7349 7350 7351
