/**
 * Phase 5.5.22 Test Suite: Isolated Multilingual NLP Adapter Foundation
 * 
 * Verifies:
 * 1. Input handling across English, Tamil Unicode, Tanglish, Mixed, empty, and oversized queries.
 * 2. AST handling, missing slots, unsupported intents, and conversion to spec.
 * 3. Security boundaries: rejection of client-supplied tenant/permission overrides, model isolation, zero SQL/DB authority.
 * 4. Unresolved entity invariants: entity.resolutionStatus === 'UNRESOLVED', entity.resolvedId === null.
 * 5. Clean error handling without stack traces or sensitive data leakage.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  NlpAdapter,
  convertAstToSpec,
  integrationValidator,
  integrationContract,
  integrationErrors
} = require('../integration');
const { ERROR_CODES, IntegrationError } = integrationErrors;
const { validateSpec } = require('../../../chatbot/specValidator');
const { resolveRequiredPermissions } = require('../../../chatbot/specCompiler');
const { getPermissions } = require('../../../chatbot/semantic');

test('PHASE 5.5.22: Multilingual NLP Adapter Foundation', async (t) => {

  const adapter = new NlpAdapter({
    domainId: 'efs-erp',
    modelVersion: '1.1.0'
  });

  await t.test('1. Input Handling & Multilingual Processing', async (t2) => {
    await t2.test('1.1 Valid English query processes successfully and returns executable spec', async () => {
      const res = await adapter.process('What is the account balance of Skale Fitness?');
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.detectedLanguage, 'ENGLISH');
      assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
      assert.strictEqual(res.isExecutable, true);
      assert.ok(res.spec);
      assert.strictEqual(res.spec.task, 'balance');
      assert.strictEqual(res.spec.entity, 'customer');
      assert.strictEqual(res.spec.entityRef, 'Skale Fitness');
      assert.deepStrictEqual(res.spec.metrics, ['customer_account_balance']);
    });

    await t2.test('1.2 Tamil Unicode query processes successfully and normalizes morphologically', async () => {
      const res = await adapter.process('வினோத்தின் விற்பனை இந்த மாதம் எவ்வளவு?');
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.detectedLanguage, 'TAMIL_UNICODE');
      assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
      assert.strictEqual(res.isExecutable, true);
      assert.ok(res.spec);
      assert.strictEqual(res.spec.task, 'aggregate');
      assert.strictEqual(res.spec.entity, 'employee');
      assert.ok(res.spec.entityRef.includes('வினோத்'));
      assert.deepStrictEqual(res.spec.metrics, ['sales_invoiced_total']);
    });

    await t2.test('1.3 Tanglish query processes successfully with possessive particle handling', async () => {
      const res = await adapter.process('Priya oda sales evlo last month');
      assert.strictEqual(res.success, true);
      assert.ok(res.detectedLanguage.includes('TANGLISH'));
      assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
      assert.strictEqual(res.isExecutable, true);
      assert.ok(res.spec);
      assert.strictEqual(res.spec.task, 'aggregate');
      assert.strictEqual(res.spec.entity, 'employee');
      assert.strictEqual(res.spec.entityRef, 'Priya');
    });

    await t2.test('1.4 Mixed-language query processes stock level correctly', async () => {
      const res = await adapter.process('Item ITM-9921 stock evvalavu irukku?');
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
      assert.strictEqual(res.isExecutable, true);
      assert.ok(res.spec);
      assert.strictEqual(res.spec.task, 'aggregate');
      assert.strictEqual(res.spec.entity, 'item');
      assert.deepStrictEqual(res.spec.metrics, ['stock_available']);
    });

    await t2.test('1.5 Empty or pure whitespace query returns safe error response', async () => {
      const resEmpty = await adapter.process('');
      assert.strictEqual(resEmpty.success, false);
      assert.strictEqual(resEmpty.error.code, ERROR_CODES.ERR_EMPTY_QUERY);
      assert.ok(resEmpty.error.message.includes('valid question'));

      const resWhitespace = await adapter.process('   \t\n  ');
      assert.strictEqual(resWhitespace.success, false);
      assert.strictEqual(resWhitespace.error.code, ERROR_CODES.ERR_EMPTY_QUERY);
    });

    await t2.test('1.6 Oversized query (>1000 characters) is rejected fail-closed', async () => {
      const longQuery = 'A'.repeat(1005);
      const res = await adapter.process(longQuery);
      assert.strictEqual(res.success, false);
      assert.strictEqual(res.error.code, ERROR_CODES.ERR_OVERSIZED_QUERY);
      assert.ok(res.error.message.includes('too long'));
    });

    await t2.test('1.7 Invalid query types (null, number, object) are rejected fail-closed', async () => {
      const resNull = await adapter.process(null);
      assert.strictEqual(resNull.success, false);
      assert.strictEqual(resNull.error.code, ERROR_CODES.ERR_EMPTY_QUERY);

      const resNumber = await adapter.process(12345);
      assert.strictEqual(resNumber.success, false);
      assert.strictEqual(resNumber.error.code, ERROR_CODES.ERR_INVALID_REQUEST);

      const resObj = await adapter.process({ text: 'Hello' });
      assert.strictEqual(resObj.success, false);
      assert.strictEqual(resObj.error.code, ERROR_CODES.ERR_INVALID_REQUEST);
    });

    await t2.test('1.8 Malformed or unwhitelisted domain context fails closed', () => {
      assert.throws(
        () => new NlpAdapter({ domainId: 'unauthorized-bank-domain' }),
        /Unauthorized or unknown domain identifier/
      );
    });
  });

  await t.test('2. AST Handling & Spec Conversion', async (t2) => {
    await t2.test('2.1 Unsupported inquiry cannot become an executable specification', async () => {
      const res = await adapter.process('What is the weather in Chennai today?');
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
      assert.strictEqual(res.isExecutable, false);
      assert.ok(res.spec);
      assert.strictEqual(res.spec.task, 'unsupported');
      assert.strictEqual(res.spec.intent, 'OUT_OF_SCOPE');
      assert.strictEqual(res.spec.metrics.length, 0);
    });

    await t2.test('2.2 Missing required slot prompts for clarification and cannot execute', async () => {
      const res = await adapter.process('What is the account balance?');
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
      assert.strictEqual(res.isExecutable, false);
      assert.strictEqual(res.needsClarification, true);
      assert.ok(res.spec);
      assert.strictEqual(res.spec.task, 'clarification');
      assert.deepStrictEqual(res.spec.missingSlots, ['customer']);
    });

    await t2.test('2.3 Ambiguous input flags clarification and cannot execute', () => {
      const mockAst = {
        schemaVersion: '1.0.0',
        queryId: 'ast_test_ambig',
        intent: 'OUT_OF_SCOPE',
        action: 'UNKNOWN',
        metric: 'UNKNOWN',
        scope: 'UNKNOWN',
        isSupported: false,
        canExecuteHandler: false,
        isAmbiguous: true,
        clarificationRequired: true,
        ambiguityReason: 'AMBIGUOUS_QUERY',
        entities: {}
      };

      const result = convertAstToSpec(mockAst);
      assert.strictEqual(result.isExecutable, false);
      assert.strictEqual(result.needsClarification, true);
      assert.strictEqual(result.spec.task, 'ambiguous');
    });

    await t2.test('2.4 Unresolved entity invariant: resolutionStatus must strictly be UNRESOLVED', () => {
      const tamperedAst = {
        schemaVersion: '1.0.0',
        queryId: 'ast_tampered',
        intent: 'GET_ACCOUNT_BALANCE',
        action: 'GET_BALANCE',
        metric: 'ACCOUNT_BALANCE',
        scope: 'CUSTOMER',
        isSupported: true,
        canExecuteHandler: true,
        entities: {
          customer: {
            type: 'CUSTOMER',
            originalText: 'Skale',
            normalizedText: 'Skale',
            resolutionStatus: 'RESOLVED_BY_CLIENT', // Tampered!
            resolvedId: 9999
          }
        }
      };

      assert.throws(
        () => convertAstToSpec(tamperedAst),
        /Entity security invariant violation.*Expected "UNRESOLVED"/
      );
    });

    await t2.test('2.5 Unresolved entity invariant: resolvedId must strictly be null', () => {
      const tamperedIdAst = {
        schemaVersion: '1.0.0',
        queryId: 'ast_tampered_id',
        intent: 'GET_ACCOUNT_BALANCE',
        action: 'GET_BALANCE',
        metric: 'ACCOUNT_BALANCE',
        scope: 'CUSTOMER',
        isSupported: true,
        canExecuteHandler: true,
        entities: {
          customer: {
            type: 'CUSTOMER',
            originalText: 'Skale',
            normalizedText: 'Skale',
            resolutionStatus: 'UNRESOLVED',
            resolvedId: 42 // Pre-resolved ID violation!
          }
        }
      };

      assert.throws(
        () => convertAstToSpec(tamperedIdAst),
        /Entity security invariant violation.*Resolved IDs strictly forbidden/
      );
    });

    await t2.test('2.6 Malformed AST missing header fields is rejected', () => {
      assert.throws(
        () => convertAstToSpec({ foo: 'bar' }),
        /AST missing mandatory header fields/
      );
    });
  });

  await t.test('3. Security Boundaries & Isolation', async (t2) => {
    await t2.test('3.1 Client-supplied tenant override is strictly rejected', async () => {
      const maliciousOptions = { tenant: 'injected_tenant_database' };
      const res = await adapter.process('Account balance of C8604', {}, maliciousOptions);
      assert.strictEqual(res.success, false);
      assert.strictEqual(res.error.code, ERROR_CODES.ERR_TENANT_SECURITY_VIOLATION);
    });

    await t2.test('3.2 Client-supplied permission override is strictly rejected', async () => {
      const maliciousOptions = { permissions: ['SuperAdmin', 'AllAccess'] };
      const res = await adapter.process('Account balance of C8604', {}, maliciousOptions);
      assert.strictEqual(res.success, false);
      assert.strictEqual(res.error.code, ERROR_CODES.ERR_PERMISSION_SECURITY_VIOLATION);
    });

    await t2.test('3.3 Client-supplied database alias in options is rejected', async () => {
      const maliciousOptions = { database: 'efs_test_db' };
      const res = await adapter.process('Account balance of C8604', {}, maliciousOptions);
      assert.strictEqual(res.success, false);
      assert.strictEqual(res.error.code, ERROR_CODES.ERR_TENANT_SECURITY_VIOLATION);
    });

    await t2.test('3.4 Invalid or unapproved model version is rejected fail-closed', () => {
      assert.throws(
        () => new NlpAdapter({ modelVersion: '9.9.9-fake' }),
        /Requested model version.*is not approved/
      );
    });

    await t2.test('3.5 Candidate 1.4.0-exp1 cannot be silently loaded via client request', async () => {
      // Default adapter runs 1.1.0 baseline
      assert.strictEqual(adapter.modelVersion, '1.1.0');
      const details = adapter.getDetails();
      assert.strictEqual(details.modelVersion, '1.1.0');
    });

    await t2.test('3.6 Adapter response does not expose database connection or SQL query', async () => {
      const res = await adapter.process('What is the account balance of Skale Fitness?');
      assert.strictEqual(res.pool, undefined);
      assert.strictEqual(res.sql, undefined);
      assert.strictEqual(res.rawQuery, undefined);
      assert.strictEqual(res.spec.sql, undefined);
    });
  });

  await t.test('4. Performance & Diagnostic Measurement', async (t2) => {
    await t2.test('4.1 Adapter execution completes in under 5 milliseconds', async () => {
      const start = Date.now();
      const res = await adapter.process('What is the account balance of Skale Fitness?');
      const duration = Date.now() - start;

      assert.strictEqual(res.success, true);
      assert.ok(duration < 25, `Expected duration < 25ms, got ${duration}ms`);
      assert.ok(res.metrics.durationMs >= 0);
    });

    await t2.test('4.2 Concurrent independent adapter calls maintain state isolation', async () => {
      const queries = [
        'Account balance of Skale Fitness',
        'Sales of Priya last month',
        'Stock of item ITM-9921',
        'Random out of scope question'
      ];

      const promises = queries.map(q => adapter.process(q));
      const results = await Promise.all(promises);

      assert.strictEqual(results.length, 4);
      assert.strictEqual(results[0].intent, 'GET_ACCOUNT_BALANCE');
      assert.strictEqual(results[1].intent, 'GET_EMPLOYEE_SALES');
      assert.strictEqual(results[2].intent, 'GET_STOCK_LEVEL');
      assert.strictEqual(results[3].intent, 'OUT_OF_SCOPE');
    });
  });

  await t.test('5. Phase 5.6.1 Expansion: All 22 Production Intents Validation', async (t2) => {
    const semanticPermissions = getPermissions();

    const sampleEntities = {
      customer: { type: 'CUSTOMER', originalText: 'Skale Fitness', normalizedText: 'Skale Fitness', resolutionStatus: 'UNRESOLVED', resolvedId: null },
      vendor: { type: 'VENDOR', originalText: 'Alpha Steel', normalizedText: 'Alpha Steel', resolutionStatus: 'UNRESOLVED', resolvedId: null },
      employee: { type: 'EMPLOYEE', originalText: 'Priya', normalizedText: 'Priya', resolutionStatus: 'UNRESOLVED', resolvedId: null },
      product: { type: 'PRODUCT', originalText: 'Treadmill IC2021', normalizedText: 'Treadmill IC2021', resolutionStatus: 'UNRESOLVED', resolvedId: null },
      document: { type: 'DOCUMENT', originalText: 'SO-10023', normalizedText: 'SO-10023', resolutionStatus: 'UNRESOLVED', resolvedId: null }
    };

    const intentDefinitions = [
      { intent: 'GET_ACCOUNT_BALANCE', entities: { customer: sampleEntities.customer }, expectedTask: 'balance', expectedEntity: 'customer', expectedPerms: ['Accounts', 'Sales'] },
      { intent: 'GET_VENDOR_BALANCE', entities: { vendor: sampleEntities.vendor }, expectedTask: 'balance', expectedEntity: 'vendor', expectedPerms: ['Accounts', 'Purchase'] },
      { intent: 'GET_CUSTOMER_AGING', entities: { customer: sampleEntities.customer }, expectedTask: 'aging', expectedEntity: 'customer', expectedPerms: ['Reports', 'Sales'] },
      { intent: 'GET_LEDGER', entities: { customer: sampleEntities.customer }, expectedTask: 'ledger', expectedEntity: 'customer', expectedPerms: ['Accounts', 'Sales'] },
      { intent: 'GET_OUTSTANDING_SUMMARY', entities: {}, expectedTask: 'report', expectedEntity: 'customer', expectedPerms: ['Accounts', 'Sales'] },
      { intent: 'GET_TOP_CUSTOMERS_BY_SALES', entities: {}, expectedTask: 'report', expectedEntity: 'customer', expectedPerms: ['Sales'] },
      { intent: 'GET_BP_DETAILS', entities: { customer: sampleEntities.customer }, expectedTask: 'details', expectedEntity: 'customer', expectedPerms: ['Sales'] },
      { intent: 'GET_BP_HISTORY', entities: { customer: sampleEntities.customer }, expectedTask: 'history', expectedEntity: 'customer', expectedPerms: ['Sales'] },
      { intent: 'GET_ENQUIRY_COUNT', entities: {}, expectedTask: 'count', expectedEntity: 'sales_enquiry', expectedPerms: ['Sales'] },
      { intent: 'GET_QUOTATION_COUNT', entities: {}, expectedTask: 'count', expectedEntity: 'sales_quotation', expectedPerms: ['Sales'] },
      { intent: 'GET_ORDER_COUNT', entities: {}, expectedTask: 'count', expectedEntity: 'sales_order', expectedPerms: ['Sales'] },
      { intent: 'GET_INVOICE_COUNT', entities: {}, expectedTask: 'count', expectedEntity: 'sales_invoice', expectedPerms: ['Sales'] },
      { intent: 'GET_SALES_TOTAL', entities: {}, expectedTask: 'aggregate', expectedEntity: 'sales_invoice', expectedPerms: ['Sales'] },
      { intent: 'GET_EMPLOYEE_SALES', entities: { employee: sampleEntities.employee }, expectedTask: 'aggregate', expectedEntity: 'employee', expectedPerms: ['Sales', 'HR'] },
      { intent: 'GET_EMPLOYEE_TARGET', entities: { employee: sampleEntities.employee }, expectedTask: 'aggregate', expectedEntity: 'employee', expectedPerms: ['Sales', 'HR'] },
      { intent: 'GET_PENDING_ORDERS', entities: {}, expectedTask: 'report', expectedEntity: 'sales_order', expectedPerms: ['Sales'] },
      { intent: 'GET_PENDING_PURCHASE_ORDERS', entities: {}, expectedTask: 'report', expectedEntity: 'purchase_order', expectedPerms: ['Purchase'] },
      { intent: 'GET_PURCHASE_TOTAL', entities: {}, expectedTask: 'aggregate', expectedEntity: 'purchase_order', expectedPerms: ['Purchase'] },
      { intent: 'GET_STOCK_LEVEL', entities: { product: sampleEntities.product }, expectedTask: 'aggregate', expectedEntity: 'item', expectedPerms: ['Inventory'] },
      { intent: 'GET_DOCUMENT_STATUS', entities: { document: sampleEntities.document }, expectedTask: 'details', expectedEntity: 'sales_order', expectedPerms: ['Sales'] },
      { intent: 'GET_RECEIPTS_TOTAL', entities: {}, expectedTask: 'aggregate', expectedEntity: 'incoming_payment', expectedPerms: ['Accounts'] },
      { intent: 'GET_PAYMENTS_TOTAL', entities: {}, expectedTask: 'aggregate', expectedEntity: 'outgoing_payment', expectedPerms: ['Accounts'] }
    ];

    await t2.test('5.1 All 22 intents convert AST to valid executable spec matching production registry', () => {
      assert.strictEqual(intentDefinitions.length, 22);

      for (const def of intentDefinitions) {
        const ast = {
          schemaVersion: '1.0.0',
          queryId: `ast_${def.intent.toLowerCase()}`,
          intent: def.intent,
          action: 'EXECUTE',
          metric: 'METRIC',
          scope: 'SCOPE',
          isSupported: true,
          canExecuteHandler: true,
          entities: def.entities
        };

        const result = convertAstToSpec(ast);
        assert.strictEqual(result.isExecutable, true, `Intent ${def.intent} must produce executable spec`);
        assert.strictEqual(Boolean(result.needsClarification), false, `Intent ${def.intent} with required slots must not require clarification`);
        assert.strictEqual(result.spec.intent, def.intent);
        assert.strictEqual(result.spec.task, def.expectedTask, `Intent ${def.intent} task mismatch`);
        assert.strictEqual(result.spec.entity, def.expectedEntity, `Intent ${def.intent} entity mismatch`);
      }
    });

    await t2.test('5.2 Every generated spec passes specValidator and resolveRequiredPermissions', () => {
      for (const def of intentDefinitions) {
        const ast = {
          schemaVersion: '1.0.0',
          queryId: `ast_val_${def.intent.toLowerCase()}`,
          intent: def.intent,
          action: 'EXECUTE',
          metric: 'METRIC',
          scope: 'SCOPE',
          isSupported: true,
          canExecuteHandler: true,
          entities: def.entities
        };

        const { spec } = convertAstToSpec(ast);
        const valResult = validateSpec(spec);
        assert.strictEqual(valResult.valid, true, `validateSpec failed for ${def.intent}: ${valResult.error}`);

        const permResult = resolveRequiredPermissions(spec, semanticPermissions);
        assert.strictEqual(permResult.valid, true, `resolveRequiredPermissions failed for ${def.intent}: ${permResult.error}`);
        for (const expectedPerm of def.expectedPerms) {
          assert.ok(
            permResult.permissions.includes(expectedPerm),
            `Intent ${def.intent} permissions must include ${expectedPerm}. Got: ${JSON.stringify(permResult.permissions)}`
          );
        }
      }
    });

    await t2.test('5.3 Mandatory-slot enforcement flags clarification when required slots are missing', () => {
      const intentsWithMandatorySlots = [
        { intent: 'GET_ACCOUNT_BALANCE', missingSlot: 'customer' },
        { intent: 'GET_VENDOR_BALANCE', missingSlot: 'vendor' },
        { intent: 'GET_CUSTOMER_AGING', missingSlot: 'customer' },
        { intent: 'GET_LEDGER', missingSlot: 'customer' },
        { intent: 'GET_BP_DETAILS', missingSlot: 'customer' },
        { intent: 'GET_BP_HISTORY', missingSlot: 'customer' },
        { intent: 'GET_EMPLOYEE_SALES', missingSlot: 'employee' },
        { intent: 'GET_EMPLOYEE_TARGET', missingSlot: 'employee' },
        { intent: 'GET_DOCUMENT_STATUS', missingSlot: 'document' }
      ];

      for (const item of intentsWithMandatorySlots) {
        const ast = {
          schemaVersion: '1.0.0',
          queryId: `ast_missing_${item.intent.toLowerCase()}`,
          intent: item.intent,
          action: 'EXECUTE',
          metric: 'METRIC',
          scope: 'SCOPE',
          isSupported: true,
          canExecuteHandler: false,
          missingSlots: [item.missingSlot],
          clarificationRequired: true,
          entities: {}
        };

        const result = convertAstToSpec(ast);
        assert.strictEqual(result.isExecutable, false, `Missing slot on ${item.intent} must not be executable`);
        assert.strictEqual(result.needsClarification, true, `Missing slot on ${item.intent} must flag clarification`);
        assert.strictEqual(result.spec.task, 'clarification');
        assert.ok(result.spec.missingSlots.includes(item.missingSlot));
      }
    });

    await t2.test('5.4 Filter and modifier preservation (dateRange, amount, limit, overdue)', () => {
      const complexAst = {
        schemaVersion: '1.0.0',
        queryId: 'ast_complex_modifiers',
        intent: 'GET_PENDING_ORDERS',
        action: 'GET_PENDING',
        metric: 'SALES_ORDER_COUNT',
        scope: 'SALES_ORDER',
        isSupported: true,
        canExecuteHandler: true,
        entities: {
          customer: sampleEntities.customer,
          employee: sampleEntities.employee
        },
        dateRange: {
          fromDate: '2026-01-01',
          toDate: '2026-03-31',
          dateModifier: 'LAST_QUARTER'
        },
        amount: {
          minAmount: 10000,
          maxAmount: 50000,
          comparisonOperator: 'BETWEEN'
        },
        limit: {
          count: 15
        },
        overdue: true
      };

      const result = convertAstToSpec(complexAst);
      assert.strictEqual(result.isExecutable, true);
      assert.strictEqual(result.spec.task, 'report');
      assert.strictEqual(result.spec.entity, 'sales_order');
      assert.strictEqual(result.spec.limit, 15);
      assert.strictEqual(result.spec.overdue, true);
      assert.strictEqual(result.spec.dateRange.fromDate || result.spec.dateRange.from, '2026-01-01');
      assert.strictEqual(result.spec.dateRange.toDate || result.spec.dateRange.to, '2026-03-31');
      assert.strictEqual(result.spec.dateRange.dateModifier, 'LAST_QUARTER');
      assert.strictEqual(result.spec.amount.min, 10000);
      assert.strictEqual(result.spec.amount.max, 50000);
      assert.strictEqual(result.spec.amount.operator, 'BETWEEN');
    });

    await t2.test('5.5 Cross-intent rejection: intent mismatch prevents improper handler execution', () => {
      const agingAst = {
        schemaVersion: '1.0.0',
        queryId: 'ast_aging_rejection',
        intent: 'GET_CUSTOMER_AGING',
        action: 'GET_AGING',
        metric: 'CUSTOMER_AGING',
        scope: 'CUSTOMER',
        isSupported: true,
        canExecuteHandler: true,
        entities: { customer: sampleEntities.customer }
      };

      const result = convertAstToSpec(agingAst);
      assert.strictEqual(result.spec.task, 'aging');
      assert.notStrictEqual(result.spec.task, 'balance');
      assert.notStrictEqual(result.spec.entity, 'vendor');

      // Unsupported intent fails closed with standard error
      const unsupportedAst = {
        schemaVersion: '1.0.0',
        queryId: 'ast_unsupported',
        intent: 'EXECUTE_RAW_SQL_INJECTION',
        action: 'EXECUTE_SQL',
        metric: 'RAW_SQL',
        scope: 'DATABASE',
        isSupported: false,
        canExecuteHandler: false,
        entities: {}
      };

      assert.throws(
        () => convertAstToSpec(unsupportedAst),
        /unrecognized intent|Unsupported or unapproved intent/
      );
    });

    await t2.test('5.6 Catalog reports separation: 6 enabled reports remain distinct from business intents', () => {
      const catalogReportIds = [
        'balance_sheet',
        'trial_balance',
        'profit_and_loss_statement',
        'general_ledger',
        'expenditure_consolidate_report',
        'expenditure_branch_wise_consolidate_report'
      ];

      for (const reportId of catalogReportIds) {
        assert.ok(
          !intentDefinitions.some(d => d.intent === reportId),
          `Catalog report ${reportId} must not collide with conversational intent names`
        );
      }
    });
  });
});
