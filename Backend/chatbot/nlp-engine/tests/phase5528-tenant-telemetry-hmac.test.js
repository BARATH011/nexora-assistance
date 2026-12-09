/**
 * Phase 5.5.28 Test Suite
 * Tenant Telemetry HMAC Privacy Remediation and Security Verification
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const { ShadowRunner, shadowRunner } = require('../integration/shadow-runner');

// Helper to wait for setImmediate background processing
function flushAsyncEvents(ms = 60) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Synthetic test constants
const VALID_SALT_A = 'secret_salt_alpha_32bytes_long_random_value_123';
const VALID_SALT_B = 'secret_salt_beta_32bytes_long_random_value_456';
const WEAK_SALT = 'short_weak_salt'; // < 16 chars

test('PHASE 5.5.28: Tenant Telemetry HMAC Privacy & Security Verification', async (t) => {
  const originalSalt = process.env.CHATBOT_TELEMETRY_SALT;

  t.afterEach(() => {
    // Restore original salt after each test
    if (originalSalt !== undefined) {
      process.env.CHATBOT_TELEMETRY_SALT = originalSalt;
    } else {
      delete process.env.CHATBOT_TELEMETRY_SALT;
    }
  });

  // =========================================================================
  // 1. Keyed HMAC-SHA256 Cryptographic Properties
  // =========================================================================
  await t.test('1. Keyed HMAC-SHA256 Cryptographic Properties', async (t2) => {
    
    await t2.test('1.1 Correct HMAC-SHA256 behavior and format (16 hex chars)', async () => {
      process.env.CHATBOT_TELEMETRY_SALT = VALID_SALT_A;
      const runner = new ShadowRunner({ enabled: true });
      const ref = runner._hashTenant({ tenant: 'synthetic_tenant_1' });
      
      const expected = crypto
        .createHmac('sha256', VALID_SALT_A)
        .update('synthetic_tenant_1')
        .digest('hex')
        .substring(0, 16);

      assert.strictEqual(ref, expected);
      assert.strictEqual(typeof ref, 'string');
      assert.strictEqual(ref.length, 16);
      assert.match(ref, /^[0-9a-f]{16}$/);
    });

    await t2.test('1.2 Deterministic: Same tenant + same secret = same identifier', async () => {
      process.env.CHATBOT_TELEMETRY_SALT = VALID_SALT_A;
      const runner = new ShadowRunner({ enabled: true });
      const ref1 = runner._hashTenant({ tenant: 'synthetic_tenant_1' });
      const ref2 = runner._hashTenant({ tenantId: 'synthetic_tenant_1' });

      assert.strictEqual(ref1, ref2);
      assert.ok(ref1 !== null);
    });

    await t2.test('1.3 Differentiation: Different tenants produce different identifiers', async () => {
      process.env.CHATBOT_TELEMETRY_SALT = VALID_SALT_A;
      const runner = new ShadowRunner({ enabled: true });
      const refA = runner._hashTenant({ tenant: 'synthetic_tenant_alpha' });
      const refB = runner._hashTenant({ tenant: 'synthetic_tenant_beta' });

      assert.notStrictEqual(refA, refB);
      assert.ok(refA !== null && refB !== null);
    });

    await t2.test('1.4 Key-Dependency: Same tenant + different secrets produce different identifiers', async () => {
      const runner = new ShadowRunner({ enabled: true });
      
      process.env.CHATBOT_TELEMETRY_SALT = VALID_SALT_A;
      const refSaltA = runner._hashTenant({ tenant: 'synthetic_tenant_1' });

      process.env.CHATBOT_TELEMETRY_SALT = VALID_SALT_B;
      const refSaltB = runner._hashTenant({ tenant: 'synthetic_tenant_1' });

      assert.notStrictEqual(refSaltA, refSaltB);
      assert.ok(refSaltA !== null && refSaltB !== null);
    });
  });

  // =========================================================================
  // 2. Missing, Empty, and Weak Secret Fail-Safe Handling
  // =========================================================================
  await t.test('2. Missing, Empty, and Weak Secret Fail-Safe Handling', async (t2) => {
    
    await t2.test('2.1 Missing secret disables tenant-linked telemetry (returns null)', async () => {
      delete process.env.CHATBOT_TELEMETRY_SALT;
      const runner = new ShadowRunner({ enabled: true });
      const ref = runner._hashTenant({ tenant: 'synthetic_tenant_1' });

      assert.strictEqual(ref, null);
    });

    await t2.test('2.2 Empty or whitespace-only secret disables tenant-linked telemetry (returns null)', async () => {
      process.env.CHATBOT_TELEMETRY_SALT = '   ';
      const runner = new ShadowRunner({ enabled: true });
      const ref = runner._hashTenant({ tenant: 'synthetic_tenant_1' });

      assert.strictEqual(ref, null);
    });

    await t2.test('2.3 Weak secret (< 16 chars) is rejected as invalid (returns null)', async () => {
      process.env.CHATBOT_TELEMETRY_SALT = WEAK_SALT;
      const runner = new ShadowRunner({ enabled: true });
      const ref = runner._hashTenant({ tenant: 'synthetic_tenant_1' });

      assert.strictEqual(ref, null);
    });

    await t2.test('2.4 Missing context or empty tenant identifier returns null safely', async () => {
      process.env.CHATBOT_TELEMETRY_SALT = VALID_SALT_A;
      const runner = new ShadowRunner({ enabled: true });
      assert.strictEqual(runner._hashTenant(null), null);
      assert.strictEqual(runner._hashTenant({}), null);
      assert.strictEqual(runner._hashTenant({ tenant: '' }), null);
      assert.strictEqual(runner._hashTenant({ tenant: '   ' }), null);
    });

    await t2.test('2.5 Absolute verification: Zero fallback to unsalted SHA-256 or pseudo-identities', async () => {
      delete process.env.CHATBOT_TELEMETRY_SALT;
      const runner = new ShadowRunner({ enabled: true });
      const tenantName = 'synthetic_test_db';
      const ref = runner._hashTenant({ tenant: tenantName });

      const unsaltedSha256_12 = crypto.createHash('sha256').update(tenantName).digest('hex').substring(0, 12);
      const unsaltedSha256_16 = crypto.createHash('sha256').update(tenantName).digest('hex').substring(0, 16);
      const unsaltedSha256_full = crypto.createHash('sha256').update(tenantName).digest('hex');

      assert.strictEqual(ref, null);
      assert.notStrictEqual(ref, unsaltedSha256_12);
      assert.notStrictEqual(ref, unsaltedSha256_16);
      assert.notStrictEqual(ref, unsaltedSha256_full);
      assert.notStrictEqual(ref, 'ANONYMIZED_NO_SALT');
      assert.notStrictEqual(ref, tenantName);
    });
  });

  // =========================================================================
  // 3. Telemetry Privacy Invariants & Ring-Buffer Isolation
  // =========================================================================
  await t.test('3. Telemetry Privacy Invariants & Ring-Buffer Isolation', async (t2) => {
    
    await t2.test('3.1 No raw tenant ID appears anywhere in telemetry ring-buffer records', async () => {
      process.env.CHATBOT_TELEMETRY_SALT = VALID_SALT_A;
      const runner = new ShadowRunner({ enabled: true });
      runner.dispatch({
        cleanMessage: 'account balance check',
        trustedContext: { tenant: 'top_secret_corp_db', userId: 101 },
        productionResult: { intent: 'GET_ACCOUNT_BALANCE' }
      });
      await flushAsyncEvents(80);

      const records = runner.getTelemetry();
      assert.strictEqual(records.length, 1);
      const recordStr = JSON.stringify(records[0]);

      assert.ok(!recordStr.includes('top_secret_corp_db'));
      assert.strictEqual(typeof records[0].tenantRef, 'string');
      assert.strictEqual(records[0].tenantRef.length, 16);
    });

    await t2.test('3.2 No raw query or financial entity values are stored in telemetry', async () => {
      process.env.CHATBOT_TELEMETRY_SALT = VALID_SALT_A;
      const runner = new ShadowRunner({ enabled: true });
      runner.dispatch({
        cleanMessage: 'Customer Jane Smith owe $12,345 confidential ledger',
        trustedContext: { tenant: 'bank_tenant_db', userId: 42 },
        productionResult: { intent: 'GET_ACCOUNT_BALANCE' }
      });
      await flushAsyncEvents(80);

      const records = runner.getTelemetry();
      assert.strictEqual(records.length, 1);
      const record = records[0];
      const serialized = JSON.stringify(record);

      assert.strictEqual(record.rawMessage, undefined);
      assert.strictEqual(record.cleanMessage, undefined);
      assert.strictEqual(record.query, undefined);
      assert.ok(!serialized.includes('Jane Smith'));
      assert.ok(!serialized.includes('12,345'));
      assert.ok(!serialized.includes('confidential ledger'));
    });

    await t2.test('3.3 Diagnostic ring buffer capacity remains strictly bounded to 100 entries', async () => {
      process.env.CHATBOT_TELEMETRY_SALT = VALID_SALT_A;
      const runner = new ShadowRunner({ enabled: true, maxTelemetryEntries: 100 });
      for (let i = 0; i < 120; i++) {
        runner._recordTelemetry({
          correlationId: `test-corr-${i}`,
          timestamp: new Date().toISOString(),
          tenantRef: runner._hashTenant({ tenant: `t-${i}` }),
          status: 'SUCCESS'
        });
      }

      const records = runner.getTelemetry();
      assert.strictEqual(records.length, 100);
      assert.strictEqual(records[0].correlationId, 'test-corr-20');
      assert.strictEqual(records[99].correlationId, 'test-corr-119');
    });

    await t2.test('3.4 Telemetry without salt records diagnostic event safely with tenantRef: null', async () => {
      delete process.env.CHATBOT_TELEMETRY_SALT;
      const runner = new ShadowRunner({ enabled: true });
      runner.dispatch({
        cleanMessage: 'check inventory',
        trustedContext: { tenant: 'unlinked_tenant_db', userId: 88 },
        productionResult: { intent: 'GET_STOCK_LEVEL' }
      });
      await flushAsyncEvents(80);

      const records = runner.getTelemetry();
      assert.strictEqual(records.length, 1);
      assert.strictEqual(records[0].tenantRef, null);
      assert.strictEqual(records[0].status, 'SUCCESS');
      assert.ok(!JSON.stringify(records[0]).includes('unlinked_tenant_db'));
    });

    await t2.test('3.5 Salt value never leaks into telemetry records, logs, or stringified objects', async () => {
      process.env.CHATBOT_TELEMETRY_SALT = VALID_SALT_A;
      const runner = new ShadowRunner({ enabled: true });
      runner.dispatch({
        cleanMessage: 'sales summary',
        trustedContext: { tenant: 'audit_tenant_db', userId: 12 },
        productionResult: { intent: 'GET_EMPLOYEE_SALES' }
      });
      await flushAsyncEvents(80);

      const status = runner.getStatus();
      const records = runner.getTelemetry();

      assert.ok(!JSON.stringify(status).includes(VALID_SALT_A));
      assert.ok(!JSON.stringify(records).includes(VALID_SALT_A));
      assert.strictEqual(status.salt, undefined);
    });

    await t2.test('3.6 Zero collision across diverse synthetic tenant dataset', async () => {
      process.env.CHATBOT_TELEMETRY_SALT = VALID_SALT_A;
      const runner = new ShadowRunner({ enabled: true });
      const syntheticTenants = [
        'efs_test_db', 'cprofit_db', 'demo_db', 'energy_test_db',
        'tenant_001', 'tenant_002', 'tenant_003', 'tenant_004',
        'tenant_alpha', 'tenant_bravo', 'tenant_charlie', 'tenant_delta'
      ];

      const seenHashes = new Set();
      for (const tenant of syntheticTenants) {
        const hash = runner._hashTenant({ tenant });
        assert.ok(hash !== null);
        assert.strictEqual(seenHashes.has(hash), false, `Collision detected for ${tenant}`);
        seenHashes.add(hash);
      }
      assert.strictEqual(seenHashes.size, syntheticTenants.length);
    });
  });
});

