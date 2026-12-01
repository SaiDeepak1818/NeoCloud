import { ShieldAlert, Lock, Key, ShieldCheck } from "lucide-react";
import { Card, Badge, Button } from "../design-system/index.jsx";

const AccessDenied = ({
  check,
  onOpenAuthModal,
  onSwitchToRoot
}) => {
  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 480, padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 660 }}>
        <Card pad>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="flex items-start gap-4">
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: "rgba(248,113,113,0.12)",
                  border: "1px solid rgba(248,113,113,0.35)",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                  color: "var(--bad)"
                }}
              >
                <ShieldAlert size={24} />
              </div>
              <div>
                <Badge tone="bad">
                  <Lock size={11} />
                  Access Denied (403 Forbidden)
                </Badge>
                <h2 style={{ fontSize: 19, fontWeight: 900, color: "var(--tx)", margin: "8px 0 4px" }}>
                  Feature Locked: {check.serviceName}
                </h2>
                <p style={{ fontSize: 12.5, color: "var(--tx2)", margin: 0 }}>
                  Your active cloud identity does not have authorization policies to view or perform operations on this service.
                </p>
              </div>
            </div>

            <div
              className="p-3 rounded-lg flex items-center gap-2.5 text-xs"
              style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "var(--bad)" }}
            >
              <ShieldAlert size={16} style={{ flexShrink: 0 }} />
              <div className="mono">
                <strong>Error:</strong> access denied — Missing required policy: <strong>{check.requiredPolicy}</strong>
              </div>
            </div>

            <div
              className="p-4 rounded-lg text-xs mono space-y-3"
              style={{ background: "var(--bg3)", border: "1px solid var(--brd)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5" style={{ borderBottom: "1px solid var(--brd)" }}>
                <span style={{ color: "var(--tx3)" }}>Caller Identity ARN:</span>
                <span style={{ color: "var(--ac)", fontWeight: 700 }} className="truncate max-w-md">{check.userArn}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5" style={{ borderBottom: "1px solid var(--brd)" }}>
                <span style={{ color: "var(--tx3)" }}>Required Policy:</span>
                <div className="flex items-center gap-2">
                  <Badge tone="bad">{check.requiredPolicy}</Badge>
                  <span style={{ color: "var(--tx3)", fontSize: 11 }}>or AdministratorAccess</span>
                </div>
              </div>
              <div>
                <span style={{ color: "var(--tx3)", display: "block", marginBottom: 6 }}>Currently Assigned Policies:</span>
                {check.currentPolicies.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {check.currentPolicies.map((p, idx) => (
                      <Badge key={idx} tone="neutral">{p}</Badge>
                    ))}
                  </div>
                ) : (
                  <span style={{ color: "var(--tx3)", fontStyle: "italic" }}>No permissions assigned (Empty Policy Set)</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3" style={{ borderTop: "1px solid var(--brd)" }}>
              <span style={{ fontSize: 11.5, color: "var(--tx3)" }}>
                Log in as <strong style={{ color: "var(--tx)" }}>Root User (Emp ID)</strong> to attach this policy, or switch identities.
              </span>
              <div className="flex items-center gap-2">
                {onSwitchToRoot && (
                  <Button variant="primary" size="sm" onClick={onSwitchToRoot}>
                    <ShieldCheck size={13} />
                    Root Login (Emp ID)
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={onOpenAuthModal}>
                  <Key size={13} />
                  Switch IAM Identity
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export { AccessDenied };
