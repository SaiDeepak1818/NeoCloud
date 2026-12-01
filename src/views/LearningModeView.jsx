import { useState } from "react";
import { api } from "../services/api.js";
import {
  BookOpen,
  CheckCircle,
  Clock,
  Award,
  ShieldCheck,
  Play,
  CheckCircle2,
  XCircle,
  Lightbulb,
  ExternalLink,
  RotateCcw,
  Terminal
} from "lucide-react";
import {
  PageHeader,
  Card,
  StatRow,
  StatCard,
  Button,
  Badge,
  Modal,
  Toast,
  LiveBadge
} from "../design-system/index.jsx";

const LearningModeView = ({
  labs,
  activeSandbox,
  onStartLab,
  onNavigateToConsole,
  onOpenTerminal
}) => {
  const [selectedLab, setSelectedLab] = useState(
    activeSandbox?.labId ? labs.find((l) => l.id === activeSandbox.labId) || labs[0] : labs[0]
  );
  const [revealedHints, setRevealedHints] = useState({});
  const [validationReport, setValidationReport] = useState(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionComplete, setSubmissionComplete] = useState(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, tone = "ok") => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 4000);
  };

  const toggleHint = (stepNum) => {
    setRevealedHints((prev) => ({ ...prev, [stepNum]: !prev[stepNum] }));
  };

  const handleValidateSteps = async () => {
    if (!activeSandbox || !selectedLab) return;
    setIsValidating(true);
    try {
      const res = await api.validateLab(selectedLab.id, activeSandbox.sandboxId);
      setValidationReport(res.report);
      showToast("Runtime validation completed against Floci state.");
    } catch (err) {
      showToast(`Validation Error: ${err.message}`, "bad");
    } finally {
      setIsValidating(false);
    }
  };

  const confirmSubmitLab = async () => {
    if (!activeSandbox || !selectedLab) return;
    setShowSubmitConfirm(false);
    setIsSubmitting(true);
    try {
      const res = await api.submitLab(selectedLab.id, activeSandbox.sandboxId);
      setSubmissionComplete(res.report);
    } catch (err) {
      showToast(`Submission Error: ${err.message}`, "bad");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submissionComplete) {
    return (
      <div style={{ maxWidth: 680, margin: "24px auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <Card pad>
          <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 16, padding: "12px 4px" }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 14,
                background: "var(--ac-bg)",
                border: "1px solid var(--ac-brd)",
                color: "var(--ac)",
                margin: "0 auto",
                display: "grid",
                placeItems: "center"
              }}
            >
              <Award size={26} />
            </div>

            <div>
              <Badge tone="ac">Lab Assessment Report</Badge>
              <h2 style={{ fontSize: 22, fontWeight: 900, color: "var(--tx)", margin: "10px 0 4px" }}>
                {submissionComplete.passed ? "Lab Completed Successfully" : "Lab Assessment Finished"}
              </h2>
              <p style={{ fontSize: 12.5, color: "var(--tx3)", margin: 0 }}>
                Evaluated against actual Floci runtime state. Ephemeral sandbox destroyed.
              </p>
            </div>

            <StatRow cols={3}>
              <StatCard label="Total Score" value={`${submissionComplete.totalScore} / ${submissionComplete.maxScore}`} />
              <StatCard label="Percentage" value={`${submissionComplete.percentage}%`} />
              <StatCard
                label="Outcome"
                value={submissionComplete.passed ? "PASSED" : "PRACTICE"}
                deltaTone={submissionComplete.passed ? "ok" : "warn"}
              />
            </StatRow>

            <div style={{ textAlign: "left", display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="n-ct">Detailed Rule Verification</div>
              {submissionComplete.results.map((res, i) => (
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
              onClick={() => {
                setSubmissionComplete(null);
                setValidationReport(null);
              }}
            >
              Back to Labs Catalog
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <PageHeader
        title="Guided Learning Labs"
        sub="Hands-on multi-cloud lab exercises validated directly against your live Floci sandbox."
        right={
          activeSandbox ? <LiveBadge label={`Sandbox ${activeSandbox.sandboxId.slice(0, 8)}`} /> : <Badge tone="neutral">{labs.length} Labs Available</Badge>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-3">
          <div className="n-ct" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 2px" }}>
            <span className="flex items-center gap-1.5">
              <BookOpen size={13} style={{ color: "var(--ac)" }} />
              Lab Catalog
            </span>
            <span className="mono">{labs.length}</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {labs.map((lab) => {
              const isSelected = selectedLab?.id === lab.id;
              const isCurrentSandboxLab = activeSandbox?.labId === lab.id;
              return (
                <div
                  key={lab.id}
                  onClick={() => setSelectedLab(lab)}
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    cursor: "pointer",
                    background: isSelected ? "var(--bg2)" : "var(--bg3)",
                    border: isSelected ? "1px solid var(--ac-brd)" : "1px solid var(--brd)",
                    transition: "all .15s"
                  }}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Badge tone="ac">{lab.provider.toUpperCase()}</Badge>
                    <span className="mono flex items-center gap-1" style={{ fontSize: 11, color: "var(--tx3)" }}>
                      <Clock size={11} />
                      {lab.durationMinutes} min
                    </span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "var(--tx)" }} className="line-clamp-1">
                    {lab.title}
                  </div>
                  <p style={{ fontSize: 11.5, color: "var(--tx3)", margin: "4px 0 0" }} className="line-clamp-2">
                    {lab.description}
                  </p>
                  {isCurrentSandboxLab && (
                    <div style={{ marginTop: 8 }}>
                      <Badge tone="ok" dot>Active Sandbox Attached</Badge>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {selectedLab && (
          <div className="lg:col-span-8">
            <Card pad>
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4" style={{ borderBottom: "1px solid var(--brd)" }}>
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <Badge tone="ac">{selectedLab.provider.toUpperCase()}</Badge>
                      <Badge tone="neutral">{selectedLab.difficulty}</Badge>
                      <span className="mono" style={{ fontSize: 11.5, color: "var(--tx3)" }}>{selectedLab.durationMinutes} minutes</span>
                    </div>
                    <h2 style={{ fontSize: 19, fontWeight: 900, color: "var(--tx)", margin: 0 }}>{selectedLab.title}</h2>
                    <p style={{ fontSize: 12.5, color: "var(--tx2)", margin: "4px 0 0" }}>{selectedLab.description}</p>
                  </div>

                  {!activeSandbox || activeSandbox.labId !== selectedLab.id ? (
                    <Button variant="primary" onClick={() => onStartLab(selectedLab)}>
                      <Play size={14} />
                      Start Lab Sandbox
                    </Button>
                  ) : (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button variant="ghost" size="sm" onClick={onNavigateToConsole}>
                        <ExternalLink size={13} />
                        Console
                      </Button>
                      <Button size="sm" variant="primary" onClick={onOpenTerminal}>
                        <Terminal size={13} />
                        Terminal
                      </Button>
                    </div>
                  )}
                </div>

                <div style={{ padding: 14, borderRadius: 10, background: "var(--bg3)", border: "1px solid var(--brd)" }}>
                  <div className="n-ct flex items-center gap-1.5" style={{ marginBottom: 8 }}>
                    <ShieldCheck size={13} style={{ color: "var(--ac)" }} />
                    Learning Objectives
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2" style={{ fontSize: 12, color: "var(--tx2)", margin: 0, padding: 0, listStyle: "none" }}>
                    {selectedLab.learningObjectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--ac)", marginTop: 6, flexShrink: 0 }} />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="n-ct">Lab Step Instructions</div>
                    {activeSandbox && (
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={handleValidateSteps} disabled={isValidating}>
                          <RotateCcw size={12} className={isValidating ? "animate-spin" : ""} />
                          {isValidating ? "Validating..." : "Validate Runtime State"}
                        </Button>
                        <Button size="sm" variant="primary" onClick={() => setShowSubmitConfirm(true)} disabled={isSubmitting}>
                          {isSubmitting ? "Evaluating..." : "Submit Lab"}
                        </Button>
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {selectedLab.steps.map((step) => {
                      const ruleResult = validationReport?.results.find((r) => r.ruleId === step.validationRuleId);
                      const isPassed = ruleResult?.passed;
                      return (
                        <div
                          key={step.stepNumber}
                          style={{
                            padding: 14,
                            borderRadius: 10,
                            background: isPassed ? "rgba(52,211,153,0.06)" : "var(--bg3)",
                            border: isPassed ? "1px solid rgba(52,211,153,0.35)" : "1px solid var(--brd)"
                          }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <div
                                className="mono"
                                style={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: "50%",
                                  display: "grid",
                                  placeItems: "center",
                                  fontSize: 11,
                                  fontWeight: 800,
                                  flexShrink: 0,
                                  marginTop: 2,
                                  background: isPassed ? "var(--ok)" : "var(--bg4)",
                                  color: isPassed ? "#04150f" : "var(--tx)"
                                }}
                              >
                                {step.stepNumber}
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <strong style={{ fontSize: 13, color: "var(--tx)" }}>{step.title}</strong>
                                  <Badge tone="ac">{step.points} pts</Badge>
                                  {isPassed && (
                                    <Badge tone="ok">
                                      <CheckCircle size={11} />
                                      Verified in Floci
                                    </Badge>
                                  )}
                                </div>
                                <p style={{ fontSize: 12, color: "var(--tx2)", margin: "4px 0 0" }}>{step.description}</p>
                                <div
                                  className="mono"
                                  style={{
                                    marginTop: 8,
                                    fontSize: 11.5,
                                    color: "var(--ac)",
                                    background: "var(--bg)",
                                    border: "1px solid var(--brd)",
                                    borderRadius: 7,
                                    padding: "7px 10px"
                                  }}
                                >
                                  {step.instruction}
                                </div>
                              </div>
                            </div>

                            {step.hint && (
                              <Button variant="ghost" size="sm" onClick={() => toggleHint(step.stepNumber)} title="Show Hint">
                                <Lightbulb size={13} />
                              </Button>
                            )}
                          </div>

                          {step.hint && revealedHints[step.stepNumber] && (
                            <div
                              className="mt-3 p-3 rounded-lg text-xs flex items-start gap-2"
                              style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.3)", color: "var(--tx)" }}
                            >
                              <Lightbulb size={14} style={{ color: "var(--warn)", flexShrink: 0, marginTop: 2 }} />
                              <div>
                                <strong style={{ color: "var(--warn)" }}>Hint:</strong> {step.hint}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>

      <Modal
        open={showSubmitConfirm}
        onClose={() => setShowSubmitConfirm(false)}
        title="Submit Lab for Final Grading"
        sub="Your sandbox will be evaluated against all rules and automatically destroyed."
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setShowSubmitConfirm(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={confirmSubmitLab}>
              Submit & Grade
            </Button>
          </>
        }
      >
        <p style={{ fontSize: 13, color: "var(--tx2)", margin: 0 }}>
          Ready to submit <strong style={{ color: "var(--tx)" }}>{selectedLab?.title}</strong>?
        </p>
      </Modal>

      {toast && <Toast tone={toast.tone} message={toast.msg} onClose={() => setToast(null)} />}
    </div>
  );
};

export { LearningModeView };
