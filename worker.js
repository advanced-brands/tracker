import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const databasePath = process.env.DATABASE_PATH || 'tracker.sqlite';
const pollIntervalMs = Number(process.env.WORKER_POLL_INTERVAL_MS || 1000);
const database = new DatabaseSync(databasePath);

database.exec('PRAGMA foreign_keys = ON');

const claimJob = database.prepare(`
  UPDATE jobs
  SET status = 'running',
      attempts = attempts + 1,
      started_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = (
    SELECT id
    FROM jobs
    WHERE status = 'pending'
      AND available_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      AND attempts < max_attempts
    ORDER BY created_at
    LIMIT 1
  )
  RETURNING id, type, payload, attempts, max_attempts
`);

const completeJob = database.prepare(`
  UPDATE jobs
  SET status = 'completed',
      completed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
      error = NULL
  WHERE id = ?
`);

const failJob = database.prepare(`
  UPDATE jobs
  SET status = CASE WHEN attempts < max_attempts THEN 'pending' ELSE 'failed' END,
      failed_at = CASE WHEN attempts >= max_attempts
        THEN strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        ELSE NULL
      END,
      available_at = CASE WHEN attempts < max_attempts
        THEN strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+30 seconds')
        ELSE available_at
      END,
      error = ?
  WHERE id = ?
`);

async function handleJob(job) {
  const payload = JSON.parse(job.payload);

  switch (job.type) {
    case 'ownership-verification':
      return handleOwnershipVerification(payload);
    case 'official-recovery-handoff':
      return handleOfficialRecoveryHandoff(payload);
    case 'device-enrolled':
      return handleDeviceEnrolled(payload);
    default:
      throw new Error(`Unsupported job type: ${job.type}`);
  }
}

function handleOwnershipVerification(payload) {
  if (!payload.ownerId || !payload.deviceId || !payload.checkId) {
    throw new Error('Ownership verification payload is missing required fields');
  }

  database.prepare(`
    UPDATE devices
    SET status = 'verified',
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND owner_id = ?
  `).run(payload.deviceId, payload.ownerId);

  database.prepare(`
    UPDATE ownership_checks
    SET status = 'completed',
        completed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND device_id = ? AND owner_id = ?
  `).run(payload.checkId, payload.deviceId, payload.ownerId);
}

function handleOfficialRecoveryHandoff(payload) {
  if (!payload.ownerId || !payload.deviceId || !payload.handoffId) {
    throw new Error('Official handoff payload is missing required fields');
  }

  database.prepare(`
    UPDATE devices
    SET status = 'recovery-ready',
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND owner_id = ?
  `).run(payload.deviceId, payload.ownerId);
}

function handleDeviceEnrolled(payload) {
  if (!payload.ownerId || !payload.deviceId) {
    throw new Error('Device enrollment payload is missing required fields');
  }

  const result = database.prepare(`
    SELECT id
    FROM devices
    WHERE id = ? AND owner_id = ?
  `).get(payload.deviceId, payload.ownerId);

  if (!result) {
    throw new Error('Device enrollment references an unknown device');
  }
}

export async function processOneJob() {
  const job = claimJob.get();
  if (!job) {
    return false;
  }

  try {
    await handleJob(job);
    completeJob.run(job.id);
  } catch (error) {
    const message = error instanceof Error ? error.stack || error.message : String(error);
    failJob.run(message, job.id);
  }

  return true;
}

let stopped = false;

async function run() {
  console.log(`Worker started; polling ${databasePath} every ${pollIntervalMs}ms`);

  while (!stopped) {
    await processOneJob();
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  database.close();
}

function stop() {
  stopped = true;
}

process.once('SIGINT', stop);
process.once('SIGTERM', stop);

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  await run();
}
