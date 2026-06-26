---
"@inkeep/open-knowledge-app": patch
---

Fix Codex launches from the integrated terminal on Windows so prompts containing apostrophes are quoted for PowerShell instead of POSIX shells. The desktop terminal now starts with `pwsh.exe` on Windows and sends commands like `codex 'You''re ...'`, preventing Codex from splitting the prompt into unexpected CLI arguments.
