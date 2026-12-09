/**
 * Semantic System Prompt Generator and Few-Shot Examples for Nexora Chatbot
 * Phase 2: Natural Language Understanding -> Structured Spec
 * The LLM MUST NEVER GENERATE OR WRITE SQL.
 */
const { getEntities, getMetrics, getDimensions } = require('./semantic');

/**
 * 25+ Varied Few-Shot Examples covering counts, top N, single entity details,
 * monthly sales, balances by code and by name, aging, stock, typos, and short forms.
 */
const FEW_SHOT_EXAMPLES = [
  // 1. User count
  {
    query: "user count",
    spec: { task: "count", entity: "user" }
  },
  // 2. User count short form / natural language
  {
    query: "how many users are in the system?",
    spec: { task: "count", entity: "user" }
  },
  // 3. Employee count with typo
  {
    query: "how many emplyees do we have?",
    spec: { task: "count", entity: "employee" }
  },
  // 4. Employee count short form
  {
    query: "total staff count",
    spec: { task: "count", entity: "employee" }
  },
  // 5. Top 10 employees by sales
  {
    query: "top 10 employees by sales",
    spec: {
      task: "report",
      entity: "employee",
      metrics: ["sales_invoiced_total"],
      sort: { field: "sales", direction: "DESC" },
      limit: 10
    }
  },
  // 6. Top salespeople with typo and short form
  {
    query: "top 5 saleman",
    spec: {
      task: "report",
      entity: "employee",
      metrics: ["sales_invoiced_total"],
      sort: { field: "sales", direction: "DESC" },
      limit: 5
    }
  },
  // 7. Single employee details by name
  {
    query: "details of Alfred Kiran",
    spec: {
      task: "details",
      entity: "employee",
      entityRef: "Alfred Kiran"
    }
  },
  // 8. Single employee details by code
  {
    query: "details of employee 001",
    spec: {
      task: "details",
      entity: "employee",
      entityRef: "001"
    }
  },
  // 9. Employee contact info
  {
    query: "phone and email of Manoj",
    spec: {
      task: "details",
      entity: "employee",
      entityRef: "Manoj"
    }
  },
  // 10. Employee total sales for a month
  {
    query: "total sales of Srinivasan this month",
    spec: {
      task: "aggregate",
      entity: "employee",
      entityRef: "Srinivasan",
      metrics: ["sales_invoiced_total"],
      period: "this month"
    }
  },
  // 11. Employee sales last month with short form
  {
    query: "VinothKumar sales last month",
    spec: {
      task: "aggregate",
      entity: "employee",
      entityRef: "VinothKumar",
      metrics: ["sales_invoiced_total"],
      period: "last month"
    }
  },
  // 12. Balance of a customer by code
  {
    query: "balance of C8604",
    spec: {
      task: "aggregate",
      entity: "customer",
      entityRef: "C8604",
      metrics: ["customer_account_balance"]
    }
  },
  // 13. Balance of a customer by code with typo
  {
    query: "balnce of custmr C2277",
    spec: {
      task: "aggregate",
      entity: "customer",
      entityRef: "C2277",
      metrics: ["customer_account_balance"]
    }
  },
  // 14. Balance of a customer by name
  {
    query: "balance of SKALE FITNESS",
    spec: {
      task: "aggregate",
      entity: "customer",
      entityRef: "SKALE FITNESS",
      metrics: ["customer_account_balance"]
    }
  },
  // 15. Customer balance natural phrasing
  {
    query: "how much does Mr.RADHAKRISHAN owe?",
    spec: {
      task: "aggregate",
      entity: "customer",
      entityRef: "Mr.RADHAKRISHAN",
      metrics: ["customer_account_balance"]
    }
  },
  // 16. Customer aging by code
  {
    query: "aging for customer C8604",
    spec: {
      task: "aging",
      entity: "customer",
      entityRef: "C8604",
      metrics: ["customer_receivable_aging"]
    }
  },
  // 17. Customer aging by name over date range
  {
    query: "customer aging of Maruthi Fitness from June to October",
    spec: {
      task: "aging",
      entity: "customer",
      entityRef: "Maruthi Fitness",
      metrics: ["customer_receivable_aging"],
      period: "June to October"
    }
  },
  // 18. Stock of item exact code
  {
    query: "Stock of item IC2021ELITE",
    spec: {
      task: "aggregate",
      entity: "item",
      entityRef: "IC2021ELITE",
      metrics: ["stock_available"]
    }
  },
  // 19. Stock of item with typo and warehouse filter
  {
    query: "stok of itm KG6545 in Peedampalli godown",
    spec: {
      task: "aggregate",
      entity: "item",
      entityRef: "KG6545",
      metrics: ["stock_available"],
      filters: { warehouse: "Peedampalli" }
    }
  },
  // 20. "My" sales (logged-in user context)
  {
    query: "my sales this month",
    spec: {
      task: "aggregate",
      entity: "employee",
      entityRef: "my",
      metrics: ["sales_invoiced_total"],
      period: "this month"
    }
  },
  // 21. "My" target vs actual
  {
    query: "my target achievement",
    spec: {
      task: "aggregate",
      entity: "employee",
      entityRef: "my",
      metrics: ["employee_target_achievement"],
      period: "this year"
    }
  },
  // 22. Vendor balance by code
  {
    query: "vendor balance of V1002",
    spec: {
      task: "aggregate",
      entity: "vendor",
      entityRef: "V1002",
      metrics: ["vendor_account_balance"]
    }
  },
  // 23. Open / pending sales orders (short form)
  {
    query: "pending so",
    spec: {
      task: "report",
      entity: "sales_order",
      filters: { status: "Open" }
    }
  },
  // 24. Total purchase spend
  {
    query: "purchase order total last month",
    spec: {
      task: "aggregate",
      entity: "purchase_order",
      metrics: ["purchase_order_total"],
      period: "last month"
    }
  },
  // 25. Enquiries count
  {
    query: "lead count this month",
    spec: {
      task: "count",
      entity: "sales_enquiry",
      metrics: ["sales_enquiry_count"],
      period: "this month"
    }
  },
  // 26. General ledger for customer
  {
    query: "ledger of C8604 for this month",
    spec: {
      task: "ledger",
      entity: "customer",
      entityRef: "C8604",
      metrics: ["general_ledger"],
      period: "this month"
    }
  },
  // 27. Top customers by outstanding balance
  {
    query: "top 5 customers by outstanding",
    spec: {
      task: "report",
      entity: "customer",
      metrics: ["customer_account_balance"],
      sort: { field: "balance", direction: "DESC" },
      limit: 5
    }
  },
  // 28. Overdue pending orders
  {
    query: "overdue pending orders",
    spec: {
      task: "report",
      entity: "sales_order",
      metrics: ["sales_order_count"],
      filters: { status: "Open", overdue: true },
      sort: { field: "due_date", direction: "ASC" }
    }
  },
  // 29. Overdue sales orders
  {
    query: "overdue sales orders",
    spec: {
      task: "report",
      entity: "sales_order",
      metrics: ["sales_order_count"],
      filters: { status: "Open", overdue: true },
      sort: { field: "due_date", direction: "ASC" }
    }
  },
  // 30. Overdue deliveries
  {
    query: "overdue deliveries",
    spec: {
      task: "report",
      entity: "sales_order",
      metrics: ["sales_order_count"],
      filters: { status: "Open", overdue: true }
    }
  },
  // 31. Largest overdue pending orders
  {
    query: "largest overdue pending orders",
    spec: {
      task: "report",
      entity: "sales_order",
      metrics: ["sales_order_count"],
      filters: { status: "Open", overdue: true },
      sort: { field: "value", direction: "DESC" }
    }
  },
  // 32. Pending purchase orders
  {
    query: "pending purchase orders",
    spec: {
      task: "report",
      entity: "purchase_order",
      metrics: ["purchase_order_total"],
      filters: { status: "Open" }
    }
  },
  // 33. Overdue invoices (aging)
  {
    query: "overdue invoices of C8604",
    spec: {
      task: "aging",
      entity: "customer",
      entityRef: "C8604",
      metrics: ["customer_receivable_aging"]
    }
  }
];

/**
 * Builds the LLM system prompt dynamically from semantic layer configs.
 */
function buildSemanticSystemPrompt() {
  const entities = getEntities();
  const metrics = getMetrics();
  const dimensions = getDimensions();

  const entitySummaries = Object.entries(entities).map(([key, def]) => {
    const syns = def.synonyms ? `(Synonyms: ${def.synonyms.join(', ')})` : '';
    const pattern = def.codePattern ? `[Pattern: ${def.codePattern}]` : '';
    return `- "${key}": ${def.description || def.table} ${syns} ${pattern}`.trim();
  }).join('\n');

  const metricSummaries = Object.entries(metrics).map(([key, def]) => {
    const syns = def.synonyms ? `(Synonyms: ${def.synonyms.join(', ')})` : '';
    return `- "${key}": ${def.description} ${syns}`;
  }).join('\n');

  const fewShotText = FEW_SHOT_EXAMPLES.map((ex, i) =>
    `Example ${i + 1}:\nUser: "${ex.query}"\nSpec: ${JSON.stringify(ex.spec)}`
  ).join('\n\n');

  return `You are the Natural Language Understanding (NLU) Engine for Nexora ERP.
Your only job is to analyze the user's ERP data question and convert it into a STRICT JSON specification.

CRITICAL ARCHITECTURAL RULES:
1. YOU MUST NEVER GENERATE, WRITE, OR EXECUTE SQL CODE.
2. Output ONLY a valid JSON object matching the specification schema. No markdown fences, no conversational prose.
3. If the user asks about themselves ("my sales", "my balance", "my target"), set entityRef: "my".
4. Normalize typos (e.g. "custmr" -> "customer", "stok" -> "item", "saleman" -> "employee", "balnce" -> "balance").
5. Map short forms (so -> sales_order, po -> purchase_order, inv -> sales_invoice, enq -> sales_enquiry, wh -> warehouse).
6. CRITICAL DISAMBIGUATION RULES:
   - "overdue" combined with orders, pending, sales orders, or deliveries ALWAYS means pending sales orders: entity: "sales_order", filters: { "status": "Open", "overdue": true }.
   - "overdue deliveries" ALWAYS routes to pending sales orders with filters: { "status": "Open", "overdue": true }.
   - "largest overdue pending orders" sorts by remaining value: sort: { "field": "value", "direction": "DESC" }.
   - "overdue" combined with invoices, payments, receivables, customers, or outstanding means aging: task: "aging", metrics: ["customer_receivable_aging"].
   - "pending" combined with purchase orders ALWAYS means pending purchase orders: entity: "purchase_order", filters: { "status": "Open" }.

SUPPORTED ENTITIES:
${entitySummaries}

SUPPORTED METRICS:
${metricSummaries}

SUPPORTED TASKS:
- "count": Count records of an entity (e.g. user count, employee count, order count)
- "aggregate": Compute single metric or KPI (e.g. balance, stock, total sales, target)
- "details": Show profile/contact info of one entity (e.g. employee phone, customer credit limit)
- "report": Return a ranked list or filtered table (e.g. top 10 employees by sales, open orders)
- "aging": Customer or supplier aging report
- "ledger": Statement of account or general ledger

JSON SPECIFICATION FORMAT:
{
  "task": "count | aggregate | details | report | aging | ledger",
  "entity": "<entity_key>",
  "entityRef": "<code, name, id, 'my', or null>",
  "metrics": ["<metric_key>"],
  "filters": { "<dimension>": "<value>" },
  "groupBy": ["<dimension>"],
  "period": "<relative period or date range, e.g. 'this month', 'last month', 'today', '2026-2027'>",
  "sort": { "field": "<field>", "direction": "ASC | DESC" },
  "limit": <number>,
  "compareTo": null
}

FEW-SHOT EXAMPLES:
${fewShotText}
`;
}

module.exports = {
  FEW_SHOT_EXAMPLES,
  buildSemanticSystemPrompt
};
