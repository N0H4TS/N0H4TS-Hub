#!/bin/sh
set -e

mkdir -p /app/data

# Start the internal metrics service in the background (127.0.0.1:8080)
node /app/internal/server.js &

# Start the main application
exec node /app/src/app.js
