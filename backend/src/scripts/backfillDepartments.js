require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const connectDB = require('../config/db');
const User = require('../models/User');
const Expense = require('../models/Expense');

async function backfillDepartments() {
  await connectDB();
  await User.updateMany(
    { $or: [{ department: { $exists: false } }, { department: null }, { department: '' }] },
    { $set: { department: 'Engineering' } }
  );
  const expenses = await Expense.find({
    $or: [{ department: { $exists: false } }, { department: null }, { department: '' }]
  }).populate('createdBy', 'department');
  for (const expense of expenses) {
    const department = expense.source === 'CSV'
      ? 'Unassigned'
      : expense.createdBy?.department || 'Unassigned';
    await Expense.updateOne({ _id: expense._id }, { $set: { department } });
  }
  console.log(`Department backfill complete. Updated ${expenses.length} expense records.`);
}

backfillDepartments()
  .catch(error => {
    console.error('Department backfill failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
