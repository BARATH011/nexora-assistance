USE [haima_live_db]
GO
/****** Object:  Table [dbo].[cost_heads]    Script Date: 10/8/2025 10:27:13 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[cost_heads](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[name] [nvarchar](max) NULL,
	[remarks] [text] NULL,
	[is_active] [int] NULL,
	[cost_type] [nvarchar](50) NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[selected] [int] NULL,
 CONSTRAINT [PK__cost_heads__3213E83F7A1DF4DE] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[cost_profit_center]    Script Date: 10/8/2025 10:27:14 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[cost_profit_center](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[cost_type_id] [nvarchar](50) NULL,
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
/****** Object:  Table [dbo].[distribution_rules]    Script Date: 10/8/2025 10:27:14 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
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
/****** Object:  Table [dbo].[distribution_rules_items]    Script Date: 10/8/2025 10:27:14 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[distribution_rules_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[distribution_id] [int] NOT NULL,
	[cost_profit_center_id] [int] NOT NULL,
	[percentage] [decimal](18, 3) NOT NULL,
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
SET IDENTITY_INSERT [dbo].[cost_heads] ON 
GO
INSERT [dbo].[cost_heads] ([id], [name], [remarks], [is_active], [cost_type], [created_by], [created_at], [updated_by], [updated_at], [selected]) VALUES (1, N'Department', NULL, 1, N'Cost Center', 1, CAST(N'2025-09-29T15:17:53.573' AS DateTime), 1, CAST(N'2025-10-03T11:44:25.597' AS DateTime), 1)
GO
INSERT [dbo].[cost_heads] ([id], [name], [remarks], [is_active], [cost_type], [created_by], [created_at], [updated_by], [updated_at], [selected]) VALUES (2, N'Employee', NULL, 1, N'Profit Center', 1, CAST(N'2025-09-29T15:18:00.100' AS DateTime), 1, CAST(N'2025-10-03T11:44:25.617' AS DateTime), 1)
GO
INSERT [dbo].[cost_heads] ([id], [name], [remarks], [is_active], [cost_type], [created_by], [created_at], [updated_by], [updated_at], [selected]) VALUES (3, N'Site', NULL, 1, N'Both', 1, CAST(N'2025-09-29T15:18:06.320' AS DateTime), 1, CAST(N'2025-10-03T11:44:25.627' AS DateTime), 1)
GO
INSERT [dbo].[cost_heads] ([id], [name], [remarks], [is_active], [cost_type], [created_by], [created_at], [updated_by], [updated_at], [selected]) VALUES (4, N'Cost Head 4', NULL, 1, N'Both', 1, CAST(N'2025-09-29T15:18:12.297' AS DateTime), 1, CAST(N'2025-10-03T11:44:25.637' AS DateTime), NULL)
GO
INSERT [dbo].[cost_heads] ([id], [name], [remarks], [is_active], [cost_type], [created_by], [created_at], [updated_by], [updated_at], [selected]) VALUES (5, N'Cost Head 5', NULL, 1, N'Both', 1, CAST(N'2025-09-29T15:18:19.500' AS DateTime), 1, CAST(N'2025-10-03T11:44:25.640' AS DateTime), NULL)
GO
SET IDENTITY_INSERT [dbo].[cost_heads] OFF
GO
SET IDENTITY_INSERT [dbo].[cost_profit_center] ON 
GO
INSERT [dbo].[cost_profit_center] ([id], [cost_type_id], [cost_head_id], [cost_center_code], [name], [sort_code], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (1, N'Cost Center', 1, N'001', N'Cost Center 1', N'A1', NULL, 1, 1, CAST(N'2025-10-02T21:11:21.993' AS DateTime), 1, NULL)
GO
INSERT [dbo].[cost_profit_center] ([id], [cost_type_id], [cost_head_id], [cost_center_code], [name], [sort_code], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (2, N'Profit Center', 2, N'P001', N'Profit center1', N'PC01', NULL, 1, 1, CAST(N'2025-10-02T21:13:44.773' AS DateTime), 1, NULL)
GO
INSERT [dbo].[cost_profit_center] ([id], [cost_type_id], [cost_head_id], [cost_center_code], [name], [sort_code], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (3, N'Cost Center', 1, N'IT', N'IT Department', N'IT', NULL, 1, 1, CAST(N'2025-10-03T11:46:46.687' AS DateTime), 1, NULL)
GO
INSERT [dbo].[cost_profit_center] ([id], [cost_type_id], [cost_head_id], [cost_center_code], [name], [sort_code], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (4, N'Cost Center', 1, N'Sales', N'Sales Department', N'Sales', NULL, 1, 1, CAST(N'2025-10-03T11:47:17.480' AS DateTime), 1, NULL)
GO
INSERT [dbo].[cost_profit_center] ([id], [cost_type_id], [cost_head_id], [cost_center_code], [name], [sort_code], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (5, N'Profit Center', 2, N'Bala', N'Bala', N'Bala', NULL, 1, 1, CAST(N'2025-10-03T11:47:48.067' AS DateTime), 1, NULL)
GO
INSERT [dbo].[cost_profit_center] ([id], [cost_type_id], [cost_head_id], [cost_center_code], [name], [sort_code], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (6, N'Profit Center', 2, N'Murugan', N'Murugan', N'Murugan', NULL, 1, 1, CAST(N'2025-10-03T11:48:24.130' AS DateTime), 1, NULL)
GO
INSERT [dbo].[cost_profit_center] ([id], [cost_type_id], [cost_head_id], [cost_center_code], [name], [sort_code], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (7, N'Both', 3, N'S1', N'Chennai', N'S1', NULL, 1, 1, CAST(N'2025-10-03T11:48:57.447' AS DateTime), 1, NULL)
GO
INSERT [dbo].[cost_profit_center] ([id], [cost_type_id], [cost_head_id], [cost_center_code], [name], [sort_code], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (8, N'Both', 3, N'S2', N'Coimbatore', N'S2', NULL, 1, 1, CAST(N'2025-10-03T11:49:23.083' AS DateTime), 1, NULL)
GO
INSERT [dbo].[cost_profit_center] ([id], [cost_type_id], [cost_head_id], [cost_center_code], [name], [sort_code], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (9, N'Cost Center', 1, N'Purchase', N'Purchase', N'Purchase', NULL, 1, 1, CAST(N'2025-10-03T15:21:02.797' AS DateTime), 1, NULL)
GO
SET IDENTITY_INSERT [dbo].[cost_profit_center] OFF
GO
SET IDENTITY_INSERT [dbo].[distribution_rules] ON 
GO
INSERT [dbo].[distribution_rules] ([id], [cost_head_id], [distribution_code], [name], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (1, 1, N'D1', N'Distribute Rule 1', NULL, 1, 1, CAST(N'2025-10-03T15:50:10.073' AS DateTime), 1, NULL)
GO
INSERT [dbo].[distribution_rules] ([id], [cost_head_id], [distribution_code], [name], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (2, 2, N'D2', N'Distribute Rule 2', NULL, 1, 1, CAST(N'2025-10-03T15:51:01.140' AS DateTime), 1, NULL)
GO
INSERT [dbo].[distribution_rules] ([id], [cost_head_id], [distribution_code], [name], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (4, 3, N'D3', N'Distribute Rule 3', NULL, 1, 1, CAST(N'2025-10-03T17:29:54.113' AS DateTime), 1, NULL)
GO
INSERT [dbo].[distribution_rules] ([id], [cost_head_id], [distribution_code], [name], [effective_from], [is_active], [created_by], [created_at], [updated_by], [updated_at]) VALUES (5, 2, N'D4', N'Distribute Rule 4', NULL, 1, 1, CAST(N'2025-10-03T19:49:25.413' AS DateTime), NULL, NULL)
GO
SET IDENTITY_INSERT [dbo].[distribution_rules] OFF
GO
SET IDENTITY_INSERT [dbo].[distribution_rules_items] ON 
GO
INSERT [dbo].[distribution_rules_items] ([id], [distribution_id], [cost_profit_center_id], [percentage], [created_by], [created_at], [updated_by], [updated_at]) VALUES (10, 1, 1, CAST(50.000 AS Decimal(18, 3)), 1, CAST(N'2025-10-03T17:20:53.370' AS DateTime), 1, CAST(N'2025-10-03T11:55:19.250' AS DateTime))
GO
INSERT [dbo].[distribution_rules_items] ([id], [distribution_id], [cost_profit_center_id], [percentage], [created_by], [created_at], [updated_by], [updated_at]) VALUES (11, 1, 3, CAST(50.000 AS Decimal(18, 3)), 1, CAST(N'2025-10-03T17:20:53.373' AS DateTime), 1, CAST(N'2025-10-03T11:55:19.260' AS DateTime))
GO
INSERT [dbo].[distribution_rules_items] ([id], [distribution_id], [cost_profit_center_id], [percentage], [created_by], [created_at], [updated_by], [updated_at]) VALUES (12, 2, 5, CAST(50.000 AS Decimal(18, 3)), 1, CAST(N'2025-10-03T17:25:40.400' AS DateTime), NULL, NULL)
GO
INSERT [dbo].[distribution_rules_items] ([id], [distribution_id], [cost_profit_center_id], [percentage], [created_by], [created_at], [updated_by], [updated_at]) VALUES (13, 2, 6, CAST(50.000 AS Decimal(18, 3)), 1, CAST(N'2025-10-03T17:25:40.403' AS DateTime), NULL, NULL)
GO
INSERT [dbo].[distribution_rules_items] ([id], [distribution_id], [cost_profit_center_id], [percentage], [created_by], [created_at], [updated_by], [updated_at]) VALUES (14, 4, 7, CAST(50.000 AS Decimal(18, 3)), 1, CAST(N'2025-10-03T17:29:54.170' AS DateTime), 1, CAST(N'2025-10-03T12:00:03.777' AS DateTime))
GO
INSERT [dbo].[distribution_rules_items] ([id], [distribution_id], [cost_profit_center_id], [percentage], [created_by], [created_at], [updated_by], [updated_at]) VALUES (15, 4, 8, CAST(50.000 AS Decimal(18, 3)), 1, CAST(N'2025-10-03T17:29:54.180' AS DateTime), 1, CAST(N'2025-10-03T12:00:03.797' AS DateTime))
GO
INSERT [dbo].[distribution_rules_items] ([id], [distribution_id], [cost_profit_center_id], [percentage], [created_by], [created_at], [updated_by], [updated_at]) VALUES (16, 5, 2, CAST(80.000 AS Decimal(18, 3)), 1, CAST(N'2025-10-03T19:49:25.490' AS DateTime), NULL, NULL)
GO
INSERT [dbo].[distribution_rules_items] ([id], [distribution_id], [cost_profit_center_id], [percentage], [created_by], [created_at], [updated_by], [updated_at]) VALUES (17, 5, 6, CAST(10.000 AS Decimal(18, 3)), 1, CAST(N'2025-10-03T19:49:25.497' AS DateTime), NULL, NULL)
GO
INSERT [dbo].[distribution_rules_items] ([id], [distribution_id], [cost_profit_center_id], [percentage], [created_by], [created_at], [updated_by], [updated_at]) VALUES (18, 5, 5, CAST(10.000 AS Decimal(18, 3)), 1, CAST(N'2025-10-03T19:49:25.503' AS DateTime), NULL, NULL)
GO
SET IDENTITY_INSERT [dbo].[distribution_rules_items] OFF
GO
ALTER TABLE [dbo].[cost_heads] ADD  CONSTRAINT [DF_cost_heads_is_active]  DEFAULT ((1)) FOR [is_active]
GO
ALTER TABLE [dbo].[cost_heads] ADD  CONSTRAINT [DF__cost_heads__creat__4B4D17CD]  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[cost_heads] ADD  CONSTRAINT [DF__cost_heads__updat__4C413C06]  DEFAULT (NULL) FOR [updated_at]
GO
ALTER TABLE [dbo].[cost_profit_center] ADD  CONSTRAINT [DF_cost_profit_center_is_active]  DEFAULT ((1)) FOR [is_active]
GO
ALTER TABLE [dbo].[cost_profit_center] ADD  CONSTRAINT [DF_cost_profit_center_created_at]  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[distribution_rules] ADD  CONSTRAINT [DF_distribution_rules_is_active]  DEFAULT ((1)) FOR [is_active]
GO
ALTER TABLE [dbo].[distribution_rules] ADD  CONSTRAINT [DF_distribution_rules_created_at]  DEFAULT (getdate()) FOR [created_at]
GO
ALTER TABLE [dbo].[distribution_rules_items] ADD  CONSTRAINT [DF_distribution_rules_items_created_at]  DEFAULT (getdate()) FOR [created_at]
GO
