---
tags: [skill-creator]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Our partner company has its own login API and their people need to sign in to the web app too. POST {url}/login with {username, password} (username is the email) returns {token, refreshToken, expiresIn (seconds), user: {id, fullName, email}}. POST {url}/token/refresh with {refreshToken} returns {token, refreshToken, expiresIn}. Wrong credentials or a dead refresh token give 403. Add it next to the existing options.
