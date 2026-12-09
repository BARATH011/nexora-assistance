---------------------------------------PURCHASE INDENT INDEXES------------------------------------------------

CREATE UNIQUE INDEX IX_purchase_indents_indent_no ON [purchase_indents] (indent_no);


CREATE INDEX IX_purchase_indents_location_id ON [purchase_indents] (location_id);
CREATE INDEX IX_purchase_indents_branch_id ON [purchase_indents] (branch_id);
CREATE INDEX IX_purchase_indents_supplier_id ON [purchase_indents] (supplier_id);

CREATE INDEX IX_purchase_indents_department_id ON [purchase_indents] (department_id);
CREATE INDEX IX_purchase_indents_bp_project_id ON [purchase_indents] (bp_project_id);
CREATE INDEX IX_purchase_indents_sales_order_id ON [purchase_indents] (sales_order_id);
CREATE INDEX IX_purchase_indents_payment_term_id ON [purchase_indents] (payment_term_id);


CREATE INDEX IX_purchase_indents_document_date ON [purchase_indents] (document_date);


---------------------------------------PURCHASE INDENT ITEMS INDEXES------------------------------------------------

CREATE INDEX IX_purchase_indents_items_indent_id ON purchase_indents_items (indent_id);
CREATE INDEX IX_purchase_indents_items_item_id ON purchase_indents_items (item_id);;
CREATE INDEX IX_purchase_indents_items_cost_center_id ON purchase_indents_items (cost_center_id);
CREATE INDEX IX_purchase_indents_items_warehouse_id ON purchase_indents_items (warehouse_id);
CREATE INDEX IX_purchase_indents_items_uom_code ON purchase_indents_items (uom_code);
CREATE INDEX IX_purchase_indents_items_base_id ON purchase_indents_items (base_id);
CREATE INDEX IX_purchase_indents_items_base_line_id ON purchase_indents_items (base_line_id);

CREATE INDEX IX_purchase_indents_items_commitment_date ON purchase_indents_items (commitment_date);
CREATE INDEX IX_purchase_indents_items_purchase_order ON purchase_indents_items (purchase_order);


--------------------------------------PURCHASE ENQUIRY INDEXES----------------------------------------

CREATE UNIQUE INDEX IX_purchase_enquiry_enquiry_no_location 
ON purchase_enquiry (location_id, enquiry_no);

CREATE INDEX IX_purchase_enquiry_location_id ON purchase_enquiry (location_id);
CREATE INDEX IX_purchase_enquiry_branch_id ON purchase_enquiry (branch_id);
CREATE INDEX IX_purchase_enquiry_created_by ON purchase_enquiry (created_by);
CREATE INDEX IX_purchase_enquiry_updated_by ON purchase_enquiry (updated_by);
CREATE INDEX IX_purchase_enquiry_prefered_by ON purchase_enquiry (prefered_by);
CREATE INDEX IX_purchase_enquiry_payment_term_id ON purchase_enquiry (payment_term_id);
CREATE INDEX IX_purchase_enquiry_bp_project_id ON purchase_enquiry (bp_project_id);

CREATE INDEX IX_purchase_enquiry_enquiry_date ON purchase_enquiry (enquiry_date);
CREATE INDEX IX_purchase_enquiry_document_date ON purchase_enquiry (document_date);

------------------------------------PURCHASE ENQUIRY ITEMS INDEXES----------------------------------------------------------


CREATE INDEX IX_purchase_enquiry_items_enquiry_id ON purchase_enquiry_items (enquiry_id);
CREATE INDEX IX_purchase_enquiry_items_item_id ON purchase_enquiry_items (item_id);
CREATE INDEX IX_purchase_enquiry_items_created_by ON purchase_enquiry_items (created_by);
CREATE INDEX IX_purchase_enquiry_items_updated_by ON purchase_enquiry_items (updated_by);
CREATE INDEX IX_purchase_enquiry_items_warehouse_id ON purchase_enquiry_items (warehouse_id);
CREATE INDEX IX_purchase_enquiry_items_cost_center_id ON purchase_enquiry_items (cost_center_id);
CREATE INDEX IX_purchase_enquiry_items_uom_code ON purchase_enquiry_items (uom_code);
CREATE INDEX IX_purchase_enquiry_items_base_id ON purchase_enquiry_items (base_id);
CREATE INDEX IX_purchase_enquiry_items_base_line_id ON purchase_enquiry_items (base_line_id);
CREATE INDEX IX_purchase_enquiry_items_cost_head_1 ON purchase_enquiry_items (cost_head_1);
CREATE INDEX IX_purchase_enquiry_items_cost_head_2 ON purchase_enquiry_items (cost_head_2);
CREATE INDEX IX_purchase_enquiry_items_cost_head_3 ON purchase_enquiry_items (cost_head_3);
CREATE INDEX IX_purchase_enquiry_items_cost_head_4 ON purchase_enquiry_items (cost_head_4);
CREATE INDEX IX_purchase_enquiry_items_cost_head_5 ON purchase_enquiry_items (cost_head_5);


------------------------------------PURCHASE ENQUIRY SUPPLIER INDEXES----------------------------------------------------------

CREATE INDEX IX_purchase_enquiry_suppliers_enquiry_supplier 
ON purchase_enquiry_suppliers (enquiry_id, supplier_id);


------------------------------------PURCHASE QUOTATION INDEXES----------------------------------------------------------
CREATE UNIQUE INDEX IX_purchase_quotation_quotation_no ON purchase_quotation (quotation_no);

CREATE INDEX IX_purchase_quotation_vendor_id ON purchase_quotation (vendor_id);
CREATE INDEX IX_purchase_quotation_location_id ON purchase_quotation (location_id);
CREATE INDEX IX_purchase_quotation_branch_id ON purchase_quotation (branch_id);

CREATE INDEX IX_purchase_quotation_quotation_date ON purchase_quotation (quotation_date);
CREATE INDEX IX_purchase_quotation_valid_until ON purchase_quotation (valid_until);

CREATE INDEX IX_purchase_quotation_status ON purchase_quotation (status);
CREATE INDEX IX_purchase_quotation_is_active ON purchase_quotation (is_active);

CREATE INDEX IX_purchase_quotation_vendor_status_date ON purchase_quotation (vendor_id, status, quotation_date);
CREATE INDEX IX_purchase_quotation_status_date_active ON purchase_quotation (status, quotation_date, is_active);

-------------------------------------------PURCASE QUOTATION ITEMS INDEXES--------------------------------------

CREATE INDEX IX_purchase_quotation_items_quotation_id ON purchase_quotation_items (quotation_id);
CREATE INDEX IX_purchase_quotation_items_item_id ON purchase_quotation_items (item_id);

CREATE INDEX IX_purchase_quotation_items_status ON purchase_quotation_items (status);
CREATE INDEX IX_purchase_quotation_items_is_deleted ON purchase_quotation_items (is_deleted);

CREATE INDEX IX_purchase_quotation_items_quotation_status ON purchase_quotation_items (quotation_id, status, is_deleted);
CREATE INDEX IX_purchase_quotation_items_remaining_status ON purchase_quotation_items (remaining_qty, status, is_deleted);

-------------------------------------------PURCASE ORDER INDEXES-------------------------------------------


CREATE INDEX IX_purchase_orders_vendor_id ON purchase_orders (vendor_id);
CREATE INDEX IX_purchase_orders_location_id ON purchase_orders (location_id);
CREATE INDEX IX_purchase_orders_branch_id ON purchase_orders (branch_id);

CREATE INDEX IX_purchase_orders_order_date ON purchase_orders (order_date);
CREATE INDEX IX_purchase_orders_valid_until ON purchase_orders (valid_until);
CREATE INDEX IX_purchase_orders_posting_date ON purchase_orders (posting_date);

CREATE INDEX IX_purchase_orders_status ON purchase_orders (status);
CREATE INDEX IX_purchase_orders_is_active ON purchase_orders (is_active);

CREATE INDEX IX_purchase_orders_vendor_status_date ON purchase_orders (vendor_id, status, order_date);
CREATE INDEX IX_purchase_orders_status_date_active ON purchase_orders (status, order_date, is_active);

-------------------------------------------PURCASE ORDER ITEM INDEXES-------------------------------------------

CREATE INDEX IX_purchase_orders_items_order_id ON purchase_orders_items (order_id);
CREATE INDEX IX_purchase_orders_items_item_id ON purchase_orders_items (item_id);
CREATE INDEX IX_purchase_orders_items_quotation_id ON purchase_orders_items (quotation_id);

CREATE INDEX IX_purchase_orders_items_status ON purchase_orders_items (status);
CREATE INDEX IX_purchase_orders_items_is_deleted ON purchase_orders_items (is_deleted);

CREATE INDEX IX_purchase_orders_items_order_status ON purchase_orders_items (order_id, status, is_deleted);
CREATE INDEX IX_purchase_orders_items_remaining_status ON purchase_orders_items (remaining_qty, status, is_deleted);

-------------------------------------------PURCASE ORDER LOG INDEXES-------------------------------------------

CREATE INDEX IX_purchase_orders_log_parent_id ON purchase_orders_log (parent_id);

CREATE INDEX IX_purchase_orders_log_created_at ON purchase_orders_log (created_at);


CREATE INDEX IX_purchase_orders_log_parent_date ON purchase_orders_log (parent_id, created_at);

-------------------------------------------PURCASE GOODS RECEIPT PO INDEXES-------------------------------------------

CREATE INDEX IX_purchase_receipt_vendor_id ON purchase_receipt (vendor_id);
CREATE INDEX IX_purchase_receipt_location_id ON purchase_receipt (location_id);
CREATE INDEX IX_purchase_receipt_branch_id ON purchase_receipt (branch_id);
CREATE INDEX IX_purchase_receipt_journal_id ON purchase_receipt (journal_id);

CREATE INDEX IX_purchase_receipt_receipt_date ON purchase_receipt (receipt_date);
CREATE INDEX IX_purchase_receipt_posting_date ON purchase_receipt (posting_date);
CREATE INDEX IX_purchase_receipt_valid_until ON purchase_receipt (valid_until);

CREATE INDEX IX_purchase_receipt_status ON purchase_receipt (status);
CREATE INDEX IX_purchase_receipt_is_active ON purchase_receipt (is_active);


CREATE INDEX IX_purchase_receipt_vendor_status_date ON purchase_receipt (vendor_id, status, receipt_date);
CREATE INDEX IX_purchase_receipt_status_date_active ON purchase_receipt (status, receipt_date, is_active);


-------------------------------------------PURCASE GOODS RECEIPT ITEMS INDEXES-------------------------------------------

CREATE INDEX IX_purchase_receipt_items_receipt_id ON purchase_receipt_items (receipt_id);
CREATE INDEX IX_purchase_receipt_items_item_id ON purchase_receipt_items (item_id);
CREATE INDEX IX_purchase_receipt_items_order_id ON purchase_receipt_items (order_id);
CREATE INDEX IX_purchase_receipt_items_warehouse_id ON purchase_receipt_items (warehouse_id);

CREATE INDEX IX_purchase_receipt_items_status ON purchase_receipt_items (status);
CREATE INDEX IX_purchase_receipt_items_return_qty ON purchase_receipt_items (return_qty);

CREATE INDEX IX_purchase_receipt_items_receipt_status ON purchase_receipt_items (receipt_id, status);
CREATE INDEX IX_purchase_receipt_items_order_status ON purchase_receipt_items (order_id, status);
CREATE INDEX IX_purchase_receipt_items_warranty_expiry ON purchase_receipt_items (warranty_expiry_date, status);

-------------------------------------------PURCASE INVOICE INDEXES-------------------------------------------

CREATE INDEX IX_purchase_invoice_vendor_id ON purchase_invoice (vendor_id);
CREATE INDEX IX_purchase_invoice_location_id ON purchase_invoice (location_id);
CREATE INDEX IX_purchase_invoice_branch_id ON purchase_invoice (branch_id);
CREATE INDEX IX_purchase_invoice_journal_id ON purchase_invoice (journal_id);

CREATE INDEX IX_purchase_invoice_invoice_date ON purchase_invoice (invoice_date);
CREATE INDEX IX_purchase_invoice_posting_date ON purchase_invoice (posting_date);
CREATE INDEX IX_purchase_invoice_due_date ON purchase_invoice (due_date);

CREATE INDEX IX_purchase_invoice_status ON purchase_invoice (status);
CREATE INDEX IX_purchase_invoice_is_active ON purchase_invoice (is_active);

CREATE INDEX IX_purchase_invoice_balance_amount ON purchase_invoice (balance_amount);
CREATE INDEX IX_purchase_invoice_paid_amount ON purchase_invoice (paid_amount);

CREATE INDEX IX_purchase_invoice_vendor_status_date ON purchase_invoice (vendor_id, status, invoice_date);
CREATE INDEX IX_purchase_invoice_due_balance_status ON purchase_invoice (due_date, balance_amount, status);


-------------------------------------------PURCASE INVOICE ITEMS INDEXES-------------------------------------------


CREATE INDEX IX_purchase_invoice_items_invoice_id ON purchase_invoice_items (invoice_id);
CREATE INDEX IX_purchase_invoice_items_item_id ON purchase_invoice_items (item_id);
CREATE INDEX IX_purchase_invoice_items_order_id ON purchase_invoice_items (order_id);
CREATE INDEX IX_purchase_invoice_items_warehouse_id ON purchase_invoice_items (warehouse_id);

CREATE INDEX IX_purchase_invoice_items_status ON purchase_invoice_items (status);
CREATE INDEX IX_purchase_invoice_items_is_deleted ON purchase_invoice_items (is_deleted);

CREATE INDEX IX_purchase_invoice_items_invoice_status ON purchase_invoice_items (invoice_id, status, is_deleted);
CREATE INDEX IX_purchase_invoice_items_order_status ON purchase_invoice_items (order_id, status, is_deleted);
CREATE INDEX IX_purchase_invoice_items_cost_analysis ON purchase_invoice_items (item_id, status, is_deleted);

-------------------------------------------PURCASE INVOICE DOWNPAYMENT INDEXES-------------------------------------------

CREATE INDEX IX_purchase_invoice_downpayment_parent_id ON purchase_invoice_downpayment (parent_id);
CREATE INDEX IX_purchase_invoice_downpayment_vendor_id ON purchase_invoice_downpayment (vendor_id);
CREATE INDEX IX_purchase_invoice_downpayment_document_id ON purchase_invoice_downpayment (document_id);

CREATE INDEX IX_purchase_invoice_downpayment_status ON purchase_invoice_downpayment (status);
CREATE INDEX IX_purchase_invoice_downpayment_amount ON purchase_invoice_downpayment (amount);

CREATE INDEX IX_purchase_invoice_downpayment_parent_status ON purchase_invoice_downpayment (parent_id, status);
CREATE INDEX IX_purchase_invoice_downpayment_vendor_status ON purchase_invoice_downpayment (vendor_id, status);


-------------------------------------------PURCASE CREDIT MEMO INDEXES-------------------------------------------

CREATE UNIQUE INDEX IX_purchase_creditmemo_credit_no ON purchase_creditmemo (credit_no);

CREATE INDEX IX_purchase_creditmemo_vendor_id ON purchase_creditmemo (vendor_id);
CREATE INDEX IX_purchase_creditmemo_location_id ON purchase_creditmemo (location_id);
CREATE INDEX IX_purchase_creditmemo_branch_id ON purchase_creditmemo (branch_id);
CREATE INDEX IX_purchase_creditmemo_journal_id ON purchase_creditmemo (journal_id);

CREATE INDEX IX_purchase_creditmemo_credit_date ON purchase_creditmemo (credit_date);
CREATE INDEX IX_purchase_creditmemo_posting_date ON purchase_creditmemo (posting_date);

CREATE INDEX IX_purchase_creditmemo_status ON purchase_creditmemo (status);
CREATE INDEX IX_purchase_creditmemo_is_active ON purchase_creditmemo (is_active);

CREATE INDEX IX_purchase_creditmemo_balance_amount ON purchase_creditmemo (balance_amount);
CREATE INDEX IX_purchase_creditmemo_applied_amount ON purchase_creditmemo (applied_amount);

CREATE INDEX IX_purchase_creditmemo_vendor_status_date ON purchase_creditmemo (vendor_id, status, credit_date);
CREATE INDEX IX_purchase_creditmemo_balance_status ON purchase_creditmemo (balance_amount, status, is_active);



-------------------------------------------PURCASE CREDIT MEMO ITEMS INDEXES-------------------------------------------


CREATE INDEX IX_purchase_creditmemo_items_creditmemo_id ON purchase_creditmemo_items (creditmemo_id);
CREATE INDEX IX_purchase_creditmemo_items_item_id ON purchase_creditmemo_items (item_id);
CREATE INDEX IX_purchase_creditmemo_items_invoice_id ON purchase_creditmemo_items (invoice_id);
CREATE INDEX IX_purchase_creditmemo_items_warehouse_id ON purchase_creditmemo_items (warehouse_id);

CREATE INDEX IX_purchase_creditmemo_items_status ON purchase_creditmemo_items (status);
CREATE INDEX IX_purchase_creditmemo_items_is_deleted ON purchase_creditmemo_items (is_deleted);

CREATE INDEX IX_purchase_creditmemo_items_creditmemo_status ON purchase_creditmemo_items (creditmemo_id, status, is_deleted);
CREATE INDEX IX_purchase_creditmemo_items_invoice_status ON purchase_creditmemo_items (invoice_id, status, is_deleted);
CREATE INDEX IX_purchase_creditmemo_items_item_status ON purchase_creditmemo_items (item_id, status, is_deleted);


-------------------------------------------PURCASE ADVANCE PAYMENT INDEXES-------------------------------------------

CREATE UNIQUE INDEX IX_purchase_advancepay_invoice_no ON purchase_advancepay (invoice_no);

CREATE INDEX IX_purchase_advancepay_vendor_id ON purchase_advancepay (vendor_id);
CREATE INDEX IX_purchase_advancepay_location_id ON purchase_advancepay (location_id);
CREATE INDEX IX_purchase_advancepay_branch_id ON purchase_advancepay (branch_id);
CREATE INDEX IX_purchase_advancepay_journal_id ON purchase_advancepay (journal_id);

CREATE INDEX IX_purchase_advancepay_invoice_date ON purchase_advancepay (invoice_date);
CREATE INDEX IX_purchase_advancepay_posting_date ON purchase_advancepay (posting_date);
CREATE INDEX IX_purchase_advancepay_due_date ON purchase_advancepay (due_date);

CREATE INDEX IX_purchase_advancepay_status ON purchase_advancepay (status);
CREATE INDEX IX_purchase_advancepay_payment_status ON purchase_advancepay (payment_status);
CREATE INDEX IX_purchase_advancepay_is_active ON purchase_advancepay (is_active);

CREATE INDEX IX_purchase_advancepay_balance_amount ON purchase_advancepay (balance_amount);
CREATE INDEX IX_purchase_advancepay_remaining_amount ON purchase_advancepay (remaining_amount);
CREATE INDEX IX_purchase_advancepay_applied_amount ON purchase_advancepay (applied_amount);

CREATE INDEX IX_purchase_advancepay_vendor_status_date ON purchase_advancepay (vendor_id, status, invoice_date);
CREATE INDEX IX_purchase_advancepay_payment_balance ON purchase_advancepay (payment_status, balance_amount, remaining_amount);


-------------------------------------------PURCASE ADVANCE PAYMENT ITEMS INDEXES-------------------------------------------

CREATE INDEX IX_purchase_advancepay_items_invoice_id ON purchase_advancepay_items (invoice_id);
CREATE INDEX IX_purchase_advancepay_items_item_id ON purchase_advancepay_items (item_id);
CREATE INDEX IX_purchase_advancepay_items_order_id ON purchase_advancepay_items (order_id);

CREATE INDEX IX_purchase_advancepay_items_status ON purchase_advancepay_items (status);
CREATE INDEX IX_purchase_advancepay_items_is_deleted ON purchase_advancepay_items (is_deleted);

CREATE INDEX IX_purchase_advancepay_items_invoice_status ON purchase_advancepay_items (invoice_id, status, is_deleted);
CREATE INDEX IX_purchase_advancepay_items_order_status ON purchase_advancepay_items (order_id, status, is_deleted);


-------------------------------------------SALES ENQUIRY INDEXES-------------------------------------------
