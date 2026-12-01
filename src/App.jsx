/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useState, useEffect, useRef } from "react";
import { api, setActiveIdentityContext } from "./services/api.js";
import { malpracticeDetector } from "./utils/malpracticeDetector.js";
import { MalpracticeLockdown } from "./components/MalpracticeLockdown.jsx";
import { TopNavigation } from "./components/TopNavigation.jsx";
import { ConsoleTabBar } from "./components/ConsoleTabBar.jsx";
import { SidebarNavigation } from "./components/SidebarNavigation.jsx";
import { TerminalPanel } from "./components/TerminalPanel.jsx";
import { AuthModal } from "./components/AuthModal.jsx";
import { AccessDenied } from "./components/AccessDenied.jsx";
import { checkServicePermission } from "./utils/policyGuard.js";
import { ComputeView } from "./views/ComputeView.jsx";
import { NetworkingView } from "./views/NetworkingView.jsx";
import { StorageView } from "./views/StorageView.jsx";
import { IdentityView } from "./views/IdentityView.jsx";
import { LearningModeView } from "./views/LearningModeView.jsx";
import { ExamModeView } from "./views/ExamModeView.jsx";
import { AdminView } from "./views/AdminView.jsx";
import { ProgressView } from "./views/ProgressView.jsx";
import { Sidebar, Loader, Modal, Toast } from "./design-system/index.jsx";

function App() {
  const [lightTheme, setLightTheme] = useState(() => {
    try {
      return localStorage.getItem("nx3-theme") === "light";
    } catch {
      return false;
    }
  });

  const handleToggleTheme = () => {
    setLightTheme((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("nx3-theme", next ? "light" : "dark");
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  const [currentView, setCurrentView] = useState("console");
  const [activeProvider, setActiveProvider] = useState("aws");
  const [activeRegion, setActiveRegion] = useState("us-east-1");
  const [activeService, setActiveService] = useState("compute");
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [appToast, setAppToast] = useState(null);
  const [showDestroyModal, setShowDestroyModal] = useState(false);
  const [isDestroying, setIsDestroying] = useState(false);

  const showToast = (message, tone = "ok") => {
    setAppToast({ message, tone });
    setTimeout(() => {
      setAppToast((prev) => (prev?.message === message ? null : prev));
    }, 4200);
  };

  const [tabs, setTabs] = useState([
    {
      id: "tab-init-1",
      title: "EC2 Compute",
      view: "console",
      service: "compute",
      networkSubTab: "vpcs",
      provider: "aws",
      iconType: "compute",
      createdAt: Date.now()
    }
  ]);
  const [activeTabId, setActiveTabId] = useState("tab-init-1");
  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const getTabMetadata = (view, service, provider, networkSubTab) => {
    const providerUpper = provider.toUpperCase();
    if (view === "labs") return { title: "Learning Labs", iconType: "lab" };
    if (view === "exams") return { title: "Cloud Exams", iconType: "exam" };
    if (view === "terminal") return { title: "Cloud Shell CLI", iconType: "terminal" };
    if (view === "progress") return { title: "Learning Progress", iconType: "progress" };
    if (view === "admin") return { title: "Admin & Forensics", iconType: "admin" };
    if (service === "compute") {
      const names = {
        aws: "EC2 Compute",
        azure: "Virtual Machines",
        gcp: "Compute Engine",
        oci: "Compute Instances"
      };
      return { title: names[provider] || `${providerUpper} Compute`, iconType: "compute" };
    }
    if (service === "network") {
      if (networkSubTab === "subnets") return { title: "Subnets Config", iconType: "subnet" };
      if (networkSubTab === "security_groups") return { title: "Security Groups", iconType: "network" };
      return { title: `${providerUpper} VPC & Networks`, iconType: "network" };
    }
    if (service === "storage") return { title: `${providerUpper} Storage`, iconType: "storage" };
    if (service === "iam") return { title: `${providerUpper} IAM Identity`, iconType: "iam" };
    return { title: `${providerUpper} Console`, iconType: "compute" };
  };

  const updateActiveTab = (updates) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id === activeTabId) {
          const next = { ...t, ...updates };
          const meta = getTabMetadata(next.view, next.service, next.provider, next.networkSubTab);
          return {
            ...next,
            title: updates.title || meta.title,
            iconType: updates.iconType || meta.iconType
          };
        }
        return t;
      })
    );
  };

  const handleSelectTab = (tabId) => {
    const target = tabs.find((t) => t.id === tabId);
    if (!target) return;
    setActiveTabId(tabId);
    setCurrentView(target.view);
    setActiveService(target.service);
    setActiveProvider(target.provider);
  };

  const handleDuplicateTab = (tabIdToDuplicate) => {
    const sourceTab =
      tabs.find((t) => t.id === (tabIdToDuplicate || activeTabId)) || activeTab || tabs[0];
    const newId = `tab-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    let newTitle = `${sourceTab.title} (Duplicate)`;
    if (
      sourceTab.service === "network" &&
      (sourceTab.networkSubTab === "subnets" || sourceTab.iconType === "subnet")
    ) {
      newTitle = `Subnets Config (${tabs.length + 1})`;
    } else if (sourceTab.title.includes("(")) {
      newTitle = `${sourceTab.title.split("(")[0].trim()} (${tabs.length + 1})`;
    }
    const newTab = {
      id: newId,
      title: newTitle,
      view: sourceTab.view,
      service: sourceTab.service,
      networkSubTab: sourceTab.networkSubTab || "vpcs",
      provider: sourceTab.provider,
      iconType: sourceTab.iconType,
      createdAt: Date.now()
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newId);
    setCurrentView(newTab.view);
    setActiveService(newTab.service);
    setActiveProvider(newTab.provider);
  };

  const handleOpenNewTab = (preset) => {
    const newId = `tab-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const prov = preset.provider || activeProvider;
    const newTab = {
      id: newId,
      title: preset.title,
      view: preset.view,
      service: preset.service,
      networkSubTab: preset.networkSubTab,
      provider: prov,
      iconType: preset.iconType,
      createdAt: Date.now()
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newId);
    setCurrentView(newTab.view);
    setActiveService(newTab.service);
    setActiveProvider(prov);
  };

  const handleOpenSubnetsInNewTab = () => {
    const count = tabs.filter((t) => t.iconType === "subnet").length + 1;
    handleOpenNewTab({
      title: `Subnets Config (${count})`,
      view: "console",
      service: "network",
      networkSubTab: "subnets",
      provider: activeProvider,
      iconType: "subnet"
    });
  };

  const handleCloseTab = (tabIdToClose) => {
    if (tabs.length <= 1) return;
    const remaining = tabs.filter((t) => t.id !== tabIdToClose);
    setTabs(remaining);
    if (activeTabId === tabIdToClose) {
      const nextTab = remaining[remaining.length - 1];
      setActiveTabId(nextTab.id);
      setCurrentView(nextTab.view);
      setActiveService(nextTab.service);
      setActiveProvider(nextTab.provider);
    }
  };

  const handleNavigate = (view) => {
    setCurrentView(view);
    updateActiveTab({ view });
  };

  const handleSelectService = (service) => {
    setActiveService(service);
    updateActiveTab({ service });
  };

  const [currentUser, setCurrentUser] = useState(null);
  const [platformUser, setPlatformUser] = useState(null);
  const [activeIamUser, setActiveIamUser] = useState(null);
  const [activeAssumedRole, setActiveAssumedRole] = useState(null);
  const [customPolicies, setCustomPolicies] = useState([]);
  const [rolesList, setRolesList] = useState([]);
  const [activeIamTab, setActiveIamTab] = useState("users");
  const [accountId] = useState("123456789012");
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(true);
  const [malpracticeIncident, setMalpracticeIncident] = useState(malpracticeDetector.getIncident());
  const [activeSandbox, setActiveSandbox] = useState(null);
  const [instances, setInstances] = useState([]);
  const [vpcs, setVpcs] = useState([]);
  const [buckets, setBuckets] = useState([]);
  const [iamUsers, setIamUsers] = useState([]);

  const [labs, setLabs] = useState([]);
  const [exams, setExams] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const isRefreshingRef = useRef(false);

  const activeExamObj =
    activeSandbox?.mode === "exam"
      ? exams.find((e) => e.id === activeSandbox.examId) || null
      : null;

  const activeExamContext =
    activeSandbox?.mode === "exam"
      ? {
          examId: activeSandbox.examId || activeExamObj?.id || "exam-active",
          examTitle: activeExamObj?.title || "Practical Cloud Examination",
          sandboxId: activeSandbox.sandboxId,
          actorId:
            activeIamUser?.username ||
            currentUser?.empId ||
            currentUser?.name ||
            "exam-candidate"
        }
      : null;

  useEffect(() => {
    malpracticeDetector.updateContext(
      activeIamUser,
      accountId,
      activeSandbox?.sandboxId || "sbx-default",
      activeExamContext
    );
    const unsubscribe = malpracticeDetector.subscribe((incident) => {
      if (
        activeExamContext ||
        incident?.examMode ||
        activeIamUser ||
        currentUser?.loginType === "IAM"
      ) {
        setMalpracticeIncident(incident);
      }
    });
    return () => {
      unsubscribe();
    };
  }, [
    activeIamUser,
    accountId,
    activeSandbox?.sandboxId,
    activeSandbox?.mode,
    activeSandbox?.examId,
    activeExamObj?.title,
    currentUser?.loginType,
    currentUser?.empId,
    currentUser?.name
  ]);

  useEffect(() => {
    setActiveIdentityContext(
      activeIamUser?.username || null,
      activeAssumedRole?.roleName || null
    );
  }, [activeIamUser, activeAssumedRole]);

  const loadInitialData = async (studentId = currentUser?.id || platformUser?.id || "platform-user") => {
    setIsLoading(true);
    try {
      const [labsRes, examsRes, sbxRes] = await Promise.all([
        api.getLabs(),
        api.getExams(),
        api.listSandboxes()
      ]);
      setLabs(labsRes.labs);
      setExams(examsRes.exams);
      const existing = sbxRes.sandboxes.find((s) => s.status === "RUNNING") || sbxRes.sandboxes[0];
      if (existing) {
        setActiveSandbox(existing);
        setActiveProvider(existing.provider);
        await refreshResources(existing.sandboxId);
      } else {
        const created = await api.createSandbox({
          studentId,
          provider: "aws",
          mode: "free_console",
          durationMinutes: 60
        });
        setActiveSandbox(created.sandbox);
        setActiveProvider("aws");
        if (created.resources) {
          if (created.resources.sandbox) setActiveSandbox(created.resources.sandbox);
          setInstances(created.resources.instances || []);
          setVpcs(created.resources.networks || []);
          setBuckets(created.resources.buckets || []);
          setIamUsers(created.resources.users || []);
        } else {
          await refreshResources(created.sandbox.sandboxId);
        }
      }
    } catch (err) {
      console.warn("Initial data loading fallback:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    api.getMe().then(async ({ user }) => {
      if (cancelled) return;
      if (!user) {
        setIsLoading(false);
        setIsAuthModalOpen(true);
        return;
      }
      setCurrentUser(user);
      setPlatformUser(user);
      await loadInitialData(user.id);
    }).catch(() => {
      if (!cancelled) {
        setIsLoading(false);
        setIsAuthModalOpen(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshResources = async (sandboxId) => {
    const sId = sandboxId || activeSandbox?.sandboxId;
    if (!sId || isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsSyncing(true);
    try {
      const [data, policiesRes, rolesRes] = await Promise.all([
        api.getSandboxResources(sId),
        api.listPolicies(activeProvider, sId).catch(() => ({ policies: [] })),
        api.listRoles(activeProvider, sId).catch(() => ({ roles: [] }))
      ]);
      if (data) {
        if (data.sandbox) setActiveSandbox(data.sandbox);
        if (data.instances) setInstances(data.instances);
        if (data.networks) setVpcs(data.networks);
        if (data.buckets) setBuckets(data.buckets);
        if (data.users) setIamUsers(data.users);
      }
      if (policiesRes?.policies) setCustomPolicies(policiesRes.policies);
      if (rolesRes?.roles) setRolesList(rolesRes.roles);
    } catch (err) {
      console.warn("Sandbox resources temporarily unavailable:", err?.message || err);
    } finally {
      isRefreshingRef.current = false;
      setIsSyncing(false);
    }
  };

  const handleProviderChange = async (newProvider) => {
    setActiveProvider(newProvider);
    updateActiveTab({ provider: newProvider });
    if (activeSandbox && activeSandbox.provider !== newProvider) {
      try {
        const created = await api.createSandbox({
          studentId: currentUser?.id || platformUser?.id || "platform-user",
          provider: newProvider,
          mode: "free_console",
          durationMinutes: 60
        });
        setActiveSandbox(created.sandbox);
        if (created.resources) {
          if (created.resources.sandbox) setActiveSandbox(created.resources.sandbox);
          setInstances(created.resources.instances || []);
          setVpcs(created.resources.networks || []);
          setBuckets(created.resources.buckets || []);
          setIamUsers(created.resources.users || []);
        } else {
          await refreshResources(created.sandbox.sandboxId);
        }
      } catch (err) {
        showToast(`Failed to switch provider: ${err.message}`, "danger");
      }
    }
  };

  const handleStartLab = async (lab) => {
    try {
      const res = await api.createSandbox({
        studentId: currentUser?.id || platformUser?.id || "platform-user",
        provider: lab.provider,
        mode: "learning",
        labId: lab.id,
        durationMinutes: lab.durationMinutes
      });
      setActiveSandbox(res.sandbox);
      setActiveProvider(lab.provider);
      if (res.resources) {
        if (res.resources.sandbox) setActiveSandbox(res.resources.sandbox);
        setInstances(res.resources.instances || []);
        setVpcs(res.resources.networks || []);
        setBuckets(res.resources.buckets || []);
        setIamUsers(res.resources.users || []);
      } else {
        await refreshResources(res.sandbox.sandboxId);
      }
      showToast(`Lab environment provisioned: ${lab.title}`);
    } catch (err) {
      showToast(`Error starting lab: ${err.message}`, "danger");
    }
  };

  const handleStartExam = async (exam) => {
    try {
      const res = await api.startExam(exam.id, currentUser?.id || platformUser?.id || "platform-user");
      setActiveSandbox(res.sandbox);
      setActiveProvider(exam.provider);
      await refreshResources(res.sandbox.sandboxId);
      if (typeof document !== "undefined" && document.documentElement?.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      showToast(`Exam started — anti-malpractice proctoring is now armed: ${exam.title}`);
    } catch (err) {
      showToast(`Error starting exam: ${err.message}`, "danger");
    }
  };

  const handleExamFinished = async () => {
    if (typeof document !== "undefined" && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    try {
      const created = await api.createSandbox({
        studentId: currentUser?.id || platformUser?.id || "platform-user",
        provider: activeProvider,
        mode: "free_console",
        durationMinutes: 60
      });
      setActiveSandbox(created.sandbox);
      if (created.resources) {
        if (created.resources.sandbox) setActiveSandbox(created.resources.sandbox);
        setInstances(created.resources.instances || []);
        setVpcs(created.resources.networks || []);
        setBuckets(created.resources.buckets || []);
        setIamUsers(created.resources.users || []);
      } else {
        await refreshResources(created.sandbox.sandboxId);
      }
    } catch {
      setActiveSandbox((prev) => (prev?.mode === "exam" ? { ...prev, mode: "free_console", examId: null } : prev));
    }
  };

  const handleConfirmDestroySandbox = async () => {
    if (!activeSandbox) return;
    setIsDestroying(true);
    try {
      await api.destroySandbox(activeSandbox.sandboxId);
      setActiveSandbox(null);
      setInstances([]);
      setVpcs([]);
      setBuckets([]);
      setIamUsers([]);
      const created = await api.createSandbox({
        studentId: currentUser?.id || platformUser?.id || "platform-user",
        provider: activeProvider,
        mode: "free_console",
        durationMinutes: 60
      });
      setActiveSandbox(created.sandbox);
      if (created.resources) {
        if (created.resources.sandbox) setActiveSandbox(created.resources.sandbox);
        setInstances(created.resources.instances || []);
        setVpcs(created.resources.networks || []);
        setBuckets(created.resources.buckets || []);
        setIamUsers(created.resources.users || []);
      } else {
        await refreshResources(created.sandbox.sandboxId);
      }
      setShowDestroyModal(false);
      showToast("Sandbox destroyed and replaced with a fresh environment.");
    } catch (err) {
      showToast(`Error: ${err.message}`, "danger");
    } finally {
      setIsDestroying(false);
    }
  };

  const handlePauseSandbox = async () => {
    if (!activeSandbox) return;
    try {
      const res = await api.pauseSandbox(activeSandbox.sandboxId);
      setActiveSandbox(res.sandbox);
      showToast("Sandbox paused.");
    } catch (err) {
      showToast(`Error: ${err.message}`, "danger");
    }
  };

  const handleResumeSandbox = async () => {
    if (!activeSandbox) return;
    try {
      const res = await api.resumeSandbox(activeSandbox.sandboxId);
      setActiveSandbox(res.sandbox);
      showToast("Sandbox resumed.");
    } catch (err) {
      showToast(`Error: ${err.message}`, "danger");
    }
  };

  const handleLoginSuccess = (user, iamUser) => {
    setCurrentUser(user);
    if (iamUser) {
      setActiveIamUser(iamUser);
      if (iamUser.provider) setActiveProvider(iamUser.provider);
    } else {
      setPlatformUser(user);
      setActiveIamUser(null);
      malpracticeDetector.clearLockout();
      setMalpracticeIncident(null);
      loadInitialData(user.id);
    }
    if (iamUser) refreshResources();
  };

  const handleLoginAsIamUser = (iamUser) => {
    setActiveIamUser(iamUser);
    if (iamUser.provider) setActiveProvider(iamUser.provider);
    const synthUser = {
      id: `iam-${iamUser.id}`,
      email: `${iamUser.username}@${accountId}.iam`,
      name: `${iamUser.username} (IAM)`,
      role: "STUDENT",
      loginType: "IAM",
      createdAt: iamUser.createdAt
    };
    setCurrentUser(synthUser);
  };

  const handleLogoutIam = () => {
    malpracticeDetector.clearLockout();
    setMalpracticeIncident(null);
    setActiveIamUser(null);
    setActiveAssumedRole(null);
    setCurrentUser(platformUser);
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (err) {
      showToast(`Sign out failed: ${err.message}`, "danger");
      return;
    }
    malpracticeDetector.clearLockout();
    setMalpracticeIncident(null);
    setActiveIamUser(null);
    setActiveAssumedRole(null);
    setCurrentUser(null);
    setPlatformUser(null);
    setIsAuthModalOpen(true);
    setIsLoading(false);
  };

  const handleAssumeRole = (role) => setActiveAssumedRole(role);
  const handleExitRole = () => setActiveAssumedRole(null);

  const handleSelectResourceFromSearch = (result) => {
    if (result.targetView && result.targetView !== "console") {
      handleNavigate(result.targetView);
      return;
    }
    if (result.type === "instance") {
      setCurrentView("console");
      setActiveService("compute");
      updateActiveTab({ view: "console", service: "compute", iconType: "compute" });
    } else if (result.type === "vpc") {
      setCurrentView("console");
      setActiveService("network");
      updateActiveTab({ view: "console", service: "network", networkSubTab: "vpcs", iconType: "network" });
    } else if (result.type === "subnet") {
      setCurrentView("console");
      setActiveService("network");
      updateActiveTab({ view: "console", service: "network", networkSubTab: "subnets", iconType: "subnet" });
    } else if (result.type === "security_group") {
      setCurrentView("console");
      setActiveService("network");
      updateActiveTab({
        view: "console",
        service: "network",
        networkSubTab: "security_groups",
        iconType: "network"
      });
    } else if (result.type === "policy") {
      setCurrentView("console");
      setActiveService("iam");
      setActiveIamTab("policies");
      updateActiveTab({ view: "console", service: "iam", iconType: "iam" });
    } else if (result.type === "bucket") {
      setCurrentView("console");
      setActiveService("storage");
      updateActiveTab({ view: "console", service: "storage", iconType: "storage" });
    } else if (result.type === "user") {
      setCurrentView("console");
      setActiveService("iam");
      setActiveIamTab("users");
      updateActiveTab({ view: "console", service: "iam", iconType: "iam" });
    } else if (result.type === "role") {
      setCurrentView("console");
      setActiveService("iam");
      setActiveIamTab("roles");
      updateActiveTab({ view: "console", service: "iam", iconType: "iam" });
    } else if (result.targetService) {
      setCurrentView("console");
      setActiveService(result.targetService);
      updateActiveTab({ view: "console", service: result.targetService });
    }
  };

  const renderServiceOrDenied = (serviceKey, allowedComponent) => {
    const perm = checkServicePermission(
      serviceKey,
      currentUser,
      activeIamUser,
      accountId,
      activeAssumedRole,
      customPolicies,
      rolesList
    );
    if (!perm.allowed) {
      return (
        <AccessDenied
          check={perm}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onSwitchToRoot={() => {
            setCurrentUser(platformUser);
            setActiveIamUser(null);
            setActiveAssumedRole(null);
          }}
        />
      );
    }
    return allowedComponent;
  };

  const isRoot = currentUser?.loginType === "ROOT" || currentUser?.role === "ROOT" || currentUser?.role === "SUPER_ADMIN";
  const railInitials = isRoot
    ? "RT"
    : activeIamUser
      ? activeIamUser.username.slice(0, 2).toUpperCase()
      : "NC";

  const railItems = [
    { id: "console", label: "Cloud Console", icon: "dash" },
    { id: "labs", label: "Learning Labs", icon: "programs", badge: labs.length || 0 },
    { id: "exams", label: "Cloud Exams", icon: "audits" },
    { id: "terminal", label: "Cloud Shell", icon: "terminal" },
    { id: "progress", label: "Progress", icon: "medal" },
    { id: "admin", label: "Admin & Forensics", icon: "gear" }
  ].map((item) => {
    const perm = checkServicePermission(
      item.id,
      currentUser,
      activeIamUser,
      accountId,
      activeAssumedRole,
      customPolicies,
      rolesList
    );
    return { ...item, locked: !perm.allowed };
  });

  const rootClass = lightTheme ? "nx3 light" : "nx3";

  if (isLoading) {
    return (
      <div className={rootClass}>
        <Loader fullScreen label="Initializing NeoCloud Platform Runtime..." />
      </div>
    );
  }

  if (!platformUser) {
    return (
      <div className={rootClass}>
        <AuthModal
          isOpen={true}
          onClose={() => {}}
          currentUser={null}
          activeIamUser={null}
          onLoginSuccess={handleLoginSuccess}
          activeProvider={activeProvider}
          sandboxId="sbx-default"
          iamUsers={[]}
        />
      </div>
    );
  }

  if (
    malpracticeIncident &&
    (activeExamContext ||
      malpracticeIncident.examMode ||
      activeIamUser ||
      currentUser?.loginType === "IAM")
  ) {
    return (
      <div className={rootClass}>
        <MalpracticeLockdown
          incident={malpracticeIncident}
          onAdminUnlock={() => {
            malpracticeDetector.clearLockout();
            setMalpracticeIncident(null);
          }}
          onSwitchToRoot={() => {
            malpracticeDetector.clearLockout();
            setMalpracticeIncident(null);
            setActiveIamUser(null);
            setActiveAssumedRole(null);
            setCurrentUser(platformUser);
          }}
        />
      </div>
    );
  }

  return (
    <div className={rootClass}>
      <div className="n-app">
        <Sidebar
          items={railItems}
          active={currentView}
          onSelect={handleNavigate}
          logoTitle="NeoCloud Console"
          onLogo={() => handleNavigate("console")}
          onSync={() => refreshResources()}
          syncing={isSyncing}
          light={lightTheme}
          onTheme={handleToggleTheme}
          initials={railInitials}
          onProfile={() => setIsAuthModalOpen(true)}
          profileTitle="Switch identity / sign in"
        />

        <div className="n-body">
          <TopNavigation
            currentView={currentView}
            onNavigate={handleNavigate}
            activeProvider={activeProvider}
            onProviderChange={handleProviderChange}
            activeRegion={activeRegion}
            onRegionChange={setActiveRegion}
            activeSandbox={activeSandbox}
            onToggleTerminal={() => setIsTerminalOpen((prev) => !prev)}
            isTerminalOpen={isTerminalOpen}
            onDestroySandbox={activeSandbox ? () => setShowDestroyModal(true) : undefined}
            onPauseSandbox={activeSandbox ? handlePauseSandbox : undefined}
            onResumeSandbox={activeSandbox ? handleResumeSandbox : undefined}
            currentUser={currentUser}
            activeIamUser={activeIamUser}
            activeAssumedRole={activeAssumedRole}
            onExitRole={handleExitRole}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onLogoutIam={activeIamUser ? handleLogoutIam : undefined}
            onLogout={handleLogout}
            accountId={accountId}
            instances={instances}
            vpcs={vpcs}
            policies={customPolicies}
            buckets={buckets}
            iamUsers={iamUsers}
            roles={rolesList}
            onSelectResource={handleSelectResourceFromSearch}
          />

          <ConsoleTabBar
            tabs={tabs}
            activeTabId={activeTabId}
            onSelectTab={handleSelectTab}
            onCloseTab={handleCloseTab}
            onDuplicateTab={handleDuplicateTab}
            onOpenNewTab={handleOpenNewTab}
          />

          {currentView === "console" && (
            <SidebarNavigation
              provider={activeProvider}
              activeService={activeService}
              onSelectService={handleSelectService}
              currentUser={currentUser}
              activeIamUser={activeIamUser}
              activeAssumedRole={activeAssumedRole}
              policies={customPolicies}
              roles={rolesList}
              accountId={accountId}
            />
          )}

          <div className="n-scroll">
            <main className="n-page" key={`${currentView}-${activeService}-${activeTabId}`}>
              {currentView === "console" && (
                <>
                  {activeService === "compute" &&
                    renderServiceOrDenied(
                      "compute",
                      <ComputeView
                        provider={activeProvider}
                        region={activeRegion}
                        sandboxId={activeSandbox?.sandboxId || "sbx-default"}
                        instances={instances}
                        vpcs={vpcs}
                        onRefresh={() => refreshResources()}
                        onOpenTerminalWithCommand={() => setIsTerminalOpen(true)}
                      />
                    )}

                  {activeService === "network" &&
                    renderServiceOrDenied(
                      "network",
                      <NetworkingView
                        provider={activeProvider}
                        sandboxId={activeSandbox?.sandboxId || "sbx-default"}
                        vpcs={vpcs}
                        onRefresh={() => refreshResources()}
                        activeSubTab={activeTab?.networkSubTab}
                        onSubTabChange={(subTab) => updateActiveTab({ networkSubTab: subTab })}
                        onOpenSubnetsInNewTab={handleOpenSubnetsInNewTab}
                      />
                    )}

                  {activeService === "storage" &&
                    renderServiceOrDenied(
                      "storage",
                      <StorageView
                        provider={activeProvider}
                        sandboxId={activeSandbox?.sandboxId || "sbx-default"}
                        buckets={buckets}
                        onRefresh={() => refreshResources()}
                      />
                    )}

                  {activeService === "iam" &&
                    renderServiceOrDenied(
                      "iam",
                      <IdentityView
                        provider={activeProvider}
                        sandboxId={activeSandbox?.sandboxId || "sbx-default"}
                        users={iamUsers}
                        onRefresh={() => refreshResources()}
                        onLoginAsIamUser={handleLoginAsIamUser}
                        activeIamUser={activeIamUser}
                        onAssumeRole={handleAssumeRole}
                        activeAssumedRole={activeAssumedRole}
                        onExitRole={handleExitRole}
                        initialTab={activeIamTab}
                      />
                    )}
                </>
              )}

              {currentView === "labs" &&
                renderServiceOrDenied(
                  "labs",
                  <LearningModeView
                    labs={labs}
                    activeSandbox={activeSandbox}
                    onStartLab={handleStartLab}
                    onNavigateToConsole={() => handleNavigate("console")}
                    onOpenTerminal={() => setIsTerminalOpen(true)}
                  />
                )}

              {currentView === "exams" &&
                renderServiceOrDenied(
                  "exams",
                  <ExamModeView
                    exams={exams}
                    activeSandbox={activeSandbox}
                    onStartExam={handleStartExam}
                    onExamFinished={handleExamFinished}
                    onNavigateToConsole={() => handleNavigate("console")}
                    onOpenTerminal={() => setIsTerminalOpen(true)}
                  />
                )}

              {currentView === "terminal" &&
                renderServiceOrDenied(
                  "terminal",
                  <div style={{ height: "72vh", minHeight: 540, width: "100%" }}>
                    <TerminalPanel
                      sandboxId={activeSandbox?.sandboxId || "sbx-default"}
                      provider={activeProvider}
                      isFloating={false}
                    />
                  </div>
                )}

              {currentView === "progress" && <ProgressView />}

              {currentView === "admin" &&
                renderServiceOrDenied(
                  "admin",
                  <AdminView onRefreshAll={() => refreshResources()} />
                )}
            </main>
          </div>
        </div>
      </div>

      {isTerminalOpen && currentView !== "terminal" && (
        <TerminalPanel
          sandboxId={activeSandbox?.sandboxId || "sbx-default"}
          provider={activeProvider}
          onClose={() => setIsTerminalOpen(false)}
          isFloating={true}
        />
      )}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        activeIamUser={activeIamUser}
        onLoginSuccess={handleLoginSuccess}
        activeProvider={activeProvider}
        sandboxId={activeSandbox?.sandboxId || "sbx-default"}
        iamUsers={iamUsers}
      />

      {showDestroyModal && (
        <Modal
          eyebrow="Sandbox lifecycle"
          title="Destroy active sandbox?"
          sub="All provisioned instances, VPCs, buckets, and IAM users in this sandbox will be released and a clean environment will be created."
          size="sm"
          danger
          saving={isDestroying}
          confirmLabel="Destroy sandbox"
          onClose={() => setShowDestroyModal(false)}
          onConfirm={handleConfirmDestroySandbox}
        />
      )}

      {appToast && (
        <Toast
          message={appToast.message}
          tone={appToast.tone}
          onClose={() => setAppToast(null)}
        />
      )}
    </div>
  );
}

export { App as default };
