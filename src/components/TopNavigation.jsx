import { useState, useRef, useEffect } from "react";
import { GlobalSearchBar } from "./GlobalSearchBar.jsx";
import { CLOUD_REGIONS, getRegionById } from "../utils/cloudRegions.js";
import {
  PaneTabs,
  Badge,
  Button,
  LiveBadge,
  ToolBar,
  ToolButton,
  Icon
} from "../design-system/index.jsx";

const TopNavigation = ({
  onNavigate,
  activeProvider,
  onProviderChange,
  activeRegion = "us-east-1",
  onRegionChange,
  activeSandbox,
  onToggleTerminal,
  isTerminalOpen,
  onDestroySandbox,
  onPauseSandbox,
  onResumeSandbox,
  currentUser,
  activeIamUser,
  activeAssumedRole,
  onExitRole,
  onOpenAuthModal,
  onLogoutIam,
  onLogout,
  accountId = "123456789012",
  instances = [],
  vpcs = [],
  policies = [],
  buckets = [],
  iamUsers = [],
  roles = [],
  onSelectResource
}) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isRegionMenuOpen, setIsRegionMenuOpen] = useState(false);
  const [isSecurityMenuOpen, setIsSecurityMenuOpen] = useState(false);
  const regionRef = useRef(null);
  const userRef = useRef(null);
  const securityRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (regionRef.current && !regionRef.current.contains(e.target)) {
        setIsRegionMenuOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
      if (securityRef.current && !securityRef.current.contains(e.target)) {
        setIsSecurityMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentRegion = getRegionById(activeProvider, activeRegion);
  const providerRegions = CLOUD_REGIONS[activeProvider] || CLOUD_REGIONS.aws;
  const isRoot = currentUser?.loginType === "ROOT" || currentUser?.role === "ROOT" || currentUser?.role === "SUPER_ADMIN";

  const providerOptions = [
    { value: "aws", label: "AWS" },
    { value: "azure", label: "Azure" },
    { value: "gcp", label: "GCP" },
    { value: "oci", label: "OCI" }
  ];

  const userInitials = isRoot
    ? "RT"
    : activeIamUser
      ? activeIamUser.username.slice(0, 2).toUpperCase()
      : "NC";

  return (
    <header className="n-topbar">
      {/* Zone 1: Brand Title + Provider Segmented Switch */}
      <div className="n-row" style={{ gap: 12, flexShrink: 0 }}>
        <button
          type="button"
          onClick={() => onNavigate("console")}
          style={{
            border: 0,
            background: "transparent",
            padding: 0,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
            color: "var(--tx)",
            font: "900 16px/1 var(--sans)",
            letterSpacing: "-0.02em"
          }}
        >
          <span>NeoCloud</span>
        </button>

        <div className="hidden sm:flex">
          <PaneTabs
            value={activeProvider}
            onChange={onProviderChange}
            options={providerOptions}
          />
        </div>
      </div>

      {/* Zone 2: Global Search Bar */}
      <GlobalSearchBar
        activeProvider={activeProvider}
        instances={instances}
        vpcs={vpcs}
        policies={policies}
        buckets={buckets}
        iamUsers={iamUsers}
        roles={roles}
        onSelectResult={(result) => {
          if (onSelectResource) {
            onSelectResource(result);
          } else if (result.targetView) {
            onNavigate(result.targetView);
          }
        }}
      />

      {/* Zone 3: Sandbox Live State, Region Selector, Cloud Shell, Identity */}
      <div className="n-row" style={{ gap: 8, flexShrink: 0 }}>
        {activeSandbox ? (
          <div className="hidden xl:flex items-center gap-2">
            <LiveBadge
              state={activeSandbox.status === "RUNNING" ? "live" : "paused"}
              label={activeSandbox.status === "RUNNING" ? "Sandbox live" : "Paused"}
              synced={activeSandbox.sandboxId.slice(0, 8)}
            />
            <ToolBar>
              {activeSandbox.status === "RUNNING" ? (
                <ToolButton
                  icon="pause"
                  label="Pause sandbox"
                  onClick={onPauseSandbox}
                />
              ) : (
                <ToolButton
                  icon="play"
                  label="Resume sandbox"
                  onClick={onResumeSandbox}
                />
              )}
              {onDestroySandbox && (
                <ToolButton
                  icon="trash"
                  label="Destroy sandbox"
                  danger
                  onClick={onDestroySandbox}
                />
              )}
            </ToolBar>
          </div>
        ) : null}

        {/* Region & Availability Zone Selector */}
        <div style={{ position: "relative" }} ref={regionRef}>
          <button
            type="button"
            className="n-amenu-btn"
            onClick={() => setIsRegionMenuOpen((prev) => !prev)}
            title={`Region: ${currentRegion.name} (${currentRegion.zones.length} Availability Zones)`}
          >
            <Icon name="globe" size={14} style={{ color: "var(--ac)" }} />
            <span className="mono" style={{ fontSize: 11.5 }}>
              {currentRegion.id}
            </span>
            <span className="hidden md:inline n-ts mono">
              {currentRegion.zones.length} AZs
            </span>
            <Icon name="chev" size={12} />
          </button>

          {isRegionMenuOpen && (
            <div
              className="n-sel-pop"
              style={{
                position: "absolute",
                right: 0,
                top: "calc(100% + 6px)",
                width: 316,
                padding: 8
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "4px 8px 8px",
                  borderBottom: "1px solid var(--brd)",
                  marginBottom: 6
                }}
              >
                <span className="n-fl">{activeProvider.toUpperCase()} Regions</span>
                <span className="n-ts mono">{providerRegions.length} available</span>
              </div>
              <div className="n-sel-list" style={{ maxHeight: 280 }}>
                {providerRegions.map((r) => {
                  const isSelected = r.id === currentRegion.id;
                  return (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => {
                        if (onRegionChange) onRegionChange(r.id);
                        setIsRegionMenuOpen(false);
                      }}
                      className={"n-sel-opt" + (isSelected ? " sel" : "")}
                      style={{
                        border: isSelected ? "1px solid var(--ac-brd)" : "1px solid transparent",
                        background: isSelected ? "var(--ac-dim)" : "transparent",
                        textAlign: "left",
                        width: "100%",
                        display: "flex",
                        flexDirection: "column",
                        gap: 3
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
                        <span style={{ fontWeight: 800, fontSize: 12 }}>{r.name}</span>
                        <span className="mono" style={{ fontSize: 11, color: "var(--ac)" }}>
                          {r.id}
                        </span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
                        <span className="n-ts">{r.location}</span>
                        <span className="n-ts mono">{r.zones.length} AZs</span>
                      </div>
                      {isSelected && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                          {r.zones.map((z) => (
                            <span
                              key={z.zoneName}
                              className="n-chip"
                              style={{ fontSize: 10, padding: "2px 6px" }}
                            >
                              {z.zoneName}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Malware & Malpractice Detection Guard */}
        {(() => {
          const isExamActive = activeSandbox?.mode === "exam";
          const isProctored = Boolean(isExamActive || (activeIamUser && !isRoot));
          return (
            <div style={{ position: "relative" }} ref={securityRef}>
              <button
                type="button"
                className="n-amenu-btn"
                onClick={() => setIsSecurityMenuOpen((prev) => !prev)}
                title="Malware & Anti-Malpractice Protection"
                style={
                  isProctored
                    ? { borderColor: "rgba(248,113,113,0.5)", color: "var(--bad)" }
                    : undefined
                }
              >
                <Icon
                  name="shield"
                  size={14}
                  style={{ color: isProctored ? "var(--bad)" : "var(--ac)" }}
                />
                <span className="hidden xl:inline" style={{ fontSize: 11.5, fontWeight: 700 }}>
                  {isExamActive
                    ? "Exam Proctoring Armed"
                    : isProctored
                      ? "Proctoring Guard"
                      : "Malware Guard"}
                </span>
              </button>

              {isSecurityMenuOpen && (
                <div
                  className="n-sel-pop"
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "calc(100% + 6px)",
                    width: 316,
                    padding: 12
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingBottom: 8,
                      borderBottom: "1px solid var(--brd)",
                      marginBottom: 8
                    }}
                  >
                    <span className="n-fl">Malware & Malpractice Guard</span>
                    <Badge tone={isProctored ? "bad" : "ok"} dot>
                      {isExamActive ? "EXAM ARMED" : isProctored ? "LOCKDOWN ARMED" : "ACTIVE"}
                    </Badge>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 11.5, color: "var(--tx2)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>S3 Upload Malware Scan</span>
                      <span className="mono" style={{ color: "var(--ok)", fontWeight: 700 }}>ENFORCED</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>EICAR & Webshell Signatures</span>
                      <span className="mono" style={{ color: "var(--ok)", fontWeight: 700 }}>BLOCKED</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Window Minimize & Tab Switch</span>
                      <span className="mono" style={{ color: isProctored ? "var(--bad)" : "var(--tx3)", fontWeight: 700 }}>
                        {isProctored ? "ARMED" : "EXAM / IAM"}
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Screenshot & Screen Recording</span>
                      <span className="mono" style={{ color: isProctored ? "var(--bad)" : "var(--tx3)", fontWeight: 700 }}>
                        {isProctored ? "ARMED" : "EXAM / IAM"}
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Copy/Paste, Print & Fullscreen</span>
                      <span className="mono" style={{ color: isProctored ? "var(--bad)" : "var(--tx3)", fontWeight: 700 }}>
                        {isProctored ? "ARMED" : "EXAM / IAM"}
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>DevTools, Multi-Tab & Bot Guard</span>
                      <span className="mono" style={{ color: isProctored ? "var(--bad)" : "var(--tx3)", fontWeight: 700 }}>
                        {isProctored ? "ARMED" : "EXAM / IAM"}
                      </span>
                    </div>
                  </div>
                  {isRoot && (
                    <div style={{ marginTop: 10, paddingTop: 8, borderTop: "1px solid var(--brd)" }}>
                      <Button
                        variant="ghost"
                        size="sm"
                        style={{ width: "100%", justifyContent: "center" }}
                        onClick={() => {
                          setIsSecurityMenuOpen(false);
                          onNavigate("admin");
                        }}
                      >
                        Open Security & Malpractice Console
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* Cloud Shell Toggle */}
        <Button
          variant={isTerminalOpen ? "primary" : "ghost"}
          size="sm"
          icon="terminal"
          onClick={onToggleTerminal}
        >
          <span className="hidden md:inline">Cloud Shell</span>
        </Button>

        {/* Identity Badge & Switcher */}
        <div style={{ position: "relative" }} ref={userRef}>
          <button
            type="button"
            className="n-amenu-btn"
            onClick={() => setIsUserMenuOpen((prev) => !prev)}
            style={{ padding: "5px 9px" }}
          >
            <span
              className="n-avt"
              style={{
                width: 22,
                height: 22,
                background: activeAssumedRole
                  ? "rgba(168,85,247,0.18)"
                  : isRoot
                    ? "var(--ac-dim)"
                    : "rgba(6,182,212,0.16)",
                color: activeAssumedRole
                  ? "var(--purple)"
                  : isRoot
                    ? "var(--ac)"
                    : "var(--cyan)",
                borderColor: activeAssumedRole
                  ? "rgba(168,85,247,0.35)"
                  : isRoot
                    ? "var(--ac-brd)"
                    : "rgba(6,182,212,0.35)"
              }}
            >
              {userInitials}
            </span>
            <span className="hidden lg:inline mono" style={{ fontSize: 11.5 }}>
              {activeAssumedRole
                ? `role:${activeAssumedRole.roleName}`
                : isRoot
                  ? `admin:${currentUser?.email || "platform"}`
                  : activeIamUser
                    ? `iam:${activeIamUser.username}`
                    : "account"}
            </span>
            <Icon name="chev" size={12} />
          </button>

          {isUserMenuOpen && (
            <div
              className="n-sel-pop"
              style={{
                position: "absolute",
                right: 0,
                top: "calc(100% + 6px)",
                width: 280,
                padding: 10
              }}
            >
              <div
                style={{
                  paddingBottom: 10,
                  borderBottom: "1px solid var(--brd)",
                  marginBottom: 8
                }}
              >
                <div className="n-tm">
                  {isRoot
                    ? "Super Administrator"
                    : activeIamUser
                      ? activeIamUser.username
                      : currentUser?.name || "User"}
                </div>
                <div className="n-ts mono" style={{ marginTop: 2 }}>
                  {isRoot
                    ? currentUser?.email
                    : `Account ID: ${accountId}`}
                </div>
                <div className="n-row" style={{ marginTop: 8, gap: 6 }}>
                  <Badge tone={isRoot ? "b-g" : "b-c"}>
                    {isRoot ? "SUPER ADMIN" : "IAM IDENTITY"}
                  </Badge>
                  {activeIamUser && !isRoot && (
                    <Badge tone="b-r">MONITORED</Badge>
                  )}
                </div>
              </div>

              {activeAssumedRole && (
                <div
                  style={{
                    padding: "8px 10px",
                    borderRadius: "var(--r-xs)",
                    background: "rgba(168,85,247,0.10)",
                    border: "1px solid rgba(168,85,247,0.30)",
                    marginBottom: 8
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="n-fl" style={{ color: "var(--purple)" }}>
                      Assumed Role
                    </span>
                    {onExitRole && (
                      <button
                        type="button"
                        className="n-xs mute"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onExitRole();
                        }}
                      >
                        Exit role
                      </button>
                    )}
                  </div>
                  <div className="mono" style={{ fontSize: 11.5, marginTop: 4, color: "var(--tx)" }}>
                    {activeAssumedRole.roleName}
                  </div>
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <Button
                  size="sm"
                  icon="alloc"
                  style={{ width: "100%" }}
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onOpenAuthModal();
                  }}
                >
                  Switch identity / sign in
                </Button>
                {activeIamUser && onLogoutIam && (
                  <Button
                    variant="ghost"
                    size="sm"
                    style={{ width: "100%" }}
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      onLogoutIam();
                    }}
                  >
                    Return to platform account
                  </Button>
                )}
                {onLogout && (
                  <Button
                    variant="ghost"
                    size="sm"
                    style={{ width: "100%" }}
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      onLogout();
                    }}
                  >
                    Sign out
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export { TopNavigation };
