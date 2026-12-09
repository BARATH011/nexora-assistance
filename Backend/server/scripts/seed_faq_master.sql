-- Seed data for faq_master (MSSQL)
-- Safe to re-run: each insert is skipped if a row with the same question already exists.

SET NOCOUNT ON;

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'How do I navigate between different modules in the system?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'General', N'How do I navigate between different modules in the system?', N'Use the left-side main menu to select a module (e.g., Sales, Finance, Purchase). Each module opens as a tab, so you can work across multiple modules at once without losing your place.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'Why can''t I see certain menus or options on my screen?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'General', N'Why can''t I see certain menus or options on my screen?', N'Menu and feature visibility is controlled by your user access rights, set by your administrator under User Access Management. If you need access to a specific module or action (List/Add/Edit/Delete), contact your system administrator.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'Who can add, edit, or delete records in a module?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'User Access', N'Who can add, edit, or delete records in a module?', N'Access is role-based. Each user is assigned List, Add, Edit, and Delete permissions per menu by the administrator. If a button (e.g., "Add New") is not visible, it means that permission has not been granted to your login.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'How do I request additional access or a new role?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'User Access', N'How do I request additional access or a new role?', N'Raise a request with your reporting manager or system administrator, who can update your permissions from the Submenu User Access screen.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'How do I convert a Sales Enquiry into a Quotation?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Sales Enquiry', N'How do I convert a Sales Enquiry into a Quotation?', N'Open the relevant enquiry record, click "Convert to Quotation," and the enquiry details will auto-populate the quotation form. Review the pricing and terms, then save to generate the quotation number.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'Can I revise a quotation after it has been sent to the customer?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Sale Quotation', N'Can I revise a quotation after it has been sent to the customer?', N'Yes. Open the quotation, click "Revise," and the system will create a new version while retaining the original for audit history. The latest revision is what gets sent for approval or dispatch.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'Why does the system show a confirmation alert before submitting a quotation?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Sale Quotation', N'Why does the system show a confirmation alert before submitting a quotation?', N'A confirmation prompt is shown before critical actions like submit, approve, or delete to prevent accidental changes to quotation data.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'How does the approval workflow work for documents like quotations or purchase orders?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Approvals', N'How does the approval workflow work for documents like quotations or purchase orders?', N'Documents move through a configured approval hierarchy. Once submitted, the next approver in line receives the record in their Approval queue; they can approve, reject, or send it back with remarks.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'What happens if an approver rejects a document?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Approvals', N'What happens if an approver rejects a document?', N'The document status changes to "Rejected" and returns to the originator with the approver''s remarks, so it can be corrected and resubmitted.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'How do I check the status of a payment entry?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Finance', N'How do I check the status of a payment entry?', N'Go to Finance > Payment / Receipt, and search by voucher number, party name, or date range. The status column shows whether it is Draft, Posted, or Reconciled.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'How is bank reconciliation done in the system?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Banking', N'How is bank reconciliation done in the system?', N'Import or fetch the bank statement under Banking > Reconciliation, then match transactions against your book entries. Unmatched entries can be manually linked or flagged for review.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'Who is responsible for maintaining master data (items, customers, vendors)?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Masters', N'Who is responsible for maintaining master data (items, customers, vendors)?', N'Master data is typically maintained by the admin or a designated data owner to avoid duplication. Always search existing records before creating a new master entry.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'What can the Nexora AI chatbot help me with?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Nexora AI Chatbot', N'What can the Nexora AI chatbot help me with?', N'The chatbot can answer questions about navigating the system, guide you to the right module/screen, and assist with common queries using natural language, reducing the need to raise a support ticket for routine questions.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'Is my chat data with the AI assistant secure?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Nexora AI Chatbot', N'Is my chat data with the AI assistant secure?', N'Yes. Chat interactions are scoped to your logged-in session and access rights; the assistant only surfaces information you are already authorized to view.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'How do I export a report to Excel or PDF?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Reports', N'How do I export a report to Excel or PDF?', N'Open the report, apply your filters, and use the Export icon at the top-right of the grid to download the data in Excel or PDF format.');

IF NOT EXISTS (SELECT 1 FROM faq_master WHERE question = N'Who do I contact if I face a technical issue in the system?' AND is_active = 1)
INSERT INTO faq_master (category, question, answer)
VALUES (N'Support', N'Who do I contact if I face a technical issue in the system?', N'Log the issue with your system administrator or IT support team, including the module name, screen, and a screenshot of the error, so it can be resolved quickly.');
