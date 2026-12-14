FROM node:22-alpine
# Links the image to the repository so the pipeline may push it to ghcr.io
LABEL org.opencontainers.image.source=https://github.com/Nayanabenny/cats-vs-dogs
WORKDIR /app
ENV NODE_ENV=production
COPY app/package*.json ./
RUN npm ci --omit=dev
COPY app/ .
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION
USER node
EXPOSE 3000
CMD ["node", "server.js"]
