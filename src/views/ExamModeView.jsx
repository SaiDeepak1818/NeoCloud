import { useState, useEffect } from "react";
import { api } from "../services/api.js";
import { malpracticeDetector } from "../utils/malpracticeDetector.js";
import {
  Award,
  Clock,
  AlertTriangle,
  Play,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  ExternalLink,
  Terminal,
  ShieldCheck,
  FileWarning
} from "lucide-react";
import {
  PageHeader,
  Card,
  StatRow,
  StatCard,
  Button,
  Badge,
  Toast
} from "../design-system/index.jsx";

const PROCTORING_VECTORS = [
  { id: "minimize", label: "Window Minimize & Split-Screen" },
  { id: "tab", label: "Tab Switch & App Blur (Alt+Tab)" },
  { id: "screenshot", label: "Screenshots (PrintScreen / Snipping / Cmd+Shift+3/4)" },
  { id: "recording", label: "Screen Recording (getDisplayMedia / Win+Alt+R / Cmd+Shift+5)" },
  { id: "fullscreen", label: "Fullscreen Exit Detection" },
  { id: "print", label: "Print / Save as PDF (Ctrl+P)" },
  { id: "clipboard", label: "Copy / Paste / Cut & External Drop" },
  { id: "devtools", label: "DevTools (F12 / Ctrl+Shift+I) & Right-Click" }
];

const ExamModeView = ({
  exams,
  activeSandbox,
  onStartExam,
  onExamFinished,
  onNavigateToConsole,
  onOpenTerminal
}) => {
  const [selectedExam] = useState(exams[0]);
  const [secondsRemaining, setSecondsRemaining] = useState(45 * 60);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [examResult, setExamResult] = useState(null);
  const [toast, setToast] = useState(null);
  const [localHistory, setLocalHistory] = useState(() => malpracticeDetector.getViolationHistory());
  const [serverHistory, setServerHistory] = useState([]);

  const isExamActive = activeSandbox?.mode === "exam" && activeSandbox?.examId === selectedExam?.id;

  const showToast = (msg, tone = "bad") => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const unsub = malpracticeDetector.subscribeHistory((items) => {
      setLocalHistory(items);
    });
    api
      .getMalpracticeIncidents()
      .then((res) => {
        if (Array.isArray(res?.history)) {
          setServerHistory(res.history);
        }
      })
      .catch(() => {});
    return () => unsub();
  }, [isExamActive]);

  useEffect(() => {
    if (!isExamActive) return;
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isExamActive]);

  const handleSubmitExam = async (e) => {
    if (!activeSandbox || !selectedExam) return;
    if (!malpracticeDetector.verifyHumanInteraction("Submit Practical Exam", e)) {
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await api.submitExam(selectedExam.id, activeSandbox.sandboxId);
      setExamResult(res.report);
      if (onExamFinished) {
        onExamFinished();
      }
    } catch (err) {
      showToast(`Exam Submission Error: ${err.message}`, "bad");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTimer = (totalSecs) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Merge local & server timestamped violation records, deduplicated by incidentId, newest first
  const mergedHistoryMap = new Map();
  [...serverHistory, ...localHistory].forEach((item) => {
    if (item && item.incidentId && !mergedHistoryMap.has(item.incidentId)) {
      mergedHistoryMap.set(item.incidentId, item);
    }
  });
  const combinedHistory = Array.from(mergedHistoryMap.values()).sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  if (examResult) {
    return (
      <div style={{ maxWidth: 680, margin: "24px auto" }}>
        <Card pad>
          <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 16, padding: "12px 4px" }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 14,
                background: examResult.passed ? "rgba(52,211,153,0.14)" : "rgba(248,113,113,0.14)",
                border: examResult.passed ? "1px solid rgba(52,211,153,0.4)" : "1px solid rgba(248,113,113,0.4)",
                color: examResult.passed ? "var(--ok)" : "var(--bad)",
                margin: "0 auto",
                display: "grid",
                placeItems: "center"
              }}
            >
              <Award size={26} />
            </div>

            <div>
              <Badge tone={examResult.passed ? "ok" : "bad"}>Official Practical Examination Result</Badge>
              <h2 style={{ fontSize: 22, fontWeight: 900, color: "var(--tx)", margin: "10px 0 4px" }}>
                {examResult.passed ? "Certification Requirements Met" : "Passing Threshold Not Met"}
              </h2>
              <p style={{ fontSize: 12.5, color: "var(--tx3)", margin: 0 }}>
                Evaluated strictly against Floci runtime state. Ephemeral exam sandbox destroyed.
              </p>
            </div>

            <StatRow cols={3}>
              <StatCard label="Total Points" value={`${examResult.totalScore} / ${examResult.maxScore}`} />
              <StatCard label="Score" value={`${examResult.percentage}%`} />
              <StatCard
                label="Status"
                value={examResult.passed ? "PASSED" : "FAILED"}
                deltaTone={examResult.passed ? "ok" : "bad"}
              />
            </StatRow>

            <div style={{ textAlign: "left", display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="n-ct">Task-by-Task Verification</div>
              {examResult.results.map((res, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-xs"
                  style={{ background: "var(--bg3)", border: "1px solid var(--brd)" }}
                >
                  <div className="flex items-center gap-2">
                    {res.passed ? (
                      <CheckCircle2 size={15} style={{ color: "var(--ok)" }} />
                    ) : (
                      <XCircle size={15} style={{ color: "var(--bad)" }} />
                    )}
                    <span style={{ color: "var(--tx)" }}>{res.description}</span>
                  </div>
                  <span className="mono" style={{ color: "var(--ac)", fontWeight: 700 }}>
                    {res.score} / {res.maxScore} pts
                  </span>
                </div>
              ))}
            </div>

            <Button
              variant="primary"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => setExamResult(null)}
            >
              Return to Examination Catalog
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!selectedExam) return null;

  return (
    <div style={{ maxWidth: 940, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
      <PageHeader
        title="Practical Cloud Examinations"
        sub="Timed, proctored infrastructure assessments graded automatically against Floci runtime state."
        right={
          !isExamActive ? (
            <Button variant="danger" onClick={() => onStartExam(selectedExam)}>
              <Play size={13} />
              Begin Practical Exam
            </Button>
          ) : (
            <Badge tone="bad" dot>Proctoring Armed & Live</Badge>
          )
        }
      />

      {isExamActive && (
        <div
          style={{
            padding: 14,
            borderRadius: 10,
            background: "rgba(248,113,113,0.08)",
            border: "1px solid rgba(248,113,113,0.45)",
            display: "flex",
            flexDirection: "column",
            gap: 12
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <ShieldAlert size={18} style={{ color: "var(--bad)" }} />
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--bad)" }}>
                  Live Proctored Examination — Strict Anti-Malpractice Active
                </div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "var(--tx)" }}>{selectedExam.title}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg mono"
                style={{ background: "var(--bg)", border: "1px solid rgba(248,113,113,0.4)", color: "var(--bad)", fontWeight: 800, fontSize: 14 }}
              >
                <Clock size={14} />
                {formatTimer(secondsRemaining)}
              </div>
              <Button variant="ghost" size="sm" onClick={onNavigateToConsole}>
                <ExternalLink size={13} />
                Console
              </Button>
              <Button variant="ghost" size="sm" onClick={onOpenTerminal}>
                <Terminal size={13} />
                Terminal
              </Button>
              <Button size="sm" variant="danger" onClick={handleSubmitExam} disabled={isSubmitting}>
                {isSubmitting ? "Grading..." : "Final Submit"}
              </Button>
            </div>
          </div>

          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2"
            style={{ borderTop: "1px solid rgba(248,113,113,0.25)" }}
          >
            {PROCTORING_VECTORS.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-[11px]"
                style={{ background: "var(--bg2)", border: "1px solid var(--brd)" }}
              >
                <span className="truncate" style={{ color: "var(--tx2)" }}>{v.label}</span>
                <span className="mono shrink-0" style={{ color: "var(--bad)", fontWeight: 800, fontSize: 10 }}>
                  ARMED
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Card pad>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4" style={{ borderBottom: "1px solid var(--brd)" }}>
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Badge tone="ac">{selectedExam.provider.toUpperCase()}</Badge>
                <Badge tone="neutral">{selectedExam.durationMinutes} Minutes</Badge>
                <Badge tone="info">Passing Score: {selectedExam.passingScore}%</Badge>
              </div>
              <h2 style={{ fontSize: 19, fontWeight: 900, color: "var(--tx)", margin: 0 }}>{selectedExam.title}</h2>
              <p style={{ fontSize: 12.5, color: "var(--tx2)", margin: "4px 0 0" }}>{selectedExam.description}</p>
            </div>
          </div>

          <div
            className="p-3.5 rounded-lg flex items-start gap-3 text-xs"
            style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.3)", color: "var(--tx2)" }}
          >
            <AlertTriangle size={16} style={{ color: "var(--warn)", flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ color: "var(--warn)", display: "block", marginBottom: 4 }}>
                Examination Environment & Anti-Malpractice Rules
              </strong>
              <ul className="list-disc pl-4 space-y-1">
                <li>No hints or step solutions are provided during an exam session.</li>
                <li>A dedicated ephemeral sandbox is provisioned in the Floci runtime.</li>
                <li>
                  <strong>Instant Exam Block:</strong> Window minimize, split-screen resize, tab switching, window blur (Alt+Tab), screenshots (PrintScreen / Win+Shift+S / Cmd+Shift+3/4), screen recording (getDisplayMedia / Win+Alt+R / Win+G / Cmd+Shift+5), exiting fullscreen, print/PDF (Ctrl+P), copy/paste, DevTools (F12), or right-click will immediately block the exam and permanently record the incident with exact timestamps.
                </li>
                <li>Blocked exams require Instructor / Root Administrator override (EMP001) to unlock.</li>
                <li>All provisioned resources are permanently destroyed upon final submission.</li>
              </ul>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div className="n-ct">Examination Practical Tasks ({selectedExam.questions.length})</div>
            {selectedExam.questions.map((q) => (
              <div
                key={q.id}
                style={{ padding: 14, borderRadius: 10, background: "var(--bg3)", border: "1px solid var(--brd)" }}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="mono"
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: "50%",
                        background: "var(--bg4)",
                        color: "var(--tx)",
                        display: "grid",
                        placeItems: "center",
                        fontSize: 10.5,
                        fontWeight: 800
                      }}
                    >
                      {q.questionNumber}
                    </span>
                    <strong style={{ fontSize: 13, color: "var(--tx)" }}>{q.title}</strong>
                  </div>
                  <Badge tone="ac">{q.points} Points</Badge>
                </div>
                <p style={{ fontSize: 12, color: "var(--tx2)", margin: "4px 0 0 30px" }}>{q.prompt}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Recorded Exam Malpractice Log with Exact Timestamps */}
      <Card
        title={`Recorded Malpractice & Proctoring Ledger (${combinedHistory.length})`}
        right={
          combinedHistory.length > 0 ? (
            <Badge tone="bad" dot>{combinedHistory.length} recorded</Badge>
          ) : (
            <Badge tone="ok" dot>Clean Record</Badge>
          )
        }
      >
        {combinedHistory.length === 0 ? (
          <div className="flex items-center gap-2.5 text-xs" style={{ color: "var(--tx3)", padding: "6px 2px" }}>
            <ShieldCheck size={15} style={{ color: "var(--ok)" }} />
            <span>No malpractice violations recorded. Any minimize, tab switch, screenshot, or screen recording attempt during an exam will be logged here with its exact timestamp.</span>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {combinedHistory.slice(0, 20).map((item) => (
              <div
                key={item.incidentId}
                className="p-3 rounded-lg flex flex-wrap items-start justify-between gap-2 text-xs"
                style={{ background: "var(--bg3)", border: "1px solid rgba(248,113,113,0.35)" }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0, flex: 1 }}>
                  <div className="flex flex-wrap items-center gap-2">
                    <FileWarning size={14} style={{ color: "var(--bad)", flexShrink: 0 }} />
                    <Badge tone="bad">{item.violationType}</Badge>
                    <strong style={{ color: "var(--tx)" }}>{item.title}</strong>
                    <Badge tone={item.locked ? "bad" : "ok"}>
                      {item.locked ? "BLOCKED" : "CLEARED"}
                    </Badge>
                  </div>
                  <div style={{ color: "var(--tx2)", fontSize: 11.5 }}>{item.reason}</div>
                  <div className="mono" style={{ color: "var(--tx3)", fontSize: 10.5 }}>
                    ID: {item.incidentId} · User: {item.iamUsername}
                    {item.examTitle ? ` · Exam: ${item.examTitle}` : ""}
                    {item.clearedAt ? ` · Cleared: ${new Date(item.clearedAt).toLocaleString()}` : ""}
                  </div>
                </div>
                <div className="text-right mono shrink-0" style={{ fontSize: 11 }}>
                  <div style={{ color: "var(--tx)", fontWeight: 700 }}>
                    {new Date(item.timestamp).toLocaleString()}
                  </div>
                  <div style={{ color: "var(--tx3)", fontSize: 10 }}>{item.timestamp}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {toast && <Toast tone={toast.tone} message={toast.msg} onClose={() => setToast(null)} />}
    </div>
  );
};

export { ExamModeView };
