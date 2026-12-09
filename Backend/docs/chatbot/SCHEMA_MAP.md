# Nexora ERP Database Schema Map & Chatbot Discovery (Phase 0)

This document provides a comprehensive discovery and schema mapping for the **Nexora Chatbot**, connecting natural language business questions to the underlying SQL Server database (`efs_live_db`), backend controllers, and Angular frontend screens.

---

## 1. Database Overview & Discovery Statistics

- **Database Server**: `localhost\SQLEXPRESS` (MSSQL)
- **Database Name**: `efs_live_db`
- **Total Tables**: 438
- **Total Views**: 21
- **Total Stored Procedures**: 50

### Top 25 Core Tables by Row Count
| Table Name | Approximate Rows | Business Function |
| :--- | :--- | :--- |
| `messages` | 67,521 | System messages & notifications |
| `businesspartners_address` | 20,558 | Customer and vendor addresses |
| `journal_entry_accounting` | 15,855 | General ledger debit/credit lines |
| `sales_quotation_items` | 15,445 | Line items for sales quotations |
| `item_level_accounting` | 13,101 | Item GL account mapping |
| `users_menu_access` | 11,835 | Role and user permissions |
| `item_warehouse` | 11,640 | Item stock & warehouse assignment |
| `price_list_items` | 10,247 | Item price lists |
| `businesspartners` | 8,547 | Customer & Vendor master records |
| `sales_enquiry_items` | 8,506 | Line items for sales enquiries |
| `stocks` | 8,400 | Inventory movements (in/out/balance) |
| `sales_orders_items` | 7,601 | Line items for sales orders |
| `sales_enquiry` | 6,984 | Sales enquiries header |
| `journal_entry` | 6,129 | Financial vouchers header |
| `document_edit_log` | 5,729 | Document revision tracking |
| `bp_contact_person` | 4,854 | Contacts per business partner |
| `batches_sales` | 4,786 | Batch tracking for sales |
| `sales_invoice_items` | 4,728 | Line items for sales invoices |
| `sales_delivery_items` | 4,708 | Line items for delivery notes |
| `payment_means` | 3,970 | Payment methods (Cash/Cheque/Transfer) |
| `batches_setup` | 3,554 | Batch setup master |
| `revision_logs` | 2,803 | Audit logs |
| `outgoing_payments` | 2,668 | Vendor payments / disbursements |
| `outgoing_payments_items` | 2,590 | Outgoing payment document lines |
| `sales_orders` | ~2,500 | Sales orders header |

---

## 2. Core Entities and Schema Map

### 2.1 Customers & Vendors (Business Partners)
- **Primary Table**: `businesspartners` (alias `bp`)
- **Key Columns**:
  - `id` (PK, int)
  - `code` (nvarchar) — Customer (`C...`) or Vendor (`V...`) code
  - `name` (nvarchar) — Company or individual name
  - `partner_type` (nvarchar) — `'Customer'` or `'Vendor'`
  - `accounts_receivable_id` (int) — GL account reference for receivables
  - `credit_limit` (float) — Sanctioned credit limit
  - `sales_emp_id` (int) — Assigned sales employee
  - `branch_showroom_id` (int) — Assigned branch
  - `payment_terms_id` (int) — Credit terms (days)
  - `telephone`, `mobile`, `email`
  - `is_active` (int/tinyint)
- **Related Tables**:
  - `bp_group` (`id`, `name`) — BP categorization
  - `bp_contact_person` (`id`, `business_partner_id`, `name`, `mobile`, `email`)
  - `payment_terms` (`id`, `name`, `number_of_days`)

### 2.2 Employees & Sales Team
- **Primary Table**: `employee` (alias `e`)
- **Key Columns**:
  - `id` (PK, int)
  - `emp_no` (nvarchar) — Employee identifier
  - `first_name`, `last_name` (nvarchar)
  - `email`, `mobile`, `phone`
  - `department_id` (int) — References `department.id`
  - `position_id` (int) — References `positions.id`
  - `branch_id` (int) — References `branch_details.id`
  - `is_active` (tinyint)

### 2.3 Users, Authentication & Permissions
- **Primary Tables**: `users`, `users_menu_access`
- **Key Columns**:
  - `users.id` (PK, int)
  - `users.name`, `users.email`, `users.username`
  - `users.employee_id` (int) — Links user to `employee.id`
  - `users.is_super_user` (bit/tinyint) — Superadmin override flag
  - `users_menu_access.user_id` (int)
  - `users_menu_access.menu_name` (nvarchar) — Menu key (e.g. `'Accounts'`, `'Sales'`, `'Purchase'`)
  - `users_menu_access.is_active` (int/tinyint)

### 2.4 Items & Inventory Master
- **Primary Table**: `items` (alias `i`)
- **Key Columns**:
  - `id` (PK, int)
  - `item_code` (nvarchar) — Item SKU / code
  - `name` (nvarchar) — Description / name
  - `item_group_id` (int) — References `item_groups.id`
  - `unit_price` (float/decimal)
  - `is_active` (tinyint)
- **Related Tables**:
  - `item_groups` (`id`, `name`)
  - `warehouses` (`id`, `warehouse_code`, `warehouse_name`, `branch_id`)
  - `item_warehouse` (`id`, `item_id`, `warehouse_id`, `is_locked`, `is_default`)

### 2.5 Sales Workflow Documents
All documents share a common header-line structure:
| Document | Header Table | Line Items Table | Doc No Column | Date Column | Total Amount | Status Column |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Enquiry** | `sales_enquiry` | `sales_enquiry_items` | `enquiry_no` | `enquiry_date` | `total` | `status` |
| **Quotation** | `sales_quotation` | `sales_quotation_items` | `quotation_no` | `quotation_date` | `total` | `status` |
| **Order** | `sales_orders` | `sales_orders_items` | `order_no` | `order_date` | `total` | `status` (`'Open'`,`'Closed'`) |
| **Delivery** | `sales_delivery` | `sales_delivery_items` | `delivery_no` | `delivery_date` | `total` | `status` |
| **Invoice** | `sales_invoice` | `sales_invoice_items` | `invoice_no` | `invoice_date` | `total`, `balance_amount` | `status` |
| **Credit Memo** | `sales_credit` | `sales_credit_items` | `credit_no` | `credit_date` | `total` | `status` |

### 2.6 Purchase Workflow Documents
| Document | Header Table | Line Items Table | Doc No Column | Date Column | Total Amount | Status Column |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Purchase Order** | `purchase_orders` | `purchase_order_items` | `order_no` | `order_date` | `total` | `status` (`'Open'`,`'Closed'`) |
| **Purchase Receipt (GRN)**| `purchase_receipt` | `purchase_receipt_items`| `receipt_no` | `receipt_date` | `total` | `status` |
| **Purchase Invoice (Bill)**| `purchase_invoice` | `purchase_invoice_items`| `invoice_no` | `invoice_date` | `total` | `status` |
| **Purchase Credit Memo** | `purchase_creditmemo` | `purchase_creditmemo_items`| `credit_no` | `credit_date` | `total` | `status` |

### 2.7 Payments & Banking
- **Incoming Payments (Customer Receipts)**:
  - Table: `incoming_payments` (alias `ip`)
  - Columns: `id`, `vendor_id` (stores customer `businesspartners.id`), `incoming_no`, `document_date`, `posting_date`, `payment_amount`, `total_amount`, `open_balance`
- **Outgoing Payments (Vendor Disbursements)**:
  - Table: `outgoing_payments` (alias `op`)
  - Columns: `id`, `vendor_id`, `outgoing_no`, `document_date`, `posting_date`, `payment_amount`, `total_amount`, `open_balance`

### 2.8 General Ledger & Accounting
- **Journal Entries Header**: `journal_entry` (`id`, `trans_no`, `trans_type`, `trans_date`, `posting_date`, `narration`, `total_debit`, `total_credit`)
- **Accounting Lines**: `journal_entry_accounting` (`id`, `journal_entry_id`, `gl_account_id`, `control_account_id`, `debit`, `credit`, `posting_date`, `trans_date`)
- **Chart of Accounts**: `chart_accounts` (`id`, `account_no`, `account_name`, `parent_id`, `level`, `is_active`)

### 2.9 Inventory Ledger & Stock Available
- **Inventory Movement Table**: `stocks`
- **Columns**: `id`, `bp_id`, `item_id`, `warehouse_id`, `document_no`, `document_type`, `posting_date`, `in_qty`, `out_qty`, `stock_price`, `stock_total`, `stock_available`
- **Available Quantity Calculation**:
  `SUM(ISNULL(in_qty, 0)) - SUM(ISNULL(out_qty, 0))` grouped by `item_id`, `warehouse_id`.

### 2.10 Sales Targets
- **Target Setup Table**: `employee_targets` (alias `et`)
- **Columns**:
  - `id` (int)
  - `financial_year` (nvarchar, e.g. `'2026-2027'`)
  - `employee_id` (int) — References `employee.id`
  - `annual_target` (float)
  - `monthly_target` (float)
  - Month targets: `apr_target`, `may_target`, `jun_target`, `jul_target`, `aug_target`, `sep_target`, `oct_target`, `nov_target`, `dec_target`, `jan_target`, `feb_target`, `mar_target`
  - `is_active` (tinyint)

---

## 3. Join Paths & Key Relationships

```
[employee] (e)
  │
  ├─(bp.sales_emp_id = e.id)──> [businesspartners] (bp)
  │                                │
  │                                ├─(jea.gl_account_id = bp.id)───────> [journal_entry_accounting] (jea)
  │                                ├─(so.customer_id = bp.id)─────────> [sales_orders] (so)
  │                                ├─(si.customer_id = bp.id)─────────> [sales_invoice] (si)
  │                                ├─(se.customer_id = bp.id)─────────> [sales_enquiry] (se)
  │                                ├─(po.vendor_id = bp.id)───────────> [purchase_orders] (po)
  │                                └─(ip.vendor_id = bp.id)───────────> [incoming_payments] (ip)
  │
  ├─(u.employee_id = e.id)────> [users] (u)
  │                                └─(uma.user_id = u.id)─────────────> [users_menu_access] (uma)
  │
  └─(et.employee_id = e.id)───> [employee_targets] (et)

[items] (i)
  │
  ├─(s.item_id = i.id)────────> [stocks] (s)
  │                                └─(s.warehouse_id = w.id)──────────> [warehouses] (w)
  ├─(soi.item_id = i.id)──────> [sales_orders_items] (soi)
  └─(sii.item_id = i.id)──────> [sales_invoice_items] (sii)
```

---

## 4. Key Metrics & Existing Computation Mapping

| Metric | Business Screen | Controller / Model Method | Underlying SP or Query |
| :--- | :--- | :--- | :--- |
| **Account Balance (Customer)** | Business Partner Master | `journal_entry_accounting` calculation | `SUM(ISNULL(debit, 0) - ISNULL(credit, 0))` on `gl_account_id = bp.id` |
| **Account Balance (Vendor)** | Vendor Master | `journal_entry_accounting` calculation | `SUM(ISNULL(credit, 0) - ISNULL(debit, 0))` on `gl_account_id = bp.id` |
| **Customer Receivable Aging** | Receivable Aging Report | `SalesInvoice.getCustomerReceviableAging` | `EXEC sp_GetCustomerReceivableAging @customerId, @fromDate, @toDate` |
| **General Ledger** | General Ledger Report | `JournalEntry.getGeneralLedgerReport` | `EXEC sp_GetGeneralLedgerReport @filter...` |
| **Trial Balance** | Trial Balance Screen | `JournalEntry.getTrialBalance` | CTE from `chart_accounts` + `vw_journal_entry` |
| **Balance Sheet** | Balance Sheet Screen | `JournalEntry.getBalanceSheet` | CTE from `chart_accounts` + `vw_journal_entry` |
| **Gross Profit (GP)** | GP Report Screen | `JournalEntry.getGrossProfitReport` | `EXEC sp_GetGrossProfitReport` |
| **Top Debtors / Outstanding** | Dashboard Outstanding | `DashboardData.getCustomerOutstanding` | Grouped balance query on `journal_entry_accounting` |
| **Stock Movement** | Stock Movement Report | `Stocks.getStockMovementReports` | Filtered ledger on `stocks` + `items` + `warehouses` |
| **Employee Target vs Actual** | Target Achievement | `Target.getTargetReport` | `employee_targets` joined with invoiced sales |

---

## 5. Sensitive Tables and Columns to Exclude

The following tables and columns must **never** be accessed or exposed via the chatbot:
1. **Passwords & Hashes**:
   - `users.password`, `users.reset_password_token`, `users.salt`
2. **Tokens & Sessions**:
   - `user_device_token.token`, JWT payloads, refresh tokens
3. **Database & Configuration Internals**:
   - `settings.smtp_password`, `settings.db_password`, payment gateway secret keys
4. **Internal Audit Internals**:
   - Raw stack traces, SQL error logs, internal system flags

---

## 6. Questions for Confirmation / Missing Clarifications

1. **Trial Balance / Balance Sheet Scope**: In `JournalEntry.js`, `getTrialBalance` and `getBalanceSheet` accept `@levelId` (e.g. Level 2 summary vs. Level 4 detailed G/L). What level of summarization should the chatbot default to when a user asks for Trial Balance or Balance Sheet?
2. **Gross Profit Margin Calculations**: Does `sp_GetGrossProfitReport` require specific branch filters or can it run across all branches when not specified?
3. **Multi-Currency**: Several document tables contain `currency_id` and `exchange_rate`. Should the chatbot report all figures in base currency (INR ₹), or convert when documents are in foreign currency?
4. **Archived / Inactive Records**: Should the chatbot exclude records where `is_active = 0` or `is_deleted = 1` for all entity queries by default?
