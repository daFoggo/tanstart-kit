---
tags: [skill-creator]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Add a notes page. A signed-in user sees their own notes and can add one (max 200 characters). The backend has GET /notes returning [{id, text}] and POST /notes with {text}, both with the bearer token.
