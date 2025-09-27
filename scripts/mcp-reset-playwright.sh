#!/usr/bin/env bash
set -euo pipefail

echo "== Playwright MCP reset =="

echo "-- Processes before --"
ps aux | grep -Ei "mcp-chrome|ms-playwright|mcp-server-playwright|playwright_chromium|google/chrome" | grep -Ev grep || true

echo "-- Killing MCP Playwright servers and Chrome tied to mcp-chrome --"
pkill -f mcp-server-playwright || true
pkill -f "/opt/google/chrome/chrome.*mcp-chrome" || true
pkill -f "ms-playwright/mcp-chrome" || true
pkill -f "playwright_chromiumdev_profile" || true

sleep 1

echo "-- Processes after kill --"
ps aux | grep -Ei "mcp-chrome|ms-playwright|mcp-server-playwright|playwright_chromium|google/chrome" | grep -Ev grep || true

MCP_CACHE_DIR="${HOME:-/root}/.cache/ms-playwright/mcp-chrome"
if [ -d "$MCP_CACHE_DIR" ]; then
  echo "-- Removing stale lock files in $MCP_CACHE_DIR --"
  rm -f "$MCP_CACHE_DIR"/Singleton* || true
  ls -la "$MCP_CACHE_DIR" || true
else
  echo "-- MCP cache dir not found: $MCP_CACHE_DIR --"
fi

echo "== Reset complete =="

