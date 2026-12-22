#!/bin/bash
# Runs tsc --noEmit after editing .ts or .tsx files.
# Receives Claude Code PostToolUse JSON payload on stdin.

file_path=$(node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8")); process.stdout.write(d.tool_input.file_path||"")')

echo "$file_path" | grep -E '\.(tsx?|ts)$' && npx tsc --noEmit --pretty 2>&1 | head -20 || true
