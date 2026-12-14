import { useEffect, useState } from 'react';
import { ShieldCheck, AlertTriangle, QrCode, FileClock, CheckCircle2, Flag, Lock, Building2, PlusCircle } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const initialProject = params.get('project');

  const [tab, setTab] = useState(initialProject ? 'CITIZEN_QR' : 'COMMAND');
  const [data, setData] = useState(null);
  const [selectedCode, setSelectedCode] = useState(initialProject || 'TN-CHN-W142');
  const [qrProject, setQrProject] = useState(null);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');

  // Simulator state for CM/Collector View
  const [simCode, setSimCode] = useState('TN-CHN-W089');
  const [simStage, setSimStage] = useState('LED Pole & Underground Cable Audit');
  const [simAmt, setSimAmt] = useState('500000');
  const [simStatus, setSimStatus] = useState('');

  const loadDashboard = async () => {
    try {
      const res = await fetch(`${API}/dashboard`);
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    }
  };

  const loadProject = async (code) => {
    try {
      const res = await fetch(`${API}/project/${code}`);
      const json = await res.json();
      setQrProject(json);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (tab === 'CITIZEN_QR') loadProject(selectedCode);
  }, [tab, selectedCode]);

  const releaseMilestone = async () => {
    setSimStatus('Generating SHA-256 block...');
    const res = await fetch(`${API}/project/${simCode}/milestone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: simStage, releasedAmount: Number(simAmt) })
    });
    const json = await res.json();
    if (json.ok) {
      setSimStatus(`🔒 Locked Hash: ${json.newHash.slice(0, 24)}...`);
      loadDashboard();
    }
  };

  const submitVerification = async (verdict) => {
    setMsg('Recording on tamper-proof ledger...');
    await fetch(`${API}/project/${selectedCode}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        verdict,
        note: note || (verdict === 'VERIFIED' ? 'Road quality verified on site' : 'Surface thickness mismatch reported'),
        gpsCoords: '12.9761, 80.2212 (Verified GPS)'
      })
    });
    setNote('');
    setMsg(verdict === 'VERIFIED' ? '✅ Citizen verification recorded!' : '🚨 Issue flagged to Collector Dashboard!');
    loadProject(selectedCode);
    loadDashboard();
  };

  const qrDeepLink = `${window.location.origin}/?project=${selectedCode}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(qrDeepLink)}`;
  const card = { background: '#111622', border: '1px solid #222b3d', borderRadius: 12, padding: 14, marginBottom: 12 };

  return (
    <div style={{ background: '#090d16', color: '#f1f5f9', minHeight: '100vh', fontFamily: 'system-ui, sans-serif', padding: '14px', maxWidth: 520, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={20} color="#10b981" /> OpenGov Audit Ledger
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8' }}>Tamil Nadu Anti-Corruption & Live Transparency MVP</div>
        </div>
        <span style={{ fontSize: 10, background: '#064e3b', color: '#34d399', padding: '4px 8px', borderRadius: 99, fontWeight: 600 }}>
          SHA-256 LIVE
        </span>
      </div>

      {/* Mode Switcher */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
        <button
          onClick={() => setTab('COMMAND')}
          style={{
            padding: '10px', borderRadius: 10, border: 'none', fontWeight: 600, fontSize: 13, cursor: 'pointer',
            background: tab === 'COMMAND' ? '#2563eb' : '#1e293b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
          }}
        >
          <Building2 size={16} /> CM / Collector View
        </button>
        <button
          onClick={() => setTab('CITIZEN_QR')}
          style={{
            padding: '10px', borderRadius: 10, border: 'none', fontWeight: 600, fontSize: 13, cursor: 'pointer',
            background: tab === 'CITIZEN_QR' ? '#059669' : '#1e293b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
          }}
        >
          <QrCode size={16} /> Citizen QR Scan
        </button>
      </div>

      {/* TAB 1: CM / COLLECTOR COMMAND CENTER */}
      {tab === 'COMMAND' && data && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
            <div style={card}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Transparency Index</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#10b981' }}>{data.summary.transparencyScore}/100</div>
            </div>
            <div style={card}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>AI Red Alerts</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#ef4444' }}>{data.summary.activeRedAlerts} Active</div>
            </div>
            <div style={card}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Sanctioned Funds</div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>₹{(data.summary.totalSanctioned / 100000).toFixed(1)} Lakhs</div>
            </div>
            <div style={card}>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Hash-Verified Released</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#38bdf8' }}>₹{(data.summary.totalReleased / 100000).toFixed(1)} Lakhs</div>
            </div>
          </div>

          {/* Live Smart-Contract Milestone Hash Simulator */}
          <div style={card}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <PlusCircle size={16} /> Release Milestone & Lock Hash (Live Demo)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 6 }}>
              <select
                value={simCode}
                onChange={(e) => setSimCode(e.target.value)}
                style={{ padding: 8, borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #334155', fontSize: 12 }}
              >
                <option value="TN-CHN-W089">TN-CHN-W089</option>
                <option value="TN-MDU-W024">TN-MDU-W024</option>
                <option value="TN-CHN-W142">TN-CHN-W142</option>
              </select>
              <input
                type="number"
                value={simAmt}
                onChange={(e) => setSimAmt(e.target.value)}
                placeholder="Amount ₹"
                style={{ padding: 8, borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #334155', fontSize: 12 }}
              />
            </div>
            <input
              value={simStage}
              onChange={(e) => setSimStage(e.target.value)}
              placeholder="Milestone stage description"
              style={{ width: '100%', boxSizing: 'border-box', padding: 8, borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #334155', fontSize: 12, marginBottom: 8 }}
            />
            <button
              onClick={releaseMilestone}
              style={{ width: '100%', padding: 10, borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
            >
              Approve Inspection & Chain SHA-256 Block
            </button>
            {simStatus && <div style={{ fontSize: 11, color: '#34d399', marginTop: 6, wordBreak: 'break-all' }}>{simStatus}</div>}
          </div>

          {/* AI Anomaly Radar */}
          <div style={card}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#f87171', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <AlertTriangle size={16} /> AI Bribe & Anomaly Radar
            </div>
            {data.alerts.map((a, i) => (
              <div key={i} style={{ background: '#1c1219', borderLeft: '3px solid #ef4444', padding: 10, borderRadius: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, color: '#fca5a5' }}>
                  <span>{a.type}</span>
                  <span>{a.severity}</span>
                </div>
                <div style={{ fontSize: 12, marginTop: 4 }}>{a.summary}</div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Entity: {a.entity} • {a.district}</div>
              </div>
            ))}
          </div>

          {/* Zero-Delay File SLA Tracker */}
          <div style={card}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fbbf24', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <FileClock size={16} /> Zero-Delay File SLA Escalations
            </div>
            {data.files.map((f) => (
              <div key={f.ackId} style={{ borderBottom: '1px solid #1e293b', padding: '8px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>{f.ackId} — {f.serviceType}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>{f.officeName} • {f.officerName}</div>
                </div>
                <span style={{
                  fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 99,
                  background: f.status === 'APPROVED' ? '#064e3b' : '#7f1d1d',
                  color: f.status === 'APPROVED' ? '#34d399' : '#fca5a5'
                }}>
                  {f.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: CITIZEN STREET QR AUDIT */}
      {tab === 'CITIZEN_QR' && (
        <div>
          <div style={card}>
            <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>Select or Scan Ward Project Board QR:</div>
            <select
              value={selectedCode}
              onChange={(e) => { setSelectedCode(e.target.value); setMsg(''); }}
              style={{ width: '100%', padding: 10, borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #334155', fontSize: 13, marginBottom: 10 }}
            >
              <option value="TN-CHN-W142">TN-CHN-W142 — Velachery Main Rd & Drain</option>
              <option value="TN-CHN-W089">TN-CHN-W089 — Anna Nagar Smart LED (Inflated Alert)</option>
              <option value="TN-MDU-W024">TN-MDU-W024 — Madurai South PHC Upgrade</option>
            </select>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#0b111e', padding: 10, borderRadius: 10 }}>
              <img src={qrImageUrl} alt="Project QR" style={{ width: 84, height: 84, borderRadius: 6, background: '#fff', padding: 4 }} />
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#34d399' }}>Street-Board Public Audit QR</div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Scan with any phone camera to open direct ward ledger:</div>
                <div style={{ fontSize: 10, color: '#38bdf8', marginTop: 4, wordBreak: 'break-all' }}>{qrDeepLink}</div>
              </div>
            </div>
          </div>

          {qrProject && (
            <>
              <div style={card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: '#38bdf8', fontWeight: 700 }}>{qrProject.projectCode}</span>
                  <span style={{ fontSize: 11, background: '#1e293b', padding: '2px 8px', borderRadius: 6 }}>{qrProject.status}</span>
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>{qrProject.title}</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{qrProject.ward}, {qrProject.district}</div>
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #1e293b', fontSize: 12 }}>
                  <div>Contractor: <strong>{qrProject.contractorName}</strong></div>
                  <div>Sanctioned: <strong>₹{qrProject.sanctionedAmount.toLocaleString()}</strong> (PWD Benchmark: ₹{qrProject.benchmarkRate.toLocaleString()})</div>
                  <div>Total Released: <strong style={{ color: '#38bdf8' }}>₹{qrProject.releasedAmount.toLocaleString()}</strong></div>
                </div>
              </div>

              <div style={card}>
                <div style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <Lock size={15} color="#34d399" /> Tamper-Proof Milestone Chain ({qrProject.milestones.length} Blocks)
                </div>
                {qrProject.milestones.map((m, idx) => (
                  <div key={idx} style={{ background: '#0b111e', border: '1px solid #1e293b', padding: 10, borderRadius: 8, marginBottom: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>Block #{idx + 1}: {m.stage}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>Released: ₹{m.releasedAmount.toLocaleString()} • GPS: {m.gpsCoords}</div>
                    <div style={{ fontSize: 11, color: '#34d399', marginTop: 3 }}>
                      👍 {m.citizenVerifiedCount} Citizens Verified • 🚩 {m.citizenFlags} Flags
                    </div>
                    <div style={{ fontSize: 10, color: '#64748b', marginTop: 4, wordBreak: 'break-all' }}>
                      Prev: {m.prevHash.slice(0, 14)}... → Hash: {m.recordHash.slice(0, 22)}...
                    </div>
                  </div>
                ))}
              </div>

              <div style={card}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Public Field Audit (Your Voice)</div>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional note (e.g., Road thickness looks good / Pothole found)"
                  style={{ width: '100%', boxSizing: 'border-box', padding: 9, borderRadius: 8, background: '#1e293b', border: '1px solid #334155', color: '#fff', fontSize: 12, marginBottom: 8 }}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    onClick={() => submitVerification('VERIFIED')}
                    style={{ background: '#059669', color: '#fff', border: 'none', padding: 10, borderRadius: 8, fontWeight: 700, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                  >
                    <CheckCircle2 size={15} /> Verify Quality
                  </button>
                  <button
                    onClick={() => submitVerification('ISSUE_REPORTED')}
                    style={{ background: '#dc2626', color: '#fff', border: 'none', padding: 10, borderRadius: 8, fontWeight: 700, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                  >
                    <Flag size={15} /> Flag Issue
                  </button>
                </div>
                {msg && <div style={{ fontSize: 12, color: '#38bdf8', marginTop: 8, textAlign: 'center' }}>{msg}</div>}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
