#!/usr/bin/env node
// protect-secrets — PreToolUse guard.
// Denies any attempt to read, edit, write, or exfiltrate .env* files. These hold
// the Supabase service-role key (used by /api/submit) and the Anthropic API key;
// leaking them into context, the transcript, or a commit is a credential breach.
//
// Reads the PreToolUse hook JSON on stdin. Emits a deny decision when the
// targeted file — or a Bash command — references a .env secrets file.
// Stays silent (exit 0, no output) otherwise, so every other tool call proceeds.

const path = require("path");

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      },
    })
  );
  process.exit(0);
}

function isEnvFile(fp) {
  const base = path.basename(fp);
  // .env, .env.local, .env.production, foo.env, etc.
  return base === ".env" || base.startsWith(".env.") || base.endsWith(".env");
}

let raw = "";
try {
  raw = require("fs").readFileSync(0, "utf8");
} catch {
  process.exit(0); // no stdin → nothing to guard
}

let data;
try {
  data = JSON.parse(raw);
} catch {
  process.exit(0); // unparseable → don't block
}

const tool = data.tool_name || "";
const input = data.tool_input || {};

if (["Read", "Edit", "Write", "NotebookEdit"].includes(tool)) {
  const fp = input.file_path || input.notebook_path || "";
  if (fp && isEnvFile(fp)) {
    deny(
      `Blocked by protect-secrets: ${path.basename(fp)} holds the Supabase ` +
        `service-role and Anthropic API keys. Open it yourself outside Claude ` +
        `if you need to change it.`
    );
  }
} else if (tool === "Bash") {
  const cmd = input.command || "";
  // Match .env only in a path position (start, or after space / quote / = / slash)
  // so legitimate `process.env` references are not flagged.
  if (/(^|[\s/"'=])\.env\b/.test(cmd)) {
    deny(
      `Blocked by protect-secrets: this command references a .env secrets file. ` +
        `Run it yourself if you intend to expose those values.`
    );
  }
}

process.exit(0);
