FROM node:20-bullseye

# 1. Install Python 3, pip, and C++ build tools (required for bcrypt native bindings)
RUN apt-get update && apt-get install -y \
    python3 python3-pip python3-dev \
    build-essential \
    && ln -sf /usr/bin/python3 /usr/bin/python \
    && rm -rf /var/lib/apt/lists/*

# 2. Set the working directory inside the container
WORKDIR /app

# 3. Copy package.json to install dependencies first (Caching layer)
COPY package*.json ./

# 4. Install Node.js dependencies
# --legacy-peer-deps bypasses strict peer dependency version conflicts
RUN npm install --legacy-peer-deps

# 5. Install Python dependencies (Pandas, Scikit-Learn, NumPy)
RUN pip3 install pandas numpy scikit-learn

# 6. Copy the rest of your project files
COPY . .

# 7. Build frontend (Vite) AND backend (esbuild) → outputs to dist/
RUN npm run build

# 8. Expose the port your server listens on
EXPOSE 5000

# 9. Start the compiled production server (env vars come from Render dashboard)
CMD ["node", "dist/index.js"]
