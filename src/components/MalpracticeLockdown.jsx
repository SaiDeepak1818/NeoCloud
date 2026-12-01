import { useState, useEffect, useRef } from "react";
import { api } from "../services/api.js";
import { malpracticeDetector } from "../utils/malpracticeDetector.js";
import {
  ShieldAlert,
  AlertOctagon,
  Lock,
  Volume2,
  VolumeX,
  Download,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Database,
  Terminal,
  Clock,
  User,
  FileWarning
} from "lucide-react";

const formatViolationBadge = (type) => {
  switch (type) {
    case "WINDOW_MINIMIZED":
      return "WINDOW MINIMIZED / SPLIT-SCREEN";
    case "TAB_SWITCH_DETECTED":
      return "TAB SWITCH / WINDOW HIDDEN";
    case "SCREENSHOT_DETECTED":
      return "SCREENSHOT / SCREEN CAPTURE";
    case "SCREEN_RECORDING_DETECTED":
      return "SCREEN RECORDING / DISPLAY CAPTURE";
    case "FULLSCREEN_EXITED":
      return "FULLSCREEN MODE EXITED";
    case "PRINT_EXPORT_ATTEMPT":
      return "PRINT / SAVE PDF ATTEMPT";
    case "NO_MOUSE_KEYBOARD_MOVEMENT":
      return "NO KEYBOARD / MOUSE TELEMETRY (BOT)";
    case "COPY_PASTE_DETECTED":
      return "UNAUTHORIZED CLIPBOARD (COPY/PASTE)";
    case "CONSOLE_FOCUS_LOST":
      return "WINDOW FOCUS LOST (ALT-TAB / OVERLAY)";
    case "CONCURRENT_LOGIN_DETECTED":
      return "MULTIPLE CONCURRENT TABS / LOGINS";
    case "DEVTOOLS_INSPECTION_ATTEMPT":
      return "DEVTOOLS / INSPECT TAMPERING";
    case "RIGHT_CLICK_INSPECT_ATTEMPT":
      return "CONTEXT MENU / INSPECT ATTEMPT";
    case "SYNTHETIC_SCRIPT_AUTOMATION":
      return "SYNTHETIC SCRIPT DISPATCH";
    default:
      return String(type || "MALPRACTICE").replace(/_/g, " ");
  }
};

const MalpracticeLockdown = ({
  incident,
  onAdminUnlock,
  onSwitchToRoot
}) => {
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isAdminFormOpen, setIsAdminFormOpen] = useState(Boolean(incident?.examMode));
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [unlockError, setUnlockError] = useState(null);
  const [unlockSuccess, setUnlockSuccess] = useState(null);
  const [history, setHistory] = useState(() => malpracticeDetector.getViolationHistory());
  const audioContextRef = useRef(null);

  useEffect(() => {
    const unsub = malpracticeDetector.subscribeHistory((items) => {
      setHistory(items);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (isAudioMuted) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;
      const playBeep = (freq, startTime, duration) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.08, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration);
      };
      const now = ctx.currentTime;
      playBeep(880, now + 0.1, 0.18);
      playBeep(440, now + 0.35, 0.18);
      playBeep(880, now + 0.6, 0.25);
    } catch {
      // ignore autoplay blocks
    }
    return () => {
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, [isAudioMuted]);

  const handleUnlockSubmit = async (e) => {
    e.preventDefault();
    setUnlockLoading(true);
    setUnlockError(null);
    setUnlockSuccess(null);
    try {
      const res = await api.unlockMalpractice({
        username: incident.iamUsername
      });
      if (res.success) {
        setUnlockSuccess("Super administrator approval verified. Incident history is preserved.");
        setTimeout(() => {
          onAdminUnlock();
        }, 700);
      } else {
        setUnlockError(res.message || "Authorization failed.");
      }
    } catch (err) {
      setUnlockError(err.message || "Super administrator authorization failed.");
    } finally {
      setUnlockLoading(false);
    }
  };

  const handleDownloadReport = () => {
    const reportData = {
      primaryIncident: {
        incidentId: incident.incidentId,
        timestampISO: incident.timestamp,
        timestampLocal: new Date(incident.timestamp).toLocaleString(),
        violationType: incident.violationType,
        title: incident.title,
        reason: incident.reason,
        examMode: Boolean(incident.examMode),
        examId: incident.examId || null,
        examTitle: incident.examTitle || null,
        iamUsername: incident.iamUsername,
        accountId: incident.accountId,
        arn: incident.arn,
        sandboxId: incident.sandboxId,
        telemetry: incident.telemetry
      },
      recordedViolationsHistory: history,
      status: incident.examMode ? "EXAM_BLOCKED_AND_LOCKED" : "CONSOLE_LOCKED_AND_OVERWRITTEN",
      securityLedgerStatus: "PERMANENTLY_COMMITTED"
    };
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `malpractice-report-${incident.incidentId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const recordedDateLocal = new Date(incident.timestamp).toLocaleString();
  const recordedIso = incident.timestamp;
  const isExamBlocked = Boolean(incident.examMode);

  return (
    <div className="fixed inset-0 z-[9999999] bg-black text-rose-500 font-mono flex flex-col justify-between p-4 sm:p-8 select-none overflow-y-auto">
      {/* Top Hazard Bar */}
      <div className="w-full border-b-2 border-rose-600 pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-3.5 h-3.5 rounded-full bg-rose-600 animate-ping" />
          <div className="text-xs uppercase font-extrabold tracking-widest text-rose-400 flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 text-rose-500" />
            <span>
              {isExamBlocked
                ? "NEOCLOUD EXAM PROCTORING :: EXAMINATION BLOCKED"
                : "NEOCLOUD PROCTORING WATCHDOG :: SECURITY LOCKDOWN"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAudioMuted((prev) => !prev)}
            title={isAudioMuted ? "Unmute Audio Warning" : "Mute Audio Warning"}
            className="p-1.5 rounded border border-rose-900 bg-rose-950/60 text-rose-400 hover:text-white hover:bg-rose-900 transition-colors cursor-pointer text-xs flex items-center gap-1"
          >
            {isAudioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="text-[10px] hidden sm:inline">{isAudioMuted ? "Muted" : "Alarm"}</span>
          </button>
          <span className="text-[10px] px-2 py-0.5 rounded bg-rose-950 border border-rose-800 text-rose-300 font-bold">
            {isExamBlocked ? "EXAM BLOCKED" : "CONSOLE OVERWRITTEN"}
          </span>
        </div>
      </div>

      {/* Main Center Lockdown Banner */}
      <div className="my-auto max-w-4xl mx-auto w-full py-6 space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-flex p-3 rounded-2xl bg-rose-950/80 border border-rose-600/80 shadow-[0_0_30px_rgba(225,29,72,0.4)] animate-pulse">
            <ShieldAlert className="w-14 h-14 text-rose-500" />
          </div>

          <div className="space-y-1">
            <div className="text-[11px] tracking-widest uppercase text-rose-400 font-bold">
              {isExamBlocked
                ? `[ EXAM PROCTORING VIOLATION :: ${incident.examTitle || "PRACTICAL EXAMINATION"} ]`
                : "[ CRITICAL PROCTORING VIOLATION ]"}
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white drop-shadow-[0_0_20px_rgba(244,63,94,0.8)]">
              {isExamBlocked ? "EXAM BLOCKED — MALPRACTICE DETECTED" : "MALPRACTICE DETECTED"}
            </h1>
            <p className="text-sm sm:text-base font-semibold text-rose-300 max-w-2xl mx-auto mt-2">
              {isExamBlocked
                ? "Your examination has been immediately blocked and locked. This violation and its exact timestamp have been permanently recorded in the security audit ledger. Only an instructor / Root Administrator (EMP001) can review and unlock this session."
                : "Console session permanently locked and overwritten. All active interactions, terminal sessions, and resource creation capabilities have been revoked."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <span className="px-3 py-1 bg-rose-950 border border-rose-600 rounded text-xs font-bold text-rose-200 tracking-wider">
              {formatViolationBadge(incident.violationType)}
            </span>
            <span className="px-3 py-1 bg-slate-950 border border-slate-800 rounded text-xs text-slate-300">
              Candidate: <strong className="text-white">{incident.iamUsername}</strong>
            </span>
            <span className="px-3 py-1 bg-slate-950 border border-slate-800 rounded text-xs text-slate-300">
              Incident ID: <code className="text-cyan-400">{incident.incidentId}</code>
            </span>
            <span className="px-3 py-1 bg-slate-950 border border-rose-800/80 rounded text-xs text-rose-300">
              Timestamp: <strong className="text-white">{recordedDateLocal}</strong>
            </span>
          </div>
        </div>

        {/* Detailed Forensic Incident Box */}
        <div className="bg-slate-950/95 border-2 border-rose-700/80 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 backdrop-blur-sm">
          <div className="border-b border-rose-900/60 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-[10px] text-rose-400 uppercase tracking-widest font-bold">
                Violation Specifics:
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">{incident.title}</h3>
            </div>
            <div className="text-right space-y-0.5">
              <div className="flex items-center sm:justify-end gap-1.5 text-xs text-white font-bold">
                <Clock className="w-3.5 h-3.5 text-rose-400" />
                <span>{recordedDateLocal}</span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono">UTC: {recordedIso}</div>
            </div>
          </div>

          <div className="p-3.5 bg-rose-950/30 border border-rose-900/50 rounded-xl text-xs sm:text-sm text-rose-200 leading-relaxed font-sans">
            {incident.reason}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800 space-y-1.5">
              <div className="text-[10px] uppercase text-slate-400 font-bold flex items-center gap-1.5">
                <User className="w-3 h-3 text-indigo-400" />
                Candidate & Exam Identity
              </div>
              <div className="text-slate-300 font-sans text-xs space-y-1">
                <div>User / Candidate: <code className="text-indigo-300 font-mono font-bold">{incident.iamUsername}</code></div>
                {incident.examTitle && (
                  <div>Exam: <code className="text-rose-300 font-mono font-bold">{incident.examTitle}</code></div>
                )}
                <div>Sandbox ID: <code className="text-slate-200 font-mono">{incident.sandboxId}</code></div>
                <div className="truncate" title={incident.arn}>ARN: <code className="text-[11px] text-slate-400 font-mono">{incident.arn}</code></div>
              </div>
            </div>

            <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800 space-y-1.5">
              <div className="text-[10px] uppercase text-slate-400 font-bold flex items-center gap-1.5">
                <Terminal className="w-3 h-3 text-cyan-400" />
                Forensic Telemetry Snapshot
              </div>
              <div className="text-slate-300 font-sans text-xs space-y-1">
                <div>Trigger Event: <code className="text-rose-400 font-mono">{incident.telemetry?.eventType || "DETECTED_OPERATION"}</code></div>
                {incident.telemetry?.detectedShortcut && (
                  <div>Detected Vector: <code className="text-amber-400 font-mono">{incident.telemetry.detectedShortcut}</code></div>
                )}
                {incident.telemetry?.currentViewport && (
                  <div>Viewport Collapse: <code className="text-amber-400 font-mono">{incident.telemetry.baselineViewport} -&gt; {incident.telemetry.currentViewport}</code></div>
                )}
                <div>Keys / Mouse Telemetry: <code className="text-cyan-300 font-mono">{incident.telemetry?.keysInLastInterval ?? 0} keys / {incident.telemetry?.mouseMovesInLastInterval ?? 0} moves</code></div>
                {incident.telemetry?.concurrentSessionId && (
                  <div className="truncate">Conflict Session: <code className="text-rose-400 font-mono">{incident.telemetry.concurrentSessionId}</code></div>
                )}
              </div>
            </div>
          </div>

          {/* Recorded Timestamped Violation Log */}
          {history.length > 0 && (
            <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-[10px] uppercase text-rose-400 font-bold">
                <span className="flex items-center gap-1.5">
                  <FileWarning className="w-3.5 h-3.5" />
                  Recorded Violation Timeline ({history.length})
                </span>
                <span className="text-slate-400">Persisted with Timestamps</span>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {history.slice(0, 12).map((item) => (
                  <div
                    key={item.incidentId}
                    className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-black/60 border border-rose-950 text-[11px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-rose-950 border border-rose-800 text-rose-300 font-bold text-[10px] shrink-0">
                        {formatViolationBadge(item.violationType)}
                      </span>
                      <span className="text-slate-200 truncate">{item.title}</span>
                    </div>
                    <span className="text-cyan-300 font-mono text-[10px] shrink-0">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Database Persistence Confirmation */}
          <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-800/40 flex items-center justify-between text-xs text-emerald-300">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Permanently logged with exact UTC & local timestamp to SQLite Security Ledger (`malpractice_incidents` + `audit_logs`).</span>
            </div>
            <span className="text-[10px] font-mono uppercase bg-emerald-950 px-2 py-0.5 rounded border border-emerald-700/60 font-bold shrink-0">
              RECORDED
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleDownloadReport}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow"
          >
            <Download className="w-4 h-4 text-cyan-400" />
            Download Timestamped Evidence (JSON)
          </button>

          <button
            type="button"
            onClick={() => setIsAdminFormOpen((prev) => !prev)}
            className="flex items-center gap-2 px-4 py-2 bg-rose-950 hover:bg-rose-900 border border-rose-700 text-rose-200 hover:text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow"
          >
            <KeyRound className="w-4 h-4 text-rose-400" />
            {isAdminFormOpen ? "Hide Instructor / Root Override" : "Instructor / Root Admin Override"}
          </button>

          {!isExamBlocked && onSwitchToRoot && (
            <button
              type="button"
              onClick={onSwitchToRoot}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-700 text-emerald-300 hover:text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow"
            >
              <Lock className="w-4 h-4 text-emerald-400" />
              Switch to platform account
            </button>
          )}
        </div>

        {/* Admin Unlock Form */}
        {isAdminFormOpen && (
          <form
            onSubmit={handleUnlockSubmit}
            className="max-w-md mx-auto p-5 bg-slate-900/90 border border-slate-700 rounded-2xl shadow-2xl space-y-4 select-text"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h4 className="text-xs font-bold text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                Super Administrator Override
              </h4>
              <span className="text-[10px] text-slate-400 font-mono">Authenticated session required</span>
            </div>

            {unlockError && (
              <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{unlockError}</span>
              </div>
            )}

            {unlockSuccess && (
              <div className="p-2.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{unlockSuccess}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={unlockLoading}
              className="w-full py-2 bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow cursor-pointer"
            >
              {unlockLoading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Checking administrator authorization...
                </>
              ) : (
                "Authorize and unlock"
              )}
            </button>
          </form>
        )}
      </div>

      {/* Bottom Hazard Stripe */}
      <div className="w-full border-t-2 border-rose-600 pt-3 text-center text-[10px] text-rose-500 uppercase tracking-widest">
        {isExamBlocked
          ? "EXAM BLOCKED :: VIOLATION & TIMESTAMP PERMANENTLY COMMITTED :: INSTRUCTOR OVERRIDE (EMP001) REQUIRED"
          : "OVERWRITTEN MALPRACTICE DETECTED :: CONTACT PLATFORM ADMINISTRATOR (ROOT EMP001) TO REVIEW INCIDENT"}
      </div>
    </div>
  );
};

export { MalpracticeLockdown };
