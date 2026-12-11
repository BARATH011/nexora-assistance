const getConnection = require('../server');
const sql = require('mssql');

const checkRestrictedWarehouse = async (userId, items, oldItems, req) => {
  const pool = await getConnection(req);
  const emp = await pool.request()
    .input('user_id', sql.Int, userId)
    .query(`SELECT TOP 1 e.id FROM employee e LEFT JOIN users u ON u.emp_id = e.id WHERE (u.id = @user_id OR e.user_code_id = @user_id) AND ISNULL(e.restrict_warehouse,0) = 1`);
  if (emp.recordset.length === 0) return null;

  const wh = await pool.request().query(`SELECT id, warehouse_name FROM warehouses WHERE is_restricted = 1`);
  const restrictedMap = new Map(wh.recordset.map(w => [String(w.id), w.warehouse_name]));
  if (restrictedMap.size === 0) return null;

  const oldMap = new Map((oldItems || []).map(i => [String(i.id), String(i.warehouse_id ?? '')]));

  for (const item of items || []) {
    if (item.is_deleted) continue;
    const wid = String(item.warehouse_id ?? '');
    if (!restrictedMap.has(wid)) continue;
    if (item.id && oldMap.get(String(item.id)) === wid) continue;
    return `Warehouse '${restrictedMap.get(wid)}' is not allowed for your user Login.`;
  }
  return null;
};

const getAllowedWarehouseIds = async (userId, req) => {
  const pool = await getConnection(req);
  const emp = await pool.request()
    .input('user_id', sql.Int, userId)
    .query(`SELECT TOP 1 e.warehouse_id FROM employee e LEFT JOIN users u ON u.emp_id = e.id WHERE (u.id = @user_id OR e.user_code_id = @user_id) AND e.warehouse_id IS NOT NULL AND LTRIM(RTRIM(e.warehouse_id)) <> ''`);
  if (emp.recordset.length === 0) return [];
  return String(emp.recordset[0].warehouse_id)
    .split(',')
    .map(x => parseInt(x.trim(), 10))
    .filter(n => !isNaN(n));
};

// Peedampalli is always a valid default warehouse for every user,
// regardless of their assigned warehouse list.
const PEEDAMPALLI_WAREHOUSE_ID = 8;

const checkAllowedWarehouse = async (userId, items, oldItems, req) => {
  const allowed = await getAllowedWarehouseIds(userId, req);
  if (allowed.length === 0) return null;

  const oldMap = new Map((oldItems || []).map(i => [String(i.id), String(i.warehouse_id ?? '')]));

  for (const item of items || []) {
    if (item.is_deleted || !item.item_id) continue;
    const wid = Number(item.warehouse_id);
    if (!wid) continue;
    if (wid === PEEDAMPALLI_WAREHOUSE_ID) continue;
    if (allowed.includes(wid)) continue;
    if (item.id && oldMap.get(String(item.id)) === String(item.warehouse_id)) continue;
    return 'You can use only the warehouses assigned to your user.';
  }
  return null;
};

module.exports = { checkRestrictedWarehouse, getAllowedWarehouseIds, checkAllowedWarehouse };