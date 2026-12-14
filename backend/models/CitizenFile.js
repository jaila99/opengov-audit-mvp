const mongoose = require('mongoose');

const CitizenFileSchema = new mongoose.Schema({
  ackId: { type: String, unique: true, required: true },
  citizenName: String,
  serviceType: String,
  district: String,
  officeName: String,
  officerName: String,
  submittedAt: { type: Date, default: Date.now },
  slaDeadline: Date,
  status: { type: String, default: 'PENDING' }, // 'PENDING' | 'ESCALATED' | 'APPROVED'
  recordHash: String
});

module.exports = mongoose.model('CitizenFile', CitizenFileSchema);
