const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
  month: { type: Number, required: true, min: 1, max: 12 },
  year: { type: Number, required: true, min: 2000 },
  amount: { type: Number, required: true, min: 0.01 },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

budgetSchema.index({ month: 1, year: 1 }, { unique: true });
module.exports = mongoose.model('Budget', budgetSchema);

