24/10/2025



INSERT INTO menu_settings (
  
    name,
    current_name,
    type,
    url,
    icon,
    parent_id,
    sort_order,
    created_at,
    updated_by,
    updated_at,
    category_id,
    is_approval,
    is_serial_no
)
VALUES (
  
    'Inco Terms', 
    'Inco Terms',
    'item',
    'masters/inco-terms', 
    'feather icon-list', 
    3, 
    33, 
    GETDATE(),
    NULL,
    NULL,
    NULL,
    0,
    NULL
);

INSERT INTO menu_settings (
  
    name,
    current_name,
    type,
    url,
    icon,
    parent_id,
    sort_order,
    created_at,
    updated_by,
    updated_at,
    category_id,
    is_approval,
    is_serial_no
)
VALUES (
  
    'Purchase Reason', 
    'Purchase Reason',
    'item',
    'masters/purchase_reason', 
    'feather icon-list', 
    3, 
    34, 
    GETDATE(),
    NULL,
    NULL,
    NULL,
    0,
    NULL
);



-- Add delivery_date column (nullable) to all purchase-related tables

ALTER TABLE purchase_enquiry
ADD delivery_date DATE NULL;

ALTER TABLE purchase_quotation
ADD delivery_date DATE NULL;

ALTER TABLE purchase_comparequote
ADD delivery_date DATE NULL;

ALTER TABLE purchase_orders
ADD delivery_date DATE NULL;

ALTER TABLE purchase_receipt
ADD delivery_date DATE NULL;

ALTER TABLE purchase_invoice
ADD delivery_date DATE NULL;

ALTER TABLE purchase_return
ADD delivery_date DATE NULL;

ALTER TABLE purchase_creditmemo
ADD delivery_date DATE NULL;



USE [mazain_db]
GO

/****** Object:  Table [dbo].[inco_terms]    Script Date: 10/24/2025 2:27:44 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[inco_terms](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[inco_terms] [nvarchar](max) NULL,
	[created_by] [int] NULL,
	[created_at] [date] NULL,
	[updated_by] [int] NULL,
	[updated_at] [date] NULL
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO


SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[purchase_reason](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[reason] [nvarchar](max) NULL,
	[created_by] [int] NULL,
	[created_at] [date] NULL,
	[updated_by] [int] NULL,
	[updated_at] [date] NULL
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO


ALTER TABLE purchase_quotation_items
ADD make NVARCHAR(MAX) NULL;

ALTER TABLE purchase_quotation_items
ADD brand NVARCHAR(MAX) NULL;

ALTER TABLE purchase_quotation_items
ADD warranty NVARCHAR(MAX) NULL;

ALTER TABLE purchase_quotation_items
ADD inco_terms int NULL;


ALTER TABLE purchase_comparequote_items
ADD make NVARCHAR(MAX) NULL;

ALTER TABLE purchase_comparequote_items
ADD brand NVARCHAR(MAX) NULL;

ALTER TABLE purchase_comparequote_items
ADD warranty NVARCHAR(MAX) NULL;

ALTER TABLE purchase_comparequote_items
ADD inco_terms int NULL;

ALTER TABLE purchase_receipt
ADD bill_no NVARCHAR NULL;

ALTER TABLE purchase_receipt
ADD bill_date date NULL;


ALTER TABLE purchase_invoice
ADD bill_no NVARCHAR NULL;

ALTER TABLE purchase_invoice
ADD bill_date date NULL;

ALTER TABLE purchase_invoice
ADD po_no int NULL;

ALTER TABLE purchase_return
ADD bill_no NVARCHAR NULL;

ALTER TABLE purchase_return
ADD bill_date date NULL;


ALTER TABLE purchase_creditmemo
ADD bill_no NVARCHAR NULL;

ALTER TABLE purchase_creditmemo
ADD bill_date date NULL;



29/10/2025

ALTER TABLE payment_check
ALTER COLUMN [bank_gl_account_id] nvarchar(50);