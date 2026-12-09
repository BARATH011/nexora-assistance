
27/06/2025


 ALTER table sales_creditmemo
ALTER COLUMN customer_ref_no nvarchar(250) null;

ALTER table sales_delivery
ALTER COLUMN customer_ref_no nvarchar(250) null;

ALTER table sales_enquiry
ALTER COLUMN customer_ref_no nvarchar(250) null;

ALTER table sales_invoice
ALTER COLUMN customer_ref_no nvarchar(250) null;

ALTER table sales_orders
ALTER COLUMN customer_ref_no nvarchar(250) null;

ALTER table sales_quotation
ALTER COLUMN customer_ref_no nvarchar(250) null;

ALTER table sales_returnrequest
ALTER COLUMN customer_ref_no nvarchar(250) null;


 
 ALTER table sales_creditmemo
ALTER COLUMN posting_date date null;

ALTER table sales_delivery
ALTER COLUMN posting_date date null;

ALTER table sales_enquiry
ADD  posting_date date null;

ALTER table sales_invoice
ALTER COLUMN posting_date date null;

ALTER table sales_orders
Add  posting_date date null;

ALTER table sales_quotation
Add  posting_date date null;

ALTER table sales_returnrequest
ALTER COLUMN posting_date date null;



ALTER table purchase_comparequote
ADD posting_date date null;

ALTER table purchase_creditmemo
ADD posting_date date null;

ALTER table purchase_enquiry
ADD posting_date date null;


ALTER table purchase_indents
ADD posting_date date null;

ALTER table purchase_invoice
ADD posting_date date null;

ALTER table purchase_orders
ADD posting_date date null;

ALTER table purchase_quotation
ADD posting_date date null;

ALTER table purchase_receipt
ADD posting_date date null;

ALTER table purchase_requests
ADD posting_date date null;

ALTER table purchase_return
ADD posting_date date null;

28/06/2025


USE [haima_live_db]
GO

/****** Object:  Table [dbo].[purchase_advancepay]    Script Date: 6/26/2025 11:24:53 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[purchase_advancepay](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[vendor_id] [int] NOT NULL,
	[invoice_no] [int] NOT NULL,
	[status] [nvarchar](50) NULL,
	[invoice_date] [date] NULL,
	[posting_date] [date] NULL,
	[name] [nvarchar](max) NOT NULL,
	[contact_person_id] [int] NULL,
	[vendor_ref_no] [nvarchar](50) NULL,
	[payment_term_id] [int] NULL,
	[bp_project_id] [int] NULL,
	[sales_emp_id] [int] NULL,
	[owner_id] [int] NULL,
	[sub_total] [float] NULL,
	[discount_percent] [float] NULL,
	[discount] [float] NULL,
	[tax] [float] NULL,
	[total] [float] NULL,
	[remarks] [text] NULL,
	[is_active] [tinyint] NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[round_off] [float] NULL,
	[location_id] [int] NULL,
	[transaction_type] [nvarchar](50) NULL,
	[freight] [float] NULL,
	[applied_amount] [float] NULL,
	[paid_amount] [float] NULL,
	[balance_amount] [float] NULL,
	[due_date] [date] NULL,
	[currency_id] [int] NULL,
	[branch_id] [int] NULL,
	[gross_amount] [float] NULL,
	[freight_tax_amount] [float] NULL,
	[narration] [nvarchar](max) NULL,
	[journal_id] [int] NULL,
	[project_name] [nvarchar](max) NULL,
	[purchase_type] [nvarchar](50) NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[purchase_advancepay] ADD  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[purchase_advancepay] ADD  DEFAULT (getdate()) FOR [created_at]
GO


USE [metco_live_db]
GO

/****** Object:  Table [dbo].[purchase_advancepay_items]    Script Date: 6/26/2025 11:25:51 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[purchase_advancepay_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[invoice_id] [int] NULL,
	[item_id] [int] NULL,
	[item_no] [nvarchar](max) NULL,
	[quantity] [float] NULL,
	[unit_price] [float] NULL,
	[cog_distr_rule] [nvarchar](50) NULL,
	[discount] [float] NULL,
	[distr_rule] [nvarchar](50) NULL,
	[tax_code] [nvarchar](50) NULL,
	[total] [float] NULL,
	[uom_code] [nvarchar](50) NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[cost_center_id] [int] NULL,
	[remarks] [text] NULL,
	[status] [int] NULL,
	[remaining_qty] [int] NULL,
	[order_id] [int] NULL,
	[base_type] [nvarchar](50) NULL,
	[base_id] [int] NULL,
	[base_line_id] [int] NULL,
	[tax_rate] [float] NULL,
	[tax_amount] [float] NULL,
	[warehouse_id] [int] NULL,
	[sub_total] [float] NULL,
	[discount_percent] [float] NULL,
	[total_after_discount] [float] NULL,
	[footer_discount] [float] NULL,
	[inventory_account_id] [int] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[purchase_advancepay_items] ADD  DEFAULT (getdate()) FOR [created_at]
GO

ALTER TABLE [dbo].[purchase_advancepay_items] ADD  DEFAULT ((1)) FOR [status]
GO


//--30-jun-2025

alter table [businesspartners]
add  accounts_downpayment_id int null, 
 accounts_receivable_id int null;

 //--01-jul-2025

 
  ALTER table purchase_advancepay ADD dbm_percent float null, dbm_amount float null;

  ALTER table sales_adv_pay ADD dbm_percent float null, dbm_amount float null;


  //--07-jul-2025


  
CREATE TABLE [dbo].[purchase_comparequotation_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[comparequote_id] [int] NULL,
	[quotation_id] [int] NULL,
	[vendor_id] [int] NULL,
	[item_id] [int] NULL,
	[base_type] [nvarchar](50) NULL,
	[base_id] [int] NULL,
	[base_line_id] [int] NULL,
	[is_approved] [bit] NULL,
	[purchase_order_id] [int] NULL,
	[status] [int] NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO

ALTER TABLE [dbo].[purchase_comparequotation_items] ADD  DEFAULT ((1)) FOR [status]
GO

ALTER TABLE [dbo].[purchase_comparequotation_items] ADD  DEFAULT (getdate()) FOR [created_at]
GO


//-----------21-jul-2025----------------

alter table [purchase_comparequotation_items]
add  is_compare bit null;


CREATE TABLE [dbo].[customer_receipt](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[receipt_no] [int] NOT NULL,
	[status] [nvarchar](50) NULL,
	[receipt_date] [date] NULL,
	[posting_date] [date] NULL,
	[document_date] [date] NULL,
	[customer_id] [int] NULL,
	[sales_order_id] [int] NULL,
	[name] [nvarchar](max) NULL,
	[price_list_id] [int] NULL,
	[ref1] [nvarchar](50) NULL,
	[ref2] [nvarchar](50) NULL,
	[total] [float] NULL,
	[remarks] [text] NULL,
	[journal_remark] [nvarchar](50) NULL,
	[is_active] [tinyint] NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[journal_id] [int] NULL,
	[bp_project_id] [int] NULL,
	[branch_id] [int] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[customer_receipt] ADD  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[customer_receipt] ADD  DEFAULT (getdate()) FOR [created_at]
GO


CREATE TABLE [dbo].[customer_receipt_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[parent_id] [int] NULL,
	[item_id] [int] NULL,
	[quantity] [float] NULL,
	[unit_price] [float] NULL,
	[total] [float] NULL,
	[inventory_account_id] [int] NULL,
	[item_cost] [float] NULL,
	[uom_code] [int] NULL,
	[cost_center_id] [int] NULL,
	[remarks] [text] NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[status] [int] NULL,
	[remaining_qty] [int] NULL,
	[order_id] [int] NULL,
	[base_type] [nvarchar](50) NULL,
	[base_id] [int] NULL,
	[base_line_id] [int] NULL,
	[warehouse_id] [int] NULL,
	[bp_project_id] [int] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[customer_receipt_items] ADD  DEFAULT (getdate()) FOR [created_at]
GO

ALTER TABLE [dbo].[customer_receipt_items] ADD  DEFAULT ((1)) FOR [status]
GO

//----------31-jul-2025-------


 ALTER table purchase_quotation
ALTER COLUMN quotation_no nvarchar(50) NOT NULL;


 ALTER table purchase_invoice
ALTER COLUMN invoice_no nvarchar(50) NOT NULL;

 ALTER table purchase_creditmemo
ALTER COLUMN credit_no nvarchar(50) NOT NULL;

  ALTER table purchase_orders_items
ALTER COLUMN remaining_qty float NULL;



ALTER TABLE job_work_order_items
ADD item_id INT NULL DEFAULT NULL,
ADD status INT NOT NULL DEFAULT 1;



 ALTER table jobwork_materialreceipt
ALTER COLUMN material_receiptno nvarchar(50) NOT NULL;

///--------------02-aug-2025-------------------

USE [haima_live_db]
GO
/****** Object:  Table [dbo].[job_work_delivery]    Script Date: 8/2/2025 11:11:52 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[job_work_delivery](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[company_code] [int] NULL,
	[company_name] [nvarchar](100) NULL,
	[job_work_order_id] [int] NULL,
	[job_delivery_no] [nvarchar](50) NULL,
	[delivery_date] [date] NULL,
	[posting_date] [date] NULL,
	[status] [nvarchar](20) NULL,
	[prepared_by] [int] NULL,
	[additional_remarks] [nvarchar](max) NULL,
	[remarks] [nvarchar](max) NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_at] [datetime] NULL,
	[updated_by] [int] NULL,
 CONSTRAINT [PK__job_work__3213E83FFAB3C0BD] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[job_work_delivery_bom_items]    Script Date: 8/2/2025 11:11:52 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[job_work_delivery_bom_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[delivery_id] [int] NOT NULL,
	[item_id] [nvarchar](50) NULL,
	[item_no] [nvarchar](50) NULL,
	[description] [nvarchar](max) NULL,
	[process_id] [nvarchar](50) NULL,
	[uom_group_id] [nvarchar](50) NULL,
	[quantity] [decimal](18, 2) NULL,
	[warehouse_id] [nvarchar](50) NULL,
	[remarks] [nvarchar](max) NULL,
	[selected] [bit] NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_at] [datetime] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[job_work_delivery_items]    Script Date: 8/2/2025 11:11:52 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[job_work_delivery_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[delivery_id] [int] NOT NULL,
	[item_no] [nvarchar](50) NULL,
	[item_name] [nvarchar](100) NULL,
	[sac_code] [nvarchar](50) NULL,
	[work_description] [nvarchar](max) NULL,
	[uom_code] [nvarchar](20) NULL,
	[job_work_rate] [decimal](18, 2) NULL,
	[base_amount] [decimal](18, 2) NULL,
	[discount_amount] [decimal](18, 2) NULL,
	[price_after_discount] [decimal](18, 2) NULL,
	[tax_code] [nvarchar](50) NULL,
	[tax_amount] [decimal](18, 2) NULL,
	[total_amount] [decimal](18, 2) NULL,
	[remarks] [nvarchar](max) NULL,
	[is_selected] [bit] NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_at] [datetime] NULL,
	[quantity] [float] NULL,
	[item_id] [int] NULL,
	[base_type] [nvarchar](50) NULL,
	[base_id] [int] NULL,
	[base_line_id] [int] NULL,
	[updated_by] [int] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[job_work_order]    Script Date: 8/2/2025 11:11:52 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[job_work_order](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[company_code] [nvarchar](50) NULL,
	[company_name] [nvarchar](100) NULL,
	[job_work_order_no] [nvarchar](50) NULL,
	[order_date] [date] NULL,
	[status] [nvarchar](20) NULL,
	[prepared_by] [nvarchar](100) NULL,
	[color_code_by] [nvarchar](100) NULL,
	[additional_remarks] [nvarchar](max) NULL,
	[created_at] [datetime] NULL,
	[updated_at] [datetime] NULL,
	[vendor_id] [int] NULL,
	[created_by] [int] NULL,
	[updated_by] [int] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[job_work_order_bom]    Script Date: 8/2/2025 11:11:52 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[job_work_order_bom](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[job_wo_id] [int] NOT NULL,
	[item_id] [nvarchar](50) NULL,
	[item_no] [nvarchar](50) NULL,
	[item_name] [nvarchar](max) NULL,
	[process_id] [int] NULL,
	[uom_code] [int] NULL,
	[quantity] [decimal](18, 2) NULL,
	[warehouse_id] [nvarchar](50) NULL,
	[remarks] [nvarchar](max) NULL,
	[selected] [bit] NULL,
	[created_at] [datetime] NULL,
	[updated_at] [datetime] NULL,
	[created_by] [int] NULL,
	[order_id] [int] NULL,
	[updated_by] [int] NULL,
 CONSTRAINT [PK__job_work__3213E83F112A3886] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[job_work_order_items]    Script Date: 8/2/2025 11:11:52 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[job_work_order_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[job_wo_id] [int] NOT NULL,
	[item_id] [int] NULL,
	[is_selected] [bit] NULL,
	[item_no] [nvarchar](50) NULL,
	[item_name] [nvarchar](100) NULL,
	[sac_code] [nvarchar](50) NULL,
	[work_description] [nvarchar](max) NULL,
	[uom_code] [nvarchar](20) NULL,
	[job_rate] [decimal](18, 2) NULL,
	[base_amount] [decimal](18, 2) NULL,
	[discount_amount] [decimal](18, 2) NULL,
	[price_after_discount] [decimal](18, 2) NULL,
	[tax_code] [nvarchar](50) NULL,
	[tax_amount] [decimal](18, 2) NULL,
	[total_amount] [decimal](18, 2) NULL,
	[remarks] [nvarchar](max) NULL,
	[created_at] [datetime] NULL,
	[updated_at] [datetime] NULL,
	[created_by] [int] NULL,
	[order_id] [int] NULL,
	[status] [int] NULL,
	[quantity] [float] NULL,
	[receipt_remaining_qty] [float] NULL,
	[receipt_status] [int] NULL,
	[delivery_remaining_qty] [float] NULL,
	[delivery_status] [int] NULL,
	[updated_by] [int] NULL,
 CONSTRAINT [PK__job_work__3213E83F85DB038B] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[jobwork_materialreceipt]    Script Date: 8/2/2025 11:11:52 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[jobwork_materialreceipt](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[company_code] [int] NULL,
	[company_name] [varchar](50) NULL,
	[material_receiptno] [nvarchar](50) NOT NULL,
	[receipt_date] [date] NULL,
	[job_workorder_id] [int] NULL,
	[status] [varchar](50) NULL,
	[created_by] [int] NULL,
	[created_at] [date] NULL,
	[updated_by] [int] NULL,
	[updated_at] [date] NULL
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[jobwork_materialreceipt_items]    Script Date: 8/2/2025 11:11:52 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[jobwork_materialreceipt_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[jwm_receipt_id] [int] NULL,
	[item_id] [int] NULL,
	[item_no] [nvarchar](50) NULL,
	[item_name] [nvarchar](50) NULL,
	[description] [nvarchar](max) NULL,
	[uom_code] [int] NULL,
	[quantity] [float] NULL,
	[remarks] [nvarchar](max) NULL,
	[base_type] [nvarchar](50) NULL,
	[base_id] [int] NULL,
	[base_line_id] [int] NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[jobwork_materialreturn]    Script Date: 8/2/2025 11:11:52 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[jobwork_materialreturn](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[company_code] [int] NULL,
	[company_name] [varchar](50) NULL,
	[material_returnno] [int] NULL,
	[return_date] [date] NULL,
	[job_workno] [int] NULL,
	[status] [varchar](50) NULL,
	[created_by] [int] NULL,
	[created_at] [date] NULL,
	[updated_by] [int] NULL,
	[updated_at] [date] NULL
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[jobwork_materialreturn_items]    Script Date: 8/2/2025 11:11:52 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[jobwork_materialreturn_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[jwm_return_id] [int] NULL,
	[item_id] [int] NULL,
	[item_no] [varchar](50) NULL,
	[item_name] [varchar](50) NULL,
	[description] [varchar](50) NULL,
	[uom_code] [int] NULL,
	[quantity] [float] NULL,
	[remarks] [varchar](50) NULL
) ON [PRIMARY]
GO
ALTER TABLE [dbo].[job_work_delivery] ADD  CONSTRAINT [DF__job_work___deliv__37B03374]  DEFAULT (getdate()) FOR [delivery_date]
GO
ALTER TABLE [dbo].[job_work_delivery] ADD  CONSTRAINT [DF__job_work___posti__38A457AD]  DEFAULT (getdate()) FOR [posting_date]
GO
ALTER TABLE [dbo].[job_work_delivery] ADD  CONSTRAINT [DF__job_work___statu__39987BE6]  DEFAULT ('Open') FOR [status]
GO
ALTER TABLE [dbo].[job_work_delivery] ADD  CONSTRAINT [DF__job_work___creat__3A8CA01F]  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[job_work_delivery] ADD  CONSTRAINT [DF__job_work___updat__3B80C458]  DEFAULT (getdate()) FOR [updated_at]
GO
ALTER TABLE [dbo].[job_work_delivery_bom_items] ADD  DEFAULT ((0)) FOR [selected]
GO
ALTER TABLE [dbo].[job_work_delivery_bom_items] ADD  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[job_work_delivery_bom_items] ADD  DEFAULT (getdate()) FOR [updated_at]
GO
ALTER TABLE [dbo].[job_work_delivery_items] ADD  DEFAULT ((0)) FOR [job_work_rate]
GO
ALTER TABLE [dbo].[job_work_delivery_items] ADD  DEFAULT ((0)) FOR [base_amount]
GO
ALTER TABLE [dbo].[job_work_delivery_items] ADD  DEFAULT ((0)) FOR [discount_amount]
GO
ALTER TABLE [dbo].[job_work_delivery_items] ADD  DEFAULT ((0)) FOR [price_after_discount]
GO
ALTER TABLE [dbo].[job_work_delivery_items] ADD  DEFAULT ((0)) FOR [tax_amount]
GO
ALTER TABLE [dbo].[job_work_delivery_items] ADD  DEFAULT ((0)) FOR [total_amount]
GO
ALTER TABLE [dbo].[job_work_delivery_items] ADD  DEFAULT ((0)) FOR [is_selected]
GO
ALTER TABLE [dbo].[job_work_delivery_items] ADD  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[job_work_delivery_items] ADD  DEFAULT (getdate()) FOR [updated_at]
GO
ALTER TABLE [dbo].[job_work_order] ADD  DEFAULT (getdate()) FOR [order_date]
GO
ALTER TABLE [dbo].[job_work_order] ADD  DEFAULT ('Draft') FOR [status]
GO
ALTER TABLE [dbo].[job_work_order] ADD  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[job_work_order] ADD  DEFAULT (getdate()) FOR [updated_at]
GO
ALTER TABLE [dbo].[job_work_order] ADD  DEFAULT (NULL) FOR [vendor_id]
GO
ALTER TABLE [dbo].[job_work_order] ADD  DEFAULT (NULL) FOR [created_by]
GO
ALTER TABLE [dbo].[job_work_order_bom] ADD  CONSTRAINT [DF__job_work___selec__2D32A501]  DEFAULT ((0)) FOR [selected]
GO
ALTER TABLE [dbo].[job_work_order_bom] ADD  CONSTRAINT [DF__job_work___creat__2E26C93A]  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[job_work_order_bom] ADD  CONSTRAINT [DF__job_work___updat__2F1AED73]  DEFAULT (getdate()) FOR [updated_at]
GO
ALTER TABLE [dbo].[job_work_order_bom] ADD  CONSTRAINT [DF__job_work___creat__33DFA290]  DEFAULT (NULL) FOR [created_by]
GO
ALTER TABLE [dbo].[job_work_order_bom] ADD  CONSTRAINT [DF__job_work___order__34D3C6C9]  DEFAULT (NULL) FOR [order_id]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF__job_work___is_se__21C0F255]  DEFAULT ((0)) FOR [is_selected]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF__job_work___job_r__22B5168E]  DEFAULT ((0)) FOR [job_rate]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF__job_work___base___23A93AC7]  DEFAULT ((0)) FOR [base_amount]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF__job_work___disco__249D5F00]  DEFAULT ((0)) FOR [discount_amount]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF__job_work___price__25918339]  DEFAULT ((0)) FOR [price_after_discount]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF__job_work___tax_a__2685A772]  DEFAULT ((0)) FOR [tax_amount]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF__job_work___total__2779CBAB]  DEFAULT ((0)) FOR [total_amount]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF__job_work___creat__286DEFE4]  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF__job_work___updat__2962141D]  DEFAULT (getdate()) FOR [updated_at]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF__job_work___creat__31F75A1E]  DEFAULT (NULL) FOR [created_by]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF__job_work___order__32EB7E57]  DEFAULT (NULL) FOR [order_id]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF_job_work_order_items_status]  DEFAULT ((1)) FOR [status]
GO
ALTER TABLE [dbo].[job_work_order_items] ADD  CONSTRAINT [DF_job_work_order_items_receipt_status]  DEFAULT ((1)) FOR [receipt_status]
GO
ALTER TABLE [dbo].[job_work_delivery_bom_items]  WITH CHECK ADD  CONSTRAINT [FK__job_work___deliv__4CAB505A] FOREIGN KEY([delivery_id])
REFERENCES [dbo].[job_work_delivery] ([id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[job_work_delivery_bom_items] CHECK CONSTRAINT [FK__job_work___deliv__4CAB505A]
GO
ALTER TABLE [dbo].[job_work_delivery_items]  WITH CHECK ADD  CONSTRAINT [FK__job_work___deliv__46F27704] FOREIGN KEY([delivery_id])
REFERENCES [dbo].[job_work_delivery] ([id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[job_work_delivery_items] CHECK CONSTRAINT [FK__job_work___deliv__46F27704]
GO
ALTER TABLE [dbo].[job_work_order_bom]  WITH CHECK ADD  CONSTRAINT [FK__job_work___job_w__300F11AC] FOREIGN KEY([job_wo_id])
REFERENCES [dbo].[job_work_order] ([id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[job_work_order_bom] CHECK CONSTRAINT [FK__job_work___job_w__300F11AC]
GO
ALTER TABLE [dbo].[job_work_order_items]  WITH CHECK ADD  CONSTRAINT [FK__job_work___job_w__2A563856] FOREIGN KEY([job_wo_id])
REFERENCES [dbo].[job_work_order] ([id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[job_work_order_items] CHECK CONSTRAINT [FK__job_work___job_w__2A563856]
GO

//--------pls create above work order tables- drop and create again------------------ 
//----------------------------------------------------

//----------05-aug-2025---------------

ALTER TABLE banks
ADD gl_account_id int null;

ALTER TABLE purchase_advancepay
ALTER COLUMN invoice_no Nvarchar(50) not null;

ALTER TABLE pm_check_details
Add   bank_gl_account_id int null;

ALTER TABLE pm_check_details
Add   bank_id int null;


ALTER TABLE payment_means
Add   bank_charges_gl_account_id int null,
 bank_charges_amount decimal(18, 3) null;

 //------------08-aug-2025-------------

ALTER TABLE incoming_payments
ALTER COLUMN vendor_id int null;

ALTER TABLE outgoing_payments
ALTER COLUMN vendor_id int null;

 ALTER TABLE incoming_payments_items
Add gl_account_id int null;

ALTER TABLE outgoing_payments_items
Add gl_account_id int null;


ALTER TABLE incoming_payments
ALTER COLUMN vendor_id int null;

ALTER TABLE outgoing_payments
ALTER COLUMN vendor_id int null;

ALTER TABLE incoming_payments_items
ALTER COLUMN document_no nvarchar(50) null;

ALTER TABLE outgoing_payments_items
ALTER COLUMN document_no nvarchar(50) null;


ALTER TABLE incoming_payments
ALTER COLUMN name nvarchar(255) null;


ALTER TABLE outgoing_payments
ALTER COLUMN name nvarchar(255) null;

//-----------11-aug-2025----------

USE [haima_live_db]
GO

/****** Object:  Table [dbo].[final_settlement]    Script Date: 8/8/2025 5:07:26 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[final_settlement](
	[id] [int] IDENTITY(1,1) NOT NULL,
	
	[type_id] [int] NULL,
	[settlement_no] [nvarchar](50) NULL,
	[document_date] [date] NULL,
	[employee_id] [int] NULL,
	[employee_name] [nvarchar](250) NULL,
	[emp_type_id] [int] NULL,
	[resignation_date] [date] NULL,
	[pay_period_id] [int] NULL,
	
		[basic_salary] [float] NULL,
			[annual_leave_balance] [float] NULL,
				social_insurance [float] NULL,
					leave_salary [float] NULL,
						loan_ded [float] NULL,
							notice_prd_addition_days [int] NULL,
								air_passage_ded [float] NULL,
									notice_pay_addition_amount [float] NULL,
										notice_prd_days [float] NULL,
											notice_prd_amount [float] NULL,
												other_additions [float] NULL,
													other_ded [float] NULL,
														gratuity_days [float] NULL,
															gratuity_amount [float] NULL,
																visa_deducations [float] NULL,
																	air_passage_paid [float] NULL,
																		total_deducations [float] NULL,
																			total_additions [float] NULL,
																				net_amount [float] NULL,
																					seperation_type [nvarchar](50) NULL,
																						total_net_amount [float] NULL,
																						narration [text] NULL,
 
	[status] [nvarchar](50) NULL,
 
	 [project_id] [int] null,
	[is_active] [tinyint] NOT NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
 CONSTRAINT [PK_final_settlement] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[final_settlement] ADD  CONSTRAINT [DF_final_settlement_is_active]  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[final_settlement] ADD  CONSTRAINT [DF_final_settlement_created_at]  DEFAULT (getdate()) FOR [created_at]
GO


//--------13-aug-2025-------------

CREATE TABLE [dbo].[bank_reconciliation](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[reconcile_no] [nvarchar](50) NULL,
	[gl_account_id] [int]  NULL,
	[statement_end_date] [date] NULL,
	[ending_statement_amount] [decimal](18,3) NULL,
	[last_reconciled_balance] [decimal](18,3) NULL,
	[difference_amount] [decimal](18,3) NULL,
	[total_trans_amount] [decimal](18,3) NULL,
	
	[status] [nvarchar](20) NULL,
	[prepared_by] [int] NULL,
  
	[remarks] [nvarchar](max) NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,

	
	
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
 

ALTER TABLE [dbo].[bank_reconciliation] ADD  DEFAULT ('Open') FOR [status]
GO

ALTER TABLE [dbo].[bank_reconciliation] ADD  DEFAULT (getdate()) FOR [created_at]
GO

ALTER TABLE [dbo].[bank_reconciliation] ADD  DEFAULT (getdate()) FOR [updated_at]
GO
  
 

CREATE TABLE [dbo].[bank_reconciliation_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[parent_id] [int] NOT NULL,
	[document_id] [int] NULL,
	[document_no] [nvarchar](50) NULL,
	
	[document_type] [nvarchar](50) NULL,
	[document_date] [date] NULL,
	[name] [nvarchar](250) NULL,
	[memo] [nvarchar](250) NULL,
	[amount] [decimal](18, 3) NULL,
	 
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO

ALTER TABLE [dbo].[bank_reconciliation_items]  WITH CHECK ADD  CONSTRAINT [FK__bank_reconciliation__3DD3211E] FOREIGN KEY([parent_id])
REFERENCES [dbo].[bank_reconciliation] ([id])
GO

ALTER TABLE [dbo].[bank_reconciliation_items] CHECK CONSTRAINT [FK__bank_reconciliation__3DD3211E]
GO


//------------------------16-aug-2025-------------


Alter table journal_entry_accounting 
Add  reconcile_status nvarchar(50) null;


Alter table incoming_payments 
Add  status nvarchar(50) null;


Alter table outgoing_payments 
Add  status nvarchar(50) null;



Alter table journal_entry 
Add  is_revese_date bit null,
 revese_date date null;

//------------------23-aug-2025----------------

 Alter table sales_invoice
Add sales_type nvarchar(50) null,
down_payment float null;


 Alter table sales_delivery
Add sales_type nvarchar(50) null;


 Alter table purchase_invoice
Add down_payment float null;


 
CREATE TABLE [dbo].[purchase_invoice_downpayment](
	[id] [int] IDENTITY(1,1) NOT NULL,
 
	[parent_id] [int] NOT NULL,
	[document_type] [nvarchar](50) NULL,
	[document_id] [int] NULL,
	[vendor_id] [int] NULL,
	[total_advance_amount] [float] NULL,
	[amount] [float] NULL,
	[status] [nvarchar](50) NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
 CONSTRAINT [PK__purchase_invoice_downpayment] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]  
GO

ALTER TABLE [dbo].[purchase_invoice_downpayment] ADD  CONSTRAINT [DF__purchase_invoice_downpayment___creat__at]  DEFAULT (getdate()) FOR [created_at]
GO

ALTER TABLE [dbo].[purchase_invoice_downpayment] ADD  CONSTRAINT [DF__purchase_invoice_downpayment___updat__at]  DEFAULT (NULL) FOR [updated_at]
GO


//------------


CREATE TABLE [dbo].[sales_invoice_downpayment](
	[id] [int] IDENTITY(1,1) NOT NULL,
 
	[parent_id] [int] NOT NULL,
	[document_type] [nvarchar](50) NULL,
	[document_id] [int] NULL,
	[vendor_id] [int] NULL,
	[total_advance_amount] [float] NULL,
	[amount] [float] NULL,
	[status] [nvarchar](50) NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
 CONSTRAINT [PK__sales_invoice_downpayment] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]  
GO

ALTER TABLE [dbo].[sales_invoice_downpayment] ADD  CONSTRAINT [DF__sales_invoice_downpayment___creat__at]  DEFAULT (getdate()) FOR [created_at]
GO

ALTER TABLE [dbo].[sales_invoice_downpayment] ADD  CONSTRAINT [DF__sales_invoice_downpayment___updat__at]  DEFAULT (NULL) FOR [updated_at]
GO

//------------------------------------

 Alter table purchase_advancepay
Add payment_status int null,
remaining_amount float null;
 

 Alter table sales_adv_pay
Add payment_status int null,
remaining_amount float null;
 
//---------------16/sep/2025---------------

Alter table production_mrg
Add document_date date null,
 request_date date null;

Alter table production_mrg_items
Add from_warehouse_id int null,
 to_warehouse_id int null;



ALTER TABLE production_material_issue
ADD 
    location_id INT NULL;
 //-----------------------18-SEP-2025---------------

 
CREATE TABLE [dbo].[parameter_type](
	[id] [int] IDENTITY(1,1) NOT NULL,
	 
	[name] [varchar](max) NOT NULL,
	[is_active] [tinyint] NOT NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
 CONSTRAINT [PK_parameter_type] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[parameter_type] ADD  CONSTRAINT [DF_parameter_type_is_active]  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[parameter_type] ADD  CONSTRAINT [DF_parameter_type_created_at]  DEFAULT (getdate()) FOR [created_at]
GO
 

 //---------------

 CREATE TABLE monthly_plan_items (
    id INT IDENTITY(1,1) PRIMARY KEY,
    monthly_plan_id INT NOT NULL,
    wo_item_code NVARCHAR(50) NULL,
    wo_item NVARCHAR(MAX) NULL,
    wo_no INT NULL,
    wo_line_id INT NULL,
    wo_id INT NULL,
    process_id INT NULL,
    process_name NVARCHAR(100) NULL,
    item_no NVARCHAR(50) NULL,
    item_id INT NULL,
    item_name NVARCHAR(MAX) NULL,
    base_qty FLOAT DEFAULT 0,
    wo_qty FLOAT DEFAULT 0,
    plan_qty FLOAT DEFAULT 0,
    sequence_no NVARCHAR(50) NULL,
    warehouse_code NVARCHAR(50) NULL,
    issue_warehouse INT DEFAULT 0,
    week1_qty FLOAT DEFAULT 0,
    week2_qty FLOAT DEFAULT 0,
    week3_qty FLOAT DEFAULT 0,
    week4_qty FLOAT DEFAULT 0,
    week5_qty FLOAT DEFAULT 0,
    engg_code NVARCHAR(50) NULL,
    engg_name NVARCHAR(100) NULL,
    engg_id INT NULL,
    tax_amount FLOAT DEFAULT 0,
    total FLOAT DEFAULT 0,
    remarks NVARCHAR(MAX) NULL,
    created_by INT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    CONSTRAINT FK_monthly_plan_items_monthly_plans 
        FOREIGN KEY (monthly_plan_id) 
        REFERENCES monthly_plan(id)
        ON DELETE CASCADE
);

CREATE INDEX IX_monthly_plan_items_monthly_plan_id ON monthly_plan_items(monthly_plan_id);
CREATE INDEX IX_monthly_plan_items_wo_id ON monthly_plan_items(wo_id);
CREATE INDEX IX_monthly_plan_items_item_id ON monthly_plan_items(item_id);
CREATE INDEX IX_monthly_plan_items_process_id ON monthly_plan_items(process_id);
CREATE INDEX IX_monthly_plan_items_engg_id ON monthly_plan_items(engg_id);

//-------------------------23-sep-2025----------------------------------


USE [client_demo_db]
GO
/****** Object:  StoredProcedure [dbo].[GetIndent_details]    Script Date: 9/23/2025 9:45:04 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO


ALTER PROCEDURE [dbo].[GetIndent_details]
    @id as nvarchar,
	@wo_id as int
AS
BEGIN
   
if (@wo_id=0)
Begin
 SELECT A.id as PID,B.indent_no AS IndentID,A.created_at AS IndentDate,A.item_no AS ProductCode,A.item_name AS ProductName,
A.process_id AS OperationID,A.process_name AS OperationName,
A.item_id as ItemID,C.item_code AS ItemCode,C.name AS ItemName,

ISNULL(A.base_qty,0) AS BaseQty,ISNULL(A.indent_qty,0) AS IndentQty,ISNULL(A.issue_qty,0) AS IssueQty,
(isnull(A.indent_qty,0)-isnull(A.issue_qty,0)) BalanceQty
--,'WO-NO: ' + CAST(W.wo_no AS VARCHAR) AS WONO_set
,W.wo_no AS WONO_set

FROM production_indent_items AS A 
LEFT JOIN production_indent AS B ON A.indent_id=B.id 
LEFT JOIN items AS C ON C.id=A.item_id
INNER JOIN work_orders AS W ON A.wo_no = W.wo_no 
--AND W.id IN (2,3)


where B.status='open'
AND  (isnull(A.indent_qty,0)-isnull(A.issue_qty,0)) >0

--and wo_no in (SELECT wo_no from work_orders where id in (2,3) )

End
Else
Begin


 SELECT A.id as PID,B.indent_no AS IndentID,A.created_at AS IndentDate,A.item_no AS ProductCode,A.item_name AS ProductName,
A.process_id AS OperationID,A.process_name AS OperationName,
A.item_id as ItemID,C.item_code AS ItemCode,C.name AS ItemName,

ISNULL(A.base_qty,0) AS BaseQty,ISNULL(A.indent_qty,0) AS IndentQty,ISNULL(A.issue_qty,0) AS IssueQty,
(isnull(A.indent_qty,0)-isnull(A.issue_qty,0)) BalanceQty
--,'WO-NO: ' + CAST(W.wo_no AS VARCHAR) AS WONO_set

,W.wo_no AS WONO_set

FROM production_indent_items AS A 
LEFT JOIN production_indent AS B ON A.indent_id=B.id 
LEFT JOIN items AS C ON C.id=A.item_id
INNER JOIN work_orders AS W ON A.wo_no = W.wo_no 


where B.status='open'
AND  (isnull(A.indent_qty,0)-isnull(A.issue_qty,0)) >0 AND W.id IN (@wo_id)

--and A.wo_no in (SELECT wo_no from work_orders where id in (@wo_id) )

end;
END;

//----------------


USE [client_demo_db]
GO
/****** Object:  StoredProcedure [dbo].[Getworkorder_details]    Script Date: 9/23/2025 9:26:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[Getworkorder_details]
    @id as nvarchar,
	@opp_id as int
AS
BEGIN
   
if (@opp_id='0')
Begin
/*
SELECT distinct a.wo_no WORNo,a.document_date WODate,a.item_id,b.item_no ProductCode,b.name ProductName,
c.process_id OperID,c.process_description OperName,C.wo_qty plannedQty,C.indent_qty IndQty,
(isnull(C.wo_qty,0)-isnull(C.indent_qty,0)) BalanceQty

FROM work_orders as a 
left join items as b on b.id=a.item_id
left join work_orders_routings as c on c.wo_id=a.id
--left join work_orders_items as d on d.wo_id=a.id
where a.status='Released' and (isnull(C.wo_qty,0)-isnull(C.indent_qty,0)) >0
*/

SELECT distinct a.id WORNo,a.document_date WODate,a.item_id as ProductId,b.item_no ProductCode,b.name ProductName,
d.operId OperID,d.operName OperName,e.id item_id, e.item_no ItemCode,e.name as ItemName,ISNULL(d.plan_qty,0) AS plannedQty,ISNULL(d.indent_qty, 0) AS IndQty,
(isnull(d.plan_qty,0)-isnull(d.indent_qty,0)) BalanceQty

FROM work_orders as a 
left join items as b on b.id=a.item_id
--left join work_orders_routings as c on c.wo_id=a.id
left join work_orders_items as d on d.wo_id=a.id
left join items as e on e.id=d.item_id

where a.status='Released' and (isnull(d.plan_qty,0)-isnull(d.indent_qty,0)) >0

End
Else
Begin
/*
SELECT distinct a.wo_no WORNo,a.document_date WODate,a.item_id,b.item_no ProductCode,b.name ProductName,
c.process_id OperID,c.process_description OperName,C.wo_qty plannedQty,C.indent_qty IndQty,
(isnull(C.wo_qty,0)-isnull(C.indent_qty,0)) BalanceQty

FROM work_orders as a 
left join items as b on b.id=a.item_id
left join work_orders_routings as c on c.wo_id=a.id
--left join work_orders_items as d on d.wo_id=a.id
where a.status='Released' and (isnull(C.wo_qty,0)-isnull(C.indent_qty,0)) >0 and C.process_id=@opp_id
*/
SELECT distinct a.id WORNo,a.document_date WODate,a.item_id ProductId,b.item_no ProductCode,b.name ProductName,
d.operId OperID,d.operName OperName,e.id item_id, e.item_no ItemCode,e.name as ItemName,ISNULL(d.plan_qty,0) AS plannedQty,ISNULL(d.indent_qty, 0) AS IndQty,
(isnull(d.plan_qty,0)-isnull(d.indent_qty,0)) BalanceQty

FROM work_orders as a 
left join items as b on b.id=a.item_id
--left join work_orders_routings as c on c.wo_id=a.id
left join work_orders_items as d on d.wo_id=a.id
left join items as e on e.id=d.item_id

where a.status='Released' and (isnull(d.plan_qty,0)-isnull(d.indent_qty,0)) >0 and d.operId=@opp_id

end;
END;



//-----------29-sep-2025-------------------------------
 

CREATE TABLE [dbo].[cost_heads](
	[id] [int] IDENTITY(1,1) NOT NULL,
 
	[name] [nvarchar](max) NULL,
	[remarks] [text] NULL,
	[is_active] [int] NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
 CONSTRAINT [PK__cost_heads__3213E83F7A1DF4DE] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[cost_heads] ADD  CONSTRAINT [DF_cost_heads_is_active]  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[cost_heads] ADD  CONSTRAINT [DF__cost_heads__creat__4B4D17CD]  DEFAULT (getdate()) FOR [created_at]
GO

ALTER TABLE [dbo].[cost_heads] ADD  CONSTRAINT [DF__cost_heads__updat__4C413C06]  DEFAULT (NULL) FOR [updated_at]
GO



//-------------------------------
Alter table [purchase_enquiry_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;


Alter table [purchase_invoice_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;

Alter table [purchase_orders_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;

Alter table [purchase_quotation_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;

Alter table [purchase_receipt_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;

Alter table [purchase_return_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;


Alter table [purchase_creditmemo_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;


Alter table [purchase_advancepay_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;


Alter table [sales_adv_payment_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;


Alter table [sales_creditmemo_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;


Alter table [sales_delivery_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;


Alter table [sales_enquiry_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;


Alter table [sales_invoice_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;


Alter table [sales_orders_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;


Alter table [sales_quotation_items]
Add cost_head_1 int null ,
cost_head_2 int null,
cost_head_3 int null,
cost_head_4 int null,
cost_head_5 int null;


Alter table [purchase_enquiry_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;


Alter table [purchase_invoice_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;

Alter table [purchase_orders_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;

Alter table [purchase_quotation_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;

Alter table [purchase_receipt_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;

Alter table [purchase_return_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;


Alter table [purchase_creditmemo_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;


Alter table [purchase_advancepay_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;


Alter table [sales_adv_payment_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;


Alter table [sales_creditmemo_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;


Alter table [sales_delivery_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;


Alter table [sales_enquiry_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;


Alter table [sales_invoice_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;


Alter table [sales_orders_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;


Alter table [sales_quotation_items]
Add cost_head_1_type nvarchar(50) null,
cost_head_2_type nvarchar(50) null,
cost_head_3_type nvarchar(50) null,
cost_head_4_type nvarchar(50) null,
cost_head_5_type nvarchar(50) null;

  Alter table sales_returnrequest_items
  Add cost_head_1_type nvarchar(50) null,
  cost_head_1 int null ,
  cost_head_2_type nvarchar(50) null,
cost_head_2 int null,
cost_head_3_type nvarchar(50) null,
cost_head_3 int null,
cost_head_4_type nvarchar(50) null,
cost_head_4 int null,
cost_head_5_type nvarchar(50) null,
cost_head_5 int null;

  Alter table [journal_entry_accounting]
  Add cost_head_1_type nvarchar(50) null,
  cost_head_1 int null ,
  cost_head_2_type nvarchar(50) null,
cost_head_2 int null,
cost_head_3_type nvarchar(50) null,
cost_head_3 int null,
cost_head_4_type nvarchar(50) null,
cost_head_4 int null,
cost_head_5_type nvarchar(50) null,
cost_head_5 int null;

//-----------------------------------

CREATE TABLE [dbo].[cost_profit_center](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[cost_type_id] [int] NULL,
	[cost_head_id] [int] NULL,
	[cost_center_code] [varchar](50) NOT NULL,
	[name] [varchar](max) NOT NULL,
	[sort_code] [varchar](50) NULL,
 	[effective_from] [date] NULL,
 	[is_active] [tinyint] NOT NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	 
 CONSTRAINT [PK_cost_profit_center] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[cost_profit_center] ADD  CONSTRAINT [DF_cost_profit_center_is_active]  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[cost_profit_center] ADD  CONSTRAINT [DF_cost_profit_center_created_at]  DEFAULT (getdate()) FOR [created_at]
GO

//--------------------------------

ALTER TABLE purchase_orders_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

//--------------------------------------

CREATE TABLE [dbo].[distribution_rules](
	[id] [int] IDENTITY(1,1) NOT NULL,
	 [cost_head_id] [int] NULL,
	 
	[distribution_code] [varchar](50) NOT NULL,
	[name] [varchar](max) NOT NULL,
 	[effective_from] [date] NULL,
	[is_active] [tinyint] NOT NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
 CONSTRAINT [PK_distribution_rules] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[distribution_rules] ADD  CONSTRAINT [DF_distribution_rules_is_active]  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[distribution_rules] ADD  CONSTRAINT [DF_distribution_rules_created_at]  DEFAULT (getdate()) FOR [created_at]
GO

//------------------------


CREATE TABLE [dbo].[distribution_rules_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	 [distribution_id] [int] NOT NULL,
	[cost_profit_center_id] [int] NOT NULL,
	[percentage] [decimal](18,3) NOT NULL,
 
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
 CONSTRAINT [PK_distribution_rules_items] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]  
GO
 

ALTER TABLE [dbo].[distribution_rules_items] ADD  CONSTRAINT [DF_distribution_rules_items_created_at]  DEFAULT (getdate()) FOR [created_at]
GO

//----------------------------

Alter table [purchase_enquiry]
Add currency_type nvarchar(50) null;
 


Alter table [purchase_invoice]
Add currency_type nvarchar(50) null;

Alter table [purchase_orders]
Add currency_type nvarchar(50) null;

Alter table [purchase_quotation]
Add currency_type nvarchar(50) null;

Alter table [purchase_receipt]
Add currency_type nvarchar(50) null;

Alter table [purchase_return]
Add currency_type nvarchar(50) null;


Alter table [purchase_creditmemo]
Add currency_type nvarchar(50) null;


Alter table [purchase_advancepay]
Add currency_type nvarchar(50) null;


Alter table [sales_adv_pay]
Add currency_type nvarchar(50) null;


Alter table [sales_creditmemo]
Add currency_type nvarchar(50) null;


Alter table [sales_delivery]
Add currency_type nvarchar(50) null;


Alter table [sales_enquiry]
Add currency_type nvarchar(50) null;


Alter table [sales_invoice]
Add currency_type nvarchar(50) null;


Alter table [sales_orders]
Add currency_type nvarchar(50) null;


Alter table [sales_quotation]
Add currency_type nvarchar(50) null;


Alter table [sales_returnrequest]
Add currency_type nvarchar(50) null;
 

 Alter table [purchase_enquiry]
Add exchange_rate decimal(18,3) null;
 


Alter table [purchase_invoice]
Add exchange_rate decimal(18,3) null;

Alter table [purchase_orders]
Add exchange_rate decimal(18,3) null;

Alter table [purchase_quotation]
Add exchange_rate decimal(18,3) null;

Alter table [purchase_receipt]
Add exchange_rate decimal(18,3) null;

Alter table [purchase_return]
Add exchange_rate decimal(18,3) null;


Alter table [purchase_creditmemo]
Add exchange_rate decimal(18,3) null;


Alter table [purchase_advancepay]
Add exchange_rate decimal(18,3) null;


Alter table [sales_adv_pay]
Add exchange_rate decimal(18,3) null;


Alter table [sales_creditmemo]
Add exchange_rate decimal(18,3) null;


Alter table [sales_delivery]
Add exchange_rate decimal(18,3) null;


Alter table [sales_enquiry]
Add exchange_rate decimal(18,3) null;


Alter table [sales_invoice]
Add exchange_rate decimal(18,3) null;


Alter table [sales_orders]
Add exchange_rate decimal(18,3) null;


Alter table [sales_quotation]
Add exchange_rate decimal(18,3) null;


Alter table [sales_returnrequest]
Add exchange_rate decimal(18,3) null;

//-------------06-oct-2025---------------

 alter table [journal_entry_accounting]
 add debit_sc decimal(18,3) null,
 credit_sc decimal(18,3) null ,
 lc_currency_id int null,
 sc_currency_id int null;

//----live end
 //------------------09-oct-2025-----------

 EXEC sp_rename 'pay_elements.staff_account', 'staff_account_id', 'COLUMN';
 EXEC sp_rename 'pay_elements.labour_account', 'labour_account_id', 'COLUMN';

 
  alter table pay_elements
  alter column staff_account_id int null;

   alter table pay_elements
  alter column labour_account_id int null;

  
   alter table pay_elements
  add type nvarchar(50) null;

//------------------10-oct-2025----------------


CREATE TABLE [dbo].[pay_element_type](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[name] [nvarchar](max) NOT NULL,
	[type] [nvarchar](50) NOT NULL,
	[is_active] [tinyint] NOT NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
 CONSTRAINT [PK_pay_element_type] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[pay_element_type] ADD  CONSTRAINT [DF_pay_element_type_is_active]  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[pay_element_type] ADD  CONSTRAINT [DF_pay_element_type_created_at]  DEFAULT (getdate()) FOR [created_at]
GO

//----------------------------

  Alter table payroll_setup
  Add week_end nvarchar(MAX) NULL,
  weekend_ot_allow_factor nvarchar(50) NULL;


  alter table daily_attendance
  add prepared_by int null,
  approved_by int null,
  approved_status nvarchar(50) null;


    alter table monthly_attendance
  add prepared_by int null,
  approved_by int null,
  approved_status nvarchar(50) null;


  //-----------------13-oct-2025------------
  alter table items
  add product_image text null;

  //--------------16-oct-2025---------------

  
alter table pm_check_details
Add check_date date null,
type nvarchar(50) null;

//---------------------28-oct-2025-----------------

alter table employee
add   actual_annual_leave decimal(18,3) NULL,
annual_leave_open_balance decimal(18,3) NULL;


//--------------------30-oct-2025--------------------

alter table businesspartners 
Add cr_expiry_date date null,
vat_expiry_date date null,
type_of_supply nvarchar(max) null;

//------------------31-dec-2025--------------------

USE [haima_live_db]
GO
/****** Object:  StoredProcedure [dbo].[GetMonthlyAttendanceItemsByAttendanceId]    Script Date: 10/31/2025 7:09:01 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[GetMonthlyAttendanceItemsByAttendanceId]
    @attendance_id INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @columns NVARCHAR(MAX) = '';
    DECLARE @sql NVARCHAR(MAX) = '';

    BEGIN TRY
        -- Get all leave types dynamically
        SELECT @columns = STRING_AGG(QUOTENAME(CONCAT('leave_', id)), ', ')
        FROM leaves;

        -- If no leave types found, set default columns to avoid syntax error
        IF @columns IS NULL OR @columns = ''
        BEGIN
            SET @columns = '[NoLeaveTypes]';
        END

        SET @sql = '
        SELECT 
            A.*, 
            B.emp_no, 
            B.first_name, 
            B.last_name, 
            B.emp_code,
            L.*
        FROM monthly_attendance_items AS A 
        LEFT JOIN employee as B ON A.employee_id = B.id 
        LEFT JOIN (
            SELECT *
            FROM (
                SELECT 
                    malb.mai_id,
                    CONCAT(''leave_'', l.id) as leave_type,
                    ISNULL(malb.leave_days, 0) as leave_taken
                FROM leaves as l 
                LEFT JOIN monthly_attendance_leave_breakdown as malb ON l.id = malb.leave_id 
            ) as src
            PIVOT (
                SUM(leave_taken)
                FOR leave_type IN (' + @columns + ')
            ) as pvt
        ) AS L ON A.id = L.mai_id
        WHERE A.attendance_id = @attendance_id
        ORDER BY B.emp_no;';

        EXEC sp_executesql @sql, N'@attendance_id INT', @attendance_id;

    END TRY
    BEGIN CATCH
        DECLARE @ErrorMessage NVARCHAR(4000) = ERROR_MESSAGE();
        DECLARE @ErrorSeverity INT = ERROR_SEVERITY();
        DECLARE @ErrorState INT = ERROR_STATE();
        
        RAISERROR(@ErrorMessage, @ErrorSeverity, @ErrorState);
    END CATCH
END
GO

//----------------

USE [haima_live_db]
GO
/****** Object:  StoredProcedure [dbo].[CalculateAndUpdateLeaveBalanceEnhanced]    Script Date: 10/31/2025 7:09:44 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
 ALTER PROCEDURE [dbo].[CalculateAndUpdateLeaveBalanceEnhanced]
    @p_employee_id INT,
    @p_leave_code VARCHAR(10),
    @p_year INT
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @total_leaves DECIMAL(10,3);
    DECLARE @used_leaves DECIMAL(10,3);
    DECLARE @remaining_leaves DECIMAL(10,3);
    DECLARE @leave_id_val INT;
    DECLARE @daily_balance DECIMAL(10,3);
    DECLARE @employee_count INT;
    
    BEGIN TRY
        BEGIN TRANSACTION;
        
        -- Validate employee exists
        SELECT @employee_count = COUNT(*) 
        FROM employee 
        WHERE id = @p_employee_id;
        
        IF @employee_count = 0
        BEGIN
            THROW 50001, 'Employee not found', 1;
        END
        
        -- Get leave_id
        SELECT @leave_id_val = id 
        FROM leaves 
        WHERE code = @p_leave_code;
        
        IF @leave_id_val IS NULL
        BEGIN
            THROW 50002, 'Leave code not found', 1;
        END
        
        -- Calculate total allocated leaves
        SELECT @total_leaves = ISNULL(SUM(total_leaves), 0)
        FROM employee_leave_details
        WHERE employee_id = @p_employee_id 
        AND leave_id = @leave_id_val
       
        
        -- Calculate used leaves (considering half days and holidays if needed)
        SELECT @used_leaves = ISNULL(SUM( DATEDIFF(DAY, leave_applied_from_date, leave_applied_to_date) + 1 ), 0)
        FROM leave_applications
        WHERE employee_id = @p_employee_id 
        AND leave_id = @leave_id_val
        AND YEAR(leave_applied_from_date) = @p_year
        AND status = 'approved';
        
        -- Calculate remaining leaves
        SET @remaining_leaves = @total_leaves - @used_leaves;
        SET @daily_balance = @total_leaves/12/30;
        -- Calculate daily balance
        --SET @daily_balance = @remaining_leaves / 30.0;
        
        -- Upsert using MERGE statement
        MERGE employee_leave_balance AS target
        USING (SELECT @p_employee_id, @leave_id_val, @p_year) AS source (employee_id, leave_id, year)
        ON target.employee_id = source.employee_id 
        AND target.leave_id = source.leave_id 
        AND target.year = source.year
        WHEN MATCHED THEN
            UPDATE SET 
                total_leaves = @total_leaves,
                used_leaves = @used_leaves,
                remaining_leaves = @remaining_leaves,
                actual_annual_leave = ISNULL(actual_annual_leave, 0) + @daily_balance,
                last_updated = GETDATE()
        WHEN NOT MATCHED THEN
            INSERT (employee_id, leave_id, year, total_leaves, used_leaves, 
                   remaining_leaves, actual_annual_leave, last_updated)
            VALUES (@p_employee_id, @leave_id_val, @p_year, @total_leaves, 
                   @used_leaves, @remaining_leaves, @daily_balance, GETDATE());
        
        -- Return results
        SELECT 
            @p_employee_id AS employee_id,
            @p_leave_code AS leave_code,
            @total_leaves AS total_allocated,
            @used_leaves AS leaves_used,
            @remaining_leaves AS leaves_remaining,
            @daily_balance AS actual_annual_leave;
            
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        
        -- Re-throw the error
        DECLARE @ErrorMessage NVARCHAR(4000) = ERROR_MESSAGE();
        DECLARE @ErrorSeverity INT = ERROR_SEVERITY();
        DECLARE @ErrorState INT = ERROR_STATE();
        
        THROW @ErrorSeverity, @ErrorMessage, @ErrorState;
    END CATCH
END

//--------------------
USE [haima_live_db]
GO
/****** Object:  StoredProcedure [dbo].[UpdateAllEmployeesLeaveBalance]    Script Date: 10/31/2025 7:10:09 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[UpdateAllEmployeesLeaveBalance]
    @p_leave_code VARCHAR(10),
    @p_year INT
AS
BEGIN
    SET NOCOUNT ON;
   
    DECLARE @emp_id INT;
    
    DECLARE employee_cursor CURSOR FOR 
    SELECT id FROM employee WHERE status = 1;
    
    OPEN employee_cursor;
    FETCH NEXT FROM employee_cursor INTO @emp_id;
    
    WHILE @@FETCH_STATUS = 0
    BEGIN
        EXEC CalculateAndUpdateLeaveBalanceEnhanced 
            @p_employee_id = @emp_id,
            @p_leave_code = @p_leave_code,
            @p_year = @p_year;
            
        FETCH NEXT FROM employee_cursor INTO @emp_id;
    END
    
    CLOSE employee_cursor;
    DEALLOCATE employee_cursor;
END
//----------------------------------

CREATE TABLE monthly_attendance_leave_breakdown (
    id INT IDENTITY(1,1) PRIMARY KEY,
    mai_id INT,
    leave_id INT,
    leave_days INT,
    FOREIGN KEY (mai_id) REFERENCES monthly_attendance_items(id)
);
//------------------------
CREATE TABLE employee_leave_balance (
    id INT IDENTITY(1,1) PRIMARY KEY,
    employee_id INT NOT NULL,
    leave_id INT NOT NULL,
    year INT NOT NULL,
    total_leaves DECIMAL(10,2) DEFAULT 0,
    used_leaves DECIMAL(10,2) DEFAULT 0,
    remaining_leaves DECIMAL(10,2) DEFAULT 0,
    daily_balance DECIMAL(10,2) DEFAULT 0,
    last_updated DATETIME2,
    CONSTRAINT FK_employee_leave_balance_employee FOREIGN KEY (employee_id) REFERENCES employee(id),
    CONSTRAINT FK_employee_leave_balance_leave FOREIGN KEY (leave_id) REFERENCES leaves(id),
    CONSTRAINT UQ_employee_leave_year UNIQUE (employee_id, leave_id, year)
);
GO

//-------------------------24-nov-2025----------------------
 alter table businesspartners
  add tax_applicable nvarchar(50) null;

  //------------------------------26-Nov-2025---------------------------
 
  alter table sales_quotation 
add convert_currency_id int null,
convert_currency_rate  float null;

alter table sales_quotation_items
add revision_rate  float null;

//---------------------------12-dev-2025------------------------------


  alter table purchase_orders 
  alter column exchange_rate float null;


  
  alter table purchase_quotation
  alter column exchange_rate float null

   
  alter table purchase_indents
  alter column exchange_rate float null

   alter table purchase_enquiry
  alter column exchange_rate float null

   alter table purchase_comparequote
  alter column exchange_rate float null

    alter table purchase_receipt
  alter column exchange_rate float null

  
    alter table purchase_receipt_items
  alter column remaining_qty float null

   alter table purchase_invoice
  alter column exchange_rate float null

 alter table sales_delivery
 add destination nvarchar(100) null;

   alter table  sales_adv_pay
  alter column exchange_rate float null
//-----------------------15-dec-2025---------------------------------------

USE [vtork_demo_db]
GO
/****** Object:  Table [dbo].[inventory_counting]    Script Date: 12/15/2025 12:39:23 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[inventory_counting](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[document_no] [nvarchar](50) NOT NULL,
	[count_date] [date] NULL,
	[time] [time](7) NULL,
	[status] [nvarchar](50) NULL,
	[reference] [nvarchar](100) NULL,
	[remarks] [text] NULL,
	[is_active] [tinyint] NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[inventory_counting_items]    Script Date: 12/15/2025 12:39:23 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[inventory_counting_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[inventory_counting_id] [int] NOT NULL,
	[item_id] [int] NULL,
	[item_no] [nvarchar](50) NULL,
	[item_description] [nvarchar](255) NULL,
	[warehouse_id] [int] NULL,
	[warehouse_code] [nvarchar](50) NULL,
	[in_whse_qty] [decimal](18, 3) NULL,
	[quantity] [decimal](18, 3) NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
ALTER TABLE [dbo].[inventory_counting] ADD  DEFAULT ('Open') FOR [status]
GO
ALTER TABLE [dbo].[inventory_counting] ADD  DEFAULT ((1)) FOR [is_active]
GO
ALTER TABLE [dbo].[inventory_counting] ADD  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[inventory_counting_items] ADD  DEFAULT ((0)) FOR [in_whse_qty]
GO
ALTER TABLE [dbo].[inventory_counting_items] ADD  DEFAULT ((0)) FOR [quantity]
GO
ALTER TABLE [dbo].[inventory_counting_items] ADD  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[inventory_counting_items]  WITH CHECK ADD FOREIGN KEY([inventory_counting_id])
REFERENCES [dbo].[inventory_counting] ([id])
ON DELETE CASCADE
GO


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
  
    'Inverntory Counting', 
    'Inverntory Counting',
    'item',
     'finance/inventory-counting', 
    'feather icon-list', 
    105, 
    9, 
    GETDATE(),
    NULL,
    NULL,
    NULL,
    0,
    1
);

//-------------------------------


  alter table purchase_receipt_items
  alter column remaining_qty float null

  
  alter table purchase_orders 
  alter column exchange_rate float null;


  
  alter table purchase_quotation
  alter column exchange_rate float null

   
  alter table purchase_indents
  alter column exchange_rate float null

   alter table purchase_enquiry
  alter column exchange_rate float null

   alter table purchase_comparequote
  alter column exchange_rate float null

    alter table purchase_receipt
  alter column exchange_rate float null

  
    alter table purchase_receipt_items
  alter column remaining_qty float null

   alter table purchase_invoice
  alter column exchange_rate float null

 alter table sales_delivery
 add destination nvarchar(100) null;

   alter table  sales_adv_pay
  alter column exchange_rate float null


    ALTER TABLE purchase_enquiry 
    ADD purchase_type NVARCHAR(50) NULL;

    ALTER TABLE purchase_quotation 
    ADD purchase_type NVARCHAR(50) NULL;

    	ALTER TABLE purchase_comparequote 
    ADD purchase_type NVARCHAR(50) NULL;

	

ALTER TABLE purchase_invoice ALTER COLUMN bill_no NVARCHAR(50) NULL;

ALTER TABLE payment_terms
ADD payment_term_type nvarchar(50) null default 'Days',
no_of_days int null;

ALTER TABLE sales_orders_items 
ADD revision_rate DECIMAL(18, 5) NULL DEFAULT 0;

ALTER TABLE purchase_orders ADD other_reference NVARCHAR(100) NULL;


ALTER TABLE purchase_quotation ADD inco_terms NVARCHAR(100) NULL;


ALTER TABLE purchase_receipt 
ALTER COLUMN bill_no NVARCHAR(50) NULL;

ALTER TABLE purchase_orders_items 
ADD revision_rate FLOAT NULL DEFAULT 0;


  alter table sales_quotation 
add convert_currency_id int null,
convert_currency_rate decimal(18,3) null;

alter table sales_quotation_items
alter column revision_rate  float null;



alter table sales_quotation
alter column convert_currency_rate  float null;


alter table sales_orders_items
alter column remaining_qty float null;


alter table sales_delivery_items
alter column remaining_qty float null;

//-------------------------------------20-dec-2025--------------------------

alter table material_issue
add   title_type nvarchar(50) null;


alter table material_transfer
add   title_type nvarchar(50) null;


//------------------------------------------17-jan-2025----------

alter table purchase_creditmemo
alter column bill_no nvarchar(50) null;

alter table sales_invoice_items
alter column remaining_qty float null;


//-----------------------------------24-jan-2025--------------------------


CREATE TABLE [dbo].[tax_groups_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[tax_group_id] [int] NOT NULL,
	[tax_group] [varchar](max) NOT NULL,
	[rate_percentage] [float] NULL,
	[sales_tax_account_id] [int] NULL,
	[purchase_tax_account_id] [int] NULL,
	[rcm_tax_account_id] [int] NULL,
	[effective_from] [date] NULL,
	 
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
 
 CONSTRAINT [PK_tax_groups_items] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
 

ALTER TABLE [dbo].[tax_groups_items] ADD  CONSTRAINT [DF_tax_groups_items_created_at]  DEFAULT (getdate()) FOR [created_at]
GO

//----------------------------

CREATE TABLE [dbo].[location](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[name] [varchar](max) NOT NULL,
	[is_active] [tinyint] NOT NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[street_po_box] [varchar](max) NULL,
	[street_no] [varchar](max) NULL,
	[block] [varchar](max) NULL,
	[buliding_floor] [varchar](max) NULL,
	[zip_code] [varchar](50) NULL,
	[city] [varchar](max) NULL,
	[county] [varchar](max) NULL,
	[country_id] [int] NULL,
	[state_id] [int] NULL,
	[gst_type] [nvarchar](50) NULL,
 CONSTRAINT [PK_location] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[location] ADD  CONSTRAINT [DF_location_is_active]  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[location] ADD  CONSTRAINT [DF_location_created_at]  DEFAULT (getdate()) FOR [created_at]
GO

//----------------------------


CREATE TABLE [dbo].[warehouses](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[warehouse_code] [varchar](max) NOT NULL,
	[warehouse_name] [varchar](max) NOT NULL,
	[location_id] [int] NULL,
	[street_po_box] [varchar](max) NULL,
	[street_no] [varchar](max) NULL,
	[block] [varchar](max) NULL,
	[buliding_floor] [varchar](max) NULL,
	[zip_code] [varchar](50) NULL,
	[city] [varchar](max) NULL,
	[county] [varchar](max) NULL,
	[country_id] [int] NULL,
	[state_id] [int] NULL,
	[address2] [varchar](max) NULL,
	[address3] [varchar](max) NULL,
	[is_active] [tinyint] NOT NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[branch_id] [int] NULL,
 CONSTRAINT [PK_warehouses] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[warehouses] ADD  CONSTRAINT [DF_warehouses_is_active]  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[warehouses] ADD  CONSTRAINT [DF_warehouses_created_at]  DEFAULT (getdate()) FOR [created_at]
GO


//-----------------------------

Alter table items
Add hsn_code nvarchar(50) null;

//-----------------------------

Alter table businesspartners_address
Add country_id int null,
state_id int null,
zip_code varchar(50) null;

//--------------------------11-mar-2026------------------
 
/****** Object:  Table [dbo].[gl_opening]    Script Date: 3/11/2026 6:41:14 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[gl_opening](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[document_no] [nvarchar](50) NOT NULL,
	[opening_balance_account] [nvarchar](50) NULL,
	[opening_balance_offset] [nvarchar](50) NULL,
	[date] [date] NULL,
	[ref1] [nvarchar](100) NULL,
	[ref2] [nvarchar](100) NULL,
	[remarks] [text] NULL,
	[is_active] [tinyint] NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[gl_opening_items]    Script Date: 3/11/2026 6:41:14 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[gl_opening_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[gl_opening_id] [int] NOT NULL,
	[due_date] [date] NULL,
	[code] [nvarchar](50) NOT NULL,
	[name] [nvarchar](255) NULL,
	[balance_lc] [decimal](18, 2) NULL,
	[ob_lc] [decimal](18, 2) NULL,
	[remarks] [text] NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[stock_opening]    Script Date: 3/11/2026 6:41:14 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[stock_opening](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[document_no] [nvarchar](50) NOT NULL,
	[posting_date] [date] NULL,
	[document_date] [date] NULL,
	[ref_no] [nvarchar](100) NULL,
	[price_source] [nvarchar](50) NULL,
	[remarks] [text] NULL,
	[journal_remark] [text] NULL,
	[is_active] [tinyint] NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[stock_opening_items]    Script Date: 3/11/2026 6:41:14 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[stock_opening_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[stock_opening_id] [int] NOT NULL,
	[item_id] [int] NULL,
	[warehouse_id] [int] NULL,
	[opening_balance] [decimal](18, 3) NULL,
	[unit_price] [decimal](18, 2) NULL,
	[total] [decimal](18, 2) NULL,
	[account_id] [int] NULL,
	[quantity] [decimal](18, 3) NULL,
	[uom_code] [int] NULL,
	[tax_code] [int] NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
ALTER TABLE [dbo].[gl_opening] ADD  DEFAULT ((1)) FOR [is_active]
GO
ALTER TABLE [dbo].[gl_opening] ADD  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[gl_opening_items] ADD  DEFAULT ((0)) FOR [balance_lc]
GO
ALTER TABLE [dbo].[gl_opening_items] ADD  DEFAULT ((0)) FOR [ob_lc]
GO
ALTER TABLE [dbo].[gl_opening_items] ADD  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[stock_opening] ADD  DEFAULT ('Item Cost') FOR [price_source]
GO
ALTER TABLE [dbo].[stock_opening] ADD  DEFAULT ((1)) FOR [is_active]
GO
ALTER TABLE [dbo].[stock_opening] ADD  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[stock_opening_items] ADD  DEFAULT ((0)) FOR [opening_balance]
GO
ALTER TABLE [dbo].[stock_opening_items] ADD  DEFAULT ((0)) FOR [unit_price]
GO
ALTER TABLE [dbo].[stock_opening_items] ADD  DEFAULT ((0)) FOR [total]
GO
ALTER TABLE [dbo].[stock_opening_items] ADD  DEFAULT ((0)) FOR [quantity]
GO
ALTER TABLE [dbo].[stock_opening_items] ADD  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[gl_opening_items]  WITH CHECK ADD FOREIGN KEY([gl_opening_id])
REFERENCES [dbo].[gl_opening] ([id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[stock_opening_items]  WITH CHECK ADD FOREIGN KEY([stock_opening_id])
REFERENCES [dbo].[stock_opening] ([id])
ON DELETE CASCADE
GO

//---------------------------------------------


CREATE TABLE [dbo].[bp_group](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[group_name] [nvarchar](255) NOT NULL,
	[description] [nvarchar](max) NULL,
	[accounts_receivable_id] [int] NULL,
	[down_payment_clearing_account_id] [int] NULL,
	[is_active] [tinyint] NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[bp_group] ADD  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[bp_group] ADD  DEFAULT (getdate()) FOR [created_at]
GO

ALTER TABLE [dbo].[bp_group]  WITH CHECK ADD FOREIGN KEY([accounts_receivable_id])
REFERENCES [dbo].[chart_accounts] ([id])
GO

ALTER TABLE [dbo].[bp_group]  WITH CHECK ADD FOREIGN KEY([down_payment_clearing_account_id])
REFERENCES [dbo].[chart_accounts] ([id])

//-------------------------------------


CREATE TABLE [dbo].[customer_opening](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[document_no] [nvarchar](50) NOT NULL,
	[posting_date] [date] NULL,
	[document_date] [date] NULL,
	[ref_no] [nvarchar](100) NULL,
	 
	[remarks] [text] NULL,
	[journal_remark] [text] NULL,
	[is_active] [tinyint] NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[journal_id] [int] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
 

ALTER TABLE [dbo].[customer_opening] ADD  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[customer_opening] ADD  DEFAULT (getdate()) FOR [created_at]
GO

//---------------------------------------------


CREATE TABLE [dbo].[customer_opening_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[customer_opening_id] [int] NOT NULL,
	[type] nvarchar(50) NOT NULL,
	[bp_gl_account_id] [int] NULL,
	[credit] [decimal](18, 3) NULL,
	[debit] [decimal](18, 3) NULL,
	 
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO

ALTER TABLE [dbo].[customer_opening_items] ADD  DEFAULT ((0)) FOR [credit]
GO

ALTER TABLE [dbo].[customer_opening_items] ADD  DEFAULT ((0)) FOR [debit]
GO
 
ALTER TABLE [dbo].[customer_opening_items] ADD  DEFAULT (getdate()) FOR [created_at]
GO
 

 //--------------------------------16-Mar-2026------------------------------
 
 alter table serialno_setup 
add item_id int null,
allocated nvarchar(10) null;

//------------------------------------18-Mar-2026------------------------------

CREATE TABLE [dbo].[serialno_sales](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[base_type] [nvarchar](max) NOT NULL,
	[base_id] [int] NOT NULL,
	[base_line_id] [int] NOT NULL,
	 [item_id] [int] NULL,
	 [warehouse_id] [int] NULL,
	[serial_id] [nvarchar](max) NULL,
	  
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	
 
 CONSTRAINT [PK_serialno_sales] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
 

ALTER TABLE [dbo].[serialno_sales] ADD  CONSTRAINT [DF_sserialno_sales_created_at]  DEFAULT (getdate()) FOR [created_at]
GO



CREATE TABLE [dbo].[batches_sales](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[base_type] [nvarchar](max) NOT NULL,
	[base_id] [int] NOT NULL,
	[base_line_id] [int] NOT NULL,
	[item_id] [int] NULL,
	[warehouse_id] [int] NULL,
	[batch_id] int NULL,
	[qty] int NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
 CONSTRAINT [PK_batches_sales] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

ALTER TABLE [dbo].[batches_sales] ADD  CONSTRAINT [DF_batches_sales_created_at]  DEFAULT (getdate()) FOR [created_at]
GO


ALTER TABLE batches_setup
ADD warehouse_id int null,
	allocated nvarchar(50) NULL,
	allocated_qty int null,
	remaining_ty int null;

	ALTER TABLE serialno_sales
ADD warehouse_id int null,
	allocated nvarchar(50) NULL,
	item_id int null;


	
	Alter table landcosts_items
Add base_doc_value float null;

Alter table landcosts_items
Add expenditure float null;


alter table businesspartners_address
add city nvarchar(100) null

//------------------------------02-APR-2026

USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[GetItemDetails]    Script Date: 31-03-2026 23:57:04 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[GetItemDetails]
    @ItemListedId VARCHAR(MAX)
AS
BEGIN
    -- Get all items matching the condition
   
    SELECT  
       A.[id]
      ,A.[item_code]
      ,A.[item_no]
      ,A.[name]
      ,A.[foreign_name]
      ,A.[item_type_id]
      ,A.[item_group_id]
      ,A.[uom_group_id]
      ,A.[price_list_id]
      ,A.[unit_price_id]
      ,A.[manufacturer_id]
      ,A.[additional_identifier]
      ,A.[shipping_type_id]
      ,A.[manage_itemby_id]
      ,A.[item_listed]
      ,A.[is_active]
      ,A.[created_by]
      ,A.[created_at]
      ,A.[updated_by]
      ,A.[updated_at]
      ,A.[p_prefered_vendor_id]
      ,A.[p_catalog_no]
      ,(CASE 
    WHEN (A.[p_uom_name] IS NOT NULL AND A.p_uom_name !='null')  THEN [p_uom_name]
    ELSE CAST(A.uom_group_id AS NVARCHAR(50))
END) as   p_uom_name
      ,A.[p_items_per_unit]
      ,A.[p_packaging_uom_name]
      ,A.[p_quantity_per_pack]
      ,A.[p_customs_group_id]
      ,A.[p_tax_group_id]
      ,A.[p_length]
      ,A.[p_width]
      ,A.[p_height]
      ,A.[p_weight]
      ,A.[p_factor1]
      ,A.[p_factor2]
      ,A.[p_factor3]
      ,A.[p_factor4]
      ,A.[s_tax_group_id]
      ,
      (CASE 
    WHEN (A.[s_uom_name] IS NOT NULL AND A.[s_uom_name] !='null')  THEN [s_uom_name]
    ELSE CAST(A.uom_group_id AS NVARCHAR(50))
END) as   s_uom_name
      ,A.[s_item_per_unit]
      ,A.[s_packaging_uom_name]
      ,A.[s_quantity_per_pack]
      ,A.[s_width]
      ,A.[s_height]
      ,A.[s_volume]
      ,A.[s_weight]
      ,A.[s_factor1]
      ,A.[s_factor2]
      ,A.[s_factor3]
      ,A.[s_factor4]
      ,A.[i_gl_account_id]
      ,A.[i_uom_name]
      ,A.[i_weight]
      ,A.[i_valuation_method_id]
      ,A.[i_manage_warehouse]
      ,A.[i_purchasing_uom]
      ,A.[i_minimum]
      ,A.[i_maximum]
      ,A.[pl_planning_method_id]
      ,A.[pl_procurement_method_id]
      ,A.[pl_order_interval_id]
      ,A.[pl_order_multiple]
      ,A.[pl_minimum_order_qty]
      ,A.[pl_lead_time]
      ,A.[pl_tolerance_days]
      ,A.[pr_issue_method_id]
      ,A.[pr_bom_type]
      ,A.[pr_item_components_no]
      ,A.[pr_resource_components_no]
      ,A.[pr_route_stages_no]
      ,A.[pr_production_std_cost]
      ,A.[s_package_uom_name]
      ,A.[unit_price]
      ,A.[manage_method]
      ,A.[cost_center_id]
      ,A.[pr_rejection_norms]
      ,A.[product_image]
      ,A.[msdc]
      ,A.[f_assest_class]
      ,A.[f_assest_group]
      ,A.[f_depreciation_group]
      ,A.[f_inventory_no]
      ,A.[f_serial_no]
      ,A.[f_location_id]
      ,A.[f_technician]
      ,A.[f_employee]
      ,A.[f_capitalization_date]
      ,A.[f_department_id]
      ,A.[f_depreciation_area]
      ,A.[f_historical_apc]
      ,A.[f_acquisition_prod_cost]
      ,A.[f_net_book_val]
      ,A.[f_historical_nbv]
      ,A.[f_quantity],

    A.id AS item_id,
    U.name AS uom_name,
    W.id AS warehouse_id,
    W.warehouse_name,
    V.name AS prefered_vendor_name,
    IG.name AS group_name,
    IG.profit_percent AS profit_percent,
    -- FIXED: stock_available (safe SUM)
    (
        SELECT SUM(s.stock_available)
        FROM Stocks s
        WHERE s.id IN (
            SELECT MAX(id)
            FROM Stocks
            WHERE item_id = A.id
            GROUP BY warehouse_id
        )
    ) AS stock_available,

    -- last item cost from latest stock entry in this warehouse
    (
        SELECT TOP 1 S.item_cost
        FROM Stocks AS S
        WHERE S.item_id = A.id 
          AND S.warehouse_id = W.id
        ORDER BY S.id DESC
    ) AS item_cost,

    -- inventory_account_id
    CASE 
        WHEN A.i_gl_account_id = 1 THEN (
            SELECT TOP 1 ca_account_id 
            FROM warehouses_accounting 
            WHERE account_id = 4 AND warehouse_id = IW.warehouse_id
            ORDER BY id DESC
        )
        WHEN A.i_gl_account_id = 2 THEN (
            SELECT TOP 1 ca_account_id 
            FROM item_groups_accounting 
            WHERE account_id = 4 AND item_group_id = A.item_group_id
            ORDER BY id DESC
        )
        WHEN A.i_gl_account_id = 3 THEN (
            SELECT TOP 1 ca_account_id 
            FROM item_level_accounting 
            WHERE account_id = 4 AND item_id = A.id
            ORDER BY id DESC
        )
        ELSE NULL
    END AS inventory_account_id,

    -- costofgoods_account_id
    CASE 
        WHEN A.i_gl_account_id = 1 THEN (
            SELECT TOP 1 ca_account_id 
            FROM warehouses_accounting 
            WHERE account_id = 5 AND warehouse_id = IW.warehouse_id
            ORDER BY id DESC
        )
        WHEN A.i_gl_account_id = 2 THEN (
            SELECT TOP 1 ca_account_id 
            FROM item_groups_accounting 
            WHERE account_id = 5 AND item_group_id = A.item_group_id
            ORDER BY id DESC
        )
        WHEN A.i_gl_account_id = 3 THEN (
            SELECT TOP 1 ca_account_id 
            FROM item_level_accounting 
            WHERE account_id = 5 AND item_id = A.id
            ORDER BY id DESC
        )
        ELSE NULL
    END AS costofgoods_account_id,

    -- revenue_account_id
    CASE 
        WHEN A.i_gl_account_id = 1 THEN (
            SELECT TOP 1 ca_account_id 
            FROM warehouses_accounting 
            WHERE account_id = 3 AND warehouse_id = IW.warehouse_id
            ORDER BY id DESC
        )
        WHEN A.i_gl_account_id = 2 THEN (
            SELECT TOP 1 ca_account_id 
            FROM item_groups_accounting 
            WHERE account_id = 3 AND item_group_id = A.item_group_id
            ORDER BY id DESC
        )
        WHEN A.i_gl_account_id = 3 THEN (
            SELECT TOP 1 ca_account_id 
            FROM item_level_accounting 
            WHERE account_id = 3 AND item_id = A.id
            ORDER BY id DESC
        )
        ELSE NULL
    END AS revenue_account_id,

    -- return_account_id
    CASE 
        WHEN A.i_gl_account_id = 1 THEN (
            SELECT TOP 1 ca_account_id 
            FROM warehouses_accounting 
            WHERE account_id = 12 AND warehouse_id = IW.warehouse_id
            ORDER BY id DESC
        )
        WHEN A.i_gl_account_id = 2 THEN (
            SELECT TOP 1 ca_account_id 
            FROM item_groups_accounting 
            WHERE account_id = 12 AND item_group_id = A.item_group_id
            ORDER BY id DESC
        )
        WHEN A.i_gl_account_id = 3 THEN (
            SELECT TOP 1 ca_account_id 
            FROM item_level_accounting 
            WHERE account_id = 12 AND item_id = A.id
            ORDER BY id DESC
        )
        ELSE NULL
    END AS return_account_id,

    -- expense_account_id
    CASE 
        WHEN A.i_gl_account_id = 1 THEN (
            SELECT TOP 1 ca_account_id 
            FROM warehouses_accounting 
            WHERE account_id = 1 AND warehouse_id = IW.warehouse_id
            ORDER BY id DESC
        )
        WHEN A.i_gl_account_id = 2 THEN (
            SELECT TOP 1 ca_account_id 
            FROM item_groups_accounting 
            WHERE account_id = 1 AND item_group_id = A.item_group_id
            ORDER BY id DESC
        )
        WHEN A.i_gl_account_id = 3 THEN (
            SELECT TOP 1 ca_account_id 
            FROM item_level_accounting 
            WHERE account_id = 1 AND item_id = A.id
            ORDER BY id DESC
        )
        ELSE NULL
    END AS expense_account_id,
	(select price from price_list AS P LEFT JOIN price_list_items AS Q ON P.id=Q.price_list_id WHERE P.name='MRP' AND Q.item_id = A.id ) as mrp_unit_price,
	(select price from price_list AS P LEFT JOIN price_list_items AS Q ON P.id=Q.price_list_id WHERE P.name='SELLING PRICE' AND Q.item_id = A.id ) as selling_unit_price

FROM Items AS A
LEFT JOIN uom_groups AS U 
    ON A.uom_group_id = U.id
LEFT JOIN businesspartners AS V 
    ON A.p_prefered_vendor_id = V.id

LEFT JOIN item_warehouse AS IW 
    ON IW.item_id = A.id AND IW.is_default = 1

LEFT JOIN warehouses AS W 
    ON IW.warehouse_id = W.id

LEFT JOIN item_groups AS IG 
    ON A.item_group_id = IG.id

WHERE 
    A.item_listed LIKE '%'+@ItemListedId+'%'
    AND A.is_active = 1;

	 
END;

//----------------------------------

alter table sales_enquiry_items
add mrp_unit_price float null,
selling_price float null;

//-------------------------------------

CREATE TABLE [dbo].[branch_details](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[code] [nvarchar](20) NULL,
	[name] [nvarchar](max) NULL,
	[is_active] [int] NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime2](7) NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime2](7) NULL,
	
 CONSTRAINT [PK_branch_details] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
ALTER TABLE [dbo].[branch_details] ADD  DEFAULT ((1)) FOR [is_active]


alter table sales_enquiry
add branch_showroom_id int null;

alter table sales_quotation
add branch_showroom_id int null;

alter table sales_orders
add branch_showroom_id int null;

alter table sales_delivery
add branch_showroom_id int null;

alter table sales_invoice
add branch_showroom_id int null;

alter table sales_creditmemo
add branch_showroom_id int null;

alter table sales_returnrequest
add branch_showroom_id int null;

///--------------------------

alter table sales_enquiry_items
add approval_price float null,
dealer_price float null;


alter table sales_quotation_items
add approval_price float null,
dealer_price float null;


alter table sales_orders_items
add approval_price float null,
dealer_price float null;

//--------------------------.

  ALTER PROCEDURE [dbo].[GetItemDetails]
    @ItemListedId VARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    
    -- Create temp table for price lists to avoid multiple subqueries
    SELECT 
        Q.item_id,
        MAX(CASE WHEN P.name = 'MRP' THEN Q.price END) AS mrp_unit_price,
        MAX(CASE WHEN P.name = 'SELLING PRICE' THEN Q.price END) AS selling_unit_price,
        MAX(CASE WHEN P.name = 'APPROVAL PRICE' THEN Q.price END) AS approval_price,
        MAX(CASE WHEN P.name = 'DEALER PRICE' THEN Q.price END) AS dealer_price
    INTO #PriceListTemp
    FROM price_list P
    INNER JOIN price_list_items Q ON P.id = Q.price_list_id
    WHERE P.name IN ('MRP', 'SELLING PRICE', 'APPROVAL PRICE', 'DEALER PRICE')
    GROUP BY Q.item_id;
	 
    -- Main query
    SELECT  
        A.[id], A.[item_code], A.[item_no], A.[name], A.[foreign_name],
        A.[item_type_id], A.[item_group_id], A.[uom_group_id], A.[price_list_id],
        A.[unit_price_id], A.[manufacturer_id], A.[additional_identifier],
        A.[shipping_type_id], A.[manage_itemby_id], A.[item_listed], A.[is_active],
        A.[created_by], A.[created_at], A.[updated_by], A.[updated_at],
        A.[p_prefered_vendor_id], A.[p_catalog_no],
        CASE 
            WHEN (A.[p_uom_name] IS NOT NULL AND A.p_uom_name != 'null') THEN [p_uom_name]
            ELSE CAST(A.uom_group_id AS NVARCHAR(50))
        END AS p_uom_name,
        A.[p_items_per_unit], A.[p_packaging_uom_name], A.[p_quantity_per_pack],
        A.[p_customs_group_id], A.[p_tax_group_id], A.[p_length], A.[p_width],
        A.[p_height], A.[p_weight], A.[p_factor1], A.[p_factor2], A.[p_factor3], A.[p_factor4],
        A.[s_tax_group_id],
        CASE 
            WHEN (A.[s_uom_name] IS NOT NULL AND A.[s_uom_name] != 'null') THEN [s_uom_name]
            ELSE CAST(A.uom_group_id AS NVARCHAR(50))
        END AS s_uom_name,
        A.[s_item_per_unit], A.[s_packaging_uom_name], A.[s_quantity_per_pack],
        A.[s_width], A.[s_height], A.[s_volume], A.[s_weight], A.[s_factor1],
        A.[s_factor2], A.[s_factor3], A.[s_factor4], A.[i_gl_account_id], A.[i_uom_name],
        A.[i_weight], A.[i_valuation_method_id], A.[i_manage_warehouse], A.[i_purchasing_uom],
        A.[i_minimum], A.[i_maximum], A.[pl_planning_method_id], A.[pl_procurement_method_id],
        A.[pl_order_interval_id], A.[pl_order_multiple], A.[pl_minimum_order_qty],
        A.[pl_lead_time], A.[pl_tolerance_days], A.[pr_issue_method_id], A.[pr_bom_type],
        A.[pr_item_components_no], A.[pr_resource_components_no], A.[pr_route_stages_no],
        A.[pr_production_std_cost], A.[s_package_uom_name], A.[unit_price], A.[manage_method],
        A.[cost_center_id], A.[pr_rejection_norms], A.[product_image], A.[msdc],
        A.[f_assest_class], A.[f_assest_group], A.[f_depreciation_group], A.[f_inventory_no],
        A.[f_serial_no], A.[f_location_id], A.[f_technician], A.[f_employee],
        A.[f_capitalization_date], A.[f_department_id], A.[f_depreciation_area],
        A.[f_historical_apc], A.[f_acquisition_prod_cost], A.[f_net_book_val],
        A.[f_historical_nbv], A.[f_quantity],
        A.id AS item_id,
        U.name AS uom_name,
        W.id AS warehouse_id,
        W.warehouse_name,
        V.name AS prefered_vendor_name,
        IG.name AS group_name,
        IG.profit_percent AS profit_percent,
        
        -- Fixed: Stock available for default warehouse
         (
    SELECT SUM(s.stock_available)
    FROM Stocks s
    WHERE s.item_id = A.id
    AND s.id IN (
        SELECT MAX(id)
        FROM Stocks s2
        WHERE s2.item_id = A.id
        GROUP BY s2.warehouse_id
    )
) AS stock_available,

        -- Fixed: item_cost for default warehouse
        (
            SELECT TOP 1 S.item_cost
            FROM Stocks AS S
            WHERE S.item_id = A.id 
              AND S.warehouse_id = IW.warehouse_id
            ORDER BY S.id DESC
        ) AS item_cost,
        
         -- inventory_account_id (account_id = 4)
CASE 
    WHEN A.i_gl_account_id = 1 THEN wa_inv.ca_account_id
    WHEN A.i_gl_account_id = 2 THEN iga_inv.ca_account_id
    WHEN A.i_gl_account_id = 3 THEN ila_inv.ca_account_id
    ELSE NULL
END AS inventory_account_id,

-- costofgoods_account_id (account_id = 5)
CASE 
    WHEN A.i_gl_account_id = 1 THEN wa_cogs.ca_account_id
    WHEN A.i_gl_account_id = 2 THEN iga_cogs.ca_account_id
    WHEN A.i_gl_account_id = 3 THEN ila_cogs.ca_account_id
    ELSE NULL
END AS costofgoods_account_id,

-- revenue_account_id (account_id = 3)
CASE 
    WHEN A.i_gl_account_id = 1 THEN wa_rev.ca_account_id
    WHEN A.i_gl_account_id = 2 THEN iga_rev.ca_account_id
    WHEN A.i_gl_account_id = 3 THEN ila_rev.ca_account_id
    ELSE NULL
END AS revenue_account_id,

-- return_account_id (account_id = 12)
CASE 
    WHEN A.i_gl_account_id = 1 THEN wa_ret.ca_account_id
    WHEN A.i_gl_account_id = 2 THEN iga_ret.ca_account_id
    WHEN A.i_gl_account_id = 3 THEN ila_ret.ca_account_id
    ELSE NULL
END AS return_account_id,

-- expense_account_id (account_id = 1)
CASE 
    WHEN A.i_gl_account_id = 1 THEN wa_exp.ca_account_id
    WHEN A.i_gl_account_id = 2 THEN iga_exp.ca_account_id
    WHEN A.i_gl_account_id = 3 THEN ila_exp.ca_account_id
    ELSE NULL
END AS expense_account_id,
        
        -- Price lists from temp table
        P.mrp_unit_price,
        P.selling_unit_price,
        P.approval_price,
        P.dealer_price

    FROM Items AS A
    LEFT JOIN uom_groups AS U ON A.uom_group_id = U.id
    LEFT JOIN businesspartners AS V ON A.p_prefered_vendor_id = V.id
    LEFT JOIN item_warehouse AS IW ON IW.item_id = A.id AND IW.is_default = 1
    LEFT JOIN warehouses AS W ON IW.warehouse_id = W.id
    LEFT JOIN item_groups AS IG ON A.item_group_id = IG.id
    LEFT JOIN #PriceListTemp P ON A.id = P.item_id
    -- Add accounting joins if needed
     
-- Inventory Account (4)
LEFT JOIN warehouses_accounting wa_inv 
    ON wa_inv.warehouse_id = IW.warehouse_id 
    AND wa_inv.account_id = 4
LEFT JOIN item_groups_accounting iga_inv 
    ON iga_inv.item_group_id = A.item_group_id 
    AND iga_inv.account_id = 4
LEFT JOIN item_level_accounting ila_inv 
    ON ila_inv.item_id = A.id 
    AND ila_inv.account_id = 4

-- Cost of Goods Sold Account (5)
LEFT JOIN warehouses_accounting wa_cogs 
    ON wa_cogs.warehouse_id = IW.warehouse_id 
    AND wa_cogs.account_id = 5
LEFT JOIN item_groups_accounting iga_cogs 
    ON iga_cogs.item_group_id = A.item_group_id 
    AND iga_cogs.account_id = 5
LEFT JOIN item_level_accounting ila_cogs 
    ON ila_cogs.item_id = A.id 
    AND ila_cogs.account_id = 5

-- Revenue Account (3)
LEFT JOIN warehouses_accounting wa_rev 
    ON wa_rev.warehouse_id = IW.warehouse_id 
    AND wa_rev.account_id = 3
LEFT JOIN item_groups_accounting iga_rev 
    ON iga_rev.item_group_id = A.item_group_id 
    AND iga_rev.account_id = 3
LEFT JOIN item_level_accounting ila_rev 
    ON ila_rev.item_id = A.id 
    AND ila_rev.account_id = 3

-- Return Account (12)
LEFT JOIN warehouses_accounting wa_ret 
    ON wa_ret.warehouse_id = IW.warehouse_id 
    AND wa_ret.account_id = 12
LEFT JOIN item_groups_accounting iga_ret 
    ON iga_ret.item_group_id = A.item_group_id 
    AND iga_ret.account_id = 12
LEFT JOIN item_level_accounting ila_ret 
    ON ila_ret.item_id = A.id 
    AND ila_ret.account_id = 12

-- Expense Account (1)
LEFT JOIN warehouses_accounting wa_exp 
    ON wa_exp.warehouse_id = IW.warehouse_id 
    AND wa_exp.account_id = 1
LEFT JOIN item_groups_accounting iga_exp 
    ON iga_exp.item_group_id = A.item_group_id 
    AND iga_exp.account_id = 1
LEFT JOIN item_level_accounting ila_exp 
    ON ila_exp.item_id = A.id 
    AND ila_exp.account_id = 1
    
    WHERE 
        (@ItemListedId IS NULL OR A.item_listed LIKE '%' + @ItemListedId + '%')
        AND A.is_active = 1;

    DROP TABLE #PriceListTemp;
END;

 