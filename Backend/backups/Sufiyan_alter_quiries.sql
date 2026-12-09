--21-08-2026 alter menu settings

ALTER TABLE menu_settings
ADD is_active TINYINT NOT NULL CONSTRAINT DF_menu_settings_is_active DEFAULT 1;

-- 26-08-2026 user_menu_sorting_access

USE [efs_demo_db]
GO

/****** Object:  Table [dbo].[user_menu_sorting_access]    Script Date: 26-08-2026 13:03:40 ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[user_menu_sorting_access](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[user_id] [int] NOT NULL,
	[menu_sorting_order] [bit] NOT NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
 CONSTRAINT [PK_user_menu_sorting_access] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO

ALTER TABLE [dbo].[user_menu_sorting_access] ADD  CONSTRAINT [DF_user_menu_sorting_access_menu_sorting_order]  DEFAULT ((0)) FOR [menu_sorting_order]
GO

ALTER TABLE [dbo].[user_menu_sorting_access] ADD  CONSTRAINT [DF_user_menu_sorting_access_created_at]  DEFAULT (getdate()) FOR [created_at]
GO

-- 26-08-2026 user_menu_sorting_order

USE [efs_demo_db]
GO

/****** Object:  Table [dbo].[user_menu_sorting_order]    Script Date: 26-08-2026 13:05:22 ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[user_menu_sorting_order](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[user_id] [int] NOT NULL,
	[menu_id] [int] NOT NULL,
	[parent_id] [int] NOT NULL,
	[sort_order] [int] NOT NULL,
	[created_by] [int] NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY],
 CONSTRAINT [UQ_user_menu_sorting] UNIQUE NONCLUSTERED 
(
	[user_id] ASC,
	[menu_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO

-- 29-08-2026 Document tracking 

USE [efs_live_db]
GO

/****** Object:  Table [dbo].[document_edit_log]    Script Date: 29-08-2026 14:38:32 ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[document_edit_log](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[document_type] [nvarchar](100) NULL,
	[document_no] [nvarchar](100) NOT NULL,
	[updated_date] [date] NOT NULL,
	[updated_time] [time](7) NOT NULL,
	[updated_by] [nvarchar](150) NULL,
	[user_id] [int] NULL,
	[change_message] [nvarchar](max) NOT NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

-- 01-09-2026

ALTER TABLE installation_completion_assigned_engineer
ADD team_lead_id INT NULL;

ALTER TABLE installation_request_assigned_engineer
ADD team_lead_id INT NULL;


