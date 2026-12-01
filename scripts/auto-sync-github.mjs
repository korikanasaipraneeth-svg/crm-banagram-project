#!/usr/bin/env node
/**
 * Auto-syncs local code changes to GitHub whenever files are modified.
 * Watches the repository directory with a debounce window, then stages,
 * commits, and pushes changes to the configured remote branch.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const debounceArg = args.find((a) => a.startsWith('--debounce='));
const DEBOUNCE_MS = debounceArg
  ? Math.max(2000, Number(debounceArg.split('=')[1]) * 1000)
  : Number(process.env.AUTO_SYNC_DEBOUNCE_MS || 15000);

const REMOTE_NAME = process.env.AUTO_SYNC_REMOTE || 'origin';

const IGNORED_SEGMENTS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  '.next',
  '.turbo',
  'logs',
  'backups',
  'scratch',
  '.vscode',
  '.idea',
  '.system_generated',
]);

let debounceTimer = null;
let isSyncing = false;
let pendingSync = false;

function log(message) {
  const ts = new Date().toLocaleTimeString('en-GB', { hour12: false });
  console.log(`[${ts}] [github-auto-sync] ${message}`);
}

function shouldIgnore(relativePath) {
  if (!relativePath) return false;
  const normalized = relativePath.replace(/\\/g, '/');
  const parts = normalized.split('/');
  if (parts.some((part) => IGNORED_SEGMENTS.has(part))) {
    return true;
  }
  const base = parts[parts.length - 1];
  if (base.startsWith('.env') || base.endsWith('.log') || base.endsWith('.tmp') || base.endsWith('.swp')) {
    return true;
  }
  return false;
}

async function runGit(gitArgs) {
  const { stdout, stderr } = await execFileAsync('git', gitArgs, {
    cwd: REPO_ROOT,
    windowsHide: true,
    maxBuffer: 10 * 1024 * 1024,
  });
  return { stdout: stdout.trim(), stderr: stderr.trim() };
}

async function getCurrentBranch() {
  const { stdout } = await runGit(['rev-parse', '--abbrev-ref', 'HEAD']);
  return stdout || 'main';
}

function buildCommitMessage(porcelainOutput) {
  const lines = porcelainOutput
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter(Boolean);

  const files = lines.map((line) => line.slice(3).trim().replace(/^"|"$/g, ''));
  const preview = files.slice(0, 3).map((f) => path.basename(f)).join(', ');
  const extra = files.length > 3 ? ` (+${files.length - 3} more)` : '';
  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

  return `chore(auto-sync): update ${files.length} file(s) [${preview}${extra}] - ${timestamp}`;
}

async function syncChanges() {
  if (isSyncing) {
    pendingSync = true;
    return;
  }

  isSyncing = true;
  try {
    const { stdout: status } = await runGit(['status', '--porcelain']);
    if (!status) {
      return;
    }

    const branch = await getCurrentBranch();
    const commitMessage = buildCommitMessage(status);

    log(`Changes detected. Staging and committing to ${branch}...`);
    await runGit(['add', '-A']);

    // Re-check staged diff in case only ignored/empty changes existed
    const { stdout: stagedStatus } = await runGit(['status', '--porcelain']);
    if (!stagedStatus) {
      return;
    }

    await runGit(['commit', '-m', commitMessage]);
    log(`Committed: "${commitMessage}"`);

    try {
      await runGit(['push', REMOTE_NAME, branch]);
      log(`Pushed to ${REMOTE_NAME}/${branch} successfully.`);
    } catch (pushErr) {
      log(`Push rejected or failed, attempting rebase from ${REMOTE_NAME}/${branch}...`);
      await runGit(['pull', '--rebase', REMOTE_NAME, branch]);
      await runGit(['push', REMOTE_NAME, branch]);
      log(`Rebased and pushed to ${REMOTE_NAME}/${branch} successfully.`);
    }
  } catch (err) {
    const details = err?.stderr || err?.message || String(err);
    log(`Sync error: ${details}`);
  } finally {
    isSyncing = false;
    if (pendingSync) {
      pendingSync = false;
      scheduleSync('queued change');
    }
  }
}

function scheduleSync(reason) {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    syncChanges();
  }, DEBOUNCE_MS);
  log(`Change detected (${reason}). Syncing in ${Math.round(DEBOUNCE_MS / 1000)}s...`);
}

async function start() {
  try {
    const { stdout: remoteUrl } = await runGit(['remote', 'get-url', REMOTE_NAME]);
    const branch = await getCurrentBranch();
    log(`Watching: ${REPO_ROOT}`);
    log(`Target:   ${REMOTE_NAME} -> ${remoteUrl} (branch: ${branch})`);
    log(`Debounce: ${Math.round(DEBOUNCE_MS / 1000)}s`);
  } catch (err) {
    console.error(`Failed to initialize git watcher in ${REPO_ROOT}:`, err?.message || err);
    process.exit(1);
  }

  // Sync any pre-existing uncommitted changes on startup
  await syncChanges();

  const watcher = fs.watch(REPO_ROOT, { recursive: true }, (_eventType, filename) => {
    if (!filename || shouldIgnore(filename)) {
      return;
    }
    scheduleSync(filename);
  });

  watcher.on('error', (err) => {
    log(`Watcher error: ${err?.message || err}`);
  });

  const shutdown = () => {
    log('Stopping GitHub auto-sync watcher...');
    if (debounceTimer) clearTimeout(debounceTimer);
    watcher.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
