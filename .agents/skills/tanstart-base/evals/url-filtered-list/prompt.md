---
tags: [skill-creator]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Add a /projects page that lists projects from the backend (GET /projects?q=&status=&page=, public, returns {items: [{id, name, status}], total}). I want to search by name, filter by status and page through it, and be able to share the link. Also show a small box with totals per status from GET /projects/stats, which is slow, about 2 seconds.
