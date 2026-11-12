# Stage 1: Build the React application
FROM node:18-alpine AS builder

WORKDIR /app

# Copy dependency specifications
COPY package*.json ./

# Install dependencies (using --legacy-peer-deps for MUI v4/v5 compatibility)
RUN npm install --legacy-peer-deps

# Copy application source code
COPY . .

# Build the production bundle
ENV CI=false
RUN npm run build

# Stage 2: Serve the production bundle with Nginx
FROM nginx:alpine

# Copy custom Nginx configuration supporting SPA client-side routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy build artifacts from builder stage
COPY --from=builder /app/build /usr/share/nginx/html

# Expose HTTP port
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
