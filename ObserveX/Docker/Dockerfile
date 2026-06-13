# Container image definition for the ObserveX Node.js application.
FROM node:20-alpine

WORKDIR /app

# Copy package definitions first for caching behavior
COPY package*.json ./

# Install dependencies (including dev if needed for build, but here we just need production)
RUN npm ci --only=production

# Copy application files
COPY . .

# Expose application port
EXPOSE 3000

# Run server
CMD ["node", "server.js"]
