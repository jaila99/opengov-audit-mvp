const mongoose = require('mongoose');

const MilestoneSchema = new mongoose.Schema({
  stage: String,
  releasedAmount: Number,
  gpsCoords: String,
  citizenVerifiedCount: { type: Number, default: 0 },
  citizenFlags: { type: Number, default: 0 },
  verifiedAt: { type: Date, default: Date.now },
  prevHash: String,
  recordHash: String
});

const PublicProjectSchema = new mongoose.Schema({
  projectCode: { type: String, unique: true, required: true },
  title: String,
  district: String,
  ward: String,
  contractorName: String,
  benchmarkRate: Number,
  sanctionedAmount: Number,
  releasedAmount: { type: Number, default: 0 },
  status: { type: String, default: 'IN_PROGRESS' },
  milestones: [MilestoneSchema],
  citizenReports: [
    {
      note: String,
      gpsCoords: String,
      verdict: String, // 'VERIFIED' | 'ISSUE_REPORTED'
      createdAt: { type: Date, default: Date.now }
    }
  ]
});

module.exports = mongoose.model('PublicProject', PublicProjectSchema);
