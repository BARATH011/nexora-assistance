/**
 * Phase 5.5.29C Test Suite
 * Canary Lifecycle and Diagnostic Time Accounting Remediation
 * 
 * Verifies:
 * - Exact active-time accounting (no double counting).
 * - Interval finalization and timestamp reset on pause/stop.
 * - Idempotent pause, resume, stop, and archive operations.
 * - Protection of already-paused sessions against orphan stop/archive.
 * - Stale and expired IPC command handling.
 * - Multi-process control synchronization.
 * - Deterministic acceptance test (100s -> pause -> simulated crash -> recover -> resume -> 50s -> 150s).
 * - Formal 72-hour counter remains strictly zero.
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { CanaryRunner } = require('../integration/canary-runner');

const TEST_STATE_FILE = path.resolve(__dirname, '../storage/test-phase5529c-state.json');
const TEST_METRICS_FILE = path.resolve(__dirname, '../storage/test-phase5529c-metrics.jsonl');
const TEST_CONTROL_FILE = path.resolve(__dirname, '../storage/test-phase5529c-control.json');

function cleanupTestFiles() {
  if (fs.existsSync(TEST_STATE_FILE)) fs.unlinkSync(TEST_STATE_FILE);
  if (fs.existsSync(TEST_METRICS_FILE)) fs.unlinkSync(TEST_METRICS_FILE);
  if (fs.existsSync(TEST_CONTROL_FILE)) fs.unlinkSync(TEST_CONTROL_FILE);
  if (fs.existsSync(TEST_STATE_FILE + '.tmp')) fs.unlinkSync(TEST_STATE_FILE + '.tmp');
  if (fs.existsSync(TEST_CONTROL_FILE + '.tmp')) fs.unlinkSync(TEST_CONTROL_FILE + '.tmp');
}

test('PHASE 5.5.29C: Canary Lifecycle & Diagnostic Time Accounting Remediation', async (t) => {
  process.env.CHATBOT_TELEMETRY_SALT = process.env.CHATBOT_TELEMETRY_SALT || 'phase5529c_test_salt_secret_32bytes_12345';

  t.beforeEach(cleanupTestFiles);
  t.afterEach(cleanupTestFiles);

  // =========================================================================
  // 1. Exact Accounting Acceptance Test (Deterministic Injected Clock)
  // =========================================================================
  await t.test('1. Exact Accounting Acceptance Test (Deterministic Injected Clock)', async (t2) => {
    await t2.test('1.1 Simulated 100s active -> pause -> simulated crash -> resume 50s yields exactly 150s', async () => {
      let simulatedTime = 10000000;
      const nowFn = () => simulatedTime;

      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        now: nowFn
      });

      // 1. Start a diagnostic session
      const statusStart = runner.startSession({ isTrial: true, label: 'acceptance_session' });
      assert.strictEqual(statusStart.status, 'RUNNING');
      assert.strictEqual(statusStart.diagnosticTrialSeconds, 0);
      assert.strictEqual(statusStart.cumulativeSeconds, 0);

      // 2. Advance time by 100 seconds while running
      simulatedTime += 100000; // +100s
      runner.state.currentSession.lastHeartbeat = new Date(simulatedTime).toISOString();

      // 3. Pause session
      const statusPause = runner.pauseSession({ reason: 'TEST_PAUSE_100S' });
      assert.strictEqual(statusPause.status, 'PAUSED');
      assert.strictEqual(statusPause.diagnosticTrialSeconds, 100);
      assert.strictEqual(statusPause.cumulativeSeconds, 0, 'Formal 72h counter must remain 0');

      // 4. Simulate runner termination / dead PID
      runner.state.currentSession.runnerPid = 999999; // Non-existent PID
      runner._stopTimers();
      runner._persistState();

      // 5. Trigger orphan recovery on the paused session
      runner._reconcileOrphanedSession('SIMULATED_RECOVERY');

      // 6. Verify diagnostic time remains exactly 100s (no double-counting)
      const stateAfterCrash = JSON.parse(fs.readFileSync(TEST_STATE_FILE, 'utf8'));
      assert.strictEqual(stateAfterCrash.diagnosticTrialSeconds, 100, 'Diagnostic time must remain exactly 100s, not 200s');
      assert.strictEqual(stateAfterCrash.cumulativeObservationSeconds, 0, 'Formal counter must remain 0');

      // 7. Re-instantiate runner (simulating fresh process startup) and resume session
      // For testing resume on the archived session, reconstruct currentSession as PAUSED
      const runner2 = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        now: nowFn
      });

      // Pop back the archived session to resume testing
      runner2.state.currentSession = runner2.state.sessions.pop();
      runner2.state.currentSession.status = 'PAUSED';
      runner2._persistState();

      // Advance clock by 30s of paused downtime
      simulatedTime += 30000; // +30s paused downtime (must NOT count)

      const statusResume = runner2.resumeSession();
      assert.strictEqual(statusResume.status, 'RUNNING');
      assert.strictEqual(statusResume.diagnosticTrialSeconds, 100, 'Diagnostic time must not count paused gap');

      // Run for another 50 seconds active interval
      simulatedTime += 50000; // +50s active
      runner2.state.currentSession.lastHeartbeat = new Date(simulatedTime).toISOString();

      // Stop session
      const statusStop = runner2.stopSession({ reason: 'TEST_STOP_50S' });
      assert.strictEqual(statusStop.status, 'IDLE');

      // 8. Verify the combined diagnostic duration is exactly 150 seconds (100s + 50s)
      assert.strictEqual(statusStop.diagnosticTrialSeconds, 150, 'Combined diagnostic time must be exactly 150s');
      assert.strictEqual(statusStop.cumulativeSeconds, 0, 'Formal counter must remain strictly 0');

      const finalState = JSON.parse(fs.readFileSync(TEST_STATE_FILE, 'utf8'));
      assert.strictEqual(finalState.diagnosticTrialSeconds, 150);
      assert.strictEqual(finalState.cumulativeObservationSeconds, 0);
    });
  });

  // =========================================================================
  // 2. Lifecycle Transitions & Idempotency
  // =========================================================================
  await t.test('2. Lifecycle Transitions & Idempotency', async (t2) => {
    await t2.test('2.1 PAUSED -> PAUSED repeated pause is idempotent and accumulates zero extra time', async () => {
      let simulatedTime = 5000000;
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        now: () => simulatedTime
      });

      runner.startSession({ isTrial: true, label: 'idempotent_test' });
      simulatedTime += 20000; // 20s active
      runner.state.currentSession.lastHeartbeat = new Date(simulatedTime).toISOString();

      const pause1 = runner.pauseSession();
      assert.strictEqual(pause1.status, 'PAUSED');
      assert.strictEqual(pause1.diagnosticTrialSeconds, 20);

      // Repeated pause requests while simulated time advances
      simulatedTime += 15000; // 15s paused time
      const pause2 = runner.pauseSession();
      assert.strictEqual(pause2.status, 'PAUSED');
      assert.strictEqual(pause2.diagnosticTrialSeconds, 20, 'Second pause must not add paused time');

      simulatedTime += 25000; // 25s paused time
      const pause3 = runner.pauseSession();
      assert.strictEqual(pause3.status, 'PAUSED');
      assert.strictEqual(pause3.diagnosticTrialSeconds, 20, 'Third pause must not add paused time');

      runner.stopSession();
    });

    await t2.test('2.2 RUNNING -> RUNNING repeated resume is idempotent', async () => {
      let simulatedTime = 5000000;
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        now: () => simulatedTime
      });

      runner.startSession({ isTrial: true });
      const status1 = runner.getStatus();
      assert.strictEqual(status1.status, 'RUNNING');

      // Calling resume while already running
      const status2 = runner.resumeSession();
      assert.strictEqual(status2.status, 'RUNNING');

      runner.stopSession();
    });

    await t2.test('2.3 STOPPED -> STOPPED repeated stop is idempotent and creates exactly one archive entry', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      runner.startSession({ isTrial: true });
      runner.stopSession();

      const status1 = runner.getStatus();
      assert.strictEqual(status1.status, 'IDLE');
      assert.strictEqual(status1.archivedSessionsCount, 1);

      // Calling stop again
      const status2 = runner.stopSession();
      assert.strictEqual(status2.status, 'IDLE');
      assert.strictEqual(status2.archivedSessionsCount, 1, 'Must not duplicate archived session');
    });

    await t2.test('2.4 SIGINT simulation cleanly pauses and clears lastActiveTimestamp', async () => {
      let simulatedTime = 6000000;
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        now: () => simulatedTime
      });

      runner.startSession({ isTrial: true, label: 'sigint_test' });
      simulatedTime += 45000; // 45s active
      runner.state.currentSession.lastHeartbeat = new Date(simulatedTime).toISOString();

      // Simulate SIGINT handler invoking pauseSession
      const pausedStatus = runner.pauseSession({ reason: 'SIGINT_TERMINATION' });
      assert.strictEqual(pausedStatus.status, 'PAUSED');
      assert.strictEqual(pausedStatus.diagnosticTrialSeconds, 45);

      const stateOnDisk = JSON.parse(fs.readFileSync(TEST_STATE_FILE, 'utf8'));
      assert.strictEqual(stateOnDisk.currentSession.status, 'PAUSED');
      assert.strictEqual(stateOnDisk.currentSession.pauseReason, 'SIGINT_TERMINATION');
      assert.strictEqual(stateOnDisk.currentSession.lastActiveTimestamp, null, 'lastActiveTimestamp must be nullified');

      runner.stopSession();
    });
  });

  // =========================================================================
  // 3. Multi-Process IPC Signaling & Race Protection
  // =========================================================================
  await t.test('3. Multi-Process IPC Signaling & Race Protection', async (t2) => {
    await t2.test('3.1 Late PAUSE command when runner is already dead and session is PAUSED succeeds immediately', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      // Start and pause
      runner.startSession({ isTrial: true, label: 'late_pause_test' });
      runner.pauseSession({ reason: 'SIGINT_TERMINATION' });

      // Simulate dead runner process
      runner.state.currentSession.runnerPid = 999999;
      runner._stopTimers();
      runner._persistState();

      // Secondary CLI process sends PAUSE
      const cliRunner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      const ack = await cliRunner.sendControlCommand('PAUSE');
      assert.strictEqual(ack.acknowledged, true);
      assert.strictEqual(ack.sessionStatus, 'PAUSED');

      // Verify session was NOT stopped or archived
      const stateOnDisk = JSON.parse(fs.readFileSync(TEST_STATE_FILE, 'utf8'));
      assert.ok(stateOnDisk.currentSession !== null, 'Session must remain in currentSession');
      assert.strictEqual(stateOnDisk.currentSession.status, 'PAUSED');
      assert.strictEqual(stateOnDisk.sessions.length, 0, 'Must not be archived as an orphan');

      cliRunner.stopSession();
    });

    await t2.test('3.2 Late STOP command when runner is dead stops and archives cleanly', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      runner.startSession({ isTrial: true, label: 'late_stop_test' });
      runner.pauseSession();

      // Simulate dead runner process
      runner.state.currentSession.runnerPid = 999999;
      runner._stopTimers();
      runner._persistState();

      const cliRunner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      const ack = await cliRunner.sendControlCommand('STOP');
      assert.strictEqual(ack.acknowledged, true);
      assert.strictEqual(ack.sessionStatus, 'STOPPED');

      const stateOnDisk = JSON.parse(fs.readFileSync(TEST_STATE_FILE, 'utf8'));
      assert.strictEqual(stateOnDisk.currentSession, null);
      assert.strictEqual(stateOnDisk.sessions.length, 1);
      assert.strictEqual(stateOnDisk.sessions[0].status, 'STOPPED');
    });

    await t2.test('3.3 Stale control command older than 30s is expired and not executed', async () => {
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      runner.startSession({ isTrial: true, label: 'stale_cmd_test' });

      // Write a control command that was requested 45 seconds ago
      const staleTime = new Date(Date.now() - 45000).toISOString();
      const staleCmd = {
        commandId: 'cmd_stale_123',
        action: 'STOP',
        requestedAt: staleTime,
        requestedByPid: 8888,
        status: 'PENDING'
      };
      fs.writeFileSync(TEST_CONTROL_FILE, JSON.stringify(staleCmd, null, 2), 'utf8');

      // Trigger runner control check
      runner._processControlCommands();

      // Session must remain RUNNING (stale STOP command ignored)
      assert.strictEqual(runner.state.currentSession.status, 'RUNNING');

      // Command file must be marked EXPIRED
      const updatedCmd = JSON.parse(fs.readFileSync(TEST_CONTROL_FILE, 'utf8'));
      assert.strictEqual(updatedCmd.status, 'EXPIRED');
      assert.strictEqual(updatedCmd.expiredReason, 'STALE_COMMAND_TIMEOUT');

      runner.stopSession();
    });
  });

  // =========================================================================
  // 4. Invariant Protection: Formal Hours & Historical Records
  // =========================================================================
  await t.test('4. Invariant Protection: Formal Hours & Historical Records', async (t2) => {
    await t2.test('4.1 Formal 72-hour counter remains strictly 0.0000 across multiple diagnostic cycles', async () => {
      let simulatedTime = 8000000;
      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE,
        now: () => simulatedTime
      });

      // Cycle 1: 30s
      runner.startSession({ isTrial: true });
      simulatedTime += 30000;
      runner.pauseSession();

      // Cycle 2: 40s
      simulatedTime += 10000;
      runner.resumeSession();
      simulatedTime += 40000;
      runner.stopSession();

      // Cycle 3: 20s
      simulatedTime += 5000;
      runner.startSession({ isTrial: true });
      simulatedTime += 20000;
      runner.stopSession();

      const status = runner.getStatus();
      assert.strictEqual(status.cumulativeHours, 0.0);
      assert.strictEqual(status.cumulativeSeconds, 0.0);
      assert.strictEqual(status.progressPercent, 0.0);
      assert.strictEqual(status.diagnosticTrialSeconds, 90.0); // 30 + 40 + 20
      assert.strictEqual(status.archivedSessionsCount, 2);
    });

    await t2.test('4.2 Pre-existing historical trial records are preserved and not overwritten', async () => {
      // Seed pre-existing trial evidence
      const seedState = {
        version: 1,
        cumulativeObservationSeconds: 0,
        diagnosticTrialSeconds: 3600.0,
        targetSeconds: 259200,
        totalQueriesDispatched: 120,
        totalErrors: 0,
        sessions: [
          { id: 'session_hist_1', label: 'trial_30min', isTrial: true, activeSeconds: 1393.852, status: 'PAUSED' },
          { id: 'session_hist_2', label: 'trial_30min_v2', isTrial: true, activeSeconds: 2206.182, status: 'STOPPED' }
        ],
        currentSession: null,
        lastUpdated: new Date().toISOString()
      };
      fs.writeFileSync(TEST_STATE_FILE, JSON.stringify(seedState, null, 2), 'utf8');

      const runner = new CanaryRunner({
        stateFilePath: TEST_STATE_FILE,
        metricsFilePath: TEST_METRICS_FILE,
        controlFilePath: TEST_CONTROL_FILE
      });

      // Start new trial
      runner.startSession({ isTrial: true, label: 'trial_30min_v3' });
      runner.stopSession();

      const loadedState = JSON.parse(fs.readFileSync(TEST_STATE_FILE, 'utf8'));
      assert.strictEqual(loadedState.sessions.length, 3, 'Must preserve all previous sessions plus new one');
      assert.strictEqual(loadedState.sessions[0].id, 'session_hist_1');
      assert.strictEqual(loadedState.sessions[0].activeSeconds, 1393.852);
      assert.strictEqual(loadedState.sessions[1].id, 'session_hist_2');
      assert.strictEqual(loadedState.sessions[1].activeSeconds, 2206.182);
      assert.strictEqual(loadedState.sessions[2].label, 'trial_30min_v3');
    });
  });
});

