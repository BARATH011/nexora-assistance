USE [cprofit_demo_db]
GO

/****** Object:  Table [dbo].[exchange_rate]    Script Date: 9/4/2025 7:48:46 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[exchange_rate](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[currency_id] [int] NULL,
	[exchange_rate] [float] NULL,
	[created_by] [int] NULL,
	[created_at] [date] NULL,
	[updated_by] [int] NULL,
	[updated_at] [date] NULL
) ON [PRIMARY]
GO


