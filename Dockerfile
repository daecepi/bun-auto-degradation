# 1. Use the official Bun image as a base
FROM oven/bun:latest

# 2. Set the working directory inside the container
WORKDIR /usr/src/app

# 3. Copy package files and install dependencies
# This is done first to leverage Docker's layer caching.
# Dependencies are only re-installed if package.json or bun.lockb change.
COPY package.json bun.lockb* ./
RUN bun install --frozen-lockfile

# 4. Copy the rest of your application code
COPY . .

# 5. Expose the port your app will run on
EXPOSE 3000

# 6. Define the command to start your application
CMD ["bun", "run", "start"]
