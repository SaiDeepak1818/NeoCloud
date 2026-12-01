import { useState, useRef, useEffect } from "react";
import { Icon, Badge } from "../design-system/index.jsx";

const TAB_ICON_MAP = {
  subnet: "grid",
  network: "network",
  compute: "server",
  storage: "database",
  iam: "shield",
  terminal: "terminal",
  lab: "programs",
  exam: "audits",
  progress: "medal",
  admin: "gear"
};

const renderTabIcon = (iconType) => (
  <Icon name={TAB_ICON_MAP[iconType] || "grid"} size={14} />
);

const ConsoleTabBar = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onDuplicateTab,
  onOpenNewTab
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  return (
    <div className="n-tabbar">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          overflowX: "auto",
          flex: 1,
          minWidth: 0
        }}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              title={`${tab.title} (${tab.provider.toUpperCase()})`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "5px 8px 5px 10px",
                borderRadius: "var(--r-xs)",
                border: `1px solid ${isActive ? "var(--ac-brd)" : "var(--brd)"}`,
                background: isActive ? "var(--ac-dim)" : "var(--bg3)",
                color: isActive ? "var(--ac)" : "var(--tx2)",
                cursor: "pointer",
                flexShrink: 0,
                maxWidth: 220,
                transition: "border-color 0.15s ease, background 0.15s ease, color 0.15s ease"
              }}
            >
              <span style={{ display: "inline-flex", flexShrink: 0 }}>
                {renderTabIcon(tab.iconType)}
              </span>
              <span
                style={{
                  font: "700 12px/1.15 var(--sans)",
                  color: isActive ? "var(--tx)" : "var(--tx2)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap"
                }}
              >
                {tab.title}
              </span>
              <span
                className="mono"
                style={{
                  fontSize: 9.5,
                  textTransform: "uppercase",
                  color: isActive ? "var(--ac)" : "var(--tx3)"
                }}
              >
                {tab.provider}
              </span>

              <div style={{ display: "inline-flex", alignItems: "center", gap: 2, marginLeft: 2 }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicateTab(tab.id);
                  }}
                  title="Duplicate tab"
                  style={{
                    border: 0,
                    background: "transparent",
                    color: "var(--tx3)",
                    padding: 3,
                    borderRadius: 4,
                    cursor: "pointer",
                    display: "inline-flex"
                  }}
                >
                  <Icon name="copy" size={12} />
                </button>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.id);
                    }}
                    title="Close tab"
                    style={{
                      border: 0,
                      background: "transparent",
                      color: "var(--tx3)",
                      padding: 3,
                      borderRadius: 4,
                      cursor: "pointer",
                      display: "inline-flex"
                    }}
                  >
                    <Icon name="close" size={12} />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Duplicate Tab + Presets Menu */}
        <div style={{ position: "relative", display: "inline-flex", flexShrink: 0 }} ref={dropdownRef}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
            <button
              type="button"
              className="n-xs"
              onClick={() => onDuplicateTab(activeTabId)}
              title="Duplicate current tab inside console"
            >
              <Icon name="plus" size={13} />
              <span className="hidden sm:inline">Duplicate tab</span>
            </button>
            <button
              type="button"
              className="n-xs mute ico"
              onClick={() => setShowDropdown((prev) => !prev)}
              title="Open preset in new in-app tab"
              aria-label="Open preset in new in-app tab"
            >
              <Icon name="chev" size={13} />
            </button>
          </div>

          {showDropdown && (
            <div className="n-amenu-pop" style={{ left: 0, right: "auto", width: 260 }}>
              <button
                type="button"
                className="n-amenu-item t-go"
                onClick={() => {
                  onDuplicateTab(activeTabId);
                  setShowDropdown(false);
                }}
              >
                <span className="n-amenu-ic">
                  <Icon name="copy" />
                </span>
                <span className="n-amenu-txt">
                  <b>Duplicate current view</b>
                  <span>Clone {activeTab?.title || "active tab"}</span>
                </span>
              </button>

              <button
                type="button"
                className="n-amenu-item"
                onClick={() => {
                  onOpenNewTab({
                    title: "Subnets Config",
                    view: "console",
                    service: "network",
                    networkSubTab: "subnets",
                    provider: activeTab?.provider || "aws",
                    iconType: "subnet"
                  });
                  setShowDropdown(false);
                }}
              >
                <span className="n-amenu-ic">
                  <Icon name="grid" />
                </span>
                <span className="n-amenu-txt">
                  <b>Subnets Configuration</b>
                  <span>Dedicated tab for CIDRs and routing</span>
                </span>
              </button>

              <button
                type="button"
                className="n-amenu-item"
                onClick={() => {
                  onOpenNewTab({
                    title: "VPC & Topology",
                    view: "console",
                    service: "network",
                    networkSubTab: "vpcs",
                    provider: activeTab?.provider || "aws",
                    iconType: "network"
                  });
                  setShowDropdown(false);
                }}
              >
                <span className="n-amenu-ic">
                  <Icon name="network" />
                </span>
                <span className="n-amenu-txt">
                  <b>VPC & Topology</b>
                  <span>Virtual networks and security groups</span>
                </span>
              </button>

              <button
                type="button"
                className="n-amenu-item"
                onClick={() => {
                  onOpenNewTab({
                    title: "Compute Instances",
                    view: "console",
                    service: "compute",
                    provider: activeTab?.provider || "aws",
                    iconType: "compute"
                  });
                  setShowDropdown(false);
                }}
              >
                <span className="n-amenu-ic">
                  <Icon name="server" />
                </span>
                <span className="n-amenu-txt">
                  <b>Compute Instances</b>
                  <span>Virtual machine provisioning</span>
                </span>
              </button>

              <button
                type="button"
                className="n-amenu-item"
                onClick={() => {
                  onOpenNewTab({
                    title: "Cloud Shell CLI",
                    view: "terminal",
                    service: "terminal",
                    provider: activeTab?.provider || "aws",
                    iconType: "terminal"
                  });
                  setShowDropdown(false);
                }}
              >
                <span className="n-amenu-ic">
                  <Icon name="terminal" />
                </span>
                <span className="n-amenu-txt">
                  <b>Cloud Shell CLI</b>
                  <span>Interactive Floci terminal session</span>
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="hidden lg:flex items-center gap-2 shrink-0">
        <Badge tone="b-g">IN-APP MULTI-TAB</Badge>
        <span className="n-ts mono">Zero blur trigger</span>
      </div>
    </div>
  );
};

export { ConsoleTabBar, renderTabIcon };
