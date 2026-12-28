FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV NODE_ENV=development
EXPOSE 4200
CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]
