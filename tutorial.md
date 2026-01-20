# OpenCode API Tutorial

Complete guide to using OpenCode via REST API and Web interface.

## Server Details

| Item | Value |
|------|-------|
| **URL** | `https://opencode.biolastic.co.in` |
| **Username** | `admin` |
| **Password** | `HRwNzCcxZoRYb27M` |
| **Port** | 3005 (internal) |

---

## Authentication

All API requests require HTTP Basic Auth:

```bash
curl -u admin:HRwNzCcxZoRYb27M https://opencode.biolastic.co.in/global/health
```

Or with header:
```bash
curl -H "Authorization: Basic YWRtaW46SFJ3TnpDY3hab1JZYjI3TQ==" https://opencode.biolastic.co.in/global/health
```

---

## API Endpoints

### 1. Health Check
```bash
GET /global/health

# Example:
curl -u admin:HRwNzCcxZoRYb27M https://opencode.biolastic.co.in/global/health

# Response:
{"healthy":true,"version":"1.1.25"}
```

### 2. List Projects
```bash
GET /project

# Example:
curl -u admin:HRwNzCcxZoRYb27M https://opencode.biolastic.co.in/project

# Response:
[
  {
    "id": "4950d1460e7166939a3d788a28593a64b2c8e3a2",
    "worktree": "/www/wwwroot/hr.biolastic.co.in/attandance_hr",
    "vcs": "git"
  }
]
```

### 3. Get Current Path
```bash
GET /path

# Example:
curl -u admin:HRwNzCcxZoRYb27M https://opencode.biolastic.co.in/path

# Response:
{
  "home": "/root",
  "state": "/root/.local/state/opencode",
  "config": "/root/.config/opencode",
  "worktree": "/",
  "directory": "/www/wwwroot"
}
```

### 4. Search Files
```bash
GET /find/file?query=<search_term>

# Example:
curl -u admin:HRwNzCcxZoRYb27M "https://opencode.biolastic.co.in/find/file?query=attandance"

# Response:
["hr.biolastic.co.in/attandance_hr/", "hr.biolastic.co.in/attandance_hr/app/"]
```

### 5. Get Configuration
```bash
GET /config

# Example:
curl -u admin:HRwNzCcxZoRYb27M https://opencode.biolastic.co.in/config
```

### 6. List Sessions
```bash
GET /session

# Example:
curl -u admin:HRwNzCcxZoRYb27M https://opencode.biolastic.co.in/session
```

### 7. Create New Session
```bash
POST /session
Content-Type: application/json

# Example:
curl -u admin:HRwNzCcxZoRYb27M -X POST \
  -H "Content-Type: application/json" \
  -d '{"projectId": "global"}' \
  https://opencode.biolastic.co.in/session
```

### 8. Send Message to Session
```bash
POST /session/{sessionId}/message
Content-Type: application/json

# Example:
curl -u admin:HRwNzCcxZoRYb27M -X POST \
  -H "Content-Type: application/json" \
  -d '{"content": "List files in current directory"}' \
  https://opencode.biolastic.co.in/session/SESSION_ID/message
```

### 9. Server Events (SSE)
```bash
GET /global/event

# Example (stream events):
curl -u admin:HRwNzCcxZoRYb27M -N https://opencode.biolastic.co.in/global/event
```

---

## Service Management

```bash
# Check status
systemctl status opencode

# Restart service
systemctl restart opencode

# View logs
journalctl -u opencode -f

# Stop service
systemctl stop opencode

# Start service
systemctl start opencode
```

---

## Custom Agents

Agents are stored in `/root/.config/opencode/agents/`

### Create a New Agent
Create a markdown file: `/root/.config/opencode/agents/my-agent.md`

```markdown
---
description: Description of what this agent does
mode: subagent
temperature: 0.2
tools:
  write: true
  edit: true
  bash: true
---

You are a specialized agent. Your job is to...
```

### Available Agents
- `@code-reviewer` - Code analysis
- `@api-designer` - API design
- `@security-auditor` - Security checks
- `@database-expert` - Database help
- `@devops-engineer` - DevOps tasks

### Use in Chat
Type `@agent-name` in the chat prompt to invoke an agent:
```
@code-reviewer analyze this function for bugs
```

---

## JavaScript/Node.js Examples

### Health Check
```javascript
const response = await fetch('https://opencode.biolastic.co.in/global/health', {
  headers: {
    'Authorization': 'Basic ' + btoa('admin:HRwNzCcxZoRYb27M')
  }
});
const data = await response.json();
console.log(data); // { healthy: true, version: "1.1.25" }
```

### List Projects
```javascript
const response = await fetch('https://opencode.biolastic.co.in/project', {
  headers: {
    'Authorization': 'Basic ' + btoa('admin:HRwNzCcxZoRYb27M')
  }
});
const projects = await response.json();
console.log(projects);
```

### Create Session and Send Message
```javascript
// Create session
const session = await fetch('https://opencode.biolastic.co.in/session', {
  method: 'POST',
  headers: {
    'Authorization': 'Basic ' + btoa('admin:HRwNzCcxZoRYb27M'),
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ projectId: 'global' })
}).then(r => r.json());

// Send message
const message = await fetch(`https://opencode.biolastic.co.in/session/${session.id}/message`, {
  method: 'POST',
  headers: {
    'Authorization': 'Basic ' + btoa('admin:HRwNzCcxZoRYb27M'),
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ content: 'Hello, analyze my code' })
}).then(r => r.json());
```

---

## Python Examples

```python
import requests
from requests.auth import HTTPBasicAuth

auth = HTTPBasicAuth('admin', 'HRwNzCcxZoRYb27M')
base_url = 'https://opencode.biolastic.co.in'

# Health check
response = requests.get(f'{base_url}/global/health', auth=auth)
print(response.json())

# List projects
response = requests.get(f'{base_url}/project', auth=auth)
print(response.json())

# Search files
response = requests.get(f'{base_url}/find/file', params={'query': 'index'}, auth=auth)
print(response.json())
```

---

## CLI Usage

Connect to the server from terminal:
```bash
opencode attach https://opencode.biolastic.co.in
```

---

## File Locations

| Path | Description |
|------|-------------|
| `/etc/systemd/system/opencode.service` | Systemd service file |
| `/root/.config/opencode/` | Configuration directory |
| `/root/.config/opencode/agents/` | Custom agents |
| `/www/wwwroot/` | Working directory (projects) |
| `/root/.local/state/opencode/` | State/sessions data |

---

## Troubleshooting

### Service won't start
```bash
journalctl -u opencode -n 50  # Check logs
systemctl status opencode     # Check status
```

### Config errors
Check agent files for correct YAML format:
```yaml
---
description: Must be a string
mode: subagent
tools:
  write: true   # Must be boolean, not string
  edit: false
  bash: true
---
```

### Reset service
```bash
systemctl stop opencode
rm -rf /root/.local/state/opencode/*
systemctl start opencode
```

---

## Multi-Project Session Monitor

Monitor OpenCode sessions across all your projects and get notifications via N8N/Telegram when tasks complete.

### Architecture

```
┌─────────────────┐     SSE      ┌─────────────────┐
│  OpenCode       │─────────────▶│  Monitor        │
│  Server         │              │  Service        │
└─────────────────┘              └────────┬────────┘
                                          │
                    ┌─────────────────────┼─────────────────────┐
                    │                     │                     │
                    ▼                     ▼                     ▼
        ┌───────────────────┐   ┌─────────────────┐   ┌─────────────────┐
        │ /etc/opencode-    │   │ Webhook POST    │   │ Session         │
        │ projects.json     │   │ to N8N          │   │ Metadata        │
        └───────────────────┘   └─────────────────┘   └─────────────────┘
```

### Quick Setup

**1. Configure Your Projects**

Edit `/etc/opencode-projects.json`:
```json
{
  "hr": {
    "name": "HR Attendance System",
    "path": "/www/wwwroot/hr.biolastic.co.in/attandance_hr",
    "git_branch": "main",
    "telegram_chat": "-1001234567890",
    "auto_merge": false
  },
  "api": {
    "name": "API v2",
    "path": "/www/wwwroot/apiv2.biolastic.co.in/dk",
    "git_branch": "development",
    "telegram_chat": "",
    "auto_merge": false
  }
}
```

**2. Configure Environment**

Edit `/www/wwwroot/opencode.biolastic.co.in/.env.monitor`:
```bash
# OpenCode Server
OPENCODE_URL=https://opencode.biolastic.co.in
OPENCODE_USERNAME=admin
OPENCODE_PASSWORD=HRwNzCcxZoRYb27M

# Webhooks
WEBHOOK_COMPLETE_URL=http://localhost:5678/webhook/opencode-complete

# Settings
COMPLETION_WAIT_MS=30000
DRY_RUN=false
```

**3. Start the Monitor**

```bash
# Start service
systemctl start opencode-monitor

# Check status
systemctl status opencode-monitor

# View logs
journalctl -u opencode-monitor -f
```

### Webhook Payload

When a session completes, the monitor sends:
```json
{
  "sessionId": "ses_abc123",
  "projectName": "HR Attendance System",
  "projectPath": "/www/wwwroot/hr.biolastic.co.in/attandance_hr",
  "projectKey": "hr",
  "title": "Fix Sentry issue #7202592428",
  "filesChanged": 3,
  "additions": 25,
  "deletions": 10,
  "gitPushSuccess": true,
  "isSuccess": true,
  "isFailed": false,
  "url": "https://opencode.biolastic.co.in/session/ses_abc123",
  "completedAt": "2026-01-20T06:30:00.000Z",
  "runtime": 145,
  "telegramChat": "-1001234567890",
  "autoMerge": false
}
```

### N8N Workflow Setup

**1. Create Webhook Trigger**

- Add "Webhook" node
- Set HTTP Method: POST
- Path: `opencode-complete`
- Authentication: None (or add if needed)

**2. Add Telegram Node**

- Chat ID: `{{ $json.telegramChat || 'YOUR_DEFAULT_CHAT_ID' }}`
- Text:
```
{{ $json.isSuccess ? '✅' : '❌' }} OpenCode: {{ $json.projectName }}

📋 {{ $json.title }}
📂 {{ $json.projectPath }}

📊 Changes:
• Files: {{ $json.filesChanged }}
• +{{ $json.additions }} / -{{ $json.deletions }}
• Git Push: {{ $json.gitPushSuccess ? '✅' : '❌' }}

⏱️ Runtime: {{ Math.floor($json.runtime / 60) }}m {{ $json.runtime % 60 }}s

🔗 {{ $json.url }}
```

### Adding New Projects

1. Edit `/etc/opencode-projects.json`
2. Add your project entry
3. No restart needed (config reloads on each event)

### Monitor Service Management

```bash
# Start/Stop/Restart
systemctl start opencode-monitor
systemctl stop opencode-monitor
systemctl restart opencode-monitor

# Enable on boot
systemctl enable opencode-monitor

# View logs
journalctl -u opencode-monitor -f
journalctl -u opencode-monitor -n 50
```

### Testing

**Dry Run Mode** (logs webhooks without sending):
```bash
# Edit .env.monitor
DRY_RUN=true

# Restart
systemctl restart opencode-monitor
```

**Test SSE Connection**:
```bash
cd /www/wwwroot/opencode.biolastic.co.in/monitor
node -e "
const EventSource = require('eventsource');
const es = new EventSource('https://opencode.biolastic.co.in/global/event', {
  headers: { 'Authorization': 'Basic YWRtaW46SFJ3TnpDY3hab1JZYjI3TQ==' }
});
es.onopen = () => { console.log('✅ SSE Connected'); es.close(); };
es.onerror = (e) => console.log('❌ Error:', e.message);
setTimeout(() => es.close(), 5000);
"
```

### File Locations

| Path | Description |
|------|-------------|
| `/etc/opencode-projects.json` | Project registry |
| `/www/wwwroot/opencode.biolastic.co.in/.env.monitor` | Environment config |
| `/www/wwwroot/opencode.biolastic.co.in/monitor/` | Monitor service |
| `/etc/systemd/system/opencode-monitor.service` | Systemd unit |
| `/tmp/opencode_sessions/` | Session metadata cache |

### Troubleshooting

**Monitor won't start:**
```bash
# Check logs
journalctl -u opencode-monitor -n 50

# Verify dependencies installed
cd /www/wwwroot/opencode.biolastic.co.in/monitor
npm install
```

**No webhook notifications:**
1. Check `.env.monitor` has correct `WEBHOOK_COMPLETE_URL`
2. Verify N8N webhook is active
3. Set `DRY_RUN=true` and check logs for payload

**SSE connection errors:**
```bash
# Check OpenCode is running
systemctl status opencode

# Test SSE manually
curl -u admin:HRwNzCcxZoRYb27M -N https://opencode.biolastic.co.in/global/event
```

