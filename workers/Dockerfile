FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
COPY workers ./workers
ENV NODE_ENV=production
CMD ["npm","run","worker"]

