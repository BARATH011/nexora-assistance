-- ============================================================================
-- Nexora Assistance (Chatbot) Sidebar Menu & User Access Queries
-- Run this script on the target ERP database to add "Nexora Assistance"
-- to the sidebar menu for all users without affecting other menu logic.
-- ============================================================================

-- 1. Insert "Nexora Assistance" into menu_settings under root (parent_id = 1)
IF NOT EXISTS (
  SELECT 1
  FROM menu_settings
  WHERE url = '/nexora-assistance'
)
BEGIN
  DECLARE @nextSortOrder INT;
  SELECT @nextSortOrder = ISNULL(MAX(sort_order), 0) + 1
  FROM menu_settings
  WHERE parent_id = 1;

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
    is_serial_no,
    is_active
  )
  VALUES (
    'Nexora Assistance',
    'Nexora Assistance',
    'item',
    '/nexora-assistance',
    'feather icon-message-square',
    1,
    @nextSortOrder,
    GETDATE(),
    NULL,
    NULL,
    NULL,
    0,
    0,
    1
  );
END
GO

-- 2. Grant sidebar menu visibility in users_menu_access for all existing users
DECLARE @nexoraMenuId INT;
SELECT TOP 1 @nexoraMenuId = id
FROM menu_settings
WHERE url = '/nexora-assistance';

IF @nexoraMenuId IS NOT NULL
BEGIN
  INSERT INTO users_menu_access (
    user_id,
    menu_id,
    is_list,
    is_addnew,
    is_edit,
    is_view,
    created_by,
    created_at,
    is_fullaccess
  )
  SELECT
    u.id,
    @nexoraMenuId,
    1,
    0,
    0,
    1,
    1,
    GETDATE(),
    1
  FROM users u
  WHERE NOT EXISTS (
    SELECT 1
    FROM users_menu_access uma
    WHERE uma.user_id = u.id
      AND uma.menu_id = @nexoraMenuId
  );
END
GO
