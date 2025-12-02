# Use Node 18
FROM node:18

WORKDIR /app

# Copy package.json first (for caching)
COPY package*.json ./

RUN npm install

# Copy rest of the files
COPY . .

EXPOSE 3000

CMD ["node", "server.js"]
