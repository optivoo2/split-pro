# Playwright MCP – Troubleshooting

When you see this error in the MCP browser tools:

> Browser is already in use for ~/.cache/ms-playwright/mcp-chrome, use --isolated to run multiple instances of the same browser

It means multiple MCP servers are sharing the same Chrome user-data directory. Chrome writes a lock (Singleton*) and blocks other instances.

## Quick Fix

1) Reset any stale processes and lock files:

   - `bash scripts/mcp-reset-playwright.sh`

2) Start MCP in isolated mode (unique profile per instance):

   - `bash scripts/mcp-start-isolated.sh`

   Or run your own:

   - `mcp-server-playwright --isolated --headless --no-sandbox`
   - `npx @playwright/mcp@latest --isolated --headless --no-sandbox`

## Notes

- Only delete Singleton* files after stopping Chrome; removing them while Chrome runs can corrupt the profile.
- If an orchestrator auto-spawns multiple MCP servers, ensure all use `--isolated`.
- If you still hit errors, verify processes with:

  - `pgrep -a -f mcp-server-playwright`
  - `ps aux | grep -Ei "mcp-chrome|ms-playwright|mcp-server-playwright|playwright_chromium|google/chrome" | grep -Ev grep`

