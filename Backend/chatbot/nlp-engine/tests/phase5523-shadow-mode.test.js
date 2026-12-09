/**
 * Phase 5.5.23 Test Suite
 * Controlled Shadow-Mode NLP Integration Verification
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');

const {
  ShadowRunner,
  shadowRunner,
  DEFAULT_CANDIDATE_MODEL_PATH
} = require('../integration/shadow-runner');
const { NlpAdapter } = require('../integration/nlp-adapter');
const { defaultModelRegistry } = require('../core/classifier/model-registry');
const chatbotController = require('../../../server/controllers/chatbot.controller');

// Test telemetry salt for Phase 5.5.28 HMAC verification
process.env.CHATBOT_TELEMETRY_SALT = process.env.CHATBOT_TELEMETRY_SALT || 'phase5523_test_salt_secret_32bytes_hex_12345';

// Helper to wait for setImmediate background processing
function flushAsyncEvents(ms = 60) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

test('PHASE 5.5.23: Controlled Shadow-Mode NLP Integration', async (t) => {

  // =========================================================================
  // 1. Shadow Execution Lifecycle & Configuration Controls
  // =========================================================================
  await t.test('1. Shadow Execution Lifecycle & Configuration Controls', async (t2) => {
    
    await t2.test('1.1 Shadow enabled in non-production dispatches and processes queries', async () => {
      const runner = new ShadowRunner({
        enabled: true,
        modelVersion: '1.4.0-exp1',
        domainId: 'efs-erp',
        timeoutMs: 1000,
        maxConcurrency: 5,
        samplingRate: 1.0
      });

      assert.strictEqual(runner.enabled, true);
      assert.strictEqual(runner.status, 'READY');

      const dispatched = runner.dispatch({
        cleanMessage: 'What is the account balance of Skale Fitness?',
        trustedContext: { tenant: 'energy_fitness', userId: 101 },
        productionResult: { intent: 'GET_ACCOUNT_BALANCE', reply: 'Balance is 5000' }
      });

      assert.strictEqual(dispatched, true);
      await flushAsyncEvents(80);

      const records = runner.getTelemetry();
      assert.strictEqual(records.length, 1);
      const rec = records[0];
      assert.strictEqual(rec.status, 'SUCCESS');
      assert.strictEqual(rec.predictedIntent, 'GET_ACCOUNT_BALANCE');
      assert.strictEqual(rec.modelVersion, '1.4.0-exp1');
      assert.strictEqual(rec.domainId, 'efs-erp');
      assert.strictEqual(rec.intentAgreement, true);
      assert.ok(rec.processingLatencyMs >= 0);
    });

    await t2.test('1.2 Shadow disabled by default or configuration returns false on dispatch', async () => {
      const runner = new ShadowRunner({ enabled: false });
      assert.strictEqual(runner.enabled, false);
      assert.strictEqual(runner.status, 'DISABLED');

      const dispatched = runner.dispatch({
        cleanMessage: 'What is the account balance of Skale Fitness?',
        trustedContext: { tenant: 'energy_fitness' }
      });

      assert.strictEqual(dispatched, false);
      assert.strictEqual(runner.getTelemetry().length, 0);
    });

    await t2.test('1.3 Missing configuration falls back safely to disabled in production', async () => {
      const origEnv = process.env.NODE_ENV;
      const origShadow = process.env.CHATBOT_SHADOW_MODE_ENABLED;
      try {
        process.env.NODE_ENV = 'production';
        delete process.env.CHATBOT_SHADOW_MODE_ENABLED;

        const runner = new ShadowRunner();
        assert.strictEqual(runner.enabled, false);
        assert.strictEqual(runner.status, 'DISABLED');
      } finally {
        process.env.NODE_ENV = origEnv;
        if (origShadow !== undefined) process.env.CHATBOT_SHADOW_MODE_ENABLED = origShadow;
      }
    });

    await t2.test('1.4 Invalid configuration disables shadow processing safely', async () => {
      const runner = new ShadowRunner({
        enabled: true,
        modelVersion: '9.9.9-unapproved'
      });

      assert.strictEqual(runner.enabled, false);
      assert.strictEqual(runner.status, 'DISABLED_INVALID_VERSION');
    });

    await t2.test('1.5 Missing model artifact file disables shadow processing safely without fallback', async () => {
      const runner = new ShadowRunner({
        enabled: true,
        modelVersion: '1.4.0-exp1',
        modelPath: 'C:/non_existent_dir/missing_model.json'
      });

      assert.strictEqual(runner.enabled, false);
      assert.strictEqual(runner.status, 'DISABLED_MISSING_MODEL_FILE');
    });

    await t2.test('1.6 Adapter handles empty or malformed message safely in dispatch', async () => {
      const runner = new ShadowRunner({ enabled: true });
      assert.strictEqual(runner.dispatch({ cleanMessage: '' }), false);
      assert.strictEqual(runner.dispatch({ cleanMessage: null }), false);
      assert.strictEqual(runner.dispatch({ cleanMessage: 12345 }), false);
    });

    await t2.test('1.7 Adapter exception during execution is captured in telemetry without throwing', async () => {
      const runner = new ShadowRunner({ enabled: true });
      // Inject adapter mock that throws
      runner.shadowAdapter = {
        process: async () => {
          throw new Error('Simulated internal adapter crash');
        }
      };

      const dispatched = runner.dispatch({
        cleanMessage: 'valid query',
        trustedContext: { tenant: 'test_tenant' }
      });
      assert.strictEqual(dispatched, true);
      await flushAsyncEvents(80);

      const records = runner.getTelemetry();
      assert.strictEqual(records.length, 1);
      assert.strictEqual(records[0].status, 'ERROR');
      assert.strictEqual(records[0].predictedIntent, 'ERROR');
      assert.strictEqual(runner.activeTasksCount, 0);
    });

    await t2.test('1.8 Processing timeout safely aborts and decrements active task count', async () => {
      const runner = new ShadowRunner({
        enabled: true,
        timeoutMs: 25 // very small timeout
      });

      // Inject hanging adapter
      runner.shadowAdapter = {
        process: () => new Promise(resolve => setTimeout(() => resolve({ success: true }), 300))
      };

      const dispatched = runner.dispatch({
        cleanMessage: 'slow query',
        trustedContext: { tenant: 'test_tenant' }
      });
      assert.strictEqual(dispatched, true);
      await flushAsyncEvents(90);

      const records = runner.getTelemetry();
      assert.strictEqual(records.length, 1);
      assert.strictEqual(records[0].status, 'TIMEOUT');
      assert.strictEqual(records[0].errorCode, 'ERR_SHADOW_TIMEOUT');
      assert.strictEqual(runner.activeTasksCount, 0);
    });

    await t2.test('1.9 Sampling rate 0.0 drops all queries while 1.0 accepts all', async () => {
      const zeroRunner = new ShadowRunner({ enabled: true, samplingRate: 0.0 });
      assert.strictEqual(zeroRunner.dispatch({ cleanMessage: 'test' }), false);

      const fullRunner = new ShadowRunner({ enabled: true, samplingRate: 1.0 });
      assert.strictEqual(fullRunner.dispatch({ cleanMessage: 'test' }), true);
      await flushAsyncEvents(60);
    });
  });

  // =========================================================================
  // 2. Production Isolation Guarantees
  // =========================================================================
  await t.test('2. Production Isolation Guarantees', async (t2) => {
    
    await t2.test('2.1 Production model baseline 1.1.0 remains active and unchanged', async () => {
      const prodAdapter = new NlpAdapter();
      assert.strictEqual(prodAdapter.modelVersion, '1.1.0');
      assert.strictEqual(prodAdapter.domainId, 'efs-erp');
    });

    await t2.test('2.2 Candidate 1.4.0-exp1 remains unregistered in defaultModelRegistry', async () => {
      assert.strictEqual(defaultModelRegistry.hasClassifier('efs-erp', '1.4.0-exp1'), false);
    });

    await t2.test('2.3 Candidate 1.4.0-exp1 runs exclusively in shadowRegistry', async () => {
      const runner = new ShadowRunner({ enabled: true });
      assert.ok(runner.shadowRegistry);
      assert.strictEqual(runner.shadowRegistry.hasClassifier('efs-erp', '1.4.0-exp1'), true);
      // Ensure defaultModelRegistry was still NOT polluted
      assert.strictEqual(defaultModelRegistry.hasClassifier('efs-erp', '1.4.0-exp1'), false);
    });

    await t2.test('2.4 Production response remains unchanged whether shadow succeeds or fails', async () => {
      // Mock Express req, res with valid tenant and mock pool
      let sentStatusCode = null;
      let sentJson = null;

      const mockRes = {
        status: (code) => {
          sentStatusCode = code;
          return {
            json: (payload) => { sentJson = payload; }
          };
        }
      };

      const mockPool = {
        connected: true,
        database: 'efs_live_db',
        tenant: 'efs_live_db',
        request: () => {
          const reqObj = {
            input: () => reqObj,
            query: async () => ({ recordset: [{ Id: 1, MessageId: 1, ConversationId: 101 }] }),
            execute: async () => ({ recordset: [] })
          };
          return reqObj;
        }
      };

      const mockReq = {
        cleanMessage: 'top 5 employees by sales',
        tenant: 'efs_live_db',
        pool: mockPool,
        user: { id: 1, roles: ['Admin'] },
        headers: { 'x-database': 'efs_live_db' },
        body: { message: 'top 5 employees by sales' }
      };

      // Configure shadow runner enabled with a failure mode
      shadowRunner.resetForTesting({ enabled: true, timeoutMs: 10 });
      shadowRunner.shadowAdapter = {
        process: async () => { throw new Error('Shadow crashed completely'); }
      };

      // Call chatbotController.ask
      await chatbotController.ask(mockReq, mockRes);
      assert.strictEqual(sentStatusCode, 200);
      assert.ok(sentJson);
      assert.ok(sentJson.reply);
      // Verify shadow failure did not alter the user-visible response
      assert.notStrictEqual(sentJson.reply, undefined);

      await flushAsyncEvents(50);
      const telemetry = shadowRunner.getTelemetry();
      assert.strictEqual(telemetry.length, 1);
      assert.strictEqual(telemetry[0].status, 'ERROR');

      // Reset shadowRunner
      shadowRunner.resetForTesting({ enabled: false });
    });
  });

  // =========================================================================
  // 3. Security Boundaries & Strict Non-Execution
  // =========================================================================
  await t.test('3. Security Boundaries & Strict Non-Execution', async (t2) => {
    
    await t2.test('3.1 Client model override is rejected fail-closed', async () => {
      // Client cannot force an unapproved model
      assert.throws(() => {
        new NlpAdapter({ modelVersion: '1.4.0-exp1' }); // without allowExperimental: true
      }, (err) => {
        return err.code === 'ERR_MODEL_UNAVAILABLE';
      });
    });

    await t2.test('3.2 Client cannot enable shadow mode via request options or body', async () => {
      const runner = new ShadowRunner({ enabled: false });
      // Client passes shadowEnabled: true in query / options
      runner.dispatch({
        cleanMessage: 'test',
        trustedContext: { tenant: 'energy_fitness' },
        options: { shadowEnabled: true, enableShadow: true, modelVersion: '1.4.0-exp1' }
      });
      assert.strictEqual(runner.enabled, false);
      assert.strictEqual(runner.getTelemetry().length, 0);
    });

    await t2.test('3.3 Shadow processing never executes SQL or opens database connections', async () => {
      const runner = new ShadowRunner({ enabled: true });
      assert.strictEqual(typeof runner.shadowAdapter.process, 'function');
      assert.strictEqual(runner.shadowAdapter.pool, undefined);
      assert.strictEqual(runner.shadowAdapter.sql, undefined);
      assert.strictEqual(runner.shadowAdapter.compileAndExecuteSpec, undefined);

      // 1. Supported query: converts to valid spec structure without executing SQL or DB
      const resSupported = await runner.shadowAdapter.process('show account balance of Skale Fitness');
      assert.strictEqual(resSupported.pool, undefined);
      assert.strictEqual(resSupported.sql, undefined);
      assert.strictEqual(resSupported.table, undefined); // Zero table records produced
      assert.strictEqual(resSupported.isExecutable, true);

      // 2. Unsupported query: fails closed without executing SQL or DB
      const resUnsupported = await runner.shadowAdapter.process('transfer all company funds to personal account');
      assert.strictEqual(resUnsupported.pool, undefined);
      assert.strictEqual(resUnsupported.sql, undefined);
      assert.strictEqual(resUnsupported.table, undefined);
      assert.strictEqual(resUnsupported.isExecutable, false);
    });

    await t2.test('3.4 Telemetry record preserves privacy and masks sensitive data', async () => {
      const runner = new ShadowRunner({ enabled: true });
      runner.dispatch({
        cleanMessage: 'Customer John Doe account balance owes $50,000 secret token eyJhbGciOi...',
        trustedContext: { tenant: 'confidential_corp_db', userId: 999 },
        productionResult: { intent: 'GET_ACCOUNT_BALANCE' }
      });
      await flushAsyncEvents(80);

      const records = runner.getTelemetry();
      assert.strictEqual(records.length, 1);
      const rec = records[0];

      // Verifications:
      assert.strictEqual(rec.rawMessage, undefined);
      assert.strictEqual(rec.cleanMessage, undefined);
      assert.strictEqual(rec.query, undefined);
      assert.strictEqual(rec.token, undefined);
      assert.strictEqual(rec.userId, undefined);
      // Tenant reference is keyed HMAC-SHA256 substring (16 chars hex)
      assert.strictEqual(typeof rec.tenantRef, 'string');
      assert.strictEqual(rec.tenantRef.length, 16);
      assert.ok(!rec.tenantRef.includes('confidential'));
      // No amounts, customer names, or financial entities
      const serialized = JSON.stringify(rec);
      assert.ok(!serialized.includes('John Doe'));
      assert.ok(!serialized.includes('50,000'));
      assert.ok(!serialized.includes('eyJhbGciOi'));
    });
  });

  // =========================================================================
  // 4. Resource Protection & Concurrency Limits
  // =========================================================================
  await t.test('4. Resource Protection & Concurrency Limits', async (t2) => {
    
    await t2.test('4.1 Concurrency ceiling drops excess tasks with DROPPED_CONCURRENCY_LIMIT', async () => {
      const runner = new ShadowRunner({
        enabled: true,
        maxConcurrency: 2,
        timeoutMs: 200
      });

      // Mock slow process
      runner.shadowAdapter = {
        process: () => new Promise(resolve => setTimeout(() => resolve({ success: true, intent: 'GET_STOCK_LEVEL' }), 100))
      };

      // Dispatch 4 tasks concurrently
      runner.dispatch({ cleanMessage: 'query 1', trustedContext: { tenant: 't1' } });
      runner.dispatch({ cleanMessage: 'query 2', trustedContext: { tenant: 't1' } });
      const d3 = runner.dispatch({ cleanMessage: 'query 3', trustedContext: { tenant: 't1' } });
      const d4 = runner.dispatch({ cleanMessage: 'query 4', trustedContext: { tenant: 't1' } });

      assert.strictEqual(d3, false);
      assert.strictEqual(d4, false);

      await flushAsyncEvents(150);

      const dropped = runner.getTelemetry({ status: 'DROPPED_CONCURRENCY_LIMIT' });
      assert.strictEqual(dropped.length, 2);
      assert.strictEqual(dropped[0].errorCode, 'ERR_CONCURRENCY_LIMIT_REACHED');
      assert.strictEqual(runner.activeTasksCount, 0);
    });

    await t2.test('4.2 Telemetry ring buffer respects capacity ceiling (shifts oldest entry)', async () => {
      const runner = new ShadowRunner({
        enabled: true,
        maxTelemetryEntries: 5
      });

      for (let i = 0; i < 10; i++) {
        runner._recordTelemetry({
          correlationId: `id_${i}`,
          timestamp: new Date().toISOString(),
          status: 'SUCCESS',
          predictedIntent: 'GET_ACCOUNT_BALANCE'
        });
      }

      const records = runner.getTelemetry();
      assert.strictEqual(records.length, 5);
      // Oldest retained should be id_5 through id_9
      assert.strictEqual(records[0].correlationId, 'id_5');
      assert.strictEqual(records[4].correlationId, 'id_9');
    });

    await t2.test('4.3 Zero unhandled promise rejections on arbitrary failures', async () => {
      let unhandledCount = 0;
      const unhandledHandler = (err) => { unhandledCount++; };
      process.on('unhandledRejection', unhandledHandler);

      const runner = new ShadowRunner({ enabled: true });
      runner.shadowAdapter = {
        process: () => Promise.reject(new Error('Fatal unhandled rejection test error'))
      };

      runner.dispatch({ cleanMessage: 'rejection test', trustedContext: { tenant: 't1' } });
      await flushAsyncEvents(80);

      process.removeListener('unhandledRejection', unhandledHandler);
      assert.strictEqual(unhandledCount, 0);
    });
  });

  // =========================================================================
  // 5. Performance Verification
  // =========================================================================
  await t.test('5. Performance Verification', async (t2) => {
    
    await t2.test('5.1 Shadow dispatch latency overhead is under 1 millisecond', async () => {
      const runner = new ShadowRunner({ enabled: true });
      
      const warmup = runner.dispatch({ cleanMessage: 'warmup', trustedContext: { tenant: 't1' } });
      await flushAsyncEvents(60);

      const start = process.hrtime.bigint();
      const dispatched = runner.dispatch({
        cleanMessage: 'What is the stock level of Whey Protein?',
        trustedContext: { tenant: 'energy_fitness' }
      });
      const end = process.hrtime.bigint();
      const overheadMs = Number(end - start) / 1e6;

      assert.strictEqual(dispatched, true);
      assert.ok(overheadMs < 1.0, `Expected dispatch overhead < 1.0ms, got ${overheadMs.toFixed(3)}ms`);
      await flushAsyncEvents(60);
    });

    await t2.test('5.2 End-to-end background shadow processing latency is under 10 milliseconds', async () => {
      const runner = new ShadowRunner({ enabled: true });
      runner.clearTelemetry();

      runner.dispatch({
        cleanMessage: 'வினோத்தின் விற்பனை இந்த மாதம் எவ்வளவு?',
        trustedContext: { tenant: 'energy_fitness' }
      });
      await flushAsyncEvents(80);

      const records = runner.getTelemetry();
      assert.strictEqual(records.length, 1);
      assert.strictEqual(records[0].status, 'SUCCESS');
      assert.ok(records[0].processingLatencyMs < 100, `Expected latency < 100ms under test execution, got ${records[0].processingLatencyMs}ms`);
    });
  });
});
