# One image for the whole app: builds the React client, then runs Express, which serves it.
FROM node:24-alpine AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/src ./src
COPY --from=client /app/client/dist /app/client/dist
USER node
EXPOSE 5000
# MONGODB_URI and JWT_SECRET are given when the container starts, never stored in the image
CMD ["node", "src/index.js"]
