#!/usr/bin/env node

/**
 * OpenCode Multi-Project SSE Monitor v2
 * 
 * Monitors OpenCode sessions and sends webhook notifications on completion.
 * Uses hybrid approach: SSE for real-time events + polling for reliability.
 */

require('dotenv').config({ path: '/www/wwwroot/opencode.biolastic.co.in/.env.monitor' });

const EventSource = require('eventsource');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

// ============================================
// Configuration
// ============================================

const CONFIG = {
    opencode: {
        url: process.env.OPENCODE_URL || 'https://opencode.biolastic.co.in',
        username: process.env.OPENCODE_USERNAME || 'admin',
        password: process.env.OPENCODE_PASSWORD || '',
    },
    projectsConfigPath: process.env.PROJECTS_CONFIG_PATH || '/etc/opencode-projects.json',
    webhooks: {
        complete: process.env.WEBHOOK_COMPLETE_URL || '',
    },
    metadataDir: process.env.METADATA_DIR || '/tmp/opencode_sessions',

    // Timing (in milliseconds)
    pollIntervalMs: parseInt(process.env.POLL_INTERVAL_MS) || 5000,        // Poll every 5s
    inactivityTimeoutMs: parseInt(process.env.INACTIVITY_TIMEOUT_MS) || 15000, // 15s of no activity = complete

    // Flags
    dryRun: process.env.DRY_RUN === 'true',
    notifyAll: process.env.NOTIFY_ALL_COMPLETIONS === 'true',
};

const AUTH_HEADER = 'Basic ' + Buffer.from(`${CONFIG.opencode.username}:${CONFIG.opencode.password}`).toString('base64');

// ============================================
// Logging
// ============================================

const log = {
    info: (...args) => console.log(`[${new Date().toISOString()}] ℹ️ `, ...args),
    success: (...args) => console.log(`[${new Date().toISOString()}] ✅`, ...args),
    warn: (...args) => console.log(`[${new Date().toISOString()}] ⚠️ `, ...args),
    error: (...args) => console.error(`[${new Date().toISOString()}] ❌`, ...args),
};

// ============================================
// State Management
// ============================================

const sessions = new Map();        // sessionId -> { lastActivity, lastUpdate, notified, data }
const pendingWebhooks = new Set(); // Prevent duplicate webhooks

// ============================================
// Project Configuration
// ============================================

function loadProjectsConfig() {
    try {
        if (fs.existsSync(CONFIG.projectsConfigPath)) {
            return JSON.parse(fs.readFileSync(CONFIG.projectsConfigPath, 'utf8'));
        }
    } catch (error) {
        log.error('Failed to load projects config:', error.message);
    }
    return {};
}

function findProjectByPath(directory, projectsConfig) {
    for (const [key, project] of Object.entries(projectsConfig)) {
        if (directory && directory.startsWith(project.path)) {
            return { key, ...project };
        }
    }
    return null;
}

// ============================================
// OpenCode API
// ============================================

async function fetchSessions() {
    try {
        const response = await axios.get(`${CONFIG.opencode.url}/session`, {
            headers: { 'Authorization': AUTH_HEADER },
            timeout: 10000,
        });
        return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
        log.error('Failed to fetch sessions:', error.message);
        return [];
    }
}

async function fetchSession(sessionId) {
    try {
        const response = await axios.get(`${CONFIG.opencode.url}/session/${sessionId}`, {
            headers: { 'Authorization': AUTH_HEADER },
            timeout: 10000,
        });
        return response.data;
    } catch (error) {
        log.error(`Failed to fetch session ${sessionId}:`, error.message);
        return null;
    }
}

// ============================================
// Webhook
// ============================================

async function sendWebhook(payload) {
    if (!CONFIG.webhooks.complete) {
        log.warn('Webhook URL not configured');
        return false;
    }

    if (CONFIG.dryRun) {
        log.info('DRY RUN - Webhook payload:', JSON.stringify(payload, null, 2));
        return true;
    }

    try {
        log.info(`📤 Sending webhook: ${payload.title} | Files: ${payload.filesChanged} | +${payload.additions}/-${payload.deletions}`);
        await axios.post(CONFIG.webhooks.complete, payload, {
            headers: { 'Content-Type': 'application/json' },
            timeout: 15000,
        });
        log.success(`Webhook sent for session ${payload.sessionId}`);
        return true;
    } catch (error) {
        log.error(`Webhook failed: ${error.message}`);
        return false;
    }
}

// ============================================
// Session Completion Handler
// ============================================

async function handleCompletion(sessionId) {
    if (pendingWebhooks.has(sessionId)) return;
    pendingWebhooks.add(sessionId);

    const sessionState = sessions.get(sessionId);
    if (!sessionState || sessionState.notified) {
        pendingWebhooks.delete(sessionId);
        return;
    }

    // Fetch fresh session data
    const session = await fetchSession(sessionId);
    if (!session) {
        pendingWebhooks.delete(sessionId);
        return;
    }

    const projectsConfig = loadProjectsConfig();
    const project = findProjectByPath(session.directory, projectsConfig);

    const hasChanges = (session.summary?.files || 0) > 0;
    const shouldNotify = CONFIG.notifyAll || hasChanges;

    if (!shouldNotify) {
        log.info(`[${sessionId.slice(-8)}] Skipping notification (no file changes)`);
        sessionState.notified = true;
        pendingWebhooks.delete(sessionId);
        return;
    }

    const payload = {
        sessionId: session.id,
        projectName: project?.name || 'Unknown Project',
        projectPath: project?.path || session.directory,
        projectKey: project?.key || null,
        title: session.title || 'Untitled',
        directory: session.directory,
        filesChanged: session.summary?.files || 0,
        additions: session.summary?.additions || 0,
        deletions: session.summary?.deletions || 0,
        isSuccess: hasChanges,
        url: `${CONFIG.opencode.url}/session/${session.id}`,
        completedAt: new Date().toISOString(),
        runtime: Math.floor((session.time.updated - session.time.created) / 1000),
    };

    const success = await sendWebhook(payload);
    if (success) {
        sessionState.notified = true;
        log.success(`[${sessionId.slice(-8)}] Completed: ${payload.projectName} - ${payload.title}`);
    }

    pendingWebhooks.delete(sessionId);
}

// ============================================
// Polling Logic
// ============================================

async function pollSessions() {
    const now = Date.now();
    const apiSessions = await fetchSessions();
    const projectsConfig = loadProjectsConfig();

    for (const apiSession of apiSessions) {
        const sessionId = apiSession.id;
        const updatedAt = apiSession.time?.updated || 0;

        let state = sessions.get(sessionId);

        // New session
        if (!state) {
            state = {
                lastActivity: now,
                lastUpdate: updatedAt,
                notified: false,
                data: apiSession,
            };
            sessions.set(sessionId, state);

            const project = findProjectByPath(apiSession.directory, projectsConfig);
            log.info(`📋 [${sessionId.slice(-8)}] New: ${project?.name || 'Unknown'} - ${apiSession.title || 'Untitled'}`);
            continue;
        }

        // Session updated
        if (updatedAt > state.lastUpdate) {
            state.lastActivity = now;
            state.lastUpdate = updatedAt;
            state.data = apiSession;

            const files = apiSession.summary?.files || 0;
            if (files > 0) {
                log.info(`🔄 [${sessionId.slice(-8)}] Updated: ${files} files, +${apiSession.summary?.additions || 0}/-${apiSession.summary?.deletions || 0}`);
            }
        }

        // Check for inactivity completion
        const inactiveFor = now - state.lastActivity;
        if (!state.notified && inactiveFor >= CONFIG.inactivityTimeoutMs) {
            log.info(`🎯 [${sessionId.slice(-8)}] Inactive for ${Math.round(inactiveFor / 1000)}s, completing...`);
            handleCompletion(sessionId);
        }
    }
}

// ============================================
// SSE for Real-time Updates
// ============================================

function connectSSE() {
    const sseUrl = `${CONFIG.opencode.url}/global/event`;
    log.info(`Connecting to SSE: ${sseUrl}`);

    const es = new EventSource(sseUrl, {
        headers: { 'Authorization': AUTH_HEADER }
    });

    es.onopen = () => log.success('SSE connected');

    es.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);
            const payload = data.payload || data;
            const eventType = payload.type || '';
            const props = payload.properties || {};
            const sessionId = props.sessionID || props.session_id || props.id;

            if (eventType === 'server.connected') return;
            if (!sessionId) return;

            // Update activity timestamp
            const state = sessions.get(sessionId);
            if (state) {
                state.lastActivity = Date.now();
            }

            // Log significant events
            if (eventType.includes('idle')) {
                log.info(`⏸️  [${sessionId.slice(-8)}] Session idle`);
            }
        } catch (e) {
            // Ignore parse errors
        }
    };

    es.onerror = () => {
        log.warn('SSE error, reconnecting in 5s...');
        es.close();
        setTimeout(connectSSE, 5000);
    };

    return es;
}

// ============================================
// Main
// ============================================

function main() {
    log.info('='.repeat(50));
    log.info('OpenCode Monitor v2 Starting');
    log.info('='.repeat(50));
    log.info(`URL: ${CONFIG.opencode.url}`);
    log.info(`Webhook: ${CONFIG.webhooks.complete || 'Not configured'}`);
    log.info(`Poll interval: ${CONFIG.pollIntervalMs / 1000}s`);
    log.info(`Inactivity timeout: ${CONFIG.inactivityTimeoutMs / 1000}s`);
    log.info(`Notify all: ${CONFIG.notifyAll}`);
    log.info(`Dry run: ${CONFIG.dryRun}`);
    log.info('='.repeat(50));

    // Ensure metadata dir exists
    if (!fs.existsSync(CONFIG.metadataDir)) {
        fs.mkdirSync(CONFIG.metadataDir, { recursive: true });
    }

    // Start SSE connection
    connectSSE();

    // Start polling
    log.info(`Starting polling every ${CONFIG.pollIntervalMs / 1000}s...`);
    pollSessions(); // Initial poll
    setInterval(pollSessions, CONFIG.pollIntervalMs);
}

// Graceful shutdown
process.on('SIGTERM', () => { log.info('Shutting down...'); process.exit(0); });
process.on('SIGINT', () => { log.info('Shutting down...'); process.exit(0); });

main();
