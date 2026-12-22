const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  month: { type: Number, required: true, min: 1, max: 12 },
  year: { type: Number, required: true, min: 2000 },
  level: { type: String, enum: ['Normal', 'Warning', 'Critical', 'Exceeded'], required: true },
  utilization: { type: Number, required: true },
  budgetAmount: { type: Number, required: true },
  spending: { type: Number, required: true },
  acknowledged: { type: Boolean, default: false }
  ,budget: { type: mongoose.Schema.Types.ObjectId, ref: 'Budget', default: null },
  status: { type: String, enum: ['Active', 'Resolved'], default: 'Active' },
  threshold: { type: String, enum: ['Normal', 'Warning', 'Critical', 'Exceeded'], required: true },
  message: { type: String, default: '' },
  resolvedAt: { type: Date, default: null }
}, { timestamps: true });

alertSchema.index({ month: 1, year: 1 }, { unique: true });
module.exports = mongoose.model('Alert', alertSchema);

