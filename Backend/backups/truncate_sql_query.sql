  


truncate table approval_inbox;
truncate table approval_inbox_stage;
truncate table approval_inbox_authorizer;


truncate table purchase_comparequote;

truncate table purchase_comparequote_items;

truncate table purchase_comparequotation_items;


truncate table sales_creditmemo;
truncate table sales_creditmemo_items;
truncate table sales_delivery;
truncate table sales_delivery_items;
truncate table sales_enquiry;
truncate table sales_enquiry_items;
truncate table sales_invoice;
truncate table sales_invoice_items;
truncate table sales_orders;
truncate table sales_orders_attachments;
truncate table sales_orders_items;
truncate table sales_quotation;
truncate table sales_quotation_items;
truncate table sales_returnrequest;
truncate table sales_returnrequest_items;

truncate table purchase_comparequote;
truncate table purchase_comparequote_items;
truncate table purchase_creditmemo;
truncate table purchase_creditmemo_items;
truncate table purchase_enquiry;
truncate table purchase_enquiry_items;
truncate table purchase_enquiry_suppliers;
truncate table purchase_indents;
truncate table purchase_indents_items;
truncate table purchase_invoice;
truncate table purchase_invoice_items;
truncate table purchase_orders;
truncate table purchase_orders_attachments;
truncate table purchase_orders_items;
truncate table purchase_orders_log;
truncate table purchase_quotation;
truncate table purchase_quotation_items;
truncate table purchase_receipt;
truncate table purchase_receipt_items;
truncate table purchase_requests;
truncate table purchase_requests_items;
truncate table purchase_return;
truncate table purchase_return_items;


truncate table journal_entry;
truncate table journal_entry_accounting;


truncate table material_issue;
truncate table material_issue_items;
truncate table material_receipt;
truncate table material_receipt_items;
truncate table material_transfer;
truncate table material_transfer_items;
truncate table material_transfer_request;
truncate table material_transfer_request_items;

truncate table job_costing;
truncate table job_costing_direct;
truncate table job_costing_indirect;
truncate table job_estimates;
truncate table job_estimates_direct;
truncate table job_estimates_indirect;
truncate table job_transmittal;
truncate table job_transmittal_items;
truncate table jobcard;
truncate table jobcard_activity;
truncate table jobcard_items;
truncate table jobcard_manhours;

truncate table revision_logs;
truncate table stocks;


 

truncate table purchase_advancepay;
truncate table purchase_advancepay_items;

truncate table sales_adv_pay;
truncate table sales_adv_payment_items;

truncate table inventory_counting_items;
--truncate table inventory_counting;
  DELETE FROM inventory_counting;


  truncate table bp_project;

  
  truncate table approval_inbox_stage;
   truncate table approval_stage_setup;
   truncate table approval_template;
   truncate table approval_template_document;
   truncate table approval_template_originator;
  truncate table approval_template_stage;

  

  delete from incoming_payments;
  truncate table incoming_payments_items;

  truncate table outgoing_payments_items;
  delete from outgoing_payments;


  truncate table messages;


   truncate table items;
 truncate table item_groups;
 truncate table item_warehouse;
 truncate table item_level_accounting;
 truncate table item_lvl_acc1;
 truncate table item_groups_accounting;
 truncate table item_groups_accounting;
 truncate table warehouses;
 truncate table warehouses_accounting;



    truncate table businesspartners_address;
 truncate table bp_contact_person;
 truncate table businesspartners;
  truncate table chart_accounts;
  
   delete from chart_accounts;
   