const crypto = require('crypto');

function createAuditHash(prevHash, payload) {
  const raw = `${prevHash || 'GENESIS'}|${JSON.stringify(payload)}`;
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function evaluateAuditAlerts(projects, files) {
  const alerts = [];
  const contractorWins = {};

  projects.forEach((p) => {
    contractorWins[p.contractorName] = (contractorWins[p.contractorName] || 0) + 1;

    // 1. Rate Inflation (>15% above district benchmark)
    if (p.benchmarkRate && p.sanctionedAmount > p.benchmarkRate * 1.15) {
      const overPct = (((p.sanctionedAmount - p.benchmarkRate) / p.benchmarkRate) * 100).toFixed(1);
      alerts.push({
        type: 'RATE_INFLATION',
        severity: 'CRITICAL',
        district: p.district,
        ward: p.ward,
        entity: p.contractorName,
        summary: `${p.projectCode}: Sanctioned ₹${p.sanctionedAmount.toLocaleString()} is +${overPct}% above PWD benchmark`
      });
    }
  });

  // 2. Contractor Monopoly (>40% of ward tenders)
  Object.entries(contractorWins).forEach(([name, count]) => {
    if (projects.length >= 3 && count / projects.length > 0.4) {
      alerts.push({
        type: 'CONTRACTOR_MONOPOLY',
        severity: 'HIGH',
        district: 'Chennai',
        ward: 'Multiple Wards',
        entity: name,
        summary: `${name} won ${count}/${projects.length} recent tenders (${Math.round((count / projects.length) * 100)}%)`
      });
    }
  });

  // 3. Stalled Citizen Files (Past SLA deadline)
  const now = new Date();
  files.forEach((f) => {
    if (f.status !== 'APPROVED' && new Date(f.slaDeadline) < now) {
      const hrsLate = Math.round((now - new Date(f.slaDeadline)) / 36e5);
      alerts.push({
        type: 'FILE_STALLED',
        severity: hrsLate > 72 ? 'CRITICAL' : 'HIGH',
        district: f.district,
        ward: f.officeName,
        entity: f.officerName,
        summary: `${f.ackId} (${f.serviceType}) overdue by ${hrsLate}h at ${f.officeName}`
      });
    }
  });

  return alerts;
}

module.exports = { createAuditHash, evaluateAuditAlerts };
