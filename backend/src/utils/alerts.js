const Budget = require('../models/Budget');
const Expense = require('../models/Expense');
const Alert = require('../models/Alert');

async function recalculateAlert(month, year) {
  const budget = await Budget.findOne({ month, year });
  if (!budget) return;
  const expenses = await Expense.aggregate([
    { $match: { billingMonth: month, billingYear: year } },
    { $group: { _id: null, spending: { $sum: '$amount' } } }
  ]);
  const spending = expenses[0]?.spending || 0;
  const utilization = budget.amount > 0 ? (spending / budget.amount) * 100 : 0;
  const level = utilization >= 100 ? 'Exceeded' : utilization >= 90 ? 'Critical' : utilization >= 75 ? 'Warning' : 'Normal';
  const status = utilization >= 75 ? 'Active' : 'Resolved';
  const message = level === 'Exceeded'
    ? 'Monthly spending has reached or exceeded the budget.'
    : level === 'Critical'
      ? 'Monthly spending is at 90% or more of the budget.'
      : level === 'Warning'
        ? 'Monthly spending has reached 75% of the budget.'
        : 'Monthly spending is below 75% of the budget.';
  await Alert.findOneAndUpdate(
    { month, year },
    { level, threshold: level, utilization, budgetAmount: budget.amount, spending, budget: budget._id, status, message, resolvedAt: status === 'Resolved' ? new Date() : null },
    { upsert: true, returnDocument: 'after' }
  );
}

module.exports = { recalculateAlert };
