const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  provider: { type: String, enum: ['AWS', 'Azure', 'GCP'], required: true },
  serviceName: { type: String, required: true, trim: true },
  description: { type: String, default: '', trim: true },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });

serviceSchema.index({ provider: 1, serviceName: 1 }, { unique: true });
module.exports = mongoose.model('CloudService', serviceSchema);

