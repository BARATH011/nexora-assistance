const { differenceInMonths, parseISO } = require('date-fns');

const MONTHLY_ACCRUAL_RATE = 2.5; // 2.5 days per month

/**
 * Calculates the current leave balance based on the last balance check date.
 * @param {string|Date} lastCheckDate - Date of the last leave balance check (string in ISO format or Date object).
 * @param {number} previousBalance - Leave balance at the time of the last check.
 * @returns {number} - Updated leave balance.
 */
function calculateCurrentLeaveBalance(lastCheckDate, previousBalance) {
  const lastDate = typeof lastCheckDate === 'string' ? parseISO(lastCheckDate) : lastCheckDate;
  const currentDate = new Date();

  // Calculate months since the last balance check
  const monthsElapsed = differenceInMonths(currentDate, lastDate);

  // Calculate new leave accrued
  const newLeave = monthsElapsed * MONTHLY_ACCRUAL_RATE;

  // Return the updated balance
  return previousBalance + newLeave;
}

module.exports = {
  calculateCurrentLeaveBalance,
};
