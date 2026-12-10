'use strict';

const assert = require('assert');
const {
  checkScreenPermission,
  enforceHandlerScreenAccess,
  isVerifiedNexoraDataMeshContext
} = require('./permissionChecker');
const { authorizeSchemaTableAccess } = require('./schemaAwareQueryEngine');
const { verifyConnectionAccess } = require('../server/controllers/nexoraConnections.controller');
const { handle: handleAccountBalance } = require('./domain-packs/energy-fitness/handlers/accountBalance.handler');
const { handle: handlePendingOrders } = require('./domain-packs/energy-fitness/handlers/pendingOrders.handler');
const { handleGenericQuery } = require('./generic/genericQueryHandler');
const conversationStorage = require('./conversationStorage');

function createMockPool(handler) {
  return {
    request() {
      const inputs = {};
      return {
        input(name, typeOrVal, maybeVal) {
          inputs[name] = arguments.length >= 3 ? maybeVal : typeOrVal;
          return this;
        },
        async query(sqlText) {
          return handler(sqlText, inputs);
        }
      };
    }
  };
}

async function runTests() {
  const nonSuperUser = { id: 7, name: 'bala', is_super_user: 0 };

  const efsAssistReq = {
    tenant: 'nexora_assistance_db',
    nexoraConnectionVerified: true,
    nexoraVerifiedConnection: { id: 1, connection_name: 'EFS Live DB', db_name: 'efs_live_db', is_active: 1 }
  };

  const haimaAssistReq = {
    tenant: 'nexora_assistance_db',
    nexoraConnectionVerified: true,
    nexoraVerifiedConnection: { id: 2, connection_name: 'Haima Live DB', db_name: 'haima_live_db', is_active: 1 }
  };

  // 1. EFS Live DB – Business Partner balance in Nexora Assistance DataMesh mode (no ERP screen grant needed)
  let erpPermQueryCalled = false;
  const noErpGrantPool = createMockPool((sqlText) => {
    if (/users_menu_access/i.test(sqlText)) {
      erpPermQueryCalled = true;
      return { recordset: [] };
    }
    if (/businesspartners/i.test(sqlText)) {
      return {
        recordset: [{
          id: 101,
          code: 'C8604',
          name: 'Soccer International Pvt Ltd',
          partner_type: 'customer',
          balance: 125000.5,
          opening_balance: 0,
          credit_limit: 500000
        }]
      };
    }
    if (/journal_entry_accounting/i.test(sqlText)) {
      return { recordset: [{ net_balance: 125000.5 }] };
    }
    return { recordset: [] };
  });

  const bpRes = await handleAccountBalance(
    { customerName: 'Soccer International Pvt Ltd' },
    { req: efsAssistReq, pool: noErpGrantPool, user: nonSuperUser }
  );
  assert.notStrictEqual(bpRes.intent, 'FORBIDDEN', '1a. Nexora Assistance DataMesh mode must allow Business Partner balance without ERP screen grant');
  assert.strictEqual(erpPermQueryCalled, false, '1b. Verified DataMesh session should not fail on ERP users_menu_access');

  // Contrast: Direct ERP tenant login without Business Partner screen grant MUST still be FORBIDDEN
  const directErpReq = { tenant: 'efs_live_db' };
  const directBpRes = await handleAccountBalance(
    { customerName: 'Soccer International Pvt Ltd' },
    { req: directErpReq, pool: noErpGrantPool, user: nonSuperUser }
  );
  assert.strictEqual(directBpRes.intent, 'FORBIDDEN', '1c. Direct ERP tenant login without Business Partner screen grant must remain FORBIDDEN');

  // 2. EFS Live DB – Sales orders in Nexora Assistance DataMesh mode
  const salesOrderPool = createMockPool((sqlText) => {
    if (/sales_orders/i.test(sqlText)) {
      return {
        recordset: [{
          id: 1,
          order_no: 'SO-1001',
          order_date: '2026-12-01',
          customer_code: 'C8604',
          customer_name: 'Soccer International Pvt Ltd',
          total: 45000,
          status: 'pending'
        }]
      };
    }
    return { recordset: [] };
  });
  const soRes = await handlePendingOrders(
    { orderType: 'sales' },
    { req: efsAssistReq, pool: salesOrderPool, user: nonSuperUser }
  );
  assert.notStrictEqual(soRes.intent, 'FORBIDDEN', '2. Nexora Assistance DataMesh mode must allow Sales orders');

  // 3. EFS Live DB – Stock summary via schemaAwareQueryEngine authorizeSchemaTableAccess
  const stockAuth = await authorizeSchemaTableAccess('stocks', {
    user: nonSuperUser,
    authPool: noErpGrantPool,
    req: efsAssistReq
  });
  assert.strictEqual(stockAuth.allowed, true, '3. Nexora Assistance DataMesh mode must allow stock summary table access');

  // 4. Haima Live DB – Business Partner / custom table query via DataMesh
  const haimaCustomAuth = await authorizeSchemaTableAccess('haima_custom_partners', {
    user: nonSuperUser,
    authPool: noErpGrantPool,
    req: haimaAssistReq
  });
  assert.strictEqual(haimaCustomAuth.allowed, true, '4a. Nexora Assistance DataMesh mode must allow non-sensitive DataMesh tables on Haima Live DB');

  const sensitiveTableAuth = await authorizeSchemaTableAccess('user_passwords_backup', {
    user: nonSuperUser,
    authPool: noErpGrantPool,
    req: haimaAssistReq
  });
  assert.strictEqual(sensitiveTableAuth.allowed, false, '4b. Sensitive tables must remain blocked even in DataMesh mode');

  // 5. Switching between two database connections uses each connection's own pool and data
  const conn1Pool = createMockPool((sqlText) => {
    if (/businesspartners/i.test(sqlText)) {
      return { recordset: [{ id: 1, code: 'EFS1', name: 'EFS Partner', partner_type: 'customer', balance: 1000 }] };
    }
    return { recordset: [] };
  });
  const conn2Pool = createMockPool((sqlText) => {
    if (/businesspartners/i.test(sqlText)) {
      return { recordset: [{ id: 2, code: 'HAIMA1', name: 'Haima Partner', partner_type: 'customer', balance: 2000 }] };
    }
    return { recordset: [] };
  });

  const sw1 = await handleAccountBalance({ customerCode: 'EFS1' }, { req: efsAssistReq, pool: conn1Pool, user: nonSuperUser });
  const sw2 = await handleAccountBalance({ customerCode: 'HAIMA1' }, { req: haimaAssistReq, pool: conn2Pool, user: nonSuperUser });
  assert.ok(sw1.reply.includes('EFS Partner'), '5a. Connection 1 query must return EFS Partner');
  assert.ok(sw2.reply.includes('Haima Partner'), '5b. Connection 2 query must return Haima Partner');

  // 6. Unauthorized / inactive database connection must be rejected
  const connMetaPool = createMockPool((sqlText, inputs) => {
    if (/FROM nexora_db_connections/i.test(sqlText)) {
      if (inputs.id === 1) {
        return { recordset: [{ id: 1, connection_name: 'EFS Live DB', db_name: 'efs_live_db', is_active: 1 }] };
      }
      if (inputs.id === 99) {
        return { recordset: [{ id: 99, connection_name: 'Disabled DB', db_name: 'disabled_db', is_active: 0 }] };
      }
      return { recordset: [] };
    }
    return { recordset: [] };
  });

  const validConn = await verifyConnectionAccess(connMetaPool, 1, nonSuperUser);
  assert.strictEqual(validConn.allowed, true, '6a. Active connectionId=1 must be allowed');

  const inactiveConn = await verifyConnectionAccess(connMetaPool, 99, nonSuperUser);
  assert.strictEqual(inactiveConn.allowed, false, '6b. Inactive connectionId=99 must be rejected');

  const missingConn = await verifyConnectionAccess(connMetaPool, 999, nonSuperUser);
  assert.strictEqual(missingConn.allowed, false, '6c. Non-existent connectionId=999 must be rejected');

  const invalidConn = await verifyConnectionAccess(connMetaPool, 'abc', nonSuperUser);
  assert.strictEqual(invalidConn.allowed, false, '6d. Invalid connectionId must be rejected');

  // 7. Explicit data-access policy & users table protection
  const prevPolicy = process.env.NEXORA_DATAMESH_REQUIRE_ERP_SCREEN_RBAC;
  process.env.NEXORA_DATAMESH_REQUIRE_ERP_SCREEN_RBAC = 'true';
  try {
    assert.strictEqual(
      isVerifiedNexoraDataMeshContext(nonSuperUser, { req: efsAssistReq }),
      false,
      '7a. Explicit policy NEXORA_DATAMESH_REQUIRE_ERP_SCREEN_RBAC=true must enforce ERP screen RBAC'
    );
  } finally {
    if (prevPolicy === undefined) delete process.env.NEXORA_DATAMESH_REQUIRE_ERP_SCREEN_RBAC;
    else process.env.NEXORA_DATAMESH_REQUIRE_ERP_SCREEN_RBAC = prevPolicy;
  }

  const usersGenericRes = await handleGenericQuery('how many users', {
    req: efsAssistReq,
    pool: noErpGrantPool,
    user: nonSuperUser,
    userId: nonSuperUser.id
  });
  assert.strictEqual(usersGenericRes.intent, 'FORBIDDEN', '7b. Users table query must still require explicit users screen permission');

  // 8. Conversation history remains connection-specific
  const capturedQueries = [];
  const convPool = createMockPool((sqlText, inputs) => {
    capturedQueries.push({ sqlText, inputs: { ...inputs } });
    if (/INFORMATION_SCHEMA\.COLUMNS|sys\.columns/i.test(sqlText)) {
      return { recordset: [{ exists_flag: 1, col_exists: 1 }] };
    }
    if (/FROM chatbot_conversations/i.test(sqlText)) {
      return {
        recordset: [{
          id: 55,
          title: 'EFS Chat',
          connectionId: inputs.connectionId,
          isPinned: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
          messageCount: 2,
          lastSnippet: 'Balance of Soccer International Pvt Ltd'
        }]
      };
    }
    return { recordset: [] };
  });

  const listConn1 = await conversationStorage.getUserConversations(convPool, nonSuperUser.id, 1);
  assert.strictEqual(listConn1.length, 1);
  assert.strictEqual(listConn1[0].connectionId, 1);
  assert.ok(
    capturedQueries.some((q) => /c\.connectionId\s*=\s*@connectionId/i.test(q.sqlText) && q.inputs.connectionId === 1),
    '8. Conversation listing must filter strictly by c.connectionId = @connectionId'
  );

  // Also verify enforceHandlerScreenAccess forwards context.req
  const screenDescriptor = { menuIds: [], urls: ['masters/businesspartner'], label: 'the Business Partner screen' };
  const directCheck = await checkScreenPermission(nonSuperUser, screenDescriptor, noErpGrantPool, { req: efsAssistReq });
  assert.strictEqual(directCheck, true, '9a. checkScreenPermission allows verified DataMesh context');
  const handlerCheck = await enforceHandlerScreenAccess({ user: nonSuperUser, pool: noErpGrantPool, req: efsAssistReq }, screenDescriptor);
  assert.strictEqual(handlerCheck.allowed, true, '9b. enforceHandlerScreenAccess forwards context.req to checkScreenPermission');

  console.log('All Nexora Assistance DataMesh permission & isolation tests passed!');
}

runTests().catch((err) => {
  console.error('Nexora DataMesh permission test failed:', err);
  process.exit(1);
});
