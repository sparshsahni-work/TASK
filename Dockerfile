# Stage 1: build the React application
FROM node:22.16.0-alpine AS frontend-build
WORKDIR /app/src/frontend
COPY src/frontend/package*.json ./
RUN npm ci --omit=optional
COPY src/frontend/ ./
RUN npm run build

# Stage 2: install only production API dependencies
FROM node:22.16.0-alpine AS backend-deps
WORKDIR /app/src/backend
COPY src/backend/package*.json ./
RUN npm ci --omit=dev --omit=optional

# Stage 3: small runtime image serving API + built React app
FROM node:22.16.0-alpine AS runtime
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY --from=backend-deps /app/src/backend/node_modules ./node_modules
COPY src/backend/ ./src/backend/
COPY --from=frontend-build /app/src/frontend/dist ./public
EXPOSE 4000
CMD ["node", "src/backend/server.js"]
