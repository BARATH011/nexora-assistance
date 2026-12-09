# Generic Read-Only Query Catalog & Keyword Dictionary

This document details the schema discovery, classification, keyword dictionary, and generic query configuration for the **Nexora Chatbot Generic Read-Only "List / Count / Show" Query Builder**.

Generated via `npm run chatbot:build-catalog` against `efs_live_db`.

---

## 1. Table Counts & Schema Classification Summary

| Category | Table Count | Percentage | Default Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Total Schema Objects** | **463** | 100% | — | 442 Base Tables + 21 SQL Views in `efs_live_db` |
| **Business Tables** | **444** | 95.9% | Visible | Operational tables with ERP screens, API routes, or core master/transaction records |
| **Technical Tables** | **8** | 1.7% | Hidden | Chatbot state tables, UI sorting helpers, alert queues, migration/temp tables |
| **Sensitive Tables** | **11** | 2.4% | Hidden | Authentication credentials, tokens, user security, audit logs, configuration secrets |
| **Total Hidden Tables** | **19** | 4.1% | Hidden | Technical + Sensitive tables (excluded by default from generic search) |
| **Hidden Columns** | **14** | — | Redacted | Sensitive columns across otherwise queryable business tables (passwords, PINs, bank accounts, government IDs) |

---

## 2. Hidden Tables and Hidden Columns

### 2.1 Hidden Tables (19 Tables)
These tables are hidden by default from generic natural language queries to prevent access to security credentials, user sessions, audit trails, and internal chatbot storage:

| Table Name | Classification | Reason for Exclusion |
| :--- | :--- | :--- |
| `users` | Sensitive | User authentication, login credentials, and session state |
| `USER` | Sensitive | Duplicate user table with user codes, IMEI, and login data |
| `users_device_token` | Sensitive | Firebase Cloud Messaging (FCM) push tokens and device identifiers |
| `users_menu_access` | Sensitive | User role permission matrices and screen entitlement records |
| `users_branch` | Sensitive | User-to-branch security assignments and access filters |
| `alert_setup_users` | Sensitive | User security assignments for system notifications |
| `settings` | Sensitive | System configuration containing SMTP credentials and database connection keys |
| `revision_logs` | Sensitive | Internal system audit logs and database modification trails |
| `document_edit_log` | Sensitive | Internal document change tracking and audit timestamps |
| `purchase_orders_log` | Sensitive | Internal purchase order audit history |
| `batch_transfer_log` | Sensitive | Internal inventory batch transfer audit records |
| `chatbot_conversations` | Technical | Internal chatbot conversation session storage |
| `chatbot_messages` | Technical | Internal chatbot message transcript history |
| `chatbot_message_versions` | Technical | Internal chatbot message version tracking |
| `chatbot_shares` | Technical | Internal chatbot read-only share snapshots and access tokens |
| `chatbot_recent_entities` | Technical | Internal chatbot recent entity usage frequency cache |
| `chatbot_logs` | Technical | Internal chatbot execution timing and audit log table |
| `StockAlertLog` | Technical | Internal automated stock reorder alert trigger queue |
| `user_menu_sorting_access` | Technical | Internal frontend menu drag-and-drop ordering preferences |
| `user_menu_sorting_order` | Technical | Internal frontend navigation tree sort index preferences |

### 2.2 Hidden Columns (14 Columns Across Business Tables)
For queryable business tables, individual sensitive fields are strictly excluded and redacted:

| Table Name | Column Name | Protection Reason |
| :--- | :--- | :--- |
| `businesspartners` | `password` | Customer/vendor self-service portal login password |
| `bp_contact_person` | `password` | Contact person portal login authentication password |
| `employee` | `bank_account_no` | Employee personal bank account number |
| `employee` | `passport_no` | Government passport identification number |
| `employee` | `visa_no` | Government visa identification number |
| `employee_dependants` | `passport_no` | Family dependant passport identification number |
| `employee_dependants` | `visa_no` | Family dependant visa identification number |
| `employee_other_cards` | `card_no` | Stored payment/corporate card identification number |
| `banks` | `account_no` | Company bank account number (protected financial detail) |
| `company_details` | `pan_no` | Government PAN tax registration number |
| `location` | `pan_no` | Location PAN tax registration number |
| `users` | `password` | User login authentication password hash |
| `users` | `fcm_token` | Device push notification session token |
| `users_device_token` | `fcm_token` | Mobile device authentication token |

*(Note: In `chart_accounts` and `gl_account_determination`, the column `account_no` represents the general ledger chart-of-accounts code, such as `101000` Cash or `201000` Creditors, and is intentionally kept queryable).*

---

## 3. The 25 Most Important Tables

Below are the 25 core business tables with their canonical names, friendly menu labels, abbreviations, synonyms, default display columns (with foreign keys resolved to human-readable names), default sort, default filters, and required permission module:

### 1. `businesspartners` (Customers & Vendors Master)
- **Friendly Name**: Business Partners
- **Module / Permission**: `Sales` / `Purchase`
- **Abbreviations / Synonyms**: `BP`, business partners, business partner, partner, partners, party, parties
- **Customer Virtual Entity**: `partner_type = 'Customer'` (synonyms: customer, customers, client, clients, buyer, buyers, debtor, debtors)
- **Supplier Virtual Entity**: `partner_type = 'Supplier'` (synonyms: vendor, vendors, supplier, suppliers, creditor, creditors, seller, sellers)
- **Default Display Columns**: `code`, `name`, `partner_type`, `mobile`, `email`, `credit_limit`, `is_active`
- **Default Filter**: `is_active = 1`
- **Default Sort**: `id DESC`

### 2. `employee` (Employees & Sales Team)
- **Friendly Name**: Employees
- **Module / Permission**: `HR`
- **Abbreviations / Synonyms**: employee, employees, staff, salesman, salesmen, sales person, executive
- **Default Display Columns**: `emp_no`, `first_name`, `last_name`, `department_name`, `branch_name`, `mobile_no`, `email_id`, `is_active`
- **Default Filter**: `is_active = 1`
- **Default Sort**: `id DESC`

### 3. `items` (Items & Products Catalog)
- **Friendly Name**: Items / Products
- **Module / Permission**: `Inventory`
- **Abbreviations / Synonyms**: item, items, product, products, material, materials, sku, goods, part, parts
- **Default Display Columns**: `item_code`, `name`, `item_group_name`, `unit_price`, `is_active`
- **Default Filter**: `is_active = 1`
- **Default Sort**: `id DESC`

### 4. `warehouses` (Storage Locations)
- **Friendly Name**: Warehouses
- **Module / Permission**: `Inventory`
- **Abbreviations / Synonyms**: `WH`, warehouse, warehouses, godown, godowns, store, depot, stock location
- **Default Display Columns**: `warehouse_code`, `warehouse_name`, `branch_name`, `is_active`
- **Default Filter**: `is_active = 1`
- **Default Sort**: `id DESC`

### 5. `branch_details` (Company Branches & Showrooms)
- **Friendly Name**: Company Branches
- **Module / Permission**: `Settings`
- **Abbreviations / Synonyms**: branch, branches, showroom, showrooms, location, office, outlet
- **Default Display Columns**: `code`, `name`, `city`, `telephone`, `is_active`
- **Default Filter**: `is_active = 1`
- **Default Sort**: `id DESC`

### 6. `sales_orders` (Sales Orders Header)
- **Friendly Name**: Sales Orders
- **Module / Permission**: `Sales`
- **Abbreviations / Synonyms**: `SO`, sales order, sales orders, customer order, orders
- **Default Display Columns**: `order_no`, `customer_name` (via `customer_id`), `order_date`, `due_date`, `total`, `status`
- **Default Filter**: `status <> 'Cancelled'`
- **Default Sort**: `order_date DESC`

### 7. `sales_orders_items` (Sales Order Line Items)
- **Friendly Name**: Sales Order Lines
- **Module / Permission**: `Sales`
- **Abbreviations / Synonyms**: sales order items, sales order lines, order items, so items
- **Default Display Columns**: `sales_order_id`, `item_name` (via `item_id`), `quantity`, `unit_price`, `total`
- **Default Filter**: Inherits from header `sales_orders`
- **Default Sort**: `id DESC`

### 8. `sales_invoice` (Invoiced Sales)
- **Friendly Name**: Sales Invoices
- **Module / Permission**: `Sales`
- **Abbreviations / Synonyms**: `SI`, sales invoice, sales invoices, tax invoice, invoice, invoices, bill, bills
- **Default Display Columns**: `invoice_no`, `customer_name` (via `customer_id`), `invoice_date`, `total`, `balance_amount`, `status`
- **Default Filter**: `status <> 'Cancelled'`
- **Default Sort**: `invoice_date DESC`

### 9. `sales_invoice_items` (Sales Invoice Line Items)
- **Friendly Name**: Sales Invoice Lines
- **Module / Permission**: `Sales`
- **Abbreviations / Synonyms**: sales invoice items, invoice lines, bill items
- **Default Display Columns**: `sales_invoice_id`, `item_name` (via `item_id`), `quantity`, `unit_price`, `total`
- **Default Filter**: Inherits from header `sales_invoice`
- **Default Sort**: `id DESC`

### 10. `sales_quotation` (Sales Quotations Header)
- **Friendly Name**: Sales Quotations
- **Module / Permission**: `Sales`
- **Abbreviations / Synonyms**: `SQ`, sales quotation, quotation, quotations, price quote, estimates
- **Default Display Columns**: `quotation_no`, `customer_name` (via `customer_id`), `quotation_date`, `total`, `status`
- **Default Filter**: `status <> 'Cancelled'`
- **Default Sort**: `quotation_date DESC`

### 11. `sales_quotation_items` (Sales Quotation Line Items)
- **Friendly Name**: Sales Quotation Lines
- **Module / Permission**: `Sales`
- **Abbreviations / Synonyms**: quotation items, quote lines
- **Default Display Columns**: `sales_quotation_id`, `item_name` (via `item_id`), `quantity`, `unit_price`, `total`
- **Default Filter**: Inherits from header `sales_quotation`
- **Default Sort**: `id DESC`

### 12. `sales_enquiry` (Sales Enquiries / Leads)
- **Friendly Name**: Sales Enquiries
- **Module / Permission**: `Sales`
- **Abbreviations / Synonyms**: `SE`, sales enquiry, sales enquiries, enquiry, enquiries, leads
- **Default Display Columns**: `enquiry_no`, `customer_name` (via `customer_id`), `enquiry_date`, `total`, `status`
- **Default Filter**: `status <> 'Cancelled'`
- **Default Sort**: `enquiry_date DESC`

### 13. `sales_enquiry_items` (Sales Enquiry Line Items)
- **Friendly Name**: Sales Enquiry Lines
- **Module / Permission**: `Sales`
- **Abbreviations / Synonyms**: enquiry items, lead items
- **Default Display Columns**: `sales_enquiry_id`, `item_name` (via `item_id`), `quantity`, `unit_price`, `total`
- **Default Filter**: Inherits from header `sales_enquiry`
- **Default Sort**: `id DESC`

### 14. `sales_delivery` (Delivery Notes / Dispatches)
- **Friendly Name**: Sales Delivery Notes
- **Module / Permission**: `Sales`
- **Abbreviations / Synonyms**: `SD`, sales delivery, delivery note, delivery challan, dispatches
- **Default Display Columns**: `delivery_no`, `customer_name` (via `customer_id`), `delivery_date`, `total`, `status`
- **Default Filter**: `None`
- **Default Sort**: `delivery_date DESC`

### 15. `sales_delivery_items` (Delivery Note Line Items)
- **Friendly Name**: Sales Delivery Lines
- **Module / Permission**: `Sales`
- **Abbreviations / Synonyms**: delivery items, dispatch lines
- **Default Display Columns**: `sales_delivery_id`, `item_name` (via `item_id`), `quantity`, `unit_price`, `total`
- **Default Filter**: Inherits from header
- **Default Sort**: `id DESC`

### 16. `sales_credit` (Sales Credit Memos)
- **Friendly Name**: Sales Credit Memos
- **Module / Permission**: `Sales`
- **Abbreviations / Synonyms**: sales credit, sales credit memo, credit note, customer credit memo, sales return
- **Default Display Columns**: `credit_no`, `customer_name` (via `customer_id`), `credit_date`, `total`, `status`
- **Default Filter**: `None`
- **Default Sort**: `credit_date DESC`

### 17. `purchase_orders` (Purchase Orders Header)
- **Friendly Name**: Purchase Orders
- **Module / Permission**: `Purchase`
- **Abbreviations / Synonyms**: `PO`, purchase order, purchase orders, vendor order, procurement orders
- **Default Display Columns**: `order_no`, `vendor_name` (via `vendor_id`), `order_date`, `due_date`, `total`, `status`
- **Default Filter**: `status <> 'Cancelled'`
- **Default Sort**: `order_date DESC`

### 18. `purchase_order_items` (Purchase Order Line Items)
- **Friendly Name**: Purchase Order Lines
- **Module / Permission**: `Purchase`
- **Abbreviations / Synonyms**: purchase order items, po lines, po items
- **Default Display Columns**: `purchase_order_id`, `item_name` (via `item_id`), `quantity`, `unit_price`, `total`
- **Default Filter**: Inherits from header
- **Default Sort**: `id DESC`

### 19. `purchase_receipt` (Goods Receipt Notes / GRN)
- **Friendly Name**: Purchase Receipts (GRN)
- **Module / Permission**: `Purchase`
- **Abbreviations / Synonyms**: `GRN`, purchase receipt, goods receipt note, material receipt, grn receipt
- **Default Display Columns**: `receipt_no`, `vendor_name` (via `vendor_id`), `receipt_date`, `total`, `status`
- **Default Filter**: `None`
- **Default Sort**: `receipt_date DESC`

### 20. `purchase_invoice` (Vendor Bills / AP Invoices)
- **Friendly Name**: Purchase Invoices
- **Module / Permission**: `Purchase`
- **Abbreviations / Synonyms**: `PI`, purchase invoice, purchase invoices, vendor bill, vendor bills, ap invoice
- **Default Display Columns**: `invoice_no`, `vendor_name` (via `vendor_id`), `invoice_date`, `total`, `status`
- **Default Filter**: `None`
- **Default Sort**: `invoice_date DESC`

### 21. `incoming_payments` (Customer Collections)
- **Friendly Name**: Customer Incoming Receipts
- **Module / Permission**: `Accounts`
- **Abbreviations / Synonyms**: incoming payment, incoming payments, customer collection, money receipt, payment receipt
- **Default Display Columns**: `incoming_no`, `customer_name` (via `vendor_id`), `document_date`, `payment_amount`, `total_amount`, `open_balance`
- **Default Filter**: `None`
- **Default Sort**: `document_date DESC`

### 22. `outgoing_payments` (Vendor Disbursements)
- **Friendly Name**: Vendor Outgoing Payments
- **Module / Permission**: `Accounts`
- **Abbreviations / Synonyms**: outgoing payment, outgoing payments, vendor payment, vendor payments, supplier payment
- **Default Display Columns**: `outgoing_no`, `vendor_name` (via `vendor_id`), `document_date`, `payment_amount`, `total_amount`, `open_balance`
- **Default Filter**: `None`
- **Default Sort**: `document_date DESC`

### 23. `journal_entry` (Vouchers & Accounting Journal)
- **Friendly Name**: Journal Entries
- **Module / Permission**: `Accounts`
- **Abbreviations / Synonyms**: `JE`, journal entry, journal entries, voucher, vouchers, journal voucher
- **Default Display Columns**: `trans_no`, `trans_type`, `trans_date`, `posting_date`, `narration`, `total_debit`, `total_credit`
- **Default Filter**: `None`
- **Default Sort**: `trans_date DESC`

### 24. `journal_entry_accounting` (General Ledger Lines)
- **Friendly Name**: General Ledger Accounts Lines
- **Module / Permission**: `Accounts`
- **Abbreviations / Synonyms**: general ledger, gl lines, ledger entries, journal lines
- **Default Display Columns**: `journal_entry_id`, `gl_account_id`, `debit`, `credit`, `posting_date`
- **Default Filter**: `None`
- **Default Sort**: `posting_date DESC`

### 25. `chart_accounts` (Chart of Accounts Master)
- **Friendly Name**: Chart of Accounts
- **Module / Permission**: `Accounts`
- **Abbreviations / Synonyms**: `COA`, chart of accounts, chart accounts, gl account, gl accounts, ledger account
- **Default Display Columns**: `account_no`, `account_name`, `level`, `is_active`
- **Default Filter**: `is_active = 1`
- **Default Sort**: `account_no ASC`

*(Plus `stocks` for Inventory movements and `employee_targets` for Sales target quotas).*

---

## 4. Ambiguous Keywords & Disambiguation Rules

Generic queries frequently use general terms that map to more than one database table:

| Ambiguous Keyword | Matching Tables | Disambiguation Strategy |
| :--- | :--- | :--- |
| **"orders"** | `sales_orders`, `purchase_orders`, `workorder`, `joborder` | Default to `sales_orders` if customer/sales context; default to `purchase_orders` if vendor/supplier context; otherwise prompt: *"Did you mean Sales Orders or Purchase Orders?"* |
| **"invoices" / "bills"** | `sales_invoice`, `purchase_invoice`, `serviceinvoice`, `spareinvoice` | Default to `sales_invoice` for customer context; default to `purchase_invoice` for vendor/supplier context. |
| **"quotations" / "quotes"**| `sales_quotation`, `purchasequotation` | Default to `sales_quotation` unless "vendor quotation" or "purchase quotation" is stated. |
| **"enquiries"** | `sales_enquiry`, `purchaseenquiry` | Default to `sales_enquiry` unless "purchase enquiry" is specified. |
| **"receipts"** | `purchase_receipt` (GRN), `incoming_payments`, `materialreceipt` | Distinguish "goods/material receipt" (`purchase_receipt`) from "payment receipt / customer collection" (`incoming_payments`). |
| **"payments"** | `incoming_payments`, `outgoing_payments`, `advpayment` | Resolve by cash direction: customer money in -> `incoming_payments`; vendor money out -> `outgoing_payments`. |
| **"items"** | `items` (catalog master), `sales_orders_items`, `sales_invoice_items`, `purchase_order_items` | "List items" or "count items" maps to master catalog `items`. "Items of order X" maps to line table child join. |
| **"delivery"** | `sales_delivery`, `jobworkdelivery`, `sparedelivery` | Default to standard customer `sales_delivery`. |
| **"returns"** | `salesreturnrequest`, `purchasereturn`, `jobworkmaterialreturn` | Disambiguate by customer return (`salesreturnrequest`) vs vendor return (`purchasereturn`). |
| **"plans"** | `dailyplan`, `monthlyplan`, `maintenanceplan`, `controlplan` | Disambiguate between sales target plans and machinery maintenance plans. |

---

## 5. Tables with Undefined Soft-Delete or Permission Conventions

1. **Child Document Line Tables**:
   - Tables: `sales_orders_items`, `sales_invoice_items`, `sales_quotation_items`, `sales_enquiry_items`, `purchase_order_items`, `purchase_receipt_items`, `outgoing_payments_items`.
   - Observation: These tables do not possess their own `is_deleted` or `is_active` flag. Their active status is inherited from their parent document (`sales_orders.status <> 'Cancelled'`).
2. **Bridge / Relationship Junction Tables**:
   - Tables: `item_warehouse`, `users_branch`, `batches_sales`, `accounting_tax_breakup`, `bp_project`.
   - Observation: These tables represent relational mappings without soft-delete columns. All rows are physically active.
3. **Specialized Module Tables**:
   - Tables: `installation_completion_*`, `corrective_action_*`, `logsheet_items`, `wog`.
   - Observation: These tables lack explicit entries in `users_menu_access`. They default to module-level permissions (`Services` or `Production`).

---

## 6. Discrepancies & Conflicts with SCHEMA_MAP.md and Semantic Layer

During live schema extraction against `efs_live_db`, the following conflicts were identified:

1. **`users_menu_access.menu_name`**:
   - *SCHEMA_MAP.md* states `users_menu_access.menu_name (nvarchar)` exists.
   - *Live Reality*: `users_menu_access` does NOT have `menu_name`. It uses foreign key `menu_id (int)` referencing `menu_settings.id`. Menu titles reside in `menu_settings.name` and `menu_settings.current_name`.
2. **`businesspartners.partner_type`**:
   - *SCHEMA_MAP.md* describes `partner_type` as `'Customer'` or `'Vendor'`.
   - *Live Reality*: The live database stores `'Customer'` (8,483 records) and `'Supplier'` (64 records). There are zero records with `'Vendor'`. (The semantic layer correctly uses `partner_type IN ('Supplier', 'Vendor')`).
3. **`employee` Contact Columns**:
   - *SCHEMA_MAP.md* lists `employee.email` and `employee.mobile`.
   - *Live Reality*: The live columns are `email_id` and `mobile_no` (with `off_phone` and `home_phone` for landline phones).
4. **`stocks.stock_available`**:
   - *SCHEMA_MAP.md* references `stocks.stock_available` as a column.
   - *Live Reality*: `stocks` is a transaction ledger; available stock must be calculated as `SUM(ISNULL(in_qty, 0)) - SUM(ISNULL(out_qty, 0))` grouped by item and warehouse.
5. **Sensitive Tables in `permissions.json`**:
   - *permissions.json* only listed `user_device_token` under `excludedSensitiveTables`.
   - *Live Reality*: The database contains `users_device_token` (plural), `USER` (uppercase), `users_branch`, `users_menu_access`, `revision_logs`, `document_edit_log`, `purchase_orders_log`, `batch_transfer_log`, `StockAlertLog`, and `settings`, all of which contain credentials, tokens, or audit logs and have now been added to `hidden_tables`.

---

## 7. Open Questions for Review

1. **Disambiguation Default Behavior**: When a user inputs an ambiguous word without qualifiers (e.g. *"list 10 orders"*), should the query builder automatically default to the primary workflow (`sales_orders`), or present interactive chips asking: *"Did you mean Sales Orders or Purchase Orders?"*
2. **Line Item Queries**: When a user queries a document's items (e.g. *"show items of SO-2026-001"*), should the generic builder present a single consolidated view (parent header details joined with line rows in the table), or only the line item records?
3. **Paging Caps**: What should be the hard maximum limit for generic list queries? Currently, standard default is 10 rows with an upper cap of 50 rows per page.
4. **Partner Type Count Semantics**: When a user asks *"how many business partners"*, should it return the total count of both customers and suppliers (8,547), whereas *"how many customers"* strictly filters to `partner_type = 'Customer'` (8,483)?
