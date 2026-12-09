/**
 * Handler for GET_EMPLOYEE_TARGET
 * Reuses Target.getTargetReport on employee_targets and sales_invoice.
 */
const { resolveEmployee } = require('../../../entityResolver');
const { getCurrentFinancialYear } = require('../../../dateResolver');
const { formatCurrency } = require('../../../formatters');
const Target = require('../../../../server/models/Target');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleEmployeeTarget(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.employee_target, { accessType: 'list' });
  if (!auth.allowed) return auth.response;

  const { pool, req, user } = context;
  const loggedInEmpId = user?.emp_id || req?.user?.emp_id || null;

  // 1. Resolve Employee
  const resolution = await resolveEmployee(params.employeeName, pool, loggedInEmpId);
  if (resolution.needsClarification) {
    return {
      reply: resolution.message,
      intent: 'GET_EMPLOYEE_TARGET',
      needsClarification: true,
      options: resolution.options
    };
  }
  if (resolution.notFound) {
    return {
      reply: resolution.message,
      intent: 'GET_EMPLOYEE_TARGET'
    };
  }

  const emp = resolution.match;

  // 2. Resolve Financial Year (e.g. '2026-2027')
  const currentFY = getCurrentFinancialYear();
  const financialYear = params.financialYear || currentFY.name;

  try {
    // 3. Call Target.getTargetReport model function
    const reportData = await Target.getTargetReport({
      financial_year: financialYear,
      employee_id: emp.id
    }, req);

    const rows = reportData?.reportRows || [];
    const empRow = rows.find(r => Number(r.employee_id) === Number(emp.id)) || rows[0];

    const empFullName = emp.name || `${emp.first_name || ''} ${emp.last_name || ''}`.trim();

    if (!empRow || empRow.annual_target === 0 && empRow.total_achieved === 0) {
      return {
        reply: `No target record is configured for **${empFullName}** for Financial Year **${financialYear}**.`,
        intent: 'GET_EMPLOYEE_TARGET',
        data: { employeeId: emp.id, financialYear, target: 0, achieved: 0 }
      };
    }

    const annualTarget = parseFloat(empRow.annual_target) || 0;
    const totalAchieved = parseFloat(empRow.total_achieved) || 0;
    const balance = Math.max(0, annualTarget - totalAchieved);
    const achievementPct = annualTarget > 0 ? ((totalAchieved / annualTarget) * 100).toFixed(1) : '100.0';

    const reply = `**${empFullName}** Target for FY **${financialYear}**: Target is **${formatCurrency(annualTarget)}**, Achieved is **${formatCurrency(totalAchieved)}** (${achievementPct}%), Balance to achieve is **${formatCurrency(balance)}**.`;

    const table = {
      columns: ['Employee', 'FY', 'Target', 'Achieved', 'Balance', 'Achievement %'],
      rows: [
        {
          'Employee': empFullName,
          'FY': financialYear,
          'Target': formatCurrency(annualTarget),
          'Achieved': formatCurrency(totalAchieved),
          'Balance': formatCurrency(balance),
          'Achievement %': `${achievementPct}%`
        }
      ]
    };

    return {
      reply,
      intent: 'GET_EMPLOYEE_TARGET',
      data: {
        employeeId: emp.id,
        employeeName: empFullName,
        financialYear,
        annualTarget,
        totalAchieved,
        balance,
        achievementPct: Number(achievementPct)
      },
      table
    };
  } catch (error) {
    console.error('[Nexora Chatbot] Target handler error:', error.message);
    throw error;
  }
}

module.exports = {
  handle: handleEmployeeTarget
};
