/**
 * Phase 5.5.29A Test Suite
 * Automated Canary Runner Preparation and Pause/Resume Validation
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { CanaryRunner, STAGING_TENANTS, SYNTHETIC_WORKLOAD } = require('../integration/canary-runner');
const { shadowRunner } = require('../integration/shadow-runner');

// Temporary test state files
const TEST_STATE_FILE = path.resolve(__dirname, '../storage/test-canary-state.json');
const TEST_METRICS_FILE = path.resolve(__dirname, '../storage/test-canary-metrics.jsonl');

// Helper to pause execution
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

test('PHASE 5.5.29A: Automated Canary Runner Preparation & Pause/Resume Validation', async (t) => {
  // Ensure test salt is set
  process.env.CHATBOT_TELEMETRY_SALT = process.env.CHATBOT_TELEMETRY_SALT || 'phase5529a_test_salt_secret_32bytes_12345';

  t.beforeEach(() => {
    // Clean up test files before each test
    if (fs.existsSync(TEST_STATE_FILE)) fs.unlinkSync(TEST_STATE_FILE);
    if (fs.existsSync(TEST_METRICS_FILE)) fs.unlinkSync(TEST_METRICS_FILE);
  });

  t.afterEach(() => {
    // Clean up test files after each test
    if (fs.existsSync(TEST_STATE_FILE)) fs.unlinkSync(TEST_STATE_FILE);
    if (fs.existsSync(TEST_METRICS_FILE)) fs.unlinkSync(TEST_METRICS_FILE);
  });

  // =========================================================================
  // 1. Session Lifecycle Controls (Start, Pause, Resume, Stop)
  // =========================================================================
  await t.test('1. Session Lifecycle Controls (Start, Pause, Resume, Stop)', async (t2) => {
    
    await t2.test('1.1 Start session transitions status to RUNNING and dispatches initial query', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        queryIntervalMs: 500,
        snapshotIntervalMs: 1000
      });

      const status = runner.startSession({ label: 'test_start_session' });
      assert.strictEqual(status.status, 'RUNNING');
      assert.strictEqual(status.currentSession.label, 'test_start_session');
      assert.ok(status.currentSession.queriesDispatched >= 1);

      runner.stopSession();
    });

    await t2.test('1.2 Pause session halts active time accumulation and stops workload timer', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        queryIntervalMs: 200,
        snapshotIntervalMs: 500
      });

      runner.startSession({ label: 'test_pause_session' });
      await sleep(350); // Run for ~350ms

      const pausedStatus = runner.pauseSession();
      assert.strictEqual(pausedStatus.status, 'PAUSED');
      assert.strictEqual(pausedStatus.currentSession.status, 'PAUSED');

      const queriesAtPause = pausedStatus.currentSession.queriesDispatched;
      const activeSecsAtPause = pausedStatus.cumulativeSeconds;
      assert.ok(activeSecsAtPause > 0.2, 'Active time should reflect ~300ms');

      // Wait while paused and verify no queries run and active time does NOT advance
      await sleep(300);

      const statusAfterSleep = runner.getStatus();
      assert.strictEqual(statusAfterSleep.status, 'PAUSED');
      assert.strictEqual(statusAfterSleep.currentSession.queriesDispatched, queriesAtPause, 'Queries must NOT run while paused');
      assert.strictEqual(statusAfterSleep.cumulativeSeconds, activeSecsAtPause, 'Paused time must NOT be counted in cumulative hours');

      runner.stopSession();
    });

    await t2.test('1.3 Resume session accurately restarts active time without counting paused gap', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        queryIntervalMs: 150,
        snapshotIntervalMs: 500
      });

      runner.startSession({ label: 'test_resume_session' });
      await sleep(250); // Initial run

      runner.pauseSession();
      const pausedAtSecs = runner.getStatus().cumulativeSeconds;

      // Simulate a 400ms pause gap
      await sleep(400);

      const resumedStatus = runner.resumeSession();
      assert.strictEqual(resumedStatus.status, 'RUNNING');

      // Let it run for another 250ms
      await sleep(250);
      const postResumeStatus = runner.getStatus();

      assert.ok(postResumeStatus.cumulativeSeconds > pausedAtSecs + 0.15, 'Cumulative time must increase after resume');
      // Total elapsed wall-clock time was ~900ms, but active time must be strictly around ~500ms
      assert.ok(postResumeStatus.cumulativeSeconds < 0.75, 'Paused gap (400ms) must NOT be included in active observation');

      runner.stopSession();
    });

    await t2.test('1.4 Stop session safely transitions to IDLE and archives session record', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        queryIntervalMs: 200
      });

      runner.startSession({ label: 'test_stop_session' });
      await sleep(200);

      const stoppedStatus = runner.stopSession();
      assert.strictEqual(stoppedStatus.status, 'IDLE');
      assert.strictEqual(stoppedStatus.currentSession, null);
      assert.strictEqual(stoppedStatus.activeSessionsCount, 1);

      // Verify state file on disk contains archived session
      assert.ok(fs.existsSync(TEST_STATE_FILE));
      const fileData = JSON.parse(fs.readFileSync(TEST_STATE_FILE, 'utf8'));
      assert.strictEqual(fileData.sessions.length, 1);
      assert.strictEqual(fileData.sessions[0].status, 'STOPPED');
      assert.ok(fileData.sessions[0].activeSeconds > 0.1);
    });
  });

  // =========================================================================
  // 2. Persistence and Process Restart Survival
  // =========================================================================
  await t.test('2. Persistence and Process Restart Survival', async (t2) => {
    
    await t2.test('2.1 Cumulative observation seconds persist across runner reinstantiation', async () => {
      // First process run: accumulates ~300ms active observation
      const runner1 = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        queryIntervalMs: 200
      });

      runner1.startSession({ label: 'session_process_1' });
      await sleep(300);
      runner1.stopSession();

      const cumulativeBeforeRestart = runner1.getStatus().cumulativeSeconds;
      assert.ok(cumulativeBeforeRestart > 0.2);

      // Simulate process downtime
      await sleep(200);

      // Second process run: loads persisted state from disk
      const runner2 = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        queryIntervalMs: 200
      });

      const initialStatus2 = runner2.getStatus();
      assert.strictEqual(initialStatus2.status, 'IDLE');
      assert.strictEqual(initialStatus2.activeSessionsCount, 1);
      assert.strictEqual(initialStatus2.cumulativeSeconds, cumulativeBeforeRestart);

      // Resume another session and verify cumulative total accumulates seamlessly
      runner2.startSession({ label: 'session_process_2' });
      await sleep(300);
      runner2.stopSession();

      const finalStatus2 = runner2.getStatus();
      assert.strictEqual(finalStatus2.activeSessionsCount, 2);
      assert.ok(finalStatus2.cumulativeSeconds > cumulativeBeforeRestart + 0.2);
    });

    await t2.test('2.2 Metric snapshot JSONL log preserves historical records', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        snapshotIntervalMs: 100
      });

      runner.recordSnapshot({ event: 'SNAP_1' });
      runner.recordSnapshot({ event: 'SNAP_2' });

      assert.ok(fs.existsSync(TEST_METRICS_FILE));
      const lines = fs.readFileSync(TEST_METRICS_FILE, 'utf8').trim().split('\n');
      assert.strictEqual(lines.length, 2);

      const entry1 = JSON.parse(lines[0]);
      assert.strictEqual(entry1.event, 'SNAP_1');
      assert.ok(entry1.memory.heapUsedMb > 0);
      assert.ok(entry1.modelHashes.baseline110.length === 64);
      assert.ok(entry1.modelHashes.candidate140exp1.length === 64);
    });
  });

  // =========================================================================
  // 3. Workload Diversity & Isolation Invariants
  // =========================================================================
  await t.test('3. Workload Diversity & Isolation Invariants', async (t2) => {
    
    await t2.test('3.1 Workload covers all required languages and ERP reporting intents', () => {
      const languages = new Set(SYNTHETIC_WORKLOAD.map(w => w.lang));
      const intents = new Set(SYNTHETIC_WORKLOAD.map(w => w.intent));

      assert.ok(languages.has('en'), 'Must include English');
      assert.ok(languages.has('ta'), 'Must include Tamil Unicode');
      assert.ok(languages.has('ta-Latn'), 'Must include Tanglish');
      assert.ok(languages.has('mixed'), 'Must include Mixed code-switched');

      assert.ok(intents.has('GET_ACCOUNT_BALANCE'), 'Must cover GET_ACCOUNT_BALANCE');
      assert.ok(intents.has('GET_EMPLOYEE_SALES'), 'Must cover GET_EMPLOYEE_SALES');
      assert.ok(intents.has('GET_STOCK_LEVEL'), 'Must cover GET_STOCK_LEVEL');
      assert.ok(intents.has('OUT_OF_SCOPE'), 'Must cover out of scope boundary');
      assert.ok(intents.has('CLARIFICATION_REQUIRED'), 'Must cover clarification');
    });

    await t2.test('3.2 Tenants rotate strictly among approved non-production staging tenants', () => {
      assert.deepStrictEqual(STAGING_TENANTS, ['efs_test_db', 'cprofit_db']);
      assert.ok(!STAGING_TENANTS.includes('efs_live_db'));
      assert.ok(!STAGING_TENANTS.includes('energy_live_db'));
    });

    await t2.test('3.3 Workload queries maintain 100-entry telemetry ring-buffer cap and zero raw leaks', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        queryIntervalMs: 50
      });

      runner.startSession({ label: 'test_telemetry_isolation' });
      // Dispatch 15 queries quickly
      for (let i = 0; i < 15; i++) {
        runner._dispatchNextQuery();
      }
      runner.stopSession();

      const telemetry = shadowRunner.getTelemetry();
      assert.ok(telemetry.length <= 100, 'Ring buffer must never exceed 100 entries');
      for (const rec of telemetry) {
        assert.strictEqual(rec.rawMessage, undefined);
        assert.strictEqual(rec.cleanMessage, undefined);
        // Tenant reference is either 16 hex chars (HMAC) or null
        if (rec.tenantRef !== null) {
          assert.strictEqual(rec.tenantRef.length, 16);
        }
      }
    });
  });

  // =========================================================================
  // 4. Staging Trial Validation (Full Lifecycle Verification)
  // =========================================================================
  await t.test('4. Staging Trial Validation (Full Lifecycle Verification)', async (t2) => {
    
    await t2.test('4.1 Execute staging trial with start -> pause -> resume -> stop -> restart cycle', async () => {
      const trialRunner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        queryIntervalMs: 100,
        snapshotIntervalMs: 300
      });

      // 1. Start Trial
      trialRunner.startSession({ label: 'trial_run_alpha' });
      await sleep(450); // Initial trial active execution

      const activeQueriesPhase1 = trialRunner.getStatus().totalQueriesDispatched;
      assert.ok(activeQueriesPhase1 >= 3, 'Phase 1 should dispatch queries');

      // 2. Pause Trial
      trialRunner.pauseSession();
      const statusAtPause = trialRunner.getStatus();
      assert.strictEqual(statusAtPause.status, 'PAUSED');

      // 3. Confirm workload execution has stopped
      await sleep(300);
      assert.strictEqual(trialRunner.getStatus().totalQueriesDispatched, activeQueriesPhase1, 'No queries during pause');

      // 4. Resume Trial
      trialRunner.resumeSession();
      assert.strictEqual(trialRunner.getStatus().status, 'RUNNING');
      await sleep(350); // Second phase active execution

      const activeQueriesPhase2 = trialRunner.getStatus().totalQueriesDispatched;
      assert.ok(activeQueriesPhase2 > activeQueriesPhase1, 'Phase 2 should dispatch additional queries');

      // 5. Stop Trial
      trialRunner.stopSession();
      const trialSummary = trialRunner.getStatus();
      assert.strictEqual(trialSummary.status, 'IDLE');
      assert.strictEqual(trialSummary.activeSessionsCount, 1);

      // 6. Verify process restart loads trial metrics accurately
      const restartedRunner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE
      });

      const restartedStatus = restartedRunner.getStatus();
      assert.strictEqual(restartedStatus.cumulativeSeconds, trialSummary.cumulativeSeconds);
      assert.strictEqual(restartedStatus.totalQueriesDispatched, trialSummary.totalQueriesDispatched);
      assert.strictEqual(restartedStatus.activeSessionsCount, 1);
    });
  });
});

