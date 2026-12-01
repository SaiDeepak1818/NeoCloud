import React, { useState, useRef, useEffect, useMemo } from "react";

/* ============================================================================
   NEXUS v3 DESIGN SYSTEM PRIMITIVES (Q Labs / iamneo · CEREBRO Command-Centre)
   Pure React + JSX port of the Nexus v3 component library.
   ============================================================================ */

const ICONS = {
  dash: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  ),
  programs: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M4 5h16M4 12h16M4 19h10" strokeLinecap="round" />
      <circle cx="19" cy="19" r="2.2" />
    </svg>
  ),
  alloc: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 20a5.5 5.5 0 0111 0" strokeLinecap="round" />
      <path d="M16 8h6M19 5v6" strokeLinecap="round" />
    </svg>
  ),
  grid: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M9 9v11M15 9v11" strokeLinecap="round" />
    </svg>
  ),
  sched: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
    </svg>
  ),
  feedback: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M4 5h16v11H9l-5 4V5z" strokeLinejoin="round" />
      <path d="M8 9h8M8 12h5" strokeLinecap="round" />
    </svg>
  ),
  audits: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M9 11l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 4h14v16l-7-3-7 3V4z" strokeLinejoin="round" />
    </svg>
  ),
  repl: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M4 7h13l-3-3M20 17H7l3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  download: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  sync: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M16.023 9.348h4.992V4.356M2.985 19.644v-4.992h4.992M2.985 14.652l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  doc: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M7 3h8l4 4v14H7V3z" strokeLinejoin="round" />
      <path d="M15 3v4h4M10 12h6M10 16h6" strokeLinecap="round" />
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
    </svg>
  ),
  copy: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 5.5A1.5 1.5 0 0013.5 4h-8A1.5 1.5 0 004 5.5v8A1.5 1.5 0 005.5 15" strokeLinecap="round" />
    </svg>
  ),
  pencil: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 20h4L18.5 9.5a2.12 2.12 0 00-3-3L5 17v3z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.5 7.5l3 3" strokeLinecap="round" />
    </svg>
  ),
  trash: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 7h16M9 7V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.5 7l.9 12.1A1.5 1.5 0 008.9 20.5h6.2a1.5 1.5 0 001.5-1.4L17.5 7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.5 11v5.5M13.5 11v5.5" strokeLinecap="round" />
    </svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" strokeLinecap="round" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11.5v5M12 7.6v.01" strokeLinecap="round" />
    </svg>
  ),
  chevL: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  chevR: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  chev: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4-4" strokeLinecap="round" />
    </svg>
  ),
  ext: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 3h7v7M21 3l-9 9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 5H5a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-4" strokeLinecap="round" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M5 12l5 5 9-9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  inbox: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M3 12h5l2 3h4l2-3h5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 5h16v14H4z" strokeLinejoin="round" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  pause: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M9.5 5v14M14.5 5v14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  play: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M7 4.8v14.4a.6.6 0 00.92.5l11.1-7.2a.6.6 0 000-1l-11.1-7.2a.6.6 0 00-.92.5z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  stop: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  ),
  gear: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.7 1.7 0 00.34 1.87l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.7 1.7 0 00-1.87-.34 1.7 1.7 0 00-1.03 1.56V21a2 2 0 11-4 0v-.09A1.7 1.7 0 007.9 19.3a1.7 1.7 0 00-1.87.34l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.7 1.7 0 00.34-1.87 1.7 1.7 0 00-1.56-1.03H3a2 2 0 110-4h.09A1.7 1.7 0 004.7 7.9a1.7 1.7 0 00-.34-1.87l-.06-.06a2 2 0 112.83-2.83l.06.06a1.7 1.7 0 001.87.34H9.1a1.7 1.7 0 001.03-1.56V3a2 2 0 114 0v.09a1.7 1.7 0 001.03 1.56 1.7 1.7 0 001.87-.34l.06-.06a2 2 0 112.83 2.83l-.06.06a1.7 1.7 0 00-.34 1.87v.01a1.7 1.7 0 001.56 1.03H21a2 2 0 110 4h-.09a1.7 1.7 0 00-1.56 1.03z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  lock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
      <path d="M8 10.5V7a4 4 0 018 0v3.5" strokeLinecap="round" />
    </svg>
  ),
  alert: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M10.3 3.9 1.9 18a2 2 0 001.7 3h16.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 9v4M12 17v.01" strokeLinecap="round" />
    </svg>
  ),
  medal: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="15" r="5" />
      <path d="M8.4 3l2.3 6.3M15.6 3l-2.3 6.3" strokeLinecap="round" />
    </svg>
  ),
  eye: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.9" />
    </svg>
  ),
  terminal: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7.5 9.5L10.5 12L7.5 14.5M12.5 14.5h4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  server: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="4" width="18" height="6.5" rx="1.5" />
      <rect x="3" y="13.5" width="18" height="6.5" rx="1.5" />
      <path d="M7 7.25h.01M7 16.75h.01M11 7.25h6M11 16.75h6" strokeLinecap="round" />
    </svg>
  ),
  network: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="5.5" r="2.5" />
      <circle cx="5.5" cy="18.5" r="2.5" />
      <circle cx="18.5" cy="18.5" r="2.5" />
      <path d="M12 8v4m0 0l-5 4.2M12 12l5 4.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  database: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <ellipse cx="12" cy="5.5" rx="7.5" ry="3" />
      <path d="M4.5 5.5v13c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-13" />
      <path d="M4.5 12c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 3l7.5 3v6c0 4.6-3.2 7.8-7.5 9-4.3-1.2-7.5-4.4-7.5-9V6L12 3z" strokeLinejoin="round" />
      <path d="M9.5 12.2l1.7 1.7 3.5-3.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  globe: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a13.5 13.5 0 010 18M12 3a13.5 13.5 0 000 18" />
    </svg>
  ),
  upload: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M7.5 9L12 4.5m0 0L16.5 9M12 4.5V16" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  code: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M8.5 8L4 12l4.5 4M15.5 8L20 12l-4.5 4M13.5 5.5l-3 13" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
};

const ICON_NAMES = Object.keys(ICONS);

function Icon({ name, size, stroke, style, className }) {
  const el = ICONS[name];
  if (!el) return null;
  const st = size
    ? { width: size, height: size, flexShrink: 0, ...style }
    : { width: "1em", height: "1em", flexShrink: 0, ...style };
  return React.cloneElement(el, {
    className,
    style: st,
    ...(stroke ? { strokeWidth: stroke } : {}),
    "aria-hidden": true
  });
}

function Avatar({ children, role, more, size = 26, style }) {
  return (
    <span
      className={"n-avt" + (more ? " more" : "") + (role ? " av-" + role : "")}
      style={{ width: size, height: size, ...style }}
    >
      {children}
    </span>
  );
}

function AvatarStack({ people = [], max = 4 }) {
  const shown = people.slice(0, max);
  return (
    <div className="n-avs">
      {shown.map((p, i) => (
        <Avatar key={i} role={p.role}>
          {p.initials}
        </Avatar>
      ))}
      {people.length > max && <Avatar more>+{people.length - max}</Avatar>}
    </div>
  );
}

const BADGE_TONE_MAP = {
  ok: "b-g",
  success: "b-g",
  bad: "b-r",
  danger: "b-r",
  error: "b-r",
  warn: "b-y",
  warning: "b-y",
  ac: "b-c",
  accent: "b-c",
  info: "b-b",
  neutral: "b-m",
  muted: "b-m"
};

function Badge({ tone = "b-m", dot = false, children, style, className = "" }) {
  const mappedTone = BADGE_TONE_MAP[tone] || tone;
  return (
    <span className={`n-bdg ${mappedTone}${className ? " " + className : ""}`} style={style}>
      {dot && (
        <span
          aria-hidden="true"
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "currentColor",
            display: "inline-block",
            flexShrink: 0
          }}
        />
      )}
      {children}
    </span>
  );
}

function Chip({ link, children, onClick, style }) {
  return (
    <span className={"n-chip" + (link ? " link" : "")} onClick={onClick} style={style}>
      {children}
    </span>
  );
}

const STATUS_TONE = {
  Draft: "b-m",
  "Setting up": "b-y",
  Running: "b-g",
  running: "b-g",
  RUNNING: "b-g",
  Paused: "b-y",
  PAUSED: "b-y",
  Stopped: "b-y",
  stopped: "b-y",
  Closed: "b-c",
  Cancelled: "b-r",
  Terminated: "b-r",
  terminated: "b-r",
  Active: "b-g",
  active: "b-g",
  available: "b-g",
  Enabled: "b-g",
  Suspended: "b-m",
  Fulfilled: "b-g",
  Configured: "b-c",
  Planned: "b-m",
  Pending: "b-y",
  Approved: "b-g",
  Rejected: "b-r",
  Locked: "b-r"
};

const statusTone = (s) => STATUS_TONE[s] || "b-m";

function StatusBadge({ status }) {
  return <Badge tone={statusTone(status)}>{status}</Badge>;
}

function Button({ variant = "primary", size, icon, children, className = "", ...rest }) {
  const cls = ["n-btn", variant !== "primary" && variant, size === "sm" && "sm", className]
    .filter(Boolean)
    .join(" ");
  return (
    <button type="button" className={cls} {...rest}>
      {icon && (typeof icon === "string" ? <Icon name={icon} /> : icon)}
      {children}
    </button>
  );
}

function XsButton({
  tone,
  variant,
  icon,
  iconOnly = false,
  on = false,
  label,
  children,
  className = "",
  ...rest
}) {
  const resolvedTone = tone || variant || "accent";
  const cls = ["n-xs", resolvedTone !== "accent" && resolvedTone, iconOnly && "ico", on && "on", className]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type="button"
      className={cls}
      title={label}
      aria-label={iconOnly ? label : undefined}
      {...rest}
    >
      {icon && (typeof icon === "string" ? <Icon name={icon} /> : icon)}
      {!iconOnly && children}
    </button>
  );
}

function RowActions({ children }) {
  return <span className="n-rowacts">{children}</span>;
}

function ToolButton({ icon, label, hint, danger, ...rest }) {
  return (
    <button
      type="button"
      className={"n-tbtn" + (danger ? " danger" : "")}
      title={label}
      aria-label={label}
      {...rest}
    >
      <Icon name={icon} />
      <span className="n-ttip">{hint ? label + " — " + hint : label}</span>
    </button>
  );
}

function ToolSep() {
  return <span className="n-hbar-sep" aria-hidden="true" />;
}

function ToolBar({ children }) {
  return <div className="n-hbar">{children}</div>;
}

function ActionMenu({ label = "Actions", icon, tone = "", items = [], title, align = "right" }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (!wrap.current || !wrap.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const live = items.filter(Boolean);
  if (!live.length) return null;

  return (
    <div className="n-amenu" ref={wrap}>
      <button
        type="button"
        title={title}
        aria-haspopup="menu"
        aria-expanded={open}
        className={"n-amenu-btn" + (tone ? " t-" + tone : "") + (open ? " on" : "")}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(!open);
        }}
      >
        {icon && <Icon name={icon} />}
        <span>{label}</span>
        <Icon name="chev" />
      </button>
      {open && (
        <div
          className="n-amenu-pop"
          role="menu"
          style={align === "left" ? { left: 0, right: "auto" } : undefined}
        >
          {live.map((it) => (
            <button
              type="button"
              role="menuitem"
              key={it.label}
              disabled={it.disabled}
              className={"n-amenu-item" + (it.tone ? " t-" + it.tone : "")}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                if (it.onRun) it.onRun();
              }}
            >
              <span className="n-amenu-ic">{it.icon && <Icon name={it.icon} />}</span>
              <span className="n-amenu-txt">
                <b>{it.label}</b>
                {it.hint && <span>{it.hint}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Sidebar({
  items = [],
  active,
  onSelect,
  logoText = "N",
  logoTitle = "NeoCloud Console",
  onLogo,
  onSync,
  syncing,
  light,
  onTheme,
  initials = "RT",
  onProfile,
  profileTitle = "Switch identity",
  version = ""
}) {
  return (
    <aside className="n-sb">
      <div className="n-sb-top">
        <button type="button" className="n-logo" title={logoTitle} onClick={onLogo}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#0EA47C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" fill="rgba(14,164,124,0.16)" />
          </svg>
          <span className="n-tip">{logoTitle || logoText}</span>
        </button>

        <div className="n-sb-div" />

        {items.map((n) => (
          <button
            key={n.id}
            type="button"
            className={"n-nav" + (active === n.id ? " on" : "") + (n.locked ? " locked" : "")}
            onClick={() => onSelect && onSelect(n.id)}
            aria-label={n.label}
          >
            <Icon name={n.locked ? "lock" : n.icon} />
            {n.badge > 0 && <span className="n-nav-badge">{n.badge}</span>}
            <span className="n-tip">
              {n.label}
              {n.locked ? " (Locked)" : ""}
            </span>
          </button>
        ))}
      </div>

      <div className="n-sb-bot">
        {onSync && (
          <button
            type="button"
            className="n-nav n-sync"
            onClick={onSync}
            disabled={syncing}
            aria-label="Sync sandbox resources"
          >
            <span className={syncing ? "spin" : ""}>
              <Icon name="sync" />
            </span>
            <span className="n-tip">{syncing ? "Syncing..." : "Sync resources"}</span>
          </button>
        )}

        <div className="ql-foot">
          <button
            type="button"
            className="ql-foot-theme"
            onClick={onTheme}
            aria-label={light ? "Switch to dark theme" : "Switch to light theme"}
            title={light ? "Switch to dark theme" : "Switch to light theme"}
          >
            <span className={"ql-foot-knob " + (light ? "down" : "up")} />
            <svg
              className={"ql-foot-ic " + (!light ? "on" : "")}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M20 14a8 8 0 01-10-10 8 8 0 1010 10z" strokeLinejoin="round" />
            </svg>
            <svg
              className={"ql-foot-ic " + (light ? "on" : "")}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="4" />
              <path
                d="M12 2v2m0 16v2m10-10h-2M4 12H2m15.5-6.5l-1.5 1.5M8 16l-1.5 1.5m11 0L16 16M8 8L6.5 6.5"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <button
            type="button"
            className="ql-foot-av"
            onClick={onProfile}
            title={profileTitle}
            aria-label={profileTitle}
          >
            {initials}
          </button>

          {version && <div className="ql-foot-ver">{version}</div>}
        </div>
      </div>
    </aside>
  );
}

function PageHeader({ title, sub, why, tabs, right, children }) {
  const actions = children ?? right;
  return (
    <div className="n-phead">
      <div>
        <div className="n-title">
          {title}
          {why && (
            <span className="n-why" tabIndex={0} role="note" aria-label={why}>
              <Icon name="info" />
              <span className="n-ttip wrap">{why}</span>
            </span>
          )}
        </div>
        {sub && <div className="n-sub">{sub}</div>}
      </div>
      {actions && <div className="n-act">{actions}</div>}
      {tabs && <div className="n-phead-tabs">{tabs}</div>}
    </div>
  );
}

function PaneTabs({ value, onChange, options, items }) {
  const list = options || items || [];
  return (
    <div className="n-seg" role="tablist">
      {list.map((o) => {
        const key = o.value ?? o.id;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={value === key}
            className={value === key ? "on" : ""}
            onClick={() => onChange && onChange(key)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function SubTabs({ value, onChange, options, items, aside }) {
  const list = options || items || [];
  return (
    <div className="n-tabs">
      {list.map((o) => {
        const key = o.value ?? o.id;
        return (
          <button
            key={key}
            type="button"
            className={value === key ? "on" : ""}
            onClick={() => onChange && onChange(key)}
          >
            {o.icon && (typeof o.icon === "string" ? <Icon name={o.icon} /> : o.icon)}
            <span>{o.label}</span>
            {typeof o.count === "number" && (
              <span className="mono" style={{ opacity: 0.72, fontSize: 11 }}>
                ({o.count})
              </span>
            )}
          </button>
        );
      })}
      {aside && <div className="n-tabs-aside">{aside}</div>}
    </div>
  );
}

function MetaBar({ items = [] }) {
  const live = items.filter((x) => x && x.value);
  if (!live.length) return null;
  return (
    <div className="n-meta">
      {live.map((x, i) => (
        <span className="n-meta-i" key={i} title={x.label}>
          {x.icon && <Icon name={x.icon} />}
          <span className="n-meta-v">{x.value}</span>
        </span>
      ))}
    </div>
  );
}

function Crumb({ items = [], onBack }) {
  return (
    <div className="n-crumb">
      {onBack && (
        <button type="button" className="n-back" onClick={onBack}>
          <Icon name="chevL" />
          Back
        </button>
      )}
      {items.map((t, i) =>
        i === items.length - 1 ? <b key={i}>{t}</b> : <span key={i}>{t} /</span>
      )}
    </div>
  );
}

function Card({ title, sub, aside, right, pad = true, hover = false, children, className = "", style }) {
  const headerAside = aside ?? right;
  const mergedStyle = pad === false ? { padding: 0, overflow: "hidden", ...style } : style;
  return (
    <div
      className={"n-card" + (hover ? " hover" : "") + (className ? " " + className : "")}
      style={mergedStyle}
    >
      {(title || headerAside) && (
        <div
          className="n-chd"
          style={pad === false ? { padding: "14px 16px", marginBottom: 0, borderBottom: "1px solid var(--brd)" } : undefined}
        >
          <div>
            {title && <div className="n-ct">{title}</div>}
            {sub && <div className="n-cs">{sub}</div>}
          </div>
          {headerAside}
        </div>
      )}
      {children}
    </div>
  );
}

function StatCard({ label, icon, value, unit, sub, tone, deltaTone }) {
  const resolvedTone = tone || deltaTone;
  return (
    <div className="n-stat">
      <div className="n-stat-l">
        <span>{label}</span>
        {icon && (typeof icon === "string" ? <Icon name={icon} /> : icon)}
      </div>
      <div className="n-stat-v" style={resolvedTone ? { color: `var(--${resolvedTone})` } : undefined}>
        {value}
        {unit && <small>{unit}</small>}
      </div>
      {sub && <div className="n-stat-s">{sub}</div>}
    </div>
  );
}

function StatRow({ n = 4, cols, children }) {
  const count = cols ?? n;
  return <div className={`n-stats n-${count}up`}>{children}</div>;
}

function Metric({ value, label }) {
  return (
    <div className="n-metric">
      <div className="mv">{value}</div>
      <div className="mk">{label}</div>
    </div>
  );
}

function Bar({ pct, style }) {
  return (
    <div className="n-bar" style={style}>
      <i
        style={{
          width: `${Math.min(100, Math.max(0, pct))}%`,
          ...(pct < 40 ? { background: "linear-gradient(90deg,var(--orange),var(--warn))" } : {})
        }}
      />
    </div>
  );
}

function LiveBadge({ state = "live", label, synced }) {
  const text = label || (state === "live" ? "Live" : state === "synced" ? "Synced" : "Paused");
  return (
    <span className="n-live">
      <i className={"n-live-dot" + (state !== "live" ? " stale" : "")} />
      {text}
      {synced && <span className="n-live-sub">· {synced}</span>}
    </span>
  );
}

function Empty({ icon = "inbox", title = "Nothing here yet", hint, sub, action }) {
  const text = hint ?? sub;
  return (
    <div className="n-empty-state">
      <span className="n-empty-ic">
        {typeof icon === "string" ? <Icon name={icon} /> : icon}
      </span>
      <div className="n-empty-t">{title}</div>
      {text && <div className="n-empty-h">{text}</div>}
      {action && <div style={{ marginTop: 10 }}>{action}</div>}
    </div>
  );
}

function Note({ danger, children, style }) {
  return (
    <div className={"n-note" + (danger ? " danger" : "")} style={style}>
      {children}
    </div>
  );
}

function Cell({ main, sub }) {
  return (
    <div className="n-cell">
      <div className="n-tm n-trunc">{main}</div>
      {sub && <div className="n-ts n-trunc mono">{sub}</div>}
    </div>
  );
}

function DataTable({
  columns,
  rows,
  search = true,
  searchKeys,
  onRowClick,
  pageSize = 0,
  empty = "Nothing here yet",
  emptyHint,
  dense = false,
  toolbar,
  minWidth
}) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(0);
  const keys = searchKeys || columns.map((c) => c.key);

  const filtered = useMemo(() => {
    let r = rows;
    if (q) {
      const s = q.toLowerCase();
      r = r.filter((x) => keys.some((k) => String(x[k] ?? "").toLowerCase().includes(s)));
    }
    if (sort) {
      r = [...r].sort((a, b) => {
        const A = a[sort.key];
        const B = b[sort.key];
        return (A > B ? 1 : A < B ? -1 : 0) * sort.dir;
      });
    }
    return r;
  }, [rows, q, sort, keys]);

  const pages = pageSize ? Math.max(1, Math.ceil(filtered.length / pageSize)) : 1;
  const shown = pageSize ? filtered.slice(page * pageSize, page * pageSize + pageSize) : filtered;

  return (
    <div>
      {(search || toolbar) && (
        <div className="n-tbar">
          {search && (
            <div className="n-search">
              <Icon name="search" />
              <input
                placeholder="Search..."
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          )}
          {toolbar && <div className="n-tbar-x">{toolbar}</div>}
        </div>
      )}
      <div className="n-tw">
        <table className={"n-tbl" + (dense ? " n-dense" : "")} style={minWidth ? { minWidth } : undefined}>
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={
                    (sort && sort.key === c.key ? "sorted " : "") +
                    (c.align === "right" ? "n-ta-r" : "")
                  }
                  onClick={
                    c.sort === false
                      ? undefined
                      : () =>
                          setSort(
                            sort && sort.key === c.key
                              ? { key: c.key, dir: -sort.dir }
                              : { key: c.key, dir: 1 }
                          )
                  }
                  style={c.sort === false ? undefined : { cursor: "pointer" }}
                >
                  {c.label}
                  {c.sort !== false && (
                    <span className="sort">
                      {sort && sort.key === c.key ? (sort.dir > 0 ? "▲" : "▼") : "↕"}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr
                key={r.id || r.name || i}
                className={onRowClick ? "click" : undefined}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
              >
                {columns.map((c) => (
                  <td key={c.key} className={c.align === "right" ? "n-ta-r" : undefined}>
                    {c.render ? c.render(r) : r[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <Empty title={empty} hint={emptyHint} />}
      </div>
      {pageSize > 0 && filtered.length > pageSize && (
        <div className="n-pager">
          <span className="n-pager-info">
            {page * pageSize + 1}–{Math.min(filtered.length, (page + 1) * pageSize)} of{" "}
            {filtered.length}
          </span>
          <span className="n-pager-btns">
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
              ‹
            </button>
            <span className="mono">
              {page + 1} / {pages}
            </span>
            <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>
              ›
            </button>
          </span>
        </div>
      )}
    </div>
  );
}

function Field({ label, span, children }) {
  return (
    <div className={"n-field" + (span ? (span === "all" ? " span-all" : " span2") : "")}>
      <label className="n-fl">{label}</label>
      {children}
    </div>
  );
}

function FieldGrid({ cols = 2, children }) {
  return <div className={`n-fgrid c${cols}`}>{children}</div>;
}

function Input({ className = "", ...p }) {
  return <input className={`n-inp${className ? " " + className : ""}`} {...p} />;
}

function Textarea({ className = "", ...p }) {
  return <textarea className={`n-inp${className ? " " + className : ""}`} {...p} />;
}

function Select({
  value,
  onChange,
  options = [],
  placeholder = "Select...",
  searchable = true,
  prefix,
  disabled = false
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const cur = opts.find((o) => o.value === value);
  const list = q
    ? opts.filter(
        (o) =>
          (o.label || "").toLowerCase().includes(q.toLowerCase()) ||
          (o.sub || "").toLowerCase().includes(q.toLowerCase())
      )
    : opts;

  return (
    <div className="n-sel" ref={ref}>
      <button
        type="button"
        disabled={disabled}
        className={"n-sel-btn" + (open ? " open" : "") + (disabled ? " disabled" : "")}
        onClick={() => !disabled && setOpen(!open)}
      >
        {prefix && <span className="n-sel-pre">{prefix}</span>}
        <span className={"lbl" + (!cur ? " placeholder" : "")}>
          {cur ? cur.label : placeholder}
        </span>
        <Icon name="chev" size={14} className="cv" />
      </button>
      {open && (
        <div
          className="n-sel-pop"
          style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, width: "100%" }}
        >
          {searchable && opts.length > 5 && (
            <div className="n-sel-search">
              <input
                autoFocus
                placeholder="Search..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          )}
          <div className="n-sel-list">
            {list.length ? (
              list.map((o) => (
                <div
                  key={o.value}
                  className={"n-sel-opt" + (o.value === value ? " sel" : "")}
                  onClick={() => {
                    onChange && onChange(o.value);
                    setOpen(false);
                    setQ("");
                  }}
                >
                  <div className="n-sel-opt-main">{o.label}</div>
                  {o.sub && <div className="n-sel-opt-sub">{o.sub}</div>}
                </div>
              ))
            ) : (
              <div className="n-sel-opt none">No matches</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SegField({ options, value, onChange, compact = false }) {
  return (
    <div className={"n-segf" + (compact ? " compact" : "")}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={value === o.value ? "on" : ""}
          onClick={() => onChange && onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ checked, onChange, label, disabled }) {
  return (
    <label className={"n-tgl" + (disabled ? " off" : "")}>
      <input
        type="checkbox"
        checked={!!checked}
        disabled={disabled}
        onChange={(e) => onChange && onChange(e.target.checked)}
      />
      <span className="n-tgl-track" aria-hidden="true">
        <span className="n-tgl-knob" />
      </span>
      {label && <span className="n-tgl-lbl">{label}</span>}
    </label>
  );
}

function Modal({
  open = true,
  eyebrow,
  title,
  sub,
  children,
  footer,
  onClose,
  onConfirm,
  confirmLabel = "Save",
  cancelLabel = "Cancel",
  size = "md",
  danger,
  saving,
  hideFooter = false
}) {
  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => e.key === "Escape" && onClose && onClose();
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="n-mov" onClick={(e) => e.target === e.currentTarget && onClose && onClose()}>
      <div
        className={`n-modal ${size}`}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
      >
        <button type="button" className="n-m-close" onClick={onClose} aria-label="Close">
          <Icon name="close" size={15} />
        </button>
        {eyebrow && <div className="n-m-eyebrow">{eyebrow}</div>}
        <div className="n-m-title">{title}</div>
        {sub && <div className="n-m-sub">{sub}</div>}
        {children}
        {!hideFooter && (
          <div className="n-m-act">
            {footer ? (
              footer
            ) : (
              <>
                <button
                  type="button"
                  className="n-btn ghost sm"
                  onClick={onClose}
                  disabled={saving}
                >
                  {cancelLabel}
                </button>
                {onConfirm && (
                  <button
                    type="button"
                    className={"n-btn sm" + (danger ? " danger" : "")}
                    disabled={saving}
                    onClick={onConfirm}
                  >
                    {saving ? "Working..." : confirmLabel}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Toast({ message, tone = "ok", onClose }) {
  if (!message) return null;
  const isDanger = tone === "danger" || tone === "bad" || tone === "error";
  return (
    <button
      type="button"
      className={"n-toast" + (isDanger ? " danger" : "")}
      onClick={onClose}
    >
      <Icon name={isDanger ? "alert" : "check"} />
      <span>{message}</span>
    </button>
  );
}

const BOLT_D = "M74 6 L30 112 L60 112 L46 202 L98 84 L66 84 Z";

function Loader({ size = "md", label, fullScreen = false, className = "" }) {
  const ref = useRef(null);
  const [len, setLen] = useState(560);

  useEffect(() => {
    if (ref.current) {
      try {
        setLen(Math.ceil(ref.current.getTotalLength()));
      } catch {
        // fallback to 560
      }
    }
  }, []);

  const px = size === "sm" ? 42 : size === "lg" ? 110 : 72;
  const cls = ["ql-loader", fullScreen && "ql-full", className].filter(Boolean).join(" ");

  return (
    <div
      className={cls}
      style={{
        "--size": fullScreen ? "min(28vh, 42vw)" : px + "px",
        "--glow": fullScreen ? "2.2vmin" : Math.round(px * 0.13) + "px"
      }}
    >
      <svg className="ql-bolt-svg" viewBox="0 0 128 210" style={{ "--len": len }} aria-hidden="true">
        <path className="ql-pulse p1" d={BOLT_D} />
        <path className="ql-pulse p2" d={BOLT_D} />
        <path className="ql-track" d={BOLT_D} />
        <path className="ql-fill" d={BOLT_D} />
        <path className="ql-draw" ref={ref} d={BOLT_D} />
      </svg>
      {label && <span className="ql-loader-label">{label}</span>}
    </div>
  );
}

function PageLoader({ label = "Loading...", height = 260 }) {
  return (
    <div className="n-pageloader" style={{ minHeight: height }}>
      <Loader size="lg" label={label} />
    </div>
  );
}

export {
  ICONS,
  ICON_NAMES,
  Icon,
  Avatar,
  AvatarStack,
  Badge,
  Chip,
  STATUS_TONE,
  statusTone,
  StatusBadge,
  Button,
  XsButton,
  RowActions,
  ToolButton,
  ToolSep,
  ToolBar,
  ActionMenu,
  Sidebar,
  PageHeader,
  PaneTabs,
  SubTabs,
  MetaBar,
  Crumb,
  Card,
  StatCard,
  StatRow,
  Metric,
  Bar,
  LiveBadge,
  Empty,
  Note,
  Cell,
  DataTable,
  Field,
  FieldGrid,
  Input,
  Textarea,
  Select,
  SegField,
  Toggle,
  Modal,
  Toast,
  Loader,
  PageLoader
};
