const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  provider: { type: String, enum: ['AWS', 'Azure', 'GCP'], required: true },
  service: { type: mongoose.Schema.Types.ObjectId, ref: 'CloudService', required: true },
  amount: { type: Number, required: true, min: 0.01 },
  currency: { type: String, enum: ['INR'], default: 'INR', required: true },
  expenseDate: { type: Date, required: true },
  billingMonth: { type: Number, required: true, min: 1, max: 12 },
  billingYear: { type: Number, required: true, min: 2000 },
  billingPeriod: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
  description: { type: String, default: '', trim: true },
  department: { type: String, required: true, trim: true, default: 'Unassigned', maxlength: 80 },
  resourceRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ResourceRequest', default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  source: { type: String, enum: ['Manual', 'CSV'], default: 'Manual', required: true },
  importBatchId: { type: String, default: null },
  importFileHash: { type: String, default: null },
  demoKey: { type: String, default: null },
  isDemo: { type: Boolean, default: false }
}, { timestamps: true });

expenseSchema.index({ billingYear: 1, billingMonth: 1, expenseDate: -1 });
expenseSchema.index({ demoKey: 1 }, { unique: true, partialFilterExpression: { demoKey: { $type: 'string' } } });
module.exports = mongoose.model('Expense', expenseSchema);

