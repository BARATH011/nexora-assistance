USE [haima_live_db]
GO
/****** Object:  Table [dbo].[account_type]    Script Date: 10/13/2025 9:34:08 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[account_type](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[type_id] [int] NOT NULL,
	[type_name] [nchar](10) NULL,
	[created_by] [int] NULL,
	[created_at] [date] NULL,
	[account_type] [nvarchar](50) NULL
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[gl_account_determination]    Script Date: 10/13/2025 9:34:08 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[gl_account_determination](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[type_id] [int] NULL,
	[account_type_id] [int] NULL,
	[gl_account_id] [int] NULL,
	[account_no] [nvarchar](max) NULL,
	[account_name] [nvarchar](max) NULL,
	[year] [int] NULL
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
SET IDENTITY_INSERT [dbo].[account_type] ON 
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (1, 1, N'Sales     ', 1, NULL, N'Domestic Accounts Receivable')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (2, 1, N'Sales     ', 1, NULL, N'Foreign Accounts Receivable')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (3, 1, N'Sales     ', 1, NULL, N'Checks Received')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (4, 1, N'Sales     ', 1, NULL, N'Cash on Hand')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (5, 1, N'Sales     ', 1, NULL, N'Overpayment A/R Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (6, 1, N'Sales     ', 1, NULL, N'Underpayment A/R Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (7, 1, N'Sales     ', 1, NULL, N'Down Payment Clearing Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (8, 1, N'Sales     ', 1, NULL, N'Realized Exchange Diff. Gain')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (9, 1, N'Sales     ', 1, NULL, N'Realized Exchange Diff. Loss')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (10, 1, N'Sales     ', 1, NULL, N'Realized Conversion Diff. Gain')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (11, 1, N'Sales     ', 1, NULL, N'Realized Conversion Diff. Loss')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (12, 2, N'Inventory ', 1, NULL, N'Inventory Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (13, 2, N'Inventory ', 1, NULL, N'Cost of Goods Sold Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (14, 2, N'Inventory ', 1, NULL, N'Allocation Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (15, 2, N'Inventory ', 1, NULL, N'Variance Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (16, 2, N'Inventory ', 1, NULL, N'Price Difference Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (17, 2, N'Inventory ', 1, NULL, N'Negative Inventory Adj. Acct')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (18, 2, N'Inventory ', 1, NULL, N'Inventory Offset - Decr. Acct')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (19, 2, N'Inventory ', 1, NULL, N'Inventory Offset - Incr. Acct')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (20, 2, N'Inventory ', 1, NULL, N'Sales Returns Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (21, 2, N'Inventory ', 1, NULL, N'Exchange Rate Differences Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (22, 2, N'Inventory ', 1, NULL, N'Goods Clearing Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (24, 2, N'Inventory ', 1, NULL, N'G/L Decrease Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (25, 2, N'Inventory ', 1, NULL, N'G/L Increase Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (26, 2, N'Inventory ', 1, NULL, N'WIP Inventory Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (27, 2, N'Inventory ', 1, NULL, N'WIP Inventory Variance Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (28, 2, N'Inventory ', 1, NULL, N'WIP Offset P&L Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (31, 3, N'Purchasing', 1, NULL, N'Domestic Accounts Payable')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (32, 3, N'Purchasing', 1, NULL, N'Foreign Accounts Payable')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (33, 3, N'Purchasing', 1, NULL, N'Realized Exchange Diff. Gain')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (34, 3, N'Purchasing', 1, NULL, N'Realized Exchange Diff. Loss')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (35, 3, N'Purchasing', 1, NULL, N'Realized Conversion Diff. Gain')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (36, 3, N'Purchasing', 1, NULL, N'Realized Conversion Diff. Loss')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (37, 3, N'Purchasing', 1, NULL, N'Bank Transfer')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (38, 3, N'Purchasing', 1, NULL, N'Cash Discount')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (39, 3, N'Purchasing', 1, NULL, N'Cash Discount Clearing')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (40, 3, N'Purchasing', 1, NULL, N'Expense Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (42, 3, N'Purchasing', 1, NULL, N'Purchase Credit Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (46, 3, N'Purchasing', 1, NULL, N'Overpayment A/P Account

')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (47, 4, N'General   ', 1, NULL, N'Credit Card Deposit Fee')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (48, 4, N'General   ', 1, NULL, N'Rounding Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (49, 4, N'General   ', 1, NULL, N'Automatic Reconciliation Diff')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (50, 4, N'General   ', 1, NULL, N'Period-End Closing Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (51, 4, N'General   ', 1, NULL, N'Realized Exchange Diff. Gain')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (52, 4, N'General   ', 1, NULL, N'Realized Exchange Diff. Loss')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (53, 4, N'General   ', 1, NULL, N'Realized Conversion Diff. Gain')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (54, 4, N'General   ', 1, NULL, N'Realized Conversion Diff. Loss')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (55, 4, N'General   ', 1, NULL, N'Opening Balance Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (56, 4, N'General   ', 1, NULL, N'Bank Charges Account')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (57, 4, N'General   ', 1, NULL, N'Incoming CENVAT Clearing Act')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (60, 4, N'General   ', 1, NULL, N'Outgoing CENVAT Clearing Act')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (61, 4, N'General   ', 1, NULL, N'PLA')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (62, 4, N'General   ', 1, NULL, N'TDS Interest Act')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (63, 4, N'General   ', 1, NULL, N'TDS Other Charges Act')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (64, 4, N'General   ', 1, NULL, N'TDS Fee Act')
GO
INSERT [dbo].[account_type] ([id], [type_id], [type_name], [created_by], [created_at], [account_type]) VALUES (65, 4, N'General   ', 1, NULL, N'GST Interest Account')
GO
SET IDENTITY_INSERT [dbo].[account_type] OFF
GO
SET IDENTITY_INSERT [dbo].[gl_account_determination] ON 
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (1, 1, 1, 6, N'6000000000', N'Operating Costs', 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (2, 1, 2, 2, N'2000000000', N'Liabilities', 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (3, 1, 3, 9, N'900002', N'Share Capital', 2023)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (4, 3, 32, 4, N'4000000000', N'Trunover', 2023)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (7, 1, 3, NULL, N'4000000000', N'Trunover', 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (8, 1, 4, NULL, N'7000000000', N'Non-Operating Income and Expenditure', 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (9, 1, 5, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (10, 1, 6, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (11, 1, 7, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (12, 1, 8, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (13, 1, 9, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (14, 1, 10, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (15, 1, 11, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (16, 3, 31, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (17, 3, 32, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (18, 3, 33, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (19, 3, 34, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (20, 3, 35, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (21, 3, 36, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (22, 3, 37, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (23, 3, 38, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (24, 3, 39, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (25, 3, 40, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (26, 3, 42, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (27, 3, 46, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (28, 4, 47, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (29, 4, 48, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (30, 4, 49, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (31, 4, 50, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (32, 4, 51, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (33, 4, 52, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (34, 4, 53, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (35, 4, 54, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (36, 4, 55, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (37, 4, 56, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (38, 4, 57, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (39, 4, 60, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (40, 4, 61, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (41, 4, 62, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (42, 4, 63, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (43, 4, 64, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (44, 4, 65, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (45, 2, 12, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (46, 2, 13, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (47, 2, 14, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (48, 2, 15, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (49, 2, 16, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (50, 2, 17, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (51, 2, 18, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (52, 2, 19, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (53, 2, 20, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (54, 2, 21, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (55, 2, 22, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (56, 2, 24, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (57, 2, 25, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (58, 2, 26, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (59, 2, 27, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (60, 2, 28, NULL, NULL, NULL, 2025)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (5, 4, 47, 11, N'125000', N'Current Assets', 2023)
GO
INSERT [dbo].[gl_account_determination] ([id], [type_id], [account_type_id], [gl_account_id], [account_no], [account_name], [year]) VALUES (6, 2, 12, 28, N'615020', N'Property Expenses', 2023)
GO
SET IDENTITY_INSERT [dbo].[gl_account_determination] OFF
GO
