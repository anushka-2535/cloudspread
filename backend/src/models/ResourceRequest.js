const mongoose = require('mongoose');

const resourceRequestSchema = new mongoose.Schema({
  provider: { type: String, enum: ['AWS', 'Azure', 'GCP'], required: true },
  service: { type: mongoose.Schema.Types.ObjectId, ref: 'CloudService', required: true },
  estimatedMonthlyCost: { type: Number, required: true, min: 0.01 },
  department: { type: String, required: true, trim: true, maxlength: 80 },
  justification: { type: String, required: true, trim: true, minlength: 8, maxlength: 1000 },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending', required: true },
  reviewNote: { type: String, trim: true, maxlength: 1000, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
  budgetSnapshot: {
    month: Number,
    year: Number,
    budgetAmount: Number,
    projectedBeforeApproval: Number,
    projectedAfterApproval: Number,
    exceeded: Boolean
  }
}, { timestamps: true });

resourceRequestSchema.index({ requestedBy: 1, status: 1, createdAt: -1 });
resourceRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('ResourceRequest', resourceRequestSchema);
