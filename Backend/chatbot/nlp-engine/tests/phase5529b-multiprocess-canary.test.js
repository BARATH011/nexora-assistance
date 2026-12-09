/**
 * Phase 5.5.29B Test Suite
 * Multi-Process Canary State Synchronization and Trial Evidence Recovery
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { CanaryRunner } = require('../integration/canary-runner');

// Temporary test state paths
const TEST_STORAGE_DIR = path.resolve(__dirname, '../storage');
const TEST_STATE_FILE = path.join(TEST_STORAGE_DIR, 'test-sync-state.json');
const TEST_METRICS_FILE = path.join(TEST_STORAGE_DIR, 'test-sync-metrics.jsonl');
const TEST_CONTROL_FILE = path.join(TEST_STORAGE_DIR, 'test-sync-control.json');

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

test('PHASE 5.5.29B: Multi-Process Canary State Synchronization & IPC Controls', async (t) => {
  // Ensure environment salt is configured
  process.env.CHATBOT_TELEMETRY_SALT = process.env.CHATBOT_TELEMETRY_SALT || 'phase5529b_test_salt_secret_32bytes_12345';

  t.beforeEach(() => {
    if (fs.existsSync(TEST_STATE_FILE)) fs.unlinkSync(TEST_STATE_FILE);
    if (fs.existsSync(TEST_METRICS_FILE)) fs.unlinkSync(TEST_METRICS_FILE);
    if (fs.existsSync(TEST_CONTROL_FILE)) fs.unlinkSync(TEST_CONTROL_FILE);
  });

  t.afterEach(() => {
    if (fs.existsSync(TEST_STATE_FILE)) fs.unlinkSync(TEST_STATE_FILE);
    if (fs.existsSync(TEST_METRICS_FILE)) fs.unlinkSync(TEST_METRICS_FILE);
    if (fs.existsSync(TEST_CONTROL_FILE)) fs.unlinkSync(TEST_CONTROL_FILE);
  });

  // =========================================================================
  // 1. Cross-Process Control Signaling & Acknowledgement
  // =========================================================================
  await t.test('1. Cross-Process Control Signaling & Acknowledgement', async (t2) => {
    
    await t2.test('1.1 Separate-process status read accurately reflects active runner state', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        queryIntervalMs: 200
      });

      runner.startSession({ label: 'live_test_session' });
      await sleep(150);

      // Separate reader simulating another terminal
      const reader = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      const status = reader.getStatus();
      assert.strictEqual(status.status, 'RUNNING');
      assert.strictEqual(status.runnerAlive, true);
      assert.strictEqual(status.runnerPid, process.pid);
      assert.ok(status.totalQueriesDispatched >= 1);

      runner.stopSession();
    });

    await t2.test('1.2 Separate-process pause via IPC control file is acknowledged and halts workload', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        queryIntervalMs: 150
      });

      runner.startSession({ label: 'test_ipc_pause' });
      await sleep(200);

      // Separate controller simulating another terminal CLI
      const controller = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      // Send IPC pause command
      const ack = await controller.sendControlCommand('PAUSE', { timeoutMs: 3000 });
      assert.strictEqual(ack.acknowledged, true);

      // Verify runner transitioned to PAUSED
      const postPauseStatus = controller.getStatus();
      assert.strictEqual(postPauseStatus.status, 'PAUSED');

      const queriesAtPause = postPauseStatus.totalQueriesDispatched;
      await sleep(350); // Wait while paused

      // Confirm no additional queries dispatched
      const finalStatus = controller.getStatus();
      assert.strictEqual(finalStatus.totalQueriesDispatched, queriesAtPause);

      runner.stopSession();
    });

    await t2.test('1.3 Separate-process resume via IPC restarts workload without query duplication', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        queryIntervalMs: 150
      });

      runner.startSession({ label: 'test_ipc_resume' });
      await sleep(150);
      runner.pauseSession();

      const controller = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      const ack = await controller.sendControlCommand('RESUME', { timeoutMs: 3000 });
      assert.strictEqual(ack.acknowledged, true);

      await sleep(300); // Allow resumed queries to dispatch
      const postResumeStatus = controller.getStatus();
      assert.strictEqual(postResumeStatus.status, 'RUNNING');
      assert.ok(postResumeStatus.totalQueriesDispatched >= 2);

      runner.stopSession();
    });

    await t2.test('1.4 Separate-process stop releases observers, archives session, and flushes state', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        queryIntervalMs: 150
      });

      runner.startSession({ label: 'test_ipc_stop' });
      await sleep(150);

      const controller = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      const ack = await controller.sendControlCommand('STOP', { timeoutMs: 3000 });
      assert.strictEqual(ack.acknowledged, true);

      const postStopStatus = controller.getStatus();
      assert.strictEqual(postStopStatus.status, 'IDLE');
      assert.strictEqual(postStopStatus.archivedSessionsCount, 1);
      assert.strictEqual(postStopStatus.currentSession, null);
    });
  });

  // =========================================================================
  // 2. Query-Counter Accuracy & Atomic Persistence
  // =========================================================================
  await t.test('2. Query-Counter Accuracy & Atomic Persistence', async (t2) => {
    
    await t2.test('2.1 Query counter persists to disk immediately upon query dispatch', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        queryIntervalMs: 100
      });

      runner.startSession({ label: 'test_query_persistence' });
      await sleep(250); // Expect ~2-3 queries

      // Read raw file directly from disk without using runner instance
      const rawData = JSON.parse(fs.readFileSync(TEST_STATE_FILE, 'utf8'));
      assert.ok(rawData.totalQueriesDispatched >= 2, 'On-disk counter must be immediately updated');
      assert.strictEqual(rawData.currentSession.queriesDispatched, rawData.totalQueriesDispatched);

      runner.stopSession();
    });

    await t2.test('2.2 Atomic file writes survive simulated concurrent read/write access', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      runner.startSession({ label: 'atomic_test' });

      // Dispatch 10 rapid concurrent writes
      const writePromises = [];
      for (let i = 0; i < 10; i++) {
        writePromises.push(new Promise((resolve) => {
          runner.recordSnapshot({ event: `CONCURRENT_TEST_${i}` });
          resolve();
        }));
      }
      await Promise.all(writePromises);

      // Verify file is strictly valid uncorrupted JSON
      const raw = fs.readFileSync(TEST_STATE_FILE, 'utf8');
      assert.doesNotThrow(() => JSON.parse(raw));
      const parsed = JSON.parse(raw);
      assert.ok(parsed.version >= 10);

      runner.stopSession();
    });
  });

  // =========================================================================
  // 3. Process Identity, Heartbeat Expiration & Stale Recovery
  // =========================================================================
  await t.test('3. Process Identity, Heartbeat Expiration & Stale Recovery', async (t2) => {
    
    await t2.test('3.1 Stale heartbeat triggers orphan detection and prevents phantom downtime accumulation', async () => {
      // Simulate state file left by an ungracefully terminated process from 1 hour ago
      const staleTimestamp = Date.now() - 3600000; // 1 hour ago
      const lastHeartbeatTime = staleTimestamp + 60000; // heartbeat stopped after 1 minute

      const orphanedState = {
        version: 1,
        cumulativeObservationSeconds: 100,
        targetSeconds: 259200,
        totalQueriesDispatched: 5,
        totalErrors: 0,
        sessions: [],
        currentSession: {
          id: 'orphaned_session_999',
          label: 'crashed_session',
          isTrial: false,
          startedAt: new Date(staleTimestamp).toISOString(),
          lastActiveTimestamp: staleTimestamp,
          lastHeartbeat: new Date(lastHeartbeatTime).toISOString(),
          runnerPid: 999999, // Dead PID
          runnerInstanceId: 'dead_instance_abc',
          status: 'RUNNING',
          activeSeconds: 0,
          queriesDispatched: 5
        }
      };

      fs.writeFileSync(TEST_STATE_FILE, JSON.stringify(orphanedState, null, 2), 'utf8');

      const recoveryRunner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      // Starting a new session must detect the dead process, reconcile it up to last heartbeat (60s), and NOT add 3600s phantom time
      recoveryRunner.startSession({ label: 'clean_new_session' });

      const stateAfterRecovery = recoveryRunner._loadState();
      assert.strictEqual(stateAfterRecovery.sessions.length, 1);
      const archivedSession = stateAfterRecovery.sessions[0];
      assert.strictEqual(archivedSession.id, 'orphaned_session_999');
      assert.strictEqual(archivedSession.status, 'STOPPED');
      assert.ok(archivedSession.activeSeconds <= 66, 'Active seconds must be capped by last heartbeat (60s), NOT 3600s phantom time');

      recoveryRunner.stopSession();
    });

    await t2.test('3.2 Protection against PID reuse verified via heartbeat freshness and instance UUID', () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      // Synthetic session with current process.pid but expired heartbeat from 5 minutes ago
      const fakeSession = {
        runnerPid: process.pid,
        runnerInstanceId: 'different_instance_token',
        lastHeartbeat: new Date(Date.now() - 300000).toISOString()
      };

      // Despite PID being alive (our current process), expired heartbeat correctly identifies it as stale
      assert.strictEqual(runner.isProcessAlive(fakeSession), false);
    });
  });

  // =========================================================================
  // 4. Evidence Separation: Diagnostic Trials vs Formal 72h Counter
  // =========================================================================
  await t.test('4. Evidence Separation: Diagnostic Trials vs Formal 72h Counter', async (t2) => {
    
    await t2.test('4.1 Diagnostic trial execution accumulates strictly into diagnosticTrialSeconds, leaving 72h formal counter at 0.00', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        queryIntervalMs: 100
      });

      // Start trial session
      runner.startSession({ label: 'trial_quick_test', isTrial: true });
      await sleep(250);
      runner.stopSession();

      const status = runner.getStatus();
      assert.strictEqual(status.cumulativeHours, 0.0000, 'Formal 72h counter must remain exactly 0.0000');
      assert.strictEqual(status.cumulativeSeconds, 0.0, 'Formal 72h seconds must remain exactly 0.0');
      assert.ok(status.diagnosticTrialSeconds > 0.2, 'Trial seconds must be tracked in diagnosticTrialSeconds');
      assert.ok(status.diagnosticTrialHours > 0.0000);
    });

    await t2.test('4.2 Reconciled trial_30min historical evidence remains preserved in session history', () => {
      // Create state with reconciled trial_30min
      const stateWithHistoricalTrial = {
        version: 1,
        cumulativeObservationSeconds: 0,
        diagnosticTrialSeconds: 1393.852,
        targetSeconds: 259200,
        totalQueriesDispatched: 46,
        totalErrors: 0,
        sessions: [
          {
            id: 'session_1793701462314_a8300147',
            label: 'trial_30min',
            isTrial: true,
            startedAt: '2026-11-03T10:24:22.314Z',
            pausedAt: '2026-11-03T10:47:36.166Z',
            activeSeconds: 1393.852,
            queriesDispatched: 46,
            errorsCount: 0,
            status: 'PAUSED'
          }
        ],
        currentSession: null
      };

      fs.writeFileSync(TEST_STATE_FILE, JSON.stringify(stateWithHistoricalTrial, null, 2), 'utf8');

      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      const status = runner.getStatus();
      assert.strictEqual(status.cumulativeHours, 0.0000);
      assert.strictEqual(status.diagnosticTrialHours, 0.3872);
      assert.strictEqual(status.diagnosticTrialSeconds, 1393.9);
      assert.strictEqual(status.totalQueriesDispatched, 46);
      assert.strictEqual(status.archivedSessionsCount, 1);
    });
  });
});

