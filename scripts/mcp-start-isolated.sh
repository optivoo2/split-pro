#!/usr/bin/env bash
set -euo pipefail

echo "== Starting Playwright MCP (isolated) =="
echo "This uses a unique profile per instance to avoid chrome lock contention."

# Prefer locally installed npx if available
if command -v npx >/dev/null 2>&1; then
  exec npx @playwright/mcp@latest --isolated --headless --no-sandbox
else
  echo "npx not found. Please install Node.js/npm or start your MCP with:"
  echo "  mcp-server-playwright --isolated --headless --no-sandbox"
  exit 1
fi

