FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN ./node_modules/.bin/nest build
RUN ls dist/
EXPOSE 3001
CMD ["node", "dist/main"]
