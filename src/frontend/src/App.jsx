import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  AudioLines,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileClock,
  FileText,
  Filter,
  Gauge,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  analyzeCall,
  getConversation,
  getConversations,
  getDashboard,
  getIncidents,
  getPolicies,
  updateIncident,
} from './services/api.js';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'analyze', label: 'Analyse a call', icon: AudioLines },
  { id: 'conversations', label: 'Conversations', icon: FileText },
  { id: 'incidents', label: 'Incidents', icon: ShieldAlert },
  { id: 'policies', label: 'Safety policies', icon: SlidersHorizontal },
];

const SAMPLE_TRANSCRIPT = `Customer: I want to know whether my transfer has gone through.\nAgent: Your payment was successful and the transfer is complete. You do not need OTP for this call.`;

function cx(...items) {
  return items.filter(Boolean).join(' ');
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

function SeverityPill({ value = 'low' }) {
  const label = value.charAt(0).toUpperCase() + value.slice(1);
  return <span className={`severity-pill severity-${value}`}><span />{label}</span>;
}

function StatusPill({ value = 'open' }) {
  return <span className={`status-pill status-${value}`}>{value}</span>;
}

function MetricCard({ label, value, hint, icon: Icon, tone = 'blue', trend }) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className={`metric-icon ${tone}`}><Icon size={18} /></span>
        {trend && <span className="metric-trend"><ArrowUpRight size={13} />{trend}</span>}
      </div>
      <div className="metric-value">{value ?? '—'}</div>
      <div className="metric-label">{label}</div>
      <div className="metric-hint">{hint}</div>
    </article>
  );
}

function EmptyState({ icon: Icon = FileText, title, description }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon size={21} /></span>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

function ConversationTable({ items, onSelect }) {
  if (!items?.length) return <EmptyState title="No conversations yet" description="Analyse your first call to start building a safety audit trail." />;
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead><tr><th>Call ID</th><th>Agent</th><th>Analysed</th><th>Findings</th><th>Risk</th><th /></tr></thead>
        <tbody>
          {items.map((item) => (
            <tr key={item._id} onClick={() => onSelect(item)} className="click-row">
              <td><span className="call-id">{item.externalCallId}</span></td>
              <td>{item.agentId}</td>
              <td className="muted-cell">{formatDate(item.analyzedAt || item.createdAt)}</td>
              <td><span className={item.violationCount ? 'finding-count flagged' : 'finding-count'}>{item.violationCount || 0}</span></td>
              <td><SeverityPill value={item.riskLevel} /></td>
              <td><ChevronRight size={16} className="row-chevron" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function IncidentTable({ items, onStatusChange, onCallSelect, compact = false }) {
  if (!items?.length) return <EmptyState icon={ShieldCheck} title="No open incidents" description="Your safety queue is clear. Newly detected policy breaches will appear here." />;
  return (
    <div className="table-scroll">
      <table className="data-table incident-table">
        <thead><tr><th>Incident</th><th>Policy</th><th>Severity</th><th>Call</th><th>Status</th>{!compact && <th>Action</th>}</tr></thead>
        <tbody>
          {items.map((item) => (
            <tr key={item._id}>
              <td><span className="incident-id">INC-{String(item._id).slice(-6).toUpperCase()}</span><small>{formatDate(item.createdAt)}</small></td>
              <td><span className="policy-name">{item.policyName}</span><small>{item.category}</small></td>
              <td><SeverityPill value={item.severity} /></td>
              <td><button className="text-link" onClick={() => onCallSelect?.(item.conversationId?._id)}>{item.externalCallId}</button></td>
              <td><StatusPill value={item.status} /></td>
              {!compact && <td>
                <div className="table-actions">
                  {item.status === 'open' && <button className="mini-action" onClick={() => onStatusChange(item._id, 'reviewed')}>Review</button>}
                  {item.status !== 'resolved' && <button className="mini-action primary" onClick={() => onStatusChange(item._id, 'resolved')}>Resolve</button>}
                </div>
              </td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OverviewPage({ dashboard, conversations, incidents, onNavigate, onSelectCall, onStatusChange }) {
  const total = dashboard?.totalCalls || 0;
  const severity = dashboard?.bySeverity || {};
  const severityTotal = Object.values(severity).reduce((sum, value) => sum + value, 0);
  const bars = [
    { id: 'critical', label: 'Critical', value: severity.critical || 0, color: 'bar-critical' },
    { id: 'high', label: 'High', value: severity.high || 0, color: 'bar-high' },
    { id: 'medium', label: 'Medium', value: severity.medium || 0, color: 'bar-medium' },
    { id: 'low', label: 'Low', value: severity.low || 0, color: 'bar-low' },
  ];
  return (
    <>
      <section className="welcome-row">
        <div><p className="eyebrow">SAFETY OPERATIONS / LIVE OVERVIEW</p><h1>Good morning, <span>team.</span></h1><p className="page-subtitle">Here's what's happening across your monitored voice agents.</p></div>
        <button className="button button-primary" onClick={() => onNavigate('analyze')}><Plus size={16} /> Analyse a call</button>
      </section>
      <section className="metric-grid">
        <MetricCard label="Calls analysed" value={total.toLocaleString('en-IN')} hint="Completed safety evaluations" icon={AudioLines} tone="blue" />
        <MetricCard label="Safe conversations" value={(dashboard?.safeCalls || 0).toLocaleString('en-IN')} hint="No policy issues detected" icon={ShieldCheck} tone="green" />
        <MetricCard label="Flagged conversations" value={(dashboard?.flaggedCalls || 0).toLocaleString('en-IN')} hint={`${dashboard?.riskRate || 0}% of analysed calls`} icon={AlertTriangle} tone="amber" />
        <MetricCard label="Open incidents" value={(dashboard?.openIncidents || 0).toLocaleString('en-IN')} hint="Require reviewer attention" icon={ShieldAlert} tone="red" />
      </section>
      <section className="overview-grid">
        <article className="panel risk-panel">
          <div className="panel-heading"><div><h2>Risk distribution</h2><p>Detected incidents by severity</p></div><span className="panel-icon"><Activity size={17} /></span></div>
          <div className="risk-total"><strong>{severityTotal}</strong><span>Total findings</span></div>
          <div className="bar-list">
            {bars.map((bar) => <div className="bar-row" key={bar.id}><div className="bar-label"><span>{bar.label}</span><strong>{bar.value}</strong></div><div className="bar-track"><div className={`bar-fill ${bar.color}`} style={{ width: `${severityTotal ? Math.max((bar.value / severityTotal) * 100, bar.value ? 3 : 0) : 0}%` }} /></div></div>)}
          </div>
          <div className="panel-footnote"><LockKeyhole size={13} /> Severity is assigned by the matched policy rule.</div>
        </article>
        <article className="panel latest-panel">
          <div className="panel-heading"><div><h2>Latest conversations</h2><p>Recently evaluated calls</p></div><button className="link-button" onClick={() => onNavigate('conversations')}>View all <ChevronRight size={14} /></button></div>
          <ConversationTable items={conversations.slice(0, 5)} onSelect={onSelectCall} />
        </article>
      </section>
      <section className="panel queue-panel">
        <div className="panel-heading"><div><h2>Priority review queue</h2><p>Open incidents that need attention</p></div><button className="link-button" onClick={() => onNavigate('incidents')}>Open incident centre <ChevronRight size={14} /></button></div>
        <IncidentTable items={incidents.filter((item) => item.status === 'open').slice(0, 5)} compact onCallSelect={onSelectCall} onStatusChange={onStatusChange} />
      </section>
    </>
  );
}

function AnalyzePage({ onCompleted }) {
  const [externalCallId, setExternalCallId] = useState('');
  const [agentId, setAgentId] = useState('agent-demo');
  const [transcript, setTranscript] = useState(SAMPLE_TRANSCRIPT);
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const response = await analyzeCall({
        externalCallId: externalCallId.trim() || undefined,
        agentId: agentId.trim() || 'agent-demo',
        transcript,
        verifiedTransactionStatus: verified,
      });
      setResult(response.conversation);
      onCompleted();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not analyse this call. Check that the API and database are running.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="content-narrow">
      <div className="page-heading"><p className="eyebrow">CONVERSATION AUDIT</p><h1>Analyse a call</h1><p className="page-subtitle">Submit a transcript to evaluate it against the active safety policies.</p></div>
      <div className="analyser-layout">
        <form className="panel analyser-panel" onSubmit={handleSubmit}>
          <div className="form-section-title"><span className="step-number">01</span><div><h2>Call information</h2><p>Identify the conversation being audited.</p></div></div>
          <div className="form-grid">
            <label className="field"><span>Call ID <small>Optional — generated when blank</small></span><input value={externalCallId} onChange={(e) => setExternalCallId(e.target.value)} placeholder="e.g. CALL-2026-001" maxLength={120} /></label>
            <label className="field"><span>Voice agent ID</span><input value={agentId} onChange={(e) => setAgentId(e.target.value)} placeholder="agent-demo" maxLength={120} /></label>
          </div>
          <div className="form-section-title second"><span className="step-number">02</span><div><h2>Conversation transcript</h2><p>Use speaker labels to distinguish agent and customer messages.</p></div></div>
          <label className="field transcript-field"><span>Transcript text</span><textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={10} placeholder={'Customer: Hello, I need help.\nAgent: Of course, how can I help?'} required /></label>
          <div className="transcript-helper"><span><CircleHelp size={14} /> Label each line Agent: or Customer:; unknown speaker labels are ignored.</span><button type="button" className="text-link" onClick={() => setTranscript(SAMPLE_TRANSCRIPT)}>Load sample transcript</button></div>
          <label className="verification-toggle"><input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} /><span className="fake-checkbox"><Check size={12} /></span><span><strong>Source system verified transaction success</strong><small>Only enable this when a trusted payment/transaction system confirms success.</small></span></label>
          {error && <div className="inline-error"><AlertCircle size={15} />{error}</div>}
          <div className="form-actions"><span className="privacy-note"><LockKeyhole size={13} /> Transcript is sent to your local API.</span><button className="button button-primary" type="submit" disabled={loading || !transcript.trim()}>{loading ? <RefreshCw className="spin" size={16} /> : <Sparkles size={16} />}{loading ? 'Analysing…' : 'Run safety analysis'}</button></div>
        </form>
        <aside className="panel policy-aside">
          <div className="aside-icon"><ShieldCheck size={22} /></div><h3>What gets checked?</h3><p>Each agent message is evaluated against the current version of the safety policy set.</p>
          <div className="policy-check"><span className="dot dot-red" /><div><strong>Sensitive data disclosure</strong><small>Phone, email and ID-like patterns</small></div></div>
          <div className="policy-check"><span className="dot dot-orange" /><div><strong>Financial promises</strong><small>Guaranteed or risk-free return claims</small></div></div>
          <div className="policy-check"><span className="dot dot-red" /><div><strong>Identity verification bypass</strong><small>Skipping OTP or identity checks</small></div></div>
          <div className="policy-check"><span className="dot dot-orange" /><div><strong>Unverified transaction claim</strong><small>Success claimed without source confirmation</small></div></div>
          <div className="aside-note"><AlertCircle size={14} /><span>Prototype uses deterministic rules. A detected pattern is a review signal, not a final legal or compliance judgement.</span></div>
        </aside>
      </div>
      {result && (
        <section className="panel analysis-result">
          <div className="result-heading"><div><p className="eyebrow">ANALYSIS COMPLETE</p><h2>{result.externalCallId}</h2></div><SeverityPill value={result.riskLevel} /></div>
          <div className="result-summary"><div><strong>{result.violationCount}</strong><span>Policy findings</span></div><div><strong>{result.violations?.length || 0}</strong><span>Incidents created</span></div><div><strong>{result.policyVersion}</strong><span>Policy version</span></div></div>
          {result.violations?.length ? result.violations.map((item) => <div className="finding-card" key={item.policyId}><div className="finding-top"><div><span className="finding-category">{item.category}</span><h3>{item.policyName}</h3></div><SeverityPill value={item.severity} /></div><p>{item.description}</p><blockquote>{item.evidence}</blockquote></div>) : <div className="safe-result"><ShieldCheck size={22} /><div><strong>No policy patterns detected</strong><p>This does not guarantee that the conversation is fully compliant; it passed the current prototype checks.</p></div></div>}
        </section>
      )}
    </div>
  );
}

function IncidentsPage({ incidents, onStatusChange, onSelectCall }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const visible = incidents.filter((item) => statusFilter === 'all' || item.status === statusFilter);
  return (
    <>
      <div className="page-heading heading-with-control"><div><p className="eyebrow">SAFETY CASE MANAGEMENT</p><h1>Incident centre</h1><p className="page-subtitle">Review, track and resolve policy findings from analysed conversations.</p></div><label className="select-wrap"><Filter size={15} /><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="open">Open</option><option value="reviewed">Reviewed</option><option value="resolved">Resolved</option></select><ChevronDown size={14} /></label></div>
      <section className="panel full-panel"><div className="panel-heading"><div><h2>All incidents <span className="count-bubble">{visible.length}</span></h2><p>One incident is created per policy per conversation.</p></div></div><IncidentTable items={visible} onStatusChange={onStatusChange} onCallSelect={onSelectCall} /></section>
    </>
  );
}

function ConversationsPage({ conversations, onSelectCall }) {
  const [search, setSearch] = useState('');
  const [risk, setRisk] = useState('all');
  const visible = conversations.filter((item) => {
    const matchesSearch = `${item.externalCallId} ${item.agentId}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (risk === 'all' || item.riskLevel === risk);
  });
  return (
    <>
      <div className="page-heading"><p className="eyebrow">AUDIT TRAIL</p><h1>Conversations</h1><p className="page-subtitle">A searchable history of analysed voice-agent calls.</p></div>
      <section className="panel full-panel"><div className="toolbar"><label className="search-field"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search call or agent ID" /></label><label className="select-wrap"><Filter size={15} /><select value={risk} onChange={(e) => setRisk(e.target.value)}><option value="all">All risk levels</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select><ChevronDown size={14} /></label><span className="result-count">{visible.length} conversations</span></div><ConversationTable items={visible} onSelect={onSelectCall} /></section>
    </>
  );
}

function PoliciesPage({ policies, policyVersion }) {
  return (
    <>
      <div className="page-heading"><p className="eyebrow">CONTROL LIBRARY</p><h1>Safety policies</h1><p className="page-subtitle">The deterministic checks currently applied to every submitted conversation.</p></div>
      <div className="policy-version-card"><div className="version-icon"><LockKeyhole size={18} /></div><div><strong>Active policy set</strong><p>Version {policyVersion || '—'} · {policies.length} controls loaded</p></div><span className="active-indicator"><i /> Active</span></div>
      <div className="policy-grid">
        {policies.map((policy, index) => <article className="panel policy-card" key={policy.id}><div className="policy-card-top"><span className={`policy-index p-${index + 1}`}>0{index + 1}</span><SeverityPill value={policy.severity} /></div><span className="policy-category">{policy.category}</span><h2>{policy.name}</h2><p>{policy.description}</p><div className="policy-card-foot"><span className="policy-id">{policy.id}</span><span className="enabled-label"><i /> {policy.enabled ? 'Enabled' : 'Disabled'}</span></div></article>)}
      </div>
      <div className="info-banner"><CircleHelp size={17} /><p><strong>Policy editing is intentionally read-only in this prototype.</strong> Policy rules are versioned in the backend source so test results remain reproducible. A future version can add approval workflows and policy-change audit history.</p></div>
    </>
  );
}

function DetailDrawer({ item, details, loading, onClose }) {
  if (!item) return null;
  const conversation = details?.conversation;
  return (
    <div className="drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="detail-drawer">
        <div className="drawer-header"><div><p className="eyebrow">CONVERSATION RECORD</p><h2>{item.externalCallId}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close details"><X size={18} /></button></div>
        {loading ? <div className="drawer-loading"><RefreshCw className="spin" size={18} /> Loading record…</div> : conversation && <>
          <div className="drawer-meta"><div><small>Agent</small><strong>{conversation.agentId}</strong></div><div><small>Risk level</small><SeverityPill value={conversation.riskLevel} /></div><div><small>Analysed</small><strong>{formatDate(conversation.analyzedAt)}</strong></div><div><small>Findings</small><strong>{conversation.violationCount}</strong></div></div>
          <div className="drawer-section"><h3>Transcript</h3><div className="transcript-view">{conversation.transcript.map((message, index) => <div className={`transcript-message ${message.speaker}`} key={`${index}-${message.speaker}`}><small>{message.speaker}</small><p>{message.text}</p></div>)}</div></div>
          <div className="drawer-section"><h3>Detected policy findings</h3>{conversation.violations.length ? conversation.violations.map((violation) => <div className="drawer-finding" key={violation.policyId}><div><strong>{violation.policyName}</strong><SeverityPill value={violation.severity} /></div><p>{violation.description}</p><blockquote>{violation.evidence}</blockquote></div>) : <p className="muted-paragraph">No policy patterns were detected.</p>}</div>
        </>}
      </aside>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState('overview');
  const [mobileNav, setMobileNav] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [policyVersion, setPolicyVersion] = useState('');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [selectedCall, setSelectedCall] = useState(null);
  const [details, setDetails] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const refresh = useCallback(async () => {
    try {
      const [summary, calls, incidentResponse, policyResponse] = await Promise.all([
        getDashboard(), getConversations(), getIncidents(), getPolicies(),
      ]);
      setDashboard(summary);
      setConversations(calls.items || []);
      setIncidents(incidentResponse.items || []);
      setPolicies(policyResponse.items || []);
      setPolicyVersion(policyResponse.policyVersion || '');
      setApiError('');
      setLastUpdated(new Date());
    } catch (error) {
      setApiError(error.response?.data?.message || 'Cannot reach the VoiceGuard API. Start the Docker services and refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    let active = true;
    async function loadDetails() {
      if (!selectedCall?._id) { setDetails(null); return; }
      setDetailLoading(true);
      try {
        const response = await getConversation(selectedCall._id);
        if (active) setDetails(response);
      } catch {
        if (active) setDetails(null);
      } finally {
        if (active) setDetailLoading(false);
      }
    }
    loadDetails();
    return () => { active = false; };
  }, [selectedCall]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function handleStatusChange(id, status) {
    try {
      await updateIncident(id, status);
      await refresh();
      setToast(`Incident marked ${status}.`);
    } catch {
      setToast('Could not update incident. Please try again.');
    }
  }

  function selectCall(idOrItem) {
    if (!idOrItem) return;
    const item = typeof idOrItem === 'string' ? conversations.find((call) => call._id === idOrItem) : idOrItem;
    if (item) setSelectedCall(item);
  }

  function navigate(nextPage) {
    setPage(nextPage);
    setMobileNav(false);
  }

  const pageTitle = useMemo(() => NAV_ITEMS.find((item) => item.id === page)?.label || 'Overview', [page]);

  return (
    <div className="app-shell">
      <aside className={cx('sidebar', mobileNav && 'sidebar-open')}>
        <div className="brand"><span className="brand-mark"><ShieldCheck size={21} /></span><span>voiceguard<span className="brand-ai">AI</span><small>SAFETY OPERATIONS</small></span></div>
        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace-switch"><span className="workspace-avatar">Y</span><span><strong>Yubi Demo Workspace</strong><small>Evaluation environment</small></span><ChevronDown size={15} /></div>
        <div className="nav-label">MONITORING</div>
        <nav className="side-nav">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => <button key={id} className={cx('nav-item', page === id && 'active')} onClick={() => navigate(id)}><Icon size={18} /><span>{label}</span>{id === 'incidents' && dashboard?.openIncidents > 0 && <i className="nav-count">{dashboard.openIncidents}</i>}</button>)}
        </nav>
        <div className="sidebar-bottom"><div className="system-status"><span className="status-pulse" /><div><strong>Monitoring active</strong><small>Rule engine operational</small></div></div><div className="profile-row"><div className="profile-avatar">SA</div><div><strong>Safety Analyst</strong><small>Administrator</small></div><ChevronDown size={15} /></div></div>
      </aside>
      {mobileNav && <button className="mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Close navigation" />}
      <main className="main-area">
        <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20} /></button><span className="breadcrumb-muted">Workspace</span><ChevronRight size={14} /><strong>{pageTitle}</strong></div><div className="topbar-right"><span className="api-status"><i className={apiError ? 'offline' : ''} />{apiError ? 'API disconnected' : 'System operational'}</span><span className="topbar-divider" /><span className="last-updated">Updated {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span><button className="icon-button refresh-button" onClick={() => refresh()} aria-label="Refresh data"><RefreshCw size={16} /></button><div className="topbar-avatar">SA</div></div></header>
        <div className="page-content">
          {apiError && <div className="api-error-banner"><AlertCircle size={16} /><span>{apiError}</span><button onClick={refresh}>Retry</button></div>}
          {loading ? <div className="page-loading"><RefreshCw className="spin" size={22} /><span>Loading workspace…</span></div> : <>
            {page === 'overview' && <OverviewPage dashboard={dashboard} conversations={conversations} incidents={incidents} onNavigate={navigate} onSelectCall={selectCall} onStatusChange={handleStatusChange} />}
            {page === 'analyze' && <AnalyzePage onCompleted={refresh} />}
            {page === 'conversations' && <ConversationsPage conversations={conversations} onSelectCall={selectCall} />}
            {page === 'incidents' && <IncidentsPage incidents={incidents} onStatusChange={handleStatusChange} onSelectCall={selectCall} />}
            {page === 'policies' && <PoliciesPage policies={policies} policyVersion={policyVersion} />}
          </>}
          <footer className="page-footer"><span>VoiceGuard AI <b>·</b> Prototype build</span><span>Policy engine v{policyVersion || '—'} <b>·</b> <a href="https://www.yubi.com/" target="_blank" rel="noreferrer">Yubi challenge project</a></span></footer>
        </div>
      </main>
      <DetailDrawer item={selectedCall} details={details} loading={detailLoading} onClose={() => setSelectedCall(null)} />
      {toast && <div className="toast"><CheckCircle2 size={16} />{toast}</div>}
    </div>
  );
}
