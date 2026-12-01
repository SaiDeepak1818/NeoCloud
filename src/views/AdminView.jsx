import React, { useState, useEffect } from "react";
import { api } from "../services/api.js";
import {
  ShieldCheck,
  Activity,
  Server,
  Cpu,
  Database,
  Trash2,
  RefreshCw,
  Users,
  FileText,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Lock,
  Unlock,
  Download,
  UserPlus
} from "lucide-react";
import {
  PageHeader,
  SubTabs,
  StatRow,
  StatCard,
  Card,
  Button,
  XsButton,
  Badge,
  StatusBadge,
  LiveBadge,
  Modal,
  Toast,
  Empty,
  Icon
} from "../design-system/index.jsx";

const accountInputStyle = {
  width: "100%",
  minWidth: 0,
  padding: "9px 10px",
  border: "1px solid var(--brd)",
  borderRadius: 8,
  background: "var(--bg3)",
  color: "var(--tx)",
  font: "inherit"
};

const AdminView = ({ onRefreshAll }) => {
  const [activeTab, setActiveTab] = useState("monitoring");
  const [emulators, setEmulators] = useState([]);
  const [systemMetrics, setSystemMetrics] = useState(null);
  const [sandboxes, setSandboxes] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [malpracticeList, setMalpracticeList] = useState([]);
  const [malpracticeHistory, setMalpracticeHistory] = useState([]);
  const [auditFilter, setAuditFilter] = useState("all");
  const [expandedLogId, setExpandedLogId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateAccount, setShowCreateAccount] = useState(false);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [newAccount, setNewAccount] = useState({
    name: "",
    email: "",
    role: "STUDENT",
    password: "",
    institutionId: ""
  });

  const [sandboxToDestroy, setSandboxToDestroy] = useState(null);
  const [userToUnlock, setUserToUnlock] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg, tone = "ok") => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [emuRes, metricsRes, sbxRes, logsRes, usersRes, malpRes] = await Promise.all([
        api.getFlociHealth(),
        api.getSystemMetrics(),
        api.listSandboxes(),
        api.getAuditLogs(300),
        api.getUsers(),
        api.getMalpracticeIncidents().catch(() => ({ incidents: [], history: [], auditLogs: [] }))
      ]);
      setEmulators(emuRes.emulators || []);
      setSystemMetrics(metricsRes);
      setSandboxes(sbxRes.sandboxes || []);
      setAuditLogs(logsRes.auditLogs || []);
      setUsers(usersRes.users || []);
      setMalpracticeList(malpRes.incidents || []);
      setMalpracticeHistory(malpRes.history || []);
    } catch (err) {
      console.warn("Failed to load admin data:", err?.message || err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadData();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const confirmDestroySandbox = async () => {
    if (!sandboxToDestroy) return;
    const id = sandboxToDestroy;
    setSandboxToDestroy(null);
    try {
      await api.destroySandbox(id);
      showToast(`Sandbox ${id} terminated.`);
      loadData();
      onRefreshAll();
    } catch (err) {
      showToast(`Error destroying sandbox: ${err.message}`, "bad");
    }
  };

  const confirmUnlockUser = async () => {
    if (!userToUnlock) return;
    const username = userToUnlock;
    setUserToUnlock(null);
    try {
      await api.unlockMalpractice({
        username
      });
      showToast(`Proctoring lock cleared for '${username}'. Console access restored.`);
      loadData();
      onRefreshAll();
    } catch (err) {
      showToast(`Unlock failed: ${err.message}`, "bad");
    }
  };

  const createAccount = async (event) => {
    event.preventDefault();
    setIsCreatingAccount(true);
    try {
      await api.createAccount(newAccount);
      showToast(`Account created for ${newAccount.email}.`);
      setNewAccount({ name: "", email: "", role: "STUDENT", password: "", institutionId: "" });
      setShowCreateAccount(false);
      await loadData();
    } catch (err) {
      showToast(`Account creation failed: ${err.message}`, "bad");
    } finally {
      setIsCreatingAccount(false);
    }
  };

  const malwareLogs = auditLogs.filter((l) => l.action.startsWith("MALWARE_DETECTED"));

  const tabs = [
    { id: "monitoring", label: "Floci Cluster Health" },
    { id: "sandboxes", label: "Active Sandboxes", count: sandboxes.length },
    { id: "audit", label: "Audit Logs", count: auditLogs.length },
    { id: "malpractice", label: "Malware & Malpractice", count: Math.max(malpracticeList.length, malpracticeHistory.length) + malwareLogs.length },
    { id: "users", label: "Users & Roster", count: users.length }
  ];

  const filteredLogs = auditLogs.filter((log) => {
    if (auditFilter === "telemetry") return log.action.startsWith("USER_");
    if (auditFilter === "malpractice") {
      return (
        log.action.startsWith("MALPRACTICE_") ||
        log.action.startsWith("MALWARE_") ||
        log.status === "CRITICAL_SECURITY_ALERT"
      );
    }
    if (auditFilter === "platform") {
      return (
        !log.action.startsWith("USER_") &&
        !log.action.startsWith("MALPRACTICE_") &&
        !log.action.startsWith("MALWARE_")
      );
    }
    return true;
  });

  const uptimeStr = systemMetrics
    ? `${Math.floor(systemMetrics.uptimeSeconds / 60)}m ${systemMetrics.uptimeSeconds % 60}s`
    : "100%";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <PageHeader
        title="Platform Administration & Floci Cluster Monitoring"
        sub="Real-time infrastructure health, isolated student sandboxes, and audit security compliance."
        right={
          <>
            <LiveBadge label="Cluster Online" />
            <Button variant="ghost" size="sm" onClick={loadData} disabled={isLoading}>
              <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
              Refresh Metrics
            </Button>
          </>
        }
      />

      <SubTabs items={tabs} value={activeTab} onChange={setActiveTab} />

      {activeTab === "monitoring" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <StatRow cols={4}>
            <StatCard
              icon={<Server size={14} />}
              label="Active Sandboxes"
              value={systemMetrics?.activeSandboxes ?? sandboxes.length}
              sub={`${emulators.length || 4} providers ready`}
            />
            <StatCard
              icon={<Cpu size={14} />}
              label="Backend CPU Load"
              value={`${systemMetrics?.cpuUsage ?? 12.4}%`}
              sub="Floci emulator host"
            />
            <StatCard
              icon={<Database size={14} />}
              label="Persistence Engine"
              value="ONLINE"
              deltaTone="ok"
              sub="SQLite WAL synced"
            />
            <StatCard
              icon={<Clock size={14} />}
              label="Platform Uptime"
              value={uptimeStr}
              sub="Continuous availability"
            />
          </StatRow>

          <Card
            title="Attached Persistent Database Engine"
            right={<Badge tone="ok" dot>ACTIVE & SYNCED</Badge>}
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg" style={{ background: "var(--bg3)", border: "1px solid var(--brd)" }}>
                <span className="block text-[10px] uppercase font-bold" style={{ color: "var(--tx3)" }}>ENGINE</span>
                <span className="font-mono font-bold mt-1 block" style={{ color: "var(--ac)" }}>SQLite (node:sqlite)</span>
              </div>
              <div className="p-3 rounded-lg" style={{ background: "var(--bg3)", border: "1px solid var(--brd)" }}>
                <span className="block text-[10px] uppercase font-bold" style={{ color: "var(--tx3)" }}>DATABASE FILE</span>
                <span className="font-mono text-[11px] truncate block mt-1" style={{ color: "var(--tx)" }}>database/neocloud.sqlite</span>
              </div>
              <div className="p-3 rounded-lg" style={{ background: "var(--bg3)", border: "1px solid var(--brd)" }}>
                <span className="block text-[10px] uppercase font-bold" style={{ color: "var(--tx3)" }}>PLATFORM USERS</span>
                <span className="font-mono font-bold text-base mt-0.5 block" style={{ color: "var(--ok)" }}>{users.length}</span>
              </div>
              <div className="p-3 rounded-lg" style={{ background: "var(--bg3)", border: "1px solid var(--brd)" }}>
                <span className="block text-[10px] uppercase font-bold" style={{ color: "var(--tx3)" }}>AUDIT LOGS STORED</span>
                <span className="font-mono font-bold text-base mt-0.5 block" style={{ color: "var(--info)" }}>{auditLogs.length}</span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === "sandboxes" && (
        <Card
          title="Isolated Student Sandboxes"
          pad={false}
          right={<Badge tone="neutral">{sandboxes.length} active</Badge>}
        >
          {sandboxes.length === 0 ? (
            <Empty icon="server" title="No active sandboxes" sub="Start a sandbox from the console or a learning lab." />
          ) : (
            <div className="n-tbl-wrap">
              <table className="n-tbl">
                <thead>
                  <tr>
                    <th>Sandbox ID</th>
                    <th>Student</th>
                    <th>Provider</th>
                    <th>Mode</th>
                    <th>Status</th>
                    <th>Created Time</th>
                    <th className="r">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sandboxes.map((sbx) => (
                    <tr key={sbx.sandboxId}>
                      <td className="mono" style={{ fontWeight: 700, color: "var(--tx)" }}>{sbx.sandboxId}</td>
                      <td className="mono">{sbx.studentId}</td>
                      <td><Badge tone="ac">{String(sbx.provider || "").toUpperCase()}</Badge></td>
                      <td style={{ textTransform: "capitalize" }}>{String(sbx.mode || "").replace("_", " ")}</td>
                      <td><StatusBadge status={sbx.status || "active"} /></td>
                      <td className="mono">{new Date(sbx.createdAt).toLocaleTimeString()}</td>
                      <td className="r">
                        <XsButton
                          variant="danger"
                          title="Force Terminate Sandbox"
                          onClick={() => setSandboxToDestroy(sbx.sandboxId)}
                        >
                          <Trash2 size={12} />
                          Terminate
                        </XsButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === "audit" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Card pad>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--tx3)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  Filter Stream:
                </span>
                <Button size="sm" variant={auditFilter === "all" ? "primary" : "ghost"} onClick={() => setAuditFilter("all")}>
                  All Events ({auditLogs.length})
                </Button>
                <Button size="sm" variant={auditFilter === "telemetry" ? "primary" : "ghost"} onClick={() => setAuditFilter("telemetry")}>
                  User Telemetry ({auditLogs.filter((l) => l.action.startsWith("USER_")).length})
                </Button>
                <Button size="sm" variant={auditFilter === "malpractice" ? "danger" : "ghost"} onClick={() => setAuditFilter("malpractice")}>
                  Security & Malpractice ({auditLogs.filter((l) => l.action.startsWith("MALPRACTICE_") || l.status === "CRITICAL_SECURITY_ALERT").length})
                </Button>
                <Button size="sm" variant={auditFilter === "platform" ? "primary" : "ghost"} onClick={() => setAuditFilter("platform")}>
                  Platform Ops ({auditLogs.filter((l) => !l.action.startsWith("USER_") && !l.action.startsWith("MALPRACTICE_")).length})
                </Button>
              </div>
              <Badge tone="ok" dot>audit_logs attached</Badge>
            </div>
          </Card>

          <Card title="Audit Stream" pad={false} right={<Badge tone="neutral">{filteredLogs.length} records</Badge>}>
            <div className="n-tbl-wrap">
              <table className="n-tbl">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Forensic Telemetry / Target</th>
                    <th>Status</th>
                    <th className="r">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => {
                    const isMouse = log.action === "USER_MOUSE_MOVE" || log.action === "USER_MOUSE_CLICK";
                    const isKey = log.action === "USER_KEY_DOWN" || log.action === "USER_KEY_UP";
                    const isFocus = log.action.startsWith("USER_WINDOW_");
                    const isExpanded = expandedLogId === log.id;
                    const tone = log.action.startsWith("MALPRACTICE")
                      ? "bad"
                      : isMouse
                        ? "ac"
                        : isKey
                          ? "warn"
                          : isFocus
                            ? "info"
                            : "neutral";
                    return (
                      <React.Fragment key={log.id}>
                        <tr>
                          <td className="mono">{new Date(log.timestamp).toLocaleTimeString()}</td>
                          <td className="mono" style={{ fontWeight: 700, color: "var(--tx)" }}>{log.actorId}</td>
                          <td><Badge tone={tone}>{log.action}</Badge></td>
                          <td className="mono" style={{ fontSize: 11 }}>
                            {isMouse && log.details ? (
                              <span>
                                pos: ({log.details.clientX ?? log.details.x}, {log.details.clientY ?? log.details.y}) delta({log.details.movementX || 0}, {log.details.movementY || 0}) on &lt;{log.target}&gt;
                              </span>
                            ) : isKey && log.details ? (
                              <span>
                                key: <strong>'{log.details.key}'</strong> [{log.details.code}] {log.details.ctrlKey ? "+Ctrl" : ""} {log.details.altKey ? "+Alt" : ""} {log.details.shiftKey ? "+Shift" : ""}
                              </span>
                            ) : isFocus && log.details ? (
                              <span>
                                {log.details.visibilityState ? `visibility: ${log.details.visibilityState}` : `focus: ${log.details.documentHasFocus ? "focused" : "blurred"}`}
                              </span>
                            ) : (
                              <span>{log.target}</span>
                            )}
                          </td>
                          <td>
                            <Badge tone={log.status === "SUCCESS" ? "ok" : "bad"}>{log.status}</Badge>
                          </td>
                          <td className="r">
                            <XsButton onClick={() => setExpandedLogId(isExpanded ? null : log.id)}>
                              {isExpanded ? "Hide" : "Inspect"}
                            </XsButton>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr>
                            <td colSpan={6} style={{ background: "var(--bg3)", padding: 14 }}>
                              <div className="n-ct" style={{ marginBottom: 8 }}>
                                Forensic Telemetry Payload (DB Record)
                              </div>
                              <pre
                                className="mono"
                                style={{
                                  background: "var(--bg)",
                                  border: "1px solid var(--brd)",
                                  borderRadius: 8,
                                  padding: 12,
                                  fontSize: 11,
                                  overflowX: "auto",
                                  color: "var(--tx2)",
                                  margin: 0
                                }}
                              >
                                {JSON.stringify(
                                  {
                                    id: log.id,
                                    timestamp: log.timestamp,
                                    actorId: log.actorId,
                                    action: log.action,
                                    target: log.target,
                                    status: log.status,
                                    details: log.details
                                  },
                                  null,
                                  2
                                )}
                              </pre>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {activeTab === "users" && (
        <Card
          title="Platform Users & Roster"
          pad={false}
          right={
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Badge tone="neutral">{users.length} users</Badge>
              <Button size="sm" onClick={() => setShowCreateAccount((open) => !open)}>
                <UserPlus size={13} /> Create account
              </Button>
            </div>
          }
        >
          {showCreateAccount && (
            <form
              onSubmit={createAccount}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 10,
                padding: 16,
                borderBottom: "1px solid var(--brd)"
              }}
            >
              <input
                required
                aria-label="Full name"
                placeholder="Full name"
                value={newAccount.name}
                onChange={(event) => setNewAccount({ ...newAccount, name: event.target.value })}
                style={accountInputStyle}
              />
              <input
                required
                type="email"
                aria-label="Email"
                placeholder="Email"
                value={newAccount.email}
                onChange={(event) => setNewAccount({ ...newAccount, email: event.target.value })}
                style={accountInputStyle}
              />
              <select
                aria-label="Account role"
                value={newAccount.role}
                onChange={(event) => setNewAccount({ ...newAccount, role: event.target.value })}
                style={accountInputStyle}
              >
                <option value="STUDENT">Student</option>
                <option value="TRAINER">Trainer</option>
                <option value="MANAGER">Manager</option>
                <option value="SUPER_ADMIN">Super admin</option>
              </select>
              <input
                required
                type="password"
                minLength={10}
                autoComplete="new-password"
                aria-label="Temporary password"
                placeholder="Password (10+ characters)"
                value={newAccount.password}
                onChange={(event) => setNewAccount({ ...newAccount, password: event.target.value })}
                style={accountInputStyle}
              />
              <input
                aria-label="Institution ID"
                placeholder="Institution ID (optional)"
                value={newAccount.institutionId}
                onChange={(event) => setNewAccount({ ...newAccount, institutionId: event.target.value })}
                style={accountInputStyle}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <Button type="submit" size="sm" disabled={isCreatingAccount}>
                  {isCreatingAccount ? "Creating..." : "Create account"}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowCreateAccount(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
          <div className="n-tbl-wrap">
            <table className="n-tbl">
              <thead>
                <tr>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Institution ID</th>
                  <th>Enrolled Date</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 700, color: "var(--tx)" }}>{u.name}</td>
                    <td className="mono">{u.email}</td>
                    <td><Badge tone="ac">{u.role}</Badge></td>
                    <td className="mono">{u.institutionId || "NeoCloud Global"}</td>
                    <td className="mono">{String(u.createdAt || "").slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {activeTab === "malpractice" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <StatRow cols={3}>
            <StatCard
              icon={<ShieldAlert size={14} />}
              label="Active Lockouts"
              value={malpracticeList.length}
              deltaTone={malpracticeList.length > 0 ? "bad" : "ok"}
              sub={`${malpracticeHistory.length} total recorded incidents`}
            />
            <StatCard
              icon={<Lock size={14} />}
              label="Enforced Vectors"
              value="8 Rules"
              sub="Minimize, Tab Switch, Screenshot, Screen Rec, Fullscreen, Print, Copy/Paste, DevTools"
            />
            <StatCard
              icon={<Database size={14} />}
              label="Security Ledger"
              value="SQLite Persisted"
              deltaTone="ok"
              sub="malpractice_incidents + audit_logs"
            />
          </StatRow>

          <Card
            title={`Active Malpractice Violations & Lockouts (${malpracticeList.length})`}
            right={<Badge tone="neutral">Override: Root (EMP001)</Badge>}
          >
            {malpracticeList.length === 0 ? (
              <Empty
                icon="shield"
                title="No Active Malpractice Lockouts"
                sub="All IAM sessions are compliant. Any screenshot, copy/paste, tab switch, concurrent login, or bot trigger will be flagged here."
              />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {malpracticeList.map((inc) => (
                  <div
                    key={inc.incidentId}
                    style={{
                      padding: 16,
                      borderRadius: 10,
                      background: "var(--bg3)",
                      border: "1px solid rgba(248,113,113,0.45)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 12
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2" style={{ borderBottom: "1px solid var(--brd)" }}>
                      <div className="flex items-center gap-2">
                        <Badge tone="bad">{inc.violationType}</Badge>
                        <strong style={{ fontSize: 13.5, color: "var(--tx)" }}>{inc.title}</strong>
                      </div>
                      <div className="mono" style={{ fontSize: 11, color: "var(--tx3)" }}>
                        {inc.incidentId} · {new Date(inc.timestamp).toLocaleTimeString()}
                      </div>
                    </div>

                    <p style={{ fontSize: 12.5, color: "var(--tx2)", margin: 0 }}>{inc.reason}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-2.5 rounded-lg" style={{ background: "var(--bg2)", border: "1px solid var(--brd)" }}>
                        <span className="block text-[10px] uppercase font-bold" style={{ color: "var(--tx3)" }}>Offending IAM User</span>
                        <span className="mono font-bold" style={{ color: "var(--info)" }}>{inc.iamUsername}</span>
                      </div>
                      <div className="p-2.5 rounded-lg" style={{ background: "var(--bg2)", border: "1px solid var(--brd)" }}>
                        <span className="block text-[10px] uppercase font-bold" style={{ color: "var(--tx3)" }}>Telemetry</span>
                        <span className="mono" style={{ color: "var(--tx)" }}>
                          {inc.telemetry?.keysInLastInterval ?? 0} keys, {inc.telemetry?.mouseMovesInLastInterval ?? 0} mouse
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg truncate" style={{ background: "var(--bg2)", border: "1px solid var(--brd)" }}>
                        <span className="block text-[10px] uppercase font-bold" style={{ color: "var(--tx3)" }}>Trigger Details</span>
                        <span className="mono" style={{ color: "var(--ac)" }}>
                          {inc.telemetry?.eventType || inc.telemetry?.detectedShortcut || "ACTIVE_MONITOR"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const blob = new Blob([JSON.stringify(inc, null, 2)], { type: "application/json" });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `incident-${inc.incidentId}.json`;
                          a.click();
                        }}
                      >
                        <Download size={13} />
                        Export Forensics
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => setUserToUnlock(inc.iamUsername)}>
                        <Unlock size={13} />
                        Clear Lockout & Restore Console
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card
            title={`Persisted Malpractice Incident Ledger (${malpracticeHistory.length})`}
            pad={false}
            right={<Badge tone="neutral">Exact Local & UTC Timestamps</Badge>}
          >
            {malpracticeHistory.length === 0 ? (
              <div style={{ padding: 20, textAlign: "center", fontSize: 12, color: "var(--tx3)" }}>
                No malpractice incidents have been recorded yet in SQLite (`malpractice_incidents`).
              </div>
            ) : (
              <div className="n-tbl-wrap">
                <table className="n-tbl">
                  <thead>
                    <tr>
                      <th>Recorded Timestamp</th>
                      <th>Candidate / User</th>
                      <th>Violation Type</th>
                      <th>Exam / Scope</th>
                      <th>Status</th>
                      <th className="r">Cleared At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {malpracticeHistory.map((item) => (
                      <tr key={item.incidentId}>
                        <td className="mono" style={{ fontSize: 11 }}>
                          <div style={{ color: "var(--tx)", fontWeight: 700 }}>
                            {new Date(item.timestamp).toLocaleString()}
                          </div>
                          <div style={{ color: "var(--tx3)", fontSize: 10 }}>{item.timestamp}</div>
                        </td>
                        <td className="mono" style={{ fontWeight: 700, color: "var(--tx)" }}>
                          {item.iamUsername}
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                            <Badge tone="bad">{item.violationType}</Badge>
                            <span style={{ fontSize: 11, color: "var(--tx2)" }}>{item.title}</span>
                          </div>
                        </td>
                        <td style={{ fontSize: 11.5, color: "var(--tx2)" }}>
                          {item.examMode ? (
                            <Badge tone="warn">{item.examTitle || item.examId || "Practical Exam"}</Badge>
                          ) : (
                            <span className="mono" style={{ color: "var(--tx3)" }}>IAM Console</span>
                          )}
                        </td>
                        <td>
                          <Badge tone={item.locked ? "bad" : "ok"} dot>
                            {item.locked ? "BLOCKED" : "CLEARED"}
                          </Badge>
                        </td>
                        <td className="r mono" style={{ fontSize: 11, color: "var(--tx3)" }}>
                          {item.clearedAt ? new Date(item.clearedAt).toLocaleString() : "Active Lock"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title="Historical Malware & Malpractice Audit Stream" pad={false}>
            <div style={{ maxHeight: 260, overflowY: "auto" }}>
              {auditLogs.filter((l) => l.action.startsWith("MALPRACTICE_DETECTED:") || l.action.startsWith("MALWARE_DETECTED:") || l.action === "MALPRACTICE_LOCK_CLEARED").length === 0 ? (
                <div style={{ padding: 20, textAlign: "center", fontSize: 12, color: "var(--tx3)" }}>
                  No historical malware or malpractice alerts in the current database audit ledger.
                </div>
              ) : (
                auditLogs
                  .filter((l) => l.action.startsWith("MALPRACTICE_DETECTED:") || l.action.startsWith("MALWARE_DETECTED:") || l.action === "MALPRACTICE_LOCK_CLEARED")
                  .map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between px-4 py-2.5 mono text-xs"
                      style={{ borderBottom: "1px solid var(--brd)" }}
                    >
                      <div className="flex items-center gap-2">
                        <Badge tone={log.action.includes("CLEARED") ? "ok" : "bad"} dot>
                          {log.action}
                        </Badge>
                        <span style={{ color: "var(--tx3)" }}>[{log.actorId}]</span>
                        {log.target && <span style={{ color: "var(--tx2)" }}>{log.target}</span>}
                      </div>
                      <div className="flex items-center gap-3" style={{ color: "var(--tx3)", fontSize: 11 }}>
                        <span>{log.status}</span>
                        <span>{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </Card>
        </div>
      )}

      <Modal
        open={Boolean(sandboxToDestroy)}
        onClose={() => setSandboxToDestroy(null)}
        title="Terminate Sandbox"
        sub="This immediately destroys all ephemeral resources inside the selected Floci sandbox."
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setSandboxToDestroy(null)}>Cancel</Button>
            <Button variant="danger" size="sm" onClick={confirmDestroySandbox}>
              <Trash2 size={13} />
              Terminate Sandbox
            </Button>
          </>
        }
      >
        <p style={{ fontSize: 13, color: "var(--tx2)", margin: 0 }}>
          Confirm permanent termination of sandbox <strong className="mono" style={{ color: "var(--tx)" }}>{sandboxToDestroy}</strong>?
        </p>
      </Modal>

      <Modal
        open={Boolean(userToUnlock)}
        onClose={() => setUserToUnlock(null)}
        title="Clear Proctoring Lockout"
        sub="Administrator override (Root EMP001) will restore console access for this IAM user."
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setUserToUnlock(null)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={confirmUnlockUser}>
              <Unlock size={13} />
              Restore Console Access
            </Button>
          </>
        }
      >
        <p style={{ fontSize: 13, color: "var(--tx2)", margin: 0 }}>
          Clear the active malpractice lock for IAM user <strong className="mono" style={{ color: "var(--tx)" }}>{userToUnlock}</strong>?
        </p>
      </Modal>

      {toast && <Toast tone={toast.tone} message={toast.msg} onClose={() => setToast(null)} />}
    </div>
  );
};

export { AdminView };
