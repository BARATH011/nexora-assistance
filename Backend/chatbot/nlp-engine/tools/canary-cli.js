#!/usr/bin/env node
/**
 * Staging Canary Control CLI
 * Phase 5.5.29B Multi-Process Synchronization Implementation
 * 
 * Interactive terminal commands for managing cumulative canary sessions:
 *   node chatbot/nlp-engine/tools/canary-cli.js start [--label <name>] [--trial]
 *   node chatbot/nlp-engine/tools/canary-cli.js pause
 *   node chatbot/nlp-engine/tools/canary-cli.js resume
 *   node chatbot/nlp-engine/tools/canary-cli.js stop
 *   node chatbot/nlp-engine/tools/canary-cli.js status
 *   node chatbot/nlp-engine/tools/canary-cli.js snapshot
 */

'use strict';

const path = require('path');
try {
  require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
} catch (_) {}

const { canaryRunner } = require('../integration/canary-runner');

const command = (process.argv[2] || 'status').toLowerCase();
const labelArgIndex = process.argv.indexOf('--label');
const sessionLabel = labelArgIndex !== -1 ? process.argv[labelArgIndex + 1] : null;
const isTrialFlag = process.argv.includes('--trial');

function printStatus(status) {
  console.log('\n======================================================');
  console.log('   EFS NEXORA ERP CANARY OBSERVATION STATUS');
  console.log('======================================================');
  console.log(` Status               : ${status.status}`);
  console.log(` Runner Active (Live) : ${status.runnerAlive ? 'YES (PID: ' + status.runnerPid + ')' : 'NO'}`);
  console.log(` Formal Hours (72h)   : ${status.cumulativeHours.toFixed(4)} / ${status.targetHours.toFixed(1)} hrs`);
  console.log(` Formal Progress      : ${status.progressPercent.toFixed(2)}%`);
  console.log(` Remaining Hours      : ${status.remainingHours.toFixed(2)} hrs`);
  console.log(` Diagnostic Trial Hrs : ${status.diagnosticTrialHours.toFixed(4)} hrs (${status.diagnosticTrialSeconds}s)`);
  console.log(` Total Queries Run    : ${status.totalQueriesDispatched}`);
  console.log(` Total Errors         : ${status.totalErrors}`);
  console.log(` Archived Sessions    : ${status.archivedSessionsCount}`);
  
  if (status.currentSession) {
    console.log('------------------------------------------------------');
    console.log(` Active Session ID    : ${status.currentSession.id}`);
    console.log(` Session Label        : ${status.currentSession.label} ${status.currentSession.isTrial ? '[DIAGNOSTIC TRIAL]' : '[FORMAL 72H CANARY]'}`);
    console.log(` Session Status       : ${status.currentSession.status}`);
    console.log(` Started At           : ${status.currentSession.startedAt}`);
    console.log(` Last Heartbeat       : ${status.currentSession.lastHeartbeat || 'None'}`);
    console.log(` Session Active Secs  : ${status.currentSession.sessionActiveSeconds}s`);
    console.log(` Queries Dispatched   : ${status.currentSession.queriesDispatched}`);
    console.log(` Errors Count         : ${status.currentSession.errorsCount}`);
  }
  console.log('======================================================\n');
}

async function main() {
  switch (command) {
    case 'start': {
      console.log('[Canary CLI] Initializing observation session...');
      try {
        const res = canaryRunner.startSession({
          label: sessionLabel,
          isTrial: isTrialFlag || (sessionLabel && sessionLabel.toLowerCase().includes('trial'))
        });
        printStatus(res);
        console.log(`Runner process active (PID: ${process.pid}). Keeping process alive.`);
        console.log('Press Ctrl+C or run "node chatbot/nlp-engine/tools/canary-cli.js pause" in another terminal to pause.');

        // Graceful signal handling
        process.on('SIGINT', () => {
          console.log('\n[Canary CLI] SIGINT detected. Pausing session safely...');
          canaryRunner.pauseSession({ reason: 'SIGINT_TERMINATION' });
          console.log('[Canary CLI] Session paused safely. Exiting.');
          process.exit(0);
        });

        process.on('SIGTERM', () => {
          console.log('\n[Canary CLI] SIGTERM detected. Pausing session safely...');
          canaryRunner.pauseSession({ reason: 'SIGTERM_TERMINATION' });
          process.exit(0);
        });

      } catch (err) {
        if (err.code === 'ERR_CANARY_ALREADY_RUNNING') {
          console.error(`\n[Canary CLI] Error: ${err.message}`);
          console.log('Use "node chatbot/nlp-engine/tools/canary-cli.js status" to view active session, or "pause" / "stop" to manage it.\n');
          process.exit(1);
        } else {
          console.error('[Canary CLI] Start error:', err.message);
          process.exit(1);
        }
      }
      break;
    }

    case 'pause': {
      console.log('[Canary CLI] Requesting session pause via IPC control signal...');
      try {
        const ack = await canaryRunner.sendControlCommand('PAUSE');
        if (ack.acknowledged) {
          console.log('[Canary CLI] ' + (ack.message || 'Pause acknowledged by runner process.'));
          const res = canaryRunner.getStatus();
          printStatus(res);
          console.log('Session paused. Active time accumulation halted.');
        }
      } catch (err) {
        console.error('[Canary CLI] Pause error:', err.message);
        process.exit(1);
      }
      break;
    }

    case 'resume': {
      console.log('[Canary CLI] Requesting session resume...');
      try {
        const ack = await canaryRunner.sendControlCommand('RESUME');
        if (ack.requiresLocalStart) {
          console.log('[Canary CLI] No background runner process currently alive. Launching runner locally to resume session...');
          const res = canaryRunner.resumeSession();
          printStatus(res);
          console.log(`Runner process active (PID: ${process.pid}). Session resumed.`);
          
          process.on('SIGINT', () => {
            console.log('\n[Canary CLI] SIGINT detected. Pausing session safely...');
            canaryRunner.pauseSession({ reason: 'SIGINT_TERMINATION' });
            process.exit(0);
          });
        } else if (ack.acknowledged) {
          console.log('[Canary CLI] Resume acknowledged by active runner process.');
          const res = canaryRunner.getStatus();
          printStatus(res);
          console.log('Session resumed. Active time accumulation restarted.');
        }
      } catch (err) {
        console.error('[Canary CLI] Resume error:', err.message);
        process.exit(1);
      }
      break;
    }

    case 'stop': {
      console.log('[Canary CLI] Requesting session stop via IPC control signal...');
      try {
        const ack = await canaryRunner.sendControlCommand('STOP');
        if (ack.acknowledged) {
          console.log('[Canary CLI] Stop acknowledged by runner process.');
          const res = canaryRunner.getStatus();
          printStatus(res);
          console.log('Session stopped and archived to history.');
        }
      } catch (err) {
        console.error('[Canary CLI] Stop error:', err.message);
        process.exit(1);
      }
      break;
    }

    case 'snapshot': {
      console.log('[Canary CLI] Capturing manual health snapshot...');
      const snap = canaryRunner.recordSnapshot({ event: 'MANUAL_CLI_SNAPSHOT' });
      console.log(JSON.stringify(snap, null, 2));
      break;
    }

    case 'status':
    default: {
      const res = canaryRunner.getStatus();
      printStatus(res);
      break;
    }
  }
}

main().catch(err => {
  console.error('[Canary CLI] Fatal error:', err.message);
  process.exit(1);
});
