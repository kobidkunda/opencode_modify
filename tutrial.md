OpenCode Deployment Walkthrough
Deployment Summary
Successfully deployed OpenCode on opencode.biolastic.co.in via Docker on port 3005.

Components
Docker Container: opencode-server (Node.js 20 based)
Port: 3005 (Internal) -> 3005 (Host)
Mounts:
/www -> /workspace/www (Full Web Root Access)
Config/Data -> Persistent volumes
Environment: Configured via .env file (Admin User)
Nginx Proxy: Reverse proxy handling SSL/HTTPS and WebSocket upgrades.
Verification Results
1. Health Check
Endpoint: http://localhost:3005/global/health
Result: ✅ Healthy (Returns {"healthy":true,...})
2. Access Methods verified
Web UI: https://opencode.biolastic.co.in
Login: admin / [PASSWORD] (from .env)
File System: Verified access to /workspace/www/wwwroot/opencode.biolastic.co.in inside container.
How to use
Web: Login to the URL above.
CLI: opencode attach https://opencode.biolastic.co.in
Files: Your projects in /www are available under /workspace/www in the IDE.