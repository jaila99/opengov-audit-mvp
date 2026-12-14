const express = require('express');
const router = express.Router();
const PublicProject = require('../models/PublicProject');
const CitizenFile = require('../models/CitizenFile');
const { createAuditHash, evaluateAuditAlerts } = require('../utils/auditEngine');

// Seed realistic Chennai/TN demo data
router.post('/seed', async (req, res) => {
  try {
    await PublicProject.deleteMany({});
    await CitizenFile.deleteMany({});

    const m1Hash = createAuditHash('GENESIS', { code: 'TN-CHN-W142', stage: 'Base Layer', amt: 1200000 });
    const m2Hash = createAuditHash(m1Hash, { code: 'TN-CHN-W142', stage: 'Bitumen Topcoat', amt: 1800000 });

    const projects = await PublicProject.insertMany([
      {
        projectCode: 'TN-CHN-W142',
        title: 'Velachery Main Rd Stormwater Drain & BT Road',
        district: 'Chennai',
        ward: 'Ward 142 (Velachery)',
        contractorName: 'Kaveri Infra Builders',
        benchmarkRate: 2800000,
        sanctionedAmount: 3000000,
        releasedAmount: 3000000,
        status: 'COMPLETED',
        milestones: [
          { stage: 'Excavation & Base Layer', releasedAmount: 1200000, gpsCoords: '12.9756, 80.2207', citizenVerifiedCount: 34, prevHash: 'GENESIS', recordHash: m1Hash },
          { stage: 'Final Bitumen Topcoat', releasedAmount: 1800000, gpsCoords: '12.9761, 80.2212', citizenVerifiedCount: 28, prevHash: m1Hash, recordHash: m2Hash }
        ]
      },
      {
        projectCode: 'TN-CHN-W089',
        title: 'Anna Nagar 4th Ave Smart LED & Footpath',
        district: 'Chennai',
        ward: 'Ward 89 (Anna Nagar)',
        contractorName: 'Kaveri Infra Builders',
        benchmarkRate: 1500000,
        sanctionedAmount: 2150000,
        releasedAmount: 1000000,
        status: 'IN_PROGRESS',
        milestones: [
          { stage: 'Trenching & Ducting', releasedAmount: 1000000, gpsCoords: '13.0850, 80.2101', citizenVerifiedCount: 11, prevHash: 'GENESIS', recordHash: createAuditHash('GENESIS', { code: 'TN-CHN-W089', amt: 1000000 }) }
        ]
      },
      {
        projectCode: 'TN-MDU-W024',
        title: 'Madurai South Primary Health Center Upgrade',
        district: 'Madurai',
        ward: 'Ward 24',
        contractorName: 'Vaigai Civil Works',
        benchmarkRate: 4000000,
        sanctionedAmount: 4100000,
        releasedAmount: 2000000,
        status: 'IN_PROGRESS',
        milestones: [
          { stage: 'Roof Waterproofing & Ward Tile', releasedAmount: 2000000, gpsCoords: '9.9195, 78.1193', citizenVerifiedCount: 42, prevHash: 'GENESIS', recordHash: createAuditHash('GENESIS', { code: 'TN-MDU-W024', amt: 2000000 }) }
        ]
      }
    ]);

    const now = Date.now();
    const files = await CitizenFile.insertMany([
      {
        ackId: 'TN-PATTA-8841',
        citizenName: 'Karthik S.',
        serviceType: 'Online Patta Name Transfer',
        district: 'Chennai',
        officeName: 'Sholinganallur Taluk Office',
        officerName: 'R. Murugan (Deputy Tahsildar)',
        submittedAt: new Date(now - 9 * 86400000),
        slaDeadline: new Date(now - 4 * 86400000),
        status: 'ESCALATED',
        recordHash: createAuditHash('GENESIS', { ackId: 'TN-PATTA-8841' })
      },
      {
        ackId: 'TN-BLDG-3109',
        citizenName: 'Meena Devi',
        serviceType: 'Residential Building Plan Approval',
        district: 'Coimbatore',
        officeName: 'Coimbatore Corp Zone-2',
        officerName: 'S. Prakash (AE)',
        submittedAt: new Date(now - 5 * 86400000),
        slaDeadline: new Date(now - 2 * 86400000),
        status: 'PENDING',
        recordHash: createAuditHash('GENESIS', { ackId: 'TN-BLDG-3109' })
      },
      {
        ackId: 'TN-CERT-5520',
        citizenName: 'Arun Kumar',
        serviceType: 'MSME Trade License Renewal',
        district: 'Chennai',
        officeName: 'Ambattur Zone Office',
        officerName: 'K. Kavitha',
        submittedAt: new Date(now - 1 * 86400000),
        slaDeadline: new Date(now + 2 * 86400000),
        status: 'APPROVED',
        recordHash: createAuditHash('GENESIS', { ackId: 'TN-CERT-5520' })
      }
    ]);

    res.json({ ok: true, projectsCount: projects.length, filesCount: files.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CM / Collector Command Dashboard Overview
router.get('/dashboard', async (req, res) => {
  try {
    const projects = await PublicProject.find({});
    const files = await CitizenFile.find({});
    const alerts = evaluateAuditAlerts(projects, files);

    const totalSanctioned = projects.reduce((sum, p) => sum + p.sanctionedAmount, 0);
    const totalReleased = projects.reduce((sum, p) => sum + p.releasedAmount, 0);

    res.json({
      summary: {
        totalProjects: projects.length,
        totalSanctioned,
        totalReleased,
        activeRedAlerts: alerts.length,
        transparencyScore: Math.max(40, 100 - alerts.length * 12)
      },
      alerts,
      projects,
      files
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public Citizen QR Audit Lookup
router.get('/project/:code', async (req, res) => {
  try {
    const project = await PublicProject.findOne({ projectCode: req.params.code.toUpperCase() });
    if (!project) return res.status(404).json({ error: 'Project QR not found' });
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Smart-Contract Milestone Release (Appends SHA-256 Hash Chained to Previous Block)
router.post('/project/:code/milestone', async (req, res) => {
  try {
    const { stage, releasedAmount, gpsCoords } = req.body;
    const project = await PublicProject.findOne({ projectCode: req.params.code.toUpperCase() });
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const amt = Number(releasedAmount) || 500000;
    const prevHash = project.milestones.length > 0
      ? project.milestones[project.milestones.length - 1].recordHash
      : 'GENESIS';

    const recordHash = createAuditHash(prevHash, {
      code: project.projectCode,
      stage: stage || 'Stage Verification',
      amt,
      ts: Date.now()
    });

    project.milestones.push({
      stage: stage || `Phase ${project.milestones.length + 1} Inspection`,
      releasedAmount: amt,
      gpsCoords: gpsCoords || '13.0827, 80.2707',
      citizenVerifiedCount: 1,
      prevHash,
      recordHash
    });

    project.releasedAmount += amt;
    if (project.releasedAmount >= project.sanctionedAmount) {
      project.status = 'COMPLETED';
    }

    await project.save();
    res.json({ ok: true, newHash: recordHash, project });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Citizen Field Verification / Issue Report
router.post('/project/:code/verify', async (req, res) => {
  try {
    const { verdict, note, gpsCoords } = req.body;
    const project = await PublicProject.findOne({ projectCode: req.params.code.toUpperCase() });
    if (!project) return res.status(404).json({ error: 'Project not found' });

    project.citizenReports.push({ verdict, note, gpsCoords });
    if (project.milestones.length > 0) {
      const last = project.milestones[project.milestones.length - 1];
      if (verdict === 'VERIFIED') last.citizenVerifiedCount += 1;
      else last.citizenFlags += 1;
    }

    await project.save();
    res.json({ ok: true, project });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
