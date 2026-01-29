#!/bin/sh
set -e

echo "Running database migrations..."
pnpm db:migrate

echo "Starting application..."
exec node server.js
