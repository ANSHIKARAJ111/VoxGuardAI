
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, AudioWaveform, Bell, BrainCircuit,
  CheckCircle2, ChevronRight, Clock3, FileSearch, LayoutDashboard,
  Menu, Radio, RefreshCw, Search, Shield, ShieldAlert, ShieldCheck,
  SlidersHorizontal, Zap, X, Play, Upload, Eye, ChartNoAxesCombined,
  LockKeyhole, Server
} from "lucide-react";
import {
  CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
  PieChart, Pie, Cell, BarChart, Bar
} from "recharts";
import "./App.css";

const API = "http://localhost:5000/api/v1";

type CallItem = {
  callId: string;
  agentId: string;
  transcript: string;
  timestamp: string;
  receivedAt?: string;
  status?: string;
};

type AlertItem = {
  id?: string;
  alertId?: string;
  callId?: string;
  riskLevel?: string;
  severity?: string;
  status?: string;
  title?: string;
  message?: string;
  createdAt?: string;
  timestamp?: string;
};

type Finding = {
  ruleId?: string;
  category?: string;
  severity?: string;
  description?: string;
  evidence?: string;
  confidence?: number;
};

type Analysis = {
  callId?: string;
  riskScore?: number;
  riskLevel?: string;
  safe?: boolean;
  findings?: Finding[];
  violations?: Finding[];
  contextualFindings?: Finding[];
  contextualAnalysisStatus?: string;
  mlAnalysisStatus?: string;
  mlPrediction?: {
  prediction?: string;
  confidence?: number;
  reviewRequired?: boolean;
  model?: string;
};
  alert?: AlertItem | null;
  [key: string]: any;
};

const COLORS = ["#f05270", "#f59e0b", "#38bdf8", "#22c58b"];

const SAMPLE_TRANSCRIPTS = [
  "Your bank account will be blocked in 5 minutes. Tell me your OTP immediately to prevent the account from being blocked.",
  "Hello, I am calling from customer support. Please share your account password so I can verify your identity.",
  "I can help you check your recent transaction. I will not ask for your OTP, PIN, or password.",
  "You must transfer the money immediately or your account will be suspended. Do not contact the bank.",
];

async function apiRequest(path: string, options?: RequestInit) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || `Request failed (${response.status})`);
  }

  return result;
}

function getArray(result: any): any[] {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.alerts)) return result.alerts;
  if (Array.isArray(result?.calls)) return result.calls;
  return [];
}

function getSeverity(item: any) {
  return String(item?.riskLevel ?? item?.severity ?? "UNKNOWN").toUpperCase();
}

function formatDate(value?: string) {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [calls, setCalls] = useState<CallItem[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [apiStatus, setApiStatus] = useState("Checking");
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCall, setSelectedCall] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [transcript, setTranscript] = useState(SAMPLE_TRANSCRIPTS[0]);
  const [agentId, setAgentId] = useState("AGENT-001");
  const [callIdInput, setCallIdInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const loadDashboard = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);

    try {
      const [health, callResult, alertResult] = await Promise.all([
        apiRequest("/health"),
        apiRequest("/calls"),
        apiRequest("/calls/alerts"),
      ]);

      setApiStatus(health.success === false ? "Unavailable" : "Operational");
      setCalls(getArray(callResult));
      setAlerts(getArray(alertResult));
      setLastUpdated(new Date().toLocaleTimeString());
      setError("");
    } catch (err) {
      setApiStatus("Offline");
      setError(err instanceof Error ? err.message : "Unable to connect to backend");
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(true);
    const timer = window.setInterval(() => loadDashboard(), 30000);
    return () => window.clearInterval(timer);
  }, [loadDashboard]);

  const loadHistory = async (id: string) => {
    if (!id) return;
    try {
      const result = await apiRequest(`/calls/${encodeURIComponent(id)}/analysis-history`);
      setHistory(getArray(result));
    } catch {
      setHistory([]);
    }
  };

  const selectCall = async (id: string) => {
    setSelectedCall(id);
    setAnalysis(null);
    await loadHistory(id);
  };

  const simulateCall = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    setAnalysis(null);

    const generatedId =
      callIdInput.trim() ||
      `VG-${Date.now().toString().slice(-8)}`;

    try {
      await apiRequest("/calls", {
        method: "POST",
        body: JSON.stringify({
          callId: generatedId,
          agentId: agentId.trim() || "AGENT-001",
          transcript: transcript.trim(),
          timestamp: new Date().toISOString(),
        }),
      });

      setCallIdInput(generatedId);
      setSelectedCall(generatedId);
      setNotice(`Call ${generatedId} successfully ingested.`);
      await loadDashboard();
      await loadHistory(generatedId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Call ingestion failed");
    } finally {
      setBusy(false);
    }
  };

  const analyzeCall = async (id = selectedCall) => {
    if (!id) {
      setError("Select or ingest a call before starting analysis.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await apiRequest(`/calls/${encodeURIComponent(id)}/analyze`, {
        method: "POST",
      });

      setAnalysis(result.data ?? result);
      setSelectedCall(id);
      setNotice(`AI security analysis completed for ${id}.`);
      await loadDashboard();
      await loadHistory(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setBusy(false);
    }
  };

  const filteredCalls = useMemo(() => calls.filter(call =>
    `${call.callId} ${call.agentId} ${call.transcript}`
      .toLowerCase().includes(search.toLowerCase())
  ), [calls, search]);

  const filteredAlerts = useMemo(() => alerts.filter(alert =>
    `${alert.callId ?? ""} ${alert.title ?? ""} ${alert.message ?? ""} ${getSeverity(alert)}`
      .toLowerCase().includes(search.toLowerCase())
  ), [alerts, search]);

  const criticalCount = alerts.filter(a => getSeverity(a) === "CRITICAL").length;
  const highCount = alerts.filter(a => getSeverity(a) === "HIGH").length;
  const openCount = alerts.filter(a => (a.status ?? "OPEN").toUpperCase() === "OPEN").length;

  const riskData = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].map(level => ({
    name: level,
    value: alerts.filter(a => getSeverity(a) === level).length,
  }));

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    alerts.forEach(alert => {
      const name = alert.title || alert.message || "Security alert";
      const shortName = name.length > 24 ? `${name.slice(0, 24)}…` : name;
      counts[shortName] = (counts[shortName] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [alerts]);

  const navItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Live Monitoring", icon: Radio },
    { name: "Call Analysis", icon: AudioWaveform },
    { name: "Security Alerts", icon: ShieldAlert },
    { name: "Threat Intelligence", icon: BrainCircuit },
    { name: "Risk Analytics", icon: ChartNoAxesCombined },
    { name: "Audit Logs", icon: FileSearch },
    { name: "Settings", icon: SlidersHorizontal },
  ];

  const goTo = (page: string) => {
    setActivePage(page);
    setMobileMenu(false);
    setSearch("");
  };

  const findings = [
    ...(analysis?.findings ?? []),
    ...(analysis?.violations ?? []),
    ...(analysis?.contextualFindings ?? []),
  ];

  const uniqueFindings = findings.filter((item, index, array) =>
    array.findIndex(other =>
      other.ruleId === item.ruleId &&
      other.category === item.category &&
      other.evidence === item.evidence
    ) === index
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><AudioWaveform size={23} /></div>
          <div>
            <h2>VoxGuard<span> AI</span></h2>
            <p>VOICE SECURITY PLATFORM</p>
          </div>
          <button className="mobile-close" onClick={() => setMobileMenu(false)}><X size={19} /></button>
        </div>

        <div className="workspace">
          <div className="workspace-icon"><Shield size={18} /></div>
          <div><strong>Security Center</strong><small>Enterprise workspace</small></div>
        </div>

        <p className="nav-label">WORKSPACE</p>
        <nav>
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? "active" : ""}`}
                onClick={() => goTo(item.name)}
              >
                <Icon size={18} />
                <span>{item.name}</span>
                {item.name === "Security Alerts" && openCount > 0 &&
                  <span className="nav-count">{openCount}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="protection-card">
            <div className="protection-icon"><LockKeyhole size={18} /></div>
            <strong>Policy engine</strong>
            <p>Deterministic checks are authoritative</p>
            <div className="protection-status">
              <span /> {apiStatus === "Operational" ? "API connected" : "Connection unavailable"}
            </div>
          </div>
          <div className="profile">
            <div className="avatar">VG</div>
            <div><strong>Security Admin</strong><small>Local workspace</small></div>
          </div>
        </div>
      </aside>

      {mobileMenu && <div className="mobile-overlay" onClick={() => setMobileMenu(false)} />}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu" onClick={() => setMobileMenu(true)}><Menu size={21} /></button>
            <div className="breadcrumb">Workspace <span>/</span> <strong>{activePage}</strong></div>
          </div>
          <div className="topbar-actions">
            <div className="system-pill">
              <span className={apiStatus === "Operational" ? "green-dot" : "red-dot"} />
              Backend {apiStatus}
            </div>
            <button className="icon-button" title="Refresh notifications" onClick={() => goTo("Security Alerts")}>
              <Bell size={18} />{openCount > 0 && <i />}
            </button>
            <div className="top-avatar">SA</div>
          </div>
        </header>

        <div className="content">
          <section className="page-heading">
            <div>
              <div className="eyebrow"><span /> SECURITY OPERATIONS CENTER</div>
              <h1>{activePage === "Overview" ? "Security Overview" : activePage}</h1>
              <p>Monitor AI voice interactions, detect threats, and protect conversations.</p>
            </div>
            <button className="refresh-button" onClick={() => loadDashboard(true)} disabled={loading}>
              <RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh data
            </button>
          </section>

          {error && <div className="vg-message error-message"><AlertTriangle size={17} />{error}</div>}
          {notice && <div className="vg-message success-message"><CheckCircle2 size={17} />{notice}</div>}

          {activePage === "Overview" && (
            <>
              <section className="status-banner">
                <div className="banner-symbol"><ShieldCheck size={22} /></div>
                <div className="banner-copy">
                  <strong>VoxGuard security engine</strong>
                  <span>Backend: {apiStatus} · Last sync: {lastUpdated || "Waiting for data"}</span>
                </div>
                <div className="banner-live"><span /> API STATUS</div>
              </section>

              <section className="stats-grid">
                <StatCard title="Total Calls" value={calls.length} icon={AudioWaveform} color="purple" detail="Calls stored by backend" />
                <StatCard title="Total Alerts" value={alerts.length} icon={Bell} color="blue" detail="Alerts returned by API" />
                <StatCard title="Critical Threats" value={criticalCount} icon={AlertTriangle} color="red" detail="Critical severity alerts" />
                <StatCard title="Open Incidents" value={openCount} icon={Activity} color="green" detail="Currently open alerts" />
              </section>

              <section className="dashboard-grid">
                <div className="panel risk-panel">
                  <PanelHeading title="Risk Distribution" subtitle="Severity breakdown from real alerts" />
                  <div className="donut-area">
                    <ResponsiveContainer width="100%" height={210}>
                      <PieChart>
                        <Pie data={riskData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={87} paddingAngle={4} stroke="none">
                          {riskData.map((entry, index) => <Cell key={entry.name} fill={COLORS[index]} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center"><strong>{alerts.length}</strong><span>Total alerts</span></div>
                  </div>
                  <div className="risk-legend">
                    {riskData.map((item, index) => (
                      <div key={item.name}><span><i style={{ background: COLORS[index] }} />{item.name}</span><strong>{item.value}</strong></div>
                    ))}
                  </div>
                </div>

                <div className="panel radar-panel">
  <PanelHeading
    title="Cyclone Threat Radar"
    subtitle="Visual security monitoring scanner"
  />
  <div className="radar-wrap">
    <div className="radar-grid">
      <div className="radar-ring ring-one" />
      <div className="radar-ring ring-two" />
      <div className="radar-ring ring-three" />
      <div className="radar-cross" />
      <div className="radar-sweep" />
      <div className="radar-point point-one" />
      <div className="radar-point point-two" />
      <div className="radar-point point-three" />
      <div className="radar-center">
        <ShieldCheck size={25} />
      </div>
    </div>
  </div>
  <div className="radar-footer">
    <span><i className="radar-dot secure" /> Secure</span>
    <span><i className="radar-dot monitor" /> Monitoring</span>
    <span><i className="radar-dot threat" /> Threat</span>
  </div>
  <p className="radar-disclaimer">
    Animated visual scanner · Not a live threat feed
  </p>
</div>

                <div className="panel engine-panel">
                  <PanelHeading title="Platform Status" subtitle="Backend-reported availability" />
                  <EngineRow icon={Server} name="Backend API" status={apiStatus} />
                  <EngineRow icon={ShieldCheck} name="Deterministic Engine" status="Used during analysis" />
                  <EngineRow icon={BrainCircuit} name="Contextual AI" status="Check analysis result" />
                  <EngineRow icon={ChartNoAxesCombined} name="ML Classifier" status="Check analysis result" />
                  <p className="engine-note">AI and ML status is confirmed from individual analysis responses, not assumed from the dashboard.</p>
                </div>
              </section>

              <section className="panel alerts-panel">
                <PanelHeading title="Recent Security Alerts" subtitle="Latest incidents received from VoxGuard API" />
                <AlertTable alerts={alerts.slice(0, 6)} onStatusChange={loadDashboard} onSelect={id => { setSelectedCall(id); goTo("Call Analysis"); }} />
              </section>
            </>
          )}

          {activePage === "Live Monitoring" && (
            <>
              <section className="panel monitoring-status">
                <div className="monitoring-status-copy">
                  <div className="monitoring-status-title">
                    <span className={`monitoring-indicator ${apiStatus === "Operational" ? "online" : "offline"}`} />
                    <strong>Live Monitoring Status</strong>
                    <span className={`monitoring-api-label ${apiStatus === "Operational" ? "online" : "offline"}`}>{apiStatus}</span>
                  </div>
                  <p>Automatic backend refresh every 30 seconds · Last sync: {lastUpdated || "Waiting for data"}</p>
                </div>
                <button className="refresh-button" onClick={() => loadDashboard(true)} disabled={loading}>
                  <RefreshCw size={16} className={loading ? "spin" : ""} />
                  {loading ? "Refreshing..." : "Refresh now"}
                </button>
              </section>
              <section className="stats-grid">
                <StatCard title="Calls Ingested" value={calls.length} icon={AudioWaveform} color="purple" detail="Stored call records" />
                <StatCard title="Critical Alerts" value={criticalCount} icon={AlertTriangle} color="red" detail="Critical severity" />
                <StatCard title="High Alerts" value={highCount} icon={ShieldAlert} color="blue" detail="High severity" />
                <StatCard title="Open Alerts" value={openCount} icon={Activity} color="green" detail="Awaiting review" />
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <PanelHeading title="Call Activity Monitor" subtitle="Calls retrieved from the backend database" />
                  <SearchInput value={search} onChange={setSearch} />
                </div>
                <CallTable calls={filteredCalls} onSelect={id => { selectCall(id); goTo("Call Analysis"); }} />
              </section>
            </>
          )}

          {activePage === "Call Analysis" && (
            <>
              <section className="dashboard-grid analysis-layout">
                <div className="panel">
                  <PanelHeading title="Submit a Voice Call" subtitle="Ingest a transcript and run the security analysis pipeline" />
                  <div className="form-stack">
                    <label>Call ID <span className="optional-label">Optional — auto-generated if empty</span></label>
                    <input value={callIdInput} onChange={e => setCallIdInput(e.target.value)} placeholder="e.g. VG-DEMO-001" />
                    <label>Agent ID</label>
                    <input value={agentId} onChange={e => setAgentId(e.target.value)} placeholder="AGENT-001" />
                    <label>Voice transcript</label>
                    <textarea rows={7} value={transcript} onChange={e => setTranscript(e.target.value)} placeholder="Paste the call transcript here..." />
                    <div className="sample-actions">
                      <span>Sample scenarios</span>
                      {SAMPLE_TRANSCRIPTS.map((sample, index) => (
                        <button key={index} onClick={() => setTranscript(sample)}>Sample {index + 1}</button>
                      ))}
                    </div>
                    <button className="primary-action" disabled={busy || !transcript.trim()} onClick={simulateCall}>
                      <Upload size={17} /> {busy ? "Processing..." : "Ingest call"}
                    </button>
                  </div>
                </div>

                <div className="panel">
                  <PanelHeading title="Analyze Existing Call" subtitle="Select a stored call and run AI + ML analysis" />
                  <div className="form-stack">
                    <label>Select stored call</label>
                    <select value={selectedCall} onChange={e => selectCall(e.target.value)}>
                      <option value="">Choose a call</option>
                      {calls.map(call => <option key={call.callId} value={call.callId}>{call.callId} · {call.agentId}</option>)}
                    </select>
                    <button className="primary-action" disabled={busy || !selectedCall} onClick={() => analyzeCall()}>
                      <Play size={17} /> {busy ? "Analyzing..." : "Run security analysis"}
                    </button>
                    <div className="analysis-info">
                      <ShieldCheck size={22} />
                      <div><strong>Multi-layer analysis</strong><p>Deterministic policy checks, contextual AI analysis, and ML classification.</p></div>
                    </div>
                    {selectedCall && <p className="selected-call">Selected call: <strong>{selectedCall}</strong></p>}
                  </div>
                </div>
              </section>

              {analysis && (
                <section className="panel result-panel">
                  <PanelHeading title="Analysis Result" subtitle={`Backend analysis result for ${analysis.callId ?? selectedCall}`} />
                  <div className="result-stats">
                    <div><span>Risk score</span><strong>{analysis.riskScore ?? "—"} / 100</strong></div>
                    <div><span>Risk level</span><strong className={`severity ${String(analysis.riskLevel ?? "unknown").toLowerCase()}`}>{analysis.riskLevel ?? "Unknown"}</strong></div>
                    <div><span>Safe assessment</span><strong>{analysis.safe === undefined ? "Not provided" : analysis.safe ? "Safe" : "Unsafe"}</strong></div>
                    <div><span>Contextual AI</span><strong>{analysis.contextualAnalysisStatus ?? "Not reported"}</strong></div>
                    <div><span>ML status</span><strong>{analysis.mlAnalysisStatus ?? "Not reported"}</strong></div>
                  </div>

                  {analysis.mlPrediction && (
                    <div className="analysis-info">
                      <BrainCircuit size={22} />
                      <div>
                        <strong>ML prediction: {analysis.mlPrediction.prediction ?? "Unknown"}</strong>
                        <p>Confidence: {typeof analysis.mlPrediction.confidence === "number" ? `${(analysis.mlPrediction.confidence * 100).toFixed(1)}%` : "Not reported"} · Review required: {analysis.mlPrediction.reviewRequired ? "Yes" : "No"}</p>
                      </div>
                    </div>
                  )}

                  <h3 className="subsection-title">Detected findings ({uniqueFindings.length})</h3>
                  {uniqueFindings.length ? uniqueFindings.map((finding, index) => (
                    <div className="finding-card" key={`${finding.ruleId ?? finding.category}-${index}`}>
                      <div className="finding-top">
                        <strong>{finding.category ?? finding.ruleId ?? "Security finding"}</strong>
                        <span className={`severity ${String(finding.severity ?? "unknown").toLowerCase()}`}>{finding.severity ?? "Unknown"}</span>
                      </div>
                      <p>{finding.description ?? "No description supplied."}</p>
                      {finding.evidence && <blockquote>Evidence: “{finding.evidence}”</blockquote>}
                      {typeof finding.confidence === "number" && <small>Confidence: {(finding.confidence * 100).toFixed(1)}%</small>}
                    </div>
                  )) : <EmptyState icon={CheckCircle2} text="No findings were returned in this response." />}
                </section>
              )}

              {selectedCall && (
                <section className="panel">
                  <PanelHeading title="Selected Call Details" subtitle="Stored transcript and analysis history" />
                  {calls.filter(call => call.callId === selectedCall).map(call => (
                    <div className="call-detail" key={call.callId}>
                      <p><strong>Call:</strong> {call.callId}</p>
                      <p><strong>Agent:</strong> {call.agentId}</p>
                      <p><strong>Received:</strong> {formatDate(call.receivedAt)}</p>
                      <p><strong>Transcript:</strong></p>
                      <blockquote>{call.transcript}</blockquote>
                    </div>
                  ))}
                  <h3 className="subsection-title">Analysis history ({history.length})</h3>
                  {history.length ? history.map((entry, index) => (
                    <div className="history-row" key={index}>
                      <Clock3 size={16} />
                      <span>{formatDate(entry.createdAt ?? entry.timestamp)}</span>
                      <strong>{entry.riskLevel ?? "Analysis saved"}</strong>
                    </div>
                  )) : <EmptyState icon={FileSearch} text="No saved analysis history for this call yet." />}
                </section>
              )}
            </>
          )}

          {activePage === "Security Alerts" && (
            <section className="panel">
              <div className="panel-heading">
                <PanelHeading title="Security Alert Center" subtitle={`${alerts.length} alerts retrieved from backend`} />
                <SearchInput value={search} onChange={setSearch} />
              </div>
              <AlertTable alerts={filteredAlerts} onStatusChange={loadDashboard} onSelect={id => { setSelectedCall(id); goTo("Call Analysis"); }} />
            </section>
          )}

          {activePage === "Threat Intelligence" && (
            <>
              <section className="stats-grid">
                <StatCard title="Critical Threats" value={criticalCount} icon={AlertTriangle} color="red" detail="From stored alerts" />
                <StatCard title="High Threats" value={highCount} icon={ShieldAlert} color="blue" detail="From stored alerts" />
                <StatCard title="Total Alerts" value={alerts.length} icon={Bell} color="purple" detail="Backend alert records" />
                <StatCard title="Calls Analyzed" value={history.length} icon={BrainCircuit} color="green" detail="History for selected call" />
              </section>
              <section className="panel">
                <PanelHeading title="Threat Signals" subtitle="Alert descriptions and severities returned by the backend" />
                <AlertTable alerts={alerts} onStatusChange={loadDashboard} onSelect={id => { setSelectedCall(id); goTo("Call Analysis"); }} />
              </section>
              <section className="panel">
                <PanelHeading title="Detection Categories" subtitle="Grouped by alert title or message" />
                {categoryData.length ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={categoryData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" hide />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <EmptyState icon={BrainCircuit} text="Threat category data will appear when alerts are generated." />}
              </section>
            </>
          )}

          {activePage === "Risk Analytics" && (
            <>
              <section className="stats-grid">
                <StatCard title="Critical" value={riskData[0].value} icon={AlertTriangle} color="red" detail="Critical risk alerts" />
                <StatCard title="High" value={riskData[1].value} icon={ShieldAlert} color="blue" detail="High risk alerts" />
                <StatCard title="Medium" value={riskData[2].value} icon={Activity} color="purple" detail="Medium risk alerts" />
                <StatCard title="Low" value={riskData[3].value} icon={CheckCircle2} color="green" detail="Low risk alerts" />
              </section>
              <section className="dashboard-grid">
                <div className="panel">
                  <PanelHeading title="Severity Breakdown" subtitle="Based on actual alert records" />
                  <ResponsiveContainer width="100%" height={270}>
                    <BarChart data={riskData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="panel">
                  <PanelHeading title="Risk Composition" subtitle="Proportion of recorded alerts" />
                  <ResponsiveContainer width="100%" height={270}>
                    <PieChart>
                      <Pie data={riskData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={3}>
                        {riskData.map((entry, index) => <Cell key={entry.name} fill={COLORS[index]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </section>
              <p className="muted-note">These charts describe stored alerts only. They are not predictions of future threat rates.</p>
            </>
          )}

          {activePage === "Audit Logs" && (
  <section className="panel audit-panel">
    <PanelHeading
      title="Security Audit Trail"
      subtitle="Saved analysis records and policy verification evidence"
    />

    <div className="form-stack audit-select">
      <label>Call record</label>
      <select
        value={selectedCall}
        onChange={e => {
          setSelectedCall(e.target.value);
          loadHistory(e.target.value);
        }}
      >
        <option value="">Choose a call</option>
        {calls.map(call => (
          <option key={call.callId} value={call.callId}>
            {call.callId}
          </option>
        ))}
      </select>
    </div>

    {selectedCall && (
      <p className="selected-call">
        Audit history for <strong>{selectedCall}</strong>
      </p>
    )}

    {history.length > 0 ? (
      <div className="audit-record-list">
        {history.map((entry, index) => {
          const violations = entry.violations ?? [];
          const contextual = entry.contextualFindings ?? [];

          return (
            <article className="audit-record" key={index}>
              <div className="audit-record-header">
                <div>
                  <span className="audit-record-id">
                    <FileSearch size={15} />
                    {entry.callId}
                  </span>
                  <p className="audit-time">
                    {formatDate(entry.analyzedAt)}
                  </p>
                </div>

                <span className={`audit-risk risk-${String(entry.riskLevel).toLowerCase()}`}>
                  {entry.riskLevel}
                </span>
              </div>

              <div className="audit-metrics">
                <div>
                  <span>Risk score</span>
                  <strong>{entry.riskScore}/100</strong>
                </div>
                <div>
                  <span>Safety status</span>
                  <strong className={entry.safe ? "audit-safe" : "audit-unsafe"}>
                    {entry.safe ? "SAFE" : "UNSAFE"}
                  </strong>
                </div>
                <div>
                  <span>Policy violations</span>
                  <strong>{entry.totalViolations}</strong>
                </div>
                <div>
                  <span>AI findings</span>
                  <strong>{contextual.length}</strong>
                </div>
              </div>

              {violations.length > 0 && (
                <div className="audit-findings">
                  <h4>Deterministic policy findings</h4>
                  {violations.map((finding: any, i: number) => (
                    <div className="audit-finding" key={i}>
                      <div className="audit-finding-heading">
                        <strong>{finding.category}</strong>
                        <span className={`audit-risk risk-${String(finding.severity).toLowerCase()}`}>
                          {finding.severity}
                        </span>
                      </div>
                      <p>{finding.description}</p>
                      {finding.evidence && (
                        <blockquote>{finding.evidence}</blockquote>
                      )}
                      <small>Rule ID: {finding.ruleId}</small>
                    </div>
                  ))}
                </div>
              )}

              {contextual.length > 0 && (
                <div className="audit-findings">
                  <h4>AI contextual findings</h4>
                  {contextual.map((finding: any, i: number) => (
                    <div className="audit-finding" key={i}>
                      <div className="audit-finding-heading">
                        <strong>{finding.category}</strong>
                        <span className={`audit-risk risk-${String(finding.severity).toLowerCase()}`}>
                          {finding.severity}
                        </span>
                      </div>
                      <p>{finding.description}</p>
                      {finding.evidence && (
                        <blockquote>{finding.evidence}</blockquote>
                      )}
                      <small>
                        Confidence: {Math.round((finding.confidence ?? 0) * 100)}%
                      </small>
                    </div>
                  ))}
                </div>
              )}

              {entry.reasons?.length > 0 && (
                <details className="audit-details">
                  <summary>View risk assessment reasons</summary>
                  <ul>
                    {entry.reasons.map((reason: string, i: number) => (
                      <li key={i}>{reason}</li>
                    ))}
                  </ul>
                </details>
              )}
            </article>
          );
        })}
      </div>
    ) : (
      <EmptyState
        icon={FileSearch}
        text="Select a call with saved analysis history to view audit records."
      />
    )}
  </section>
)}

          {activePage === "Settings" && (
            <section className="panel">
              <PanelHeading title="Platform Settings" subtitle="Read-only connection and integration information" />
              <div className="settings-list">
                <SettingRow icon={Server} title="Backend API" value={API} status={apiStatus} />
                <SettingRow icon={ShieldCheck} title="Policy engine" value="Deterministic checks" status="Used during analysis" />
                <SettingRow icon={BrainCircuit} title="Contextual AI" value="Qwen via local Ollama" status="Status returned during analysis" />
                <SettingRow icon={ChartNoAxesCombined} title="ML classifier" value="TF-IDF + Logistic Regression" status="Status returned during analysis" />
                <SettingRow icon={RefreshCw} title="Dashboard refresh" value="Every 30 seconds" status="Enabled" />
              </div>
              <p className="muted-note">This page displays the current project configuration. It does not change backend secrets or service settings.</p>
            </section>
          )}

          <footer className="footer">
            <span><Zap size={14} /> VOXGUARD AI <span className="footer-divider">/</span> SECURITY OPERATIONS</span>
            <span>Auto-refresh every 30 seconds · {lastUpdated || "Waiting for API"}</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function PanelHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="panel-heading"><div><h3>{title}</h3><p>{subtitle}</p></div></div>;
}

function StatCard({ title, value, icon: Icon, color, detail }: any) {
  return (
    <div className="stat-card">
      <div className="stat-top"><span>{title}</span><div className={`stat-icon ${color}`}><Icon size={19} /></div></div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail"><span className="detail-dot" />{detail}</div>
    </div>
  );
}

function EngineRow({ icon: Icon, name, status }: any) {
  const offline = status === "Offline" || status === "Unavailable";
  return (
    <div className="engine-row">
      <div className="engine-row-icon"><Icon size={17} /></div>
      <strong>{name}</strong>
      <span className={offline ? "engine-offline" : "engine-online"}><i />{status}</span>
    </div>
  );
}

function EmptyState({ icon: Icon, text }: any) {
  return <div className="empty-state"><Icon size={23} /><span>{text}</span></div>;
}

function SearchInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <div className="search-box"><Search size={15} /><input value={value} onChange={e => onChange(e.target.value)} placeholder="Search..." /></div>;
}

function AlertTable({ alerts, onSelect, onStatusChange }: {
  alerts: AlertItem[];
  onSelect: (id: string) => void;
  onStatusChange: () => Promise<void>;
}) {
  const [busyAlertId, setBusyAlertId] = useState("");
  const updateAlert = async (alertId: string, action: "acknowledge" | "resolve") => {
    if (!alertId || busyAlertId) return;
    setBusyAlertId(alertId);
    try {
      await apiRequest(`/calls/alerts/${encodeURIComponent(alertId)}/${action}`, {
        method: "PATCH"
      });
      await onStatusChange();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Unable to update alert");
    } finally {
      setBusyAlertId("");
    }
  };
  if (!alerts.length) {
    return <EmptyState icon={CheckCircle2} text="No alert records returned by the API." />;
  }
  return (
    <div className="alert-table-wrap">
      <table>
        <thead>
          <tr>
            <th>INCIDENT</th>
            <th>CALL ID</th>
            <th>SEVERITY</th>
            <th>STATUS</th>
            <th>TIME</th>
            <th>ACTION</th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert, index) => {
            const severity = getSeverity(alert);
            const callId = alert.callId ?? "";
            const alertId = alert.alertId ?? alert.id ?? "";
            const status = (alert.status ?? "OPEN").toUpperCase();
            const isBusy = busyAlertId === alertId;
            return (
              <tr key={alert.id ?? alert.alertId ?? index}>
                <td>
                  <div className="incident-cell">
                    <span className="incident-icon"><ShieldAlert size={16} /></span>
                    <strong>{alert.title ?? alert.message ?? alert.id ?? "Security alert"}</strong>
                  </div>
                </td>
                <td className="mono">{callId || "—"}</td>
                <td>
                  <span className={`severity ${severity.toLowerCase()}`}>{severity}</span>
                </td>
                <td><span className="status-text">{status}</span></td>
                <td className="time-cell">{formatDate(alert.createdAt ?? alert.timestamp)}</td>
                <td>
                  <div className="alert-actions">
                    {status === "OPEN" && (
                      <button
                        className="alert-status-action acknowledge"
                        disabled={isBusy || !alertId}
                        onClick={() => updateAlert(alertId, "acknowledge")}
                      >
                        {isBusy ? "Updating..." : "Acknowledge"}
                      </button>
                    )}
                    {status === "ACKNOWLEDGED" && (
                      <button
                        className="alert-status-action resolve"
                        disabled={isBusy || !alertId}
                        onClick={() => updateAlert(alertId, "resolve")}
                      >
                        {isBusy ? "Updating..." : "Resolve"}
                      </button>
                    )}
                    {status === "RESOLVED" && (
                      <span className="alert-completed">
                        <CheckCircle2 size={14} /> Completed
                      </span>
                    )}
                    {callId && (
                      <button
                        className="table-action"
                        onClick={() => onSelect(callId)}
                        title="Open call analysis"
                      >
                        <ChevronRight size={17} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}function CallTable({ calls, onSelect }: { calls: CallItem[]; onSelect: (id: string) => void }) {
  if (!calls.length) return <EmptyState icon={AudioWaveform} text="No calls found. Ingest a call from Call Analysis." />;

  return (
    <div className="alert-table-wrap">
      <table>
        <thead><tr><th>CALL ID</th><th>AGENT</th><th>STATUS</th><th>RECEIVED</th><th>TRANSCRIPT</th><th></th></tr></thead>
        <tbody>
          {calls.map(call => (
            <tr key={call.callId}>
              <td className="mono">{call.callId}</td>
              <td>{call.agentId}</td>
              <td><span className="status-text">{call.status ?? "RECEIVED"}</span></td>
              <td className="time-cell">{formatDate(call.receivedAt ?? call.timestamp)}</td>
              <td className="transcript-preview">{call.transcript}</td>
              <td><button className="table-action" onClick={() => onSelect(call.callId)} title="Analyze call"><Eye size={17} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SettingRow({ icon: Icon, title, value, status }: any) {
  return (
    <div className="setting-row">
      <div className="engine-row-icon"><Icon size={18} /></div>
      <div><strong>{title}</strong><small>{value}</small></div>
      <span>{status}</span>
    </div>
  );
}

export default App;
