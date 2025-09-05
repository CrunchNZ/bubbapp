FROM node:20-slim
WORKDIR /app
COPY package.json pnpm-lock.yaml* package-lock.json* yarn.lock* ./
RUN npm i -g pnpm && pnpm i --prod=false || npm i
COPY . .
RUN pnpm build || npm run build
CMD ["node", "dist/server.js"]
