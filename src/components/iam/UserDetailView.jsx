import { useState, useEffect } from "react";
import { api } from "../../services/api.js";
import {
  ArrowLeft,
  Key,
  ShieldCheck,
  Lock,
  Copy,
  Check,
  Plus,
  Trash2,
  LogIn,
  FileText,
  Users,
  Eye,
  Code,
  AlertTriangle,
  X,
  Search,
  CheckCircle2,
  MinusCircle
} from "lucide-react";
const UserDetailView = ({
  user,
  provider,
  sandboxId,
  policies,
  groups,
  allUsers,
  onBack,
  onRefresh,
  onLoginAsUser,
  isCurrentUser
}) => {
  const [currentUser, setCurrentUser] = useState(user);
  useEffect(() => {
    setCurrentUser(user);
  }, [user]);
  const [activeTab, setActiveTab] = useState("permissions");
  const [copiedKey, setCopiedKey] = useState(null);
  const [notification, setNotification] = useState(null);
  const [showAttachPolicyModal, setShowAttachPolicyModal] = useState(false);
  const [showCreateInlineModal, setShowCreateInlineModal] = useState(false);
  const [showManageConsoleModal, setShowManageConsoleModal] = useState(false);
  const [showAddGroupModal, setShowAddGroupModal] = useState(false);
  const [showViewPolicyDoc, setShowViewPolicyDoc] = useState(null);
  const [newKeyCreated, setNewKeyCreated] = useState(null);
  const [policyToDetach, setPolicyToDetach] = useState(null);
  const [policyToDelete, setPolicyToDelete] = useState(null);
  const [inlinePolicyToDelete, setInlinePolicyToDelete] = useState(null);
  const [showDeleteKeyConfirm, setShowDeleteKeyConfirm] = useState(false);
  const [groupToRemoveUser, setGroupToRemoveUser] = useState(null);
  const [showDeleteUserConfirm, setShowDeleteUserConfirm] = useState(false);
  const [policySearch, setPolicySearch] = useState("");
  const [selectedPoliciesToAttach, setSelectedPoliciesToAttach] = useState([]);
  const [isSubmittingPolicies, setIsSubmittingPolicies] = useState(false);
  const [inlinePolicyName, setInlinePolicyName] = useState("");
  const [inlineEffect, setInlineEffect] = useState("Allow");
  const [inlineActions, setInlineActions] = useState("s3:GetObject, s3:ListBucket");
  const [inlineResource, setInlineResource] = useState("*");
  const [isSubmittingInline, setIsSubmittingInline] = useState(false);
  const [consoleEnabled, setConsoleEnabled] = useState(currentUser.hasConsoleAccess !== false);
  const [consolePassword, setConsolePassword] = useState("NeoCloud@Pass2026");
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdatingConsole, setIsUpdatingConsole] = useState(false);
  const [selectedGroupsToAdd, setSelectedGroupsToAdd] = useState([]);
  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2e3);
  };
  const userGroups = groups.filter(
    (g) => g.userMembers.includes(currentUser.username) || currentUser.groups && currentUser.groups.includes(g.groupName)
  );
  const inheritedPolicies = [];
  userGroups.forEach((g) => {
    g.attachedPolicies.forEach((p) => {
      inheritedPolicies.push({ policyName: p, groupName: g.groupName });
    });
  });
  const effectiveArn = currentUser.arn || `arn:aws:iam::516209541825:user/${currentUser.username}`;
  const creationDateFormatted = currentUser.createdAt || "October 09, 2026, 12:47 (UTC+05:30)";
  const lastLoginFormatted = currentUser.lastLogin || "Never";
  const handleAttachPolicies = async () => {
    if (selectedPoliciesToAttach.length === 0) return;
    setIsSubmittingPolicies(true);
    const polsToAttach = [...selectedPoliciesToAttach];
    try {
      const combined = Array.from(/* @__PURE__ */ new Set([...currentUser.attachedPolicies || [], ...polsToAttach]));
      setCurrentUser((prev) => ({ ...prev, attachedPolicies: combined }));
      await api.attachIamPolicy(provider, currentUser.id, combined);
      setShowAttachPolicyModal(false);
      setSelectedPoliciesToAttach([]);
      setNotification({ type: "success", message: `Successfully attached ${polsToAttach.length} policies to ${currentUser.username}` });
      setTimeout(() => setNotification(null), 4e3);
      onRefresh();
    } catch (err) {
      setNotification({ type: "error", message: `Error attaching policies: ${err.message}` });
      setCurrentUser(user);
    } finally {
      setIsSubmittingPolicies(false);
    }
  };
  const handleConfirmDetach = async () => {
    if (!policyToDetach) return;
    setIsSubmittingPolicies(true);
    const targetPolicy = policyToDetach;
    try {
      const updated = (currentUser.attachedPolicies || []).filter((p) => p !== targetPolicy);
      setCurrentUser((prev) => ({ ...prev, attachedPolicies: updated }));
      let finalPolicies = updated;
      try {
        const res = await api.detachPolicyFromUser(provider, currentUser.id, targetPolicy);
        if (res?.policies) finalPolicies = res.policies;
      } catch {
        const res2 = await api.attachIamPolicy(provider, currentUser.id, updated);
        if (res2?.policies) finalPolicies = res2.policies;
      }
      setCurrentUser((prev) => ({ ...prev, attachedPolicies: finalPolicies }));
      setNotification({ type: "success", message: `Successfully detached policy "${targetPolicy}" from ${currentUser.username}` });
      setTimeout(() => setNotification(null), 4e3);
      onRefresh();
    } catch (err) {
      setNotification({ type: "error", message: `Error detaching policy: ${err.message}` });
      setCurrentUser(user);
    } finally {
      setIsSubmittingPolicies(false);
      setPolicyToDetach(null);
    }
  };
  const handleConfirmDeletePolicy = async () => {
    if (!policyToDelete) return;
    setIsSubmittingPolicies(true);
    const pol = policyToDelete;
    try {
      await api.deletePolicy(provider, pol.id);
      const updated = (currentUser.attachedPolicies || []).filter((p) => p !== pol.name);
      setCurrentUser((prev) => ({ ...prev, attachedPolicies: updated }));
      setNotification({ type: "success", message: `Successfully deleted customer policy "${pol.name}"` });
      setTimeout(() => setNotification(null), 4e3);
      onRefresh();
    } catch (err) {
      setNotification({ type: "error", message: `Error deleting policy: ${err.message}` });
    } finally {
      setIsSubmittingPolicies(false);
      setPolicyToDelete(null);
    }
  };
  const handleConfirmDeleteUser = async () => {
    try {
      await api.deleteIamUser(provider, currentUser.id, sandboxId);
      setShowDeleteUserConfirm(false);
      onBack();
      onRefresh();
    } catch (err) {
      setNotification({ type: "error", message: `Error deleting user: ${err.message}` });
      setShowDeleteUserConfirm(false);
    }
  };
  const handleCreateInlinePolicy = async (e) => {
    e.preventDefault();
    if (!inlinePolicyName.trim()) return;
    setIsSubmittingInline(true);
    try {
      const actionsList = inlineActions.split(",").map((s) => s.trim()).filter(Boolean);
      const doc = {
        version: "2012-10-17",
        statement: [
          {
            sid: "InlinePolicyStatement",
            effect: inlineEffect,
            actions: actionsList.length > 0 ? actionsList : ["*"],
            resources: [inlineResource.trim() || "*"]
          }
        ]
      };
      await api.addUserInlinePolicy(provider, currentUser.id, {
        policyName: inlinePolicyName.trim(),
        document: doc
      });
      setCurrentUser((prev) => ({
        ...prev,
        inlinePolicies: [...prev.inlinePolicies || [], { policyName: inlinePolicyName.trim(), document: doc }]
      }));
      setShowCreateInlineModal(false);
      setInlinePolicyName("");
      setNotification({ type: "success", message: `Customer inline policy "${inlinePolicyName.trim()}" created.` });
      setTimeout(() => setNotification(null), 4e3);
      onRefresh();
    } catch (err) {
      setNotification({ type: "error", message: `Error adding inline policy: ${err.message}` });
    } finally {
      setIsSubmittingInline(false);
    }
  };
  const handleConfirmDeleteInlinePolicy = async () => {
    if (!inlinePolicyToDelete) return;
    try {
      await api.deleteUserInlinePolicy(provider, currentUser.id, inlinePolicyToDelete);
      setCurrentUser((prev) => ({
        ...prev,
        inlinePolicies: (prev.inlinePolicies || []).filter((p) => p.policyName !== inlinePolicyToDelete)
      }));
      setNotification({ type: "success", message: `Inline policy "${inlinePolicyToDelete}" removed.` });
      setTimeout(() => setNotification(null), 4e3);
      onRefresh();
    } catch (err) {
      setNotification({ type: "error", message: `Error removing inline policy: ${err.message}` });
    } finally {
      setInlinePolicyToDelete(null);
    }
  };
  const handleUpdateConsoleAccess = async () => {
    setIsUpdatingConsole(true);
    try {
      await api.updateConsoleAccess(provider, currentUser.id, {
        enabled: consoleEnabled,
        password: consoleEnabled ? consolePassword : void 0
      });
      setCurrentUser((prev) => ({ ...prev, hasConsoleAccess: consoleEnabled }));
      setShowManageConsoleModal(false);
      setNotification({ type: "success", message: `Console access ${consoleEnabled ? "enabled" : "disabled"} for ${currentUser.username}` });
      setTimeout(() => setNotification(null), 4e3);
      onRefresh();
    } catch (err) {
      setNotification({ type: "error", message: `Error updating console access: ${err.message}` });
    } finally {
      setIsUpdatingConsole(false);
    }
  };
  const handleCreateAccessKey = async () => {
    try {
      const res = await api.createIamAccessKey(provider, currentUser.id);
      setNewKeyCreated(res.keys);
      setCurrentUser((prev) => ({
        ...prev,
        accessKeyId: res.keys.accessKeyId,
        secretAccessKey: res.keys.secretAccessKey,
        accessKeysCount: 1,
        accessKeyStatus: "Active"
      }));
      setNotification({ type: "success", message: `New access key generated for ${currentUser.username}` });
      onRefresh();
    } catch (err) {
      setNotification({ type: "error", message: `Error creating access key: ${err.message}` });
    }
  };
  const handleConfirmDeleteAccessKey = async () => {
    try {
      await api.deleteIamAccessKey(provider, currentUser.id);
      setCurrentUser((prev) => ({
        ...prev,
        accessKeyId: void 0,
        secretAccessKey: void 0,
        accessKeysCount: 0
      }));
      setNotification({ type: "success", message: `Access key for ${currentUser.username} deleted.` });
      setTimeout(() => setNotification(null), 4e3);
      onRefresh();
    } catch (err) {
      setNotification({ type: "error", message: `Error deleting access key: ${err.message}` });
    } finally {
      setShowDeleteKeyConfirm(false);
    }
  };
  const handleAddUserToGroups = async () => {
    if (selectedGroupsToAdd.length === 0) return;
    try {
      for (const grpId of selectedGroupsToAdd) {
        await api.addUserToGroup(provider, grpId, currentUser.username);
      }
      setShowAddGroupModal(false);
      setSelectedGroupsToAdd([]);
      setNotification({ type: "success", message: `Added ${currentUser.username} to user groups.` });
      setTimeout(() => setNotification(null), 4e3);
      onRefresh();
    } catch (err) {
      setNotification({ type: "error", message: `Error adding to group: ${err.message}` });
    }
  };
  const handleConfirmRemoveFromGroup = async () => {
    if (!groupToRemoveUser) return;
    try {
      await api.removeUserFromGroup(provider, groupToRemoveUser, currentUser.username);
      setNotification({ type: "success", message: `Removed from group.` });
      setTimeout(() => setNotification(null), 4e3);
      onRefresh();
    } catch (err) {
      setNotification({ type: "error", message: `Error removing from group: ${err.message}` });
    } finally {
      setGroupToRemoveUser(null);
    }
  };
  return <div className="space-y-5 animate-in fade-in duration-150">
      {
    /* Toast Notification Banner */
  }
      {notification && <div className={`p-3 rounded-xl border flex items-center justify-between text-xs font-semibold shadow-md ${notification.type === "success" ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-200" : "bg-rose-950/80 border-rose-500/50 text-rose-200"}`}>
          <div className="flex items-center gap-2">
            {notification.type === "success" ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="p-1 hover:opacity-80 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>}

      {
    /* Breadcrumb & Navigation Bar */
  }
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs">
          <button
    onClick={onBack}
    className="flex items-center gap-1 text-slate-400 hover:text-cyan-400 transition-colors font-medium cursor-pointer"
  >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Users</span>
          </button>
          <span className="text-slate-600">/</span>
          <span className="text-slate-200 font-bold font-mono">{currentUser.username}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
    onClick={() => {
      setSelectedPoliciesToAttach([]);
      setShowAttachPolicyModal(true);
    }}
    className="px-3 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
  >
            <Plus className="w-3.5 h-3.5" />
            Attach policy
          </button>

          {onLoginAsUser && <button
    onClick={() => onLoginAsUser(currentUser)}
    className="px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 hover:text-indigo-200 border border-indigo-500/40 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
  >
              <LogIn className="w-3.5 h-3.5" />
              Sign in as this user
            </button>}

          <button
    onClick={() => setShowDeleteUserConfirm(true)}
    className="px-2.5 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/50 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
    title="Delete user"
  >
            <Trash2 className="w-3.5 h-3.5" />
            Delete user
          </button>
        </div>
      </div>

      {
    /* User Header Title */
  }
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-bold font-mono text-base shadow-sm">
            {user.username.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-white tracking-tight">{user.username}</h2>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-semibold border ${user.status === "Active" || !user.status ? "bg-emerald-950/70 text-emerald-300 border-emerald-800/60" : "bg-rose-950/70 text-rose-300 border-rose-800/60"}`}>
                {user.status || "Active"}
              </span>
              {isCurrentUser && <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800/60 font-mono font-bold">
                  CURRENT SESSION
                </span>}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              AWS IAM Identity User in account <span className="font-mono text-slate-300">516209541825</span>
            </p>
          </div>
        </div>
      </div>

      {
    /* ============================================================== */
  }
      {
    /* SUMMARY BOX (EXACT MATCH TO AWS CONSOLE USER SUMMARY SPEC) */
  }
      {
    /* ============================================================== */
  }
      <div className="bg-slate-900/70 rounded-xl border border-slate-800/90 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            Summary
          </h3>
          <span className="text-[11px] text-slate-500 font-mono">
            Provider: {provider.toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-4 gap-x-6 text-xs">
          {
    /* Item 1: ARN */
  }
          <div className="space-y-1 lg:col-span-2">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
              ARN
            </div>
            <div className="flex items-center gap-2 bg-slate-950 px-3 py-2 rounded-lg border border-slate-800/80">
              <span className="font-mono text-[11px] text-cyan-300 truncate select-all">
                {effectiveArn}
              </span>
              <button
    onClick={() => copyToClipboard(effectiveArn, "arn")}
    className="ml-auto text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded transition-colors"
    title="Copy ARN"
  >
                {copiedKey === "arn" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {
    /* Item 2: Console access */
  }
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
              Console access
            </div>
            <div className="flex items-center justify-between bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800/80">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${currentUser.hasConsoleAccess !== false ? "bg-emerald-400" : "bg-slate-500"}`} />
                <span className={`font-semibold ${currentUser.hasConsoleAccess !== false ? "text-emerald-300" : "text-slate-400"}`}>
                  {currentUser.hasConsoleAccess !== false ? "Enabled" : "Disabled"}
                </span>
              </div>
              <button
    onClick={() => {
      setConsoleEnabled(currentUser.hasConsoleAccess !== false);
      setShowManageConsoleModal(true);
    }}
    className="text-[11px] text-cyan-400 hover:text-cyan-300 hover:underline cursor-pointer"
  >
                Manage
              </button>
            </div>
          </div>

          {
    /* Item 3: Access key 1 */
  }
          <div className="space-y-1 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
                Access key 1
              </div>
              {!currentUser.accessKeyId && <button
    onClick={handleCreateAccessKey}
    className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
  >
                  <Plus className="w-3 h-3" />
                  Create access key
                </button>}
            </div>

            {currentUser.accessKeyId ? <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/80 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-cyan-300 font-bold text-xs select-all">
                      {currentUser.accessKeyId}
                    </span>
                    <button
    onClick={() => copyToClipboard(currentUser.accessKeyId, "ak")}
    className="text-slate-400 hover:text-white p-1 hover:bg-slate-800 rounded transition-colors"
    title="Copy Access Key ID"
  >
                      {copiedKey === "ak" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-800/40 font-mono">
                      {currentUser.accessKeyStatus || "Active"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
    onClick={handleCreateAccessKey}
    className="text-[11px] text-cyan-400 hover:text-cyan-300 hover:underline cursor-pointer"
  >
                      Create access key
                    </button>
                    <span className="text-slate-600">•</span>
                    <button
    onClick={() => setShowDeleteKeyConfirm(true)}
    className="text-[11px] text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
  >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[11px] text-slate-400 pt-1 border-t border-slate-900">
                  <div className="flex items-center gap-1">
                    <span className="text-slate-500">Created:</span>
                    <span className="text-slate-300 font-medium">
                      {user.accessKeyCreatedAt || "October 09, 2026, 12:47 (UTC+05:30)"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-500">Last used:</span>
                    <span className="text-slate-300 font-medium">
                      {user.accessKeyLastUsed || "October 09, 2026, 12:47 (UTC+05:30)"}
                    </span>
                  </div>
                </div>
              </div> : <div className="bg-slate-950/60 p-3 rounded-lg border border-dashed border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>No active access key for programmatic CLI/SDK access.</span>
                <button
    onClick={handleCreateAccessKey}
    className="px-2.5 py-1 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded text-xs transition-colors cursor-pointer flex items-center gap-1"
  >
                  <Plus className="w-3 h-3" />
                  Create access key
                </button>
              </div>}
          </div>

          {
    /* Item 4: Last console sign-in */
  }
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
              Last console sign-in
            </div>
            <div className="bg-slate-950 px-3 py-2 rounded-lg border border-slate-800/80 font-mono text-[11px] text-slate-300">
              {lastLoginFormatted === "Never" ? "October 09, 2026, 12:47 (UTC+05:30)" : lastLoginFormatted}
            </div>
          </div>

          {
    /* Item 5: Created */
  }
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
              Created
            </div>
            <div className="bg-slate-950 px-3 py-2 rounded-lg border border-slate-800/80 font-mono text-[11px] text-slate-300">
              {creationDateFormatted}
            </div>
          </div>
        </div>
      </div>

      {
    /* Freshly Created Access Key Banner Alert */
  }
      {newKeyCreated && <div className="p-4 bg-emerald-950/40 border border-emerald-600/60 rounded-xl space-y-2 animate-in slide-in-from-top-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Access key created successfully</span>
            </div>
            <button onClick={() => setNewKeyCreated(null)} className="text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-emerald-200/90">
            This is the only time your Secret Access Key can be viewed. Please copy or securely store these credentials.
          </p>
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Access Key ID:</span>
              <span className="text-cyan-300 font-bold">{newKeyCreated.accessKeyId}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Secret Access Key:</span>
              <span className="text-emerald-300 font-bold">{newKeyCreated.secretAccessKey}</span>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* TABS NAVIGATION INSIDE USER DETAIL */
  }
      {
    /* ============================================================== */
  }
      <div className="border-b border-slate-800 flex items-center gap-6 text-xs font-semibold">
        <button
    onClick={() => setActiveTab("permissions")}
    className={`pb-2.5 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === "permissions" ? "border-cyan-400 text-cyan-300" : "border-transparent text-slate-400 hover:text-slate-200"}`}
  >
          <FileText className="w-3.5 h-3.5" />
          <span>Permissions ({(currentUser.attachedPolicies || []).length + (currentUser.inlinePolicies?.length || 0) + inheritedPolicies.length})</span>
        </button>

        <button
    onClick={() => setActiveTab("groups")}
    className={`pb-2.5 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === "groups" ? "border-cyan-400 text-cyan-300" : "border-transparent text-slate-400 hover:text-slate-200"}`}
  >
          <Users className="w-3.5 h-3.5" />
          <span>Groups ({userGroups.length})</span>
        </button>

        <button
    onClick={() => setActiveTab("security")}
    className={`pb-2.5 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === "security" ? "border-cyan-400 text-cyan-300" : "border-transparent text-slate-400 hover:text-slate-200"}`}
  >
          <Key className="w-3.5 h-3.5" />
          <span>Security credentials</span>
        </button>
      </div>

      {
    /* ============================================================== */
  }
      {
    /* TAB CONTENT: PERMISSIONS */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "permissions" && <div className="space-y-4">
          {
    /* Header Action Buttons: Attach policies & Create inline policy */
  }
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-white">Permissions policies</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Attached permissions policies and customer inline policies define access for {currentUser.username}.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
    onClick={() => {
      setSelectedPoliciesToAttach([]);
      setShowAttachPolicyModal(true);
    }}
    className="px-3 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
  >
                <Plus className="w-3.5 h-3.5" />
                Attach more policies
              </button>

              <button
    onClick={() => setShowCreateInlineModal(true)}
    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
  >
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                Create inline policy
              </button>
            </div>
          </div>

          {
    /* Policy Summary Metric Chips */
  }
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Directly Attached</div>
              <div className="text-lg font-bold text-cyan-300 mt-0.5">{(currentUser.attachedPolicies || []).length}</div>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Inherited from Groups</div>
              <div className="text-lg font-bold text-indigo-300 mt-0.5">{inheritedPolicies.length}</div>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Inline Policies</div>
              <div className="text-lg font-bold text-amber-300 mt-0.5">{currentUser.inlinePolicies?.length || 0}</div>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Permissions Boundary</div>
              <div className="text-xs font-bold text-slate-400 mt-2">Not set</div>
            </div>
          </div>

          {
    /* Attached Policies Table */
  }
          <div className="bg-slate-900/50 rounded-xl border border-slate-800/80 overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Policy Name</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Attached via</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {
    /* 1. Directly attached policies */
  }
                {(currentUser.attachedPolicies || []).map((pName) => {
    const policyObj = policies.find((p) => p.name === pName);
    const isManaged = policyObj?.policyType === "MANAGED" || pName.startsWith("AWS") || pName.startsWith("Amazon") || pName === "AdministratorAccess" || pName === "ReadOnlyAccess";
    return <tr key={`direct-${pName}`} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <FileText className={`w-3.5 h-3.5 ${isManaged ? "text-cyan-400" : "text-purple-400"}`} />
                          <span className="font-semibold text-white font-mono">{pName}</span>
                        </div>
                        {policyObj?.description && <div className="text-[10px] text-slate-400 mt-0.5 max-w-lg truncate">
                            {policyObj.description}
                          </div>}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${isManaged ? "bg-cyan-950 text-cyan-300 border border-cyan-800/40" : "bg-purple-950 text-purple-300 border border-purple-800/40"}`}>
                          {isManaged ? "AWS managed" : "Customer managed"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[11px] text-slate-300 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-cyan-400" />
                          Directly attached
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {policyObj && <button
      onClick={() => setShowViewPolicyDoc(policyObj)}
      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-medium flex items-center gap-1 cursor-pointer transition-colors"
    >
                              <Code className="w-3 h-3 text-cyan-400" />
                              View JSON
                            </button>}
                          <button
      onClick={() => setPolicyToDetach(pName)}
      className="px-2.5 py-1 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/50 rounded text-[11px] font-semibold cursor-pointer transition-colors"
      title={`Detach ${pName} from user`}
    >
                            Detach
                          </button>
                          {!isManaged && policyObj && <button
      onClick={() => setPolicyToDelete(policyObj)}
      className="px-2 py-1 bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-800/50 rounded text-[11px] font-medium cursor-pointer transition-colors flex items-center gap-1"
      title="Delete customer policy permanently"
    >
                              <Trash2 className="w-3 h-3 text-rose-400" />
                              Delete
                            </button>}
                        </div>
                      </td>
                    </tr>;
  })}

                {
    /* 2. Inherited policies from groups */
  }
                {inheritedPolicies.map((ip, idx) => {
    const policyObj = policies.find((p) => p.name === ip.policyName);
    const isManaged = policyObj?.policyType === "MANAGED" || ip.policyName.startsWith("AWS") || ip.policyName.startsWith("Amazon") || ip.policyName === "AdministratorAccess";
    return <tr key={`group-${idx}-${ip.policyName}`} className="hover:bg-slate-800/30 transition-colors bg-indigo-950/10">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-indigo-400" />
                          <span className="font-semibold text-indigo-200 font-mono">{ip.policyName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] px-2 py-0.5 rounded font-mono bg-indigo-950 text-indigo-300 border border-indigo-800/40">
                          {isManaged ? "AWS managed" : "Customer managed"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[11px] text-indigo-300 font-medium">
                          Inherited from group <strong className="text-white">{ip.groupName}</strong>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {policyObj && <button
      onClick={() => setShowViewPolicyDoc(policyObj)}
      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
    >
                            <Code className="w-3 h-3 text-cyan-400" />
                            View JSON
                          </button>}
                      </td>
                    </tr>;
  })}

                {(currentUser.attachedPolicies || []).length === 0 && inheritedPolicies.length === 0 && <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-500 italic">
                      No managed or customer policies attached to this user.
                    </td>
                  </tr>}
              </tbody>
            </table>
          </div>

          {
    /* Inline Policies Section */
  }
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-amber-300 flex items-center gap-1.5 uppercase tracking-wide">
                <Lock className="w-3.5 h-3.5" />
                Customer Inline Policies ({(currentUser.inlinePolicies || []).length})
              </h4>
              <button
    onClick={() => setShowCreateInlineModal(true)}
    className="text-xs text-amber-400 hover:text-amber-300 font-semibold hover:underline cursor-pointer"
  >
                + Create inline policy
              </button>
            </div>

            {currentUser.inlinePolicies && currentUser.inlinePolicies.length > 0 ? <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {currentUser.inlinePolicies.map((ip) => <div key={ip.policyName} className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs font-mono">{ip.policyName}</span>
                      <button
    onClick={() => setInlinePolicyToDelete(ip.policyName)}
    className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
    title="Delete inline policy"
  >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="bg-slate-900/80 p-2 rounded border border-slate-800/80 font-mono text-[11px] text-slate-300 space-y-1">
                      {ip.document.statement.map((st, i) => <div key={i} className="flex items-center gap-2">
                          <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${st.effect === "Deny" ? "bg-rose-950 text-rose-300" : "bg-emerald-950 text-emerald-300"}`}>
                            {st.effect}
                          </span>
                          <span className="text-cyan-300">{st.actions.join(", ")}</span>
                          <span className="text-slate-500">→</span>
                          <span className="text-slate-400">{st.resources?.join(", ") || "*"}</span>
                        </div>)}
                    </div>
                  </div>)}
              </div> : <div className="p-4 bg-slate-950/40 border border-dashed border-slate-800/80 rounded-xl text-center text-slate-500 text-xs">
                No inline policies embedded directly in this user. Click <strong className="text-amber-300">"Create inline policy"</strong> to embed one.
              </div>}
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* TAB CONTENT: GROUPS */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "groups" && <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-white">IAM User Groups</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Groups that user {user.username} belongs to. Permissions attached to these groups are automatically inherited.
              </p>
            </div>

            <button
    onClick={() => {
      setSelectedGroupsToAdd([]);
      setShowAddGroupModal(true);
    }}
    className="px-3 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
  >
              <Plus className="w-3.5 h-3.5" />
              Add user to groups
            </button>
          </div>

          <div className="bg-slate-900/50 rounded-xl border border-slate-800/80 overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Group Name</th>
                  <th className="py-3 px-4">ARN</th>
                  <th className="py-3 px-4">Attached Policies</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {userGroups.map((g) => <tr key={g.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{g.groupName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                      {g.arn}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {g.attachedPolicies.map((p) => <span key={p} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 text-indigo-300 border border-indigo-800/40 font-mono">
                            {p}
                          </span>)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
    onClick={() => setGroupToRemoveUser(g.id)}
    className="px-2 py-1 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/50 rounded text-[11px] font-medium cursor-pointer"
  >
                        Remove
                      </button>
                    </td>
                  </tr>)}

                {userGroups.length === 0 && <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-500 italic">
                      This user is not a member of any IAM user groups. Click "Add user to groups" above.
                    </td>
                  </tr>}
              </tbody>
            </table>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* TAB CONTENT: SECURITY CREDENTIALS */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "security" && <div className="space-y-6">
          {
    /* Console Sign-in Section */
  }
          <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  Console Sign-in Details
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Settings for web management console login access.
                </p>
              </div>

              <button
    onClick={() => {
      setConsoleEnabled(currentUser.hasConsoleAccess !== false);
      setShowManageConsoleModal(true);
    }}
    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
  >
                Manage console access
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">Status</span>
                <span className={`font-bold ${currentUser.hasConsoleAccess !== false ? "text-emerald-400" : "text-slate-400"}`}>
                  {currentUser.hasConsoleAccess !== false ? "Enabled" : "Disabled"}
                </span>
              </div>

              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block mb-1">Console Sign-in URL</span>
                <span className="font-mono text-[11px] text-cyan-300">
                  https://516209541825.signin.aws.amazon.com/console
                </span>
              </div>
            </div>
          </div>

          {
    /* Access Keys Section */
  }
          <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                  <Key className="w-4 h-4 text-amber-400" />
                  Access Keys
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Use access keys to send programmatic calls to AWS from the AWS CLI, AWS SDKs, or direct HTTP requests.
                </p>
              </div>

              <button
    onClick={handleCreateAccessKey}
    className="px-3 py-1 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
  >
                <Plus className="w-3.5 h-3.5" />
                Create access key
              </button>
            </div>

            {currentUser.accessKeyId ? <div className="bg-slate-950 rounded-lg border border-slate-800 overflow-hidden text-xs">
                <div className="p-3 flex items-center justify-between border-b border-slate-800/60">
                  <div>
                    <span className="font-mono font-bold text-cyan-300 text-xs">{currentUser.accessKeyId}</span>
                    <span className="ml-2 text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/40">
                      {currentUser.accessKeyStatus || "Active"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
    onClick={() => copyToClipboard(currentUser.accessKeyId, "ak-sec")}
    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] flex items-center gap-1 cursor-pointer"
  >
                      {copiedKey === "ak-sec" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      Copy Key ID
                    </button>
                    <button
    onClick={() => setShowDeleteKeyConfirm(true)}
    className="px-2 py-1 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/50 rounded text-[11px] cursor-pointer"
  >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="p-3 grid grid-cols-2 gap-4 text-[11px] text-slate-400">
                  <div>
                    <span className="text-slate-500 block">Created:</span>
                    <span className="text-slate-300 font-mono">{currentUser.accessKeyCreatedAt || "October 09, 2026, 12:47 (UTC+05:30)"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Last used:</span>
                    <span className="text-slate-300 font-mono">{currentUser.accessKeyLastUsed || "October 09, 2026, 12:47 (UTC+05:30)"}</span>
                  </div>
                </div>
              </div> : <div className="p-4 bg-slate-950 text-center text-slate-500 text-xs rounded-lg border border-dashed border-slate-800">
                No active access key. Click "Create access key" to generate programmatic credentials.
              </div>}
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 1: ATTACH MORE POLICIES */
  }
      {
    /* ============================================================== */
  }
      {showAttachPolicyModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">
                  Attach Policies to <code className="text-cyan-300 font-mono">{currentUser.username}</code>
                </h3>
              </div>
              <button onClick={() => setShowAttachPolicyModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
    type="text"
    value={policySearch}
    onChange={(e) => setPolicySearch(e.target.value)}
    placeholder="Search policies by name or service (e.g. EC2, S3, RDS, Admin)..."
    className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500"
  />
            </div>

            <div className="mt-3 space-y-1.5 overflow-y-auto max-h-96 pr-1">
              {policies.filter((p) => !policySearch || p.name.toLowerCase().includes(policySearch.toLowerCase()) || p.description?.toLowerCase().includes(policySearch.toLowerCase())).map((p) => {
    const isAlreadyAttached = (currentUser.attachedPolicies || []).includes(p.name);
    const isSelected = selectedPoliciesToAttach.includes(p.name);
    const isManaged = p.policyType === "MANAGED" || p.name.startsWith("AWS") || p.name.startsWith("Amazon") || p.name === "AdministratorAccess";
    return <div
      key={p.id}
      onClick={() => {
        if (isAlreadyAttached) return;
        if (isSelected) {
          setSelectedPoliciesToAttach(selectedPoliciesToAttach.filter((x) => x !== p.name));
        } else {
          setSelectedPoliciesToAttach([...selectedPoliciesToAttach, p.name]);
        }
      }}
      className={`p-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between ${isAlreadyAttached ? "bg-slate-950/60 border-slate-800/50 text-slate-500 cursor-not-allowed opacity-60" : isSelected ? "bg-cyan-950/50 border-cyan-700/60 text-cyan-200 cursor-pointer" : "bg-slate-950 border-slate-800/80 text-slate-300 hover:border-slate-700 cursor-pointer"}`}
    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <input
      type="checkbox"
      checked={isAlreadyAttached || isSelected}
      disabled={isAlreadyAttached}
      readOnly
      className="rounded text-cyan-500 pointer-events-none"
    />
                          <span className="font-semibold font-mono text-xs">{p.name}</span>
                          <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${isManaged ? "bg-cyan-950 text-cyan-400" : "bg-purple-950 text-purple-300"}`}>
                            {isManaged ? "AWS managed" : "Customer managed"}
                          </span>
                        </div>
                        {p.description && <div className="text-[10px] text-slate-400 pl-5 truncate max-w-lg">{p.description}</div>}
                      </div>

                      {isAlreadyAttached && <span className="text-[10px] text-slate-500 font-mono">Already attached</span>}
                    </div>;
  })}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800 mt-4">
              <span className="text-xs text-slate-400">
                Selected: <strong className="text-cyan-300">{selectedPoliciesToAttach.length}</strong> policies
              </span>
              <div className="flex items-center gap-2">
                <button
    type="button"
    onClick={() => setShowAttachPolicyModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                  Cancel
                </button>
                <button
    type="button"
    disabled={selectedPoliciesToAttach.length === 0 || isSubmittingPolicies}
    onClick={handleAttachPolicies}
    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-50 cursor-pointer"
  >
                  {isSubmittingPolicies ? "Attaching..." : "Attach Policies"}
                </button>
              </div>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 2: CREATE INLINE POLICY */
  }
      {
    /* ============================================================== */
  }
      {showCreateInlineModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">Create Inline Policy for {user.username}</h3>
              </div>
              <button onClick={() => setShowCreateInlineModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInlinePolicy} className="mt-4 space-y-4 overflow-y-auto pr-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Policy Name <span className="text-rose-400">*</span>
                </label>
                <input
    type="text"
    required
    value={inlinePolicyName}
    onChange={(e) => setInlinePolicyName(e.target.value)}
    placeholder="e.g. S3BucketUploadAccessOnly"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
  />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Effect</label>
                  <select
    value={inlineEffect}
    onChange={(e) => setInlineEffect(e.target.value)}
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
  >
                    <option value="Allow">Allow</option>
                    <option value="Deny">Deny</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Resource Scope</label>
                  <input
    type="text"
    value={inlineResource}
    onChange={(e) => setInlineResource(e.target.value)}
    placeholder="*"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-mono"
  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Actions (comma separated)
                </label>
                <input
    type="text"
    required
    value={inlineActions}
    onChange={(e) => setInlineActions(e.target.value)}
    placeholder="e.g. s3:GetObject, s3:PutObject, ec2:DescribeInstances"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-mono"
  />
              </div>

              {
    /* JSON preview */
  }
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-semibold text-slate-400">Generated JSON Document</span>
                <pre className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 font-mono text-[11px] text-cyan-300 max-h-36 overflow-y-auto">
{JSON.stringify({
    Version: "2012-10-17",
    Statement: [
      {
        Sid: "InlinePolicyStatement",
        Effect: inlineEffect,
        Action: inlineActions.split(",").map((s) => s.trim()).filter(Boolean),
        Resource: inlineResource || "*"
      }
    ]
  }, null, 2)}
                </pre>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
    type="button"
    onClick={() => setShowCreateInlineModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                  Cancel
                </button>
                <button
    type="submit"
    disabled={isSubmittingInline || !inlinePolicyName.trim()}
    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
  >
                  {isSubmittingInline ? "Saving..." : "Create Inline Policy"}
                </button>
              </div>
            </form>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 3: MANAGE CONSOLE ACCESS */
  }
      {
    /* ============================================================== */
  }
      {showManageConsoleModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">Manage Console Access: {user.username}</h3>
              <button onClick={() => setShowManageConsoleModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer">
                <input
    type="checkbox"
    checked={consoleEnabled}
    onChange={(e) => setConsoleEnabled(e.target.checked)}
    className="rounded text-cyan-500"
  />
                <span>Enable console access for this user</span>
              </label>

              {consoleEnabled && <div className="space-y-2 pt-2 border-t border-slate-800">
                  <label className="block text-xs font-semibold text-slate-300">
                    Console Password
                  </label>
                  <div className="relative">
                    <input
    type={showPassword ? "text" : "password"}
    value={consolePassword}
    onChange={(e) => setConsolePassword(e.target.value)}
    className="w-full px-3 py-2 pr-9 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
  />
                    <button
    type="button"
    onClick={() => setShowPassword((p) => !p)}
    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
  >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
    type="button"
    onClick={() => setShowManageConsoleModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                  Cancel
                </button>
                <button
    type="button"
    disabled={isUpdatingConsole}
    onClick={handleUpdateConsoleAccess}
    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
  >
                  {isUpdatingConsole ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 4: ADD USER TO GROUPS */
  }
      {
    /* ============================================================== */
  }
      {showAddGroupModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">Add {user.username} to User Groups</h3>
              <button onClick={() => setShowAddGroupModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 max-h-60 overflow-y-auto">
              {groups.map((g) => {
    const isMember = g.userMembers.includes(user.username);
    const isSelected = selectedGroupsToAdd.includes(g.id);
    return <div
      key={g.id}
      onClick={() => {
        if (isMember) return;
        if (isSelected) {
          setSelectedGroupsToAdd(selectedGroupsToAdd.filter((x) => x !== g.id));
        } else {
          setSelectedGroupsToAdd([...selectedGroupsToAdd, g.id]);
        }
      }}
      className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${isMember ? "bg-slate-950/60 border-slate-800 text-slate-500 cursor-not-allowed opacity-60" : isSelected ? "bg-indigo-950/40 border-indigo-700/60 text-indigo-200 cursor-pointer" : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700 cursor-pointer"}`}
    >
                    <div>
                      <div className="font-semibold text-white">{g.groupName}</div>
                      <div className="text-[10px] text-slate-400">{g.attachedPolicies.length} policies attached</div>
                    </div>

                    {isMember ? <span className="text-[10px] text-slate-500">Already member</span> : <input
      type="checkbox"
      checked={isSelected}
      readOnly
      className="rounded text-indigo-500 pointer-events-none"
    />}
                  </div>;
  })}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800 mt-4">
              <button
    type="button"
    onClick={() => setShowAddGroupModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                Cancel
              </button>
              <button
    type="button"
    disabled={selectedGroupsToAdd.length === 0}
    onClick={handleAddUserToGroups}
    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-50 cursor-pointer"
  >
                Add to Selected Groups
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 5: VIEW POLICY JSON DOCUMENT */
  }
      {
    /* ============================================================== */
  }
      {showViewPolicyDoc && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">Policy JSON Document: {showViewPolicyDoc.name}</h3>
              </div>
              <button onClick={() => setShowViewPolicyDoc(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3">
              <pre className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-cyan-300 max-h-96 overflow-y-auto">
{JSON.stringify(showViewPolicyDoc.document, null, 2)}
              </pre>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-800 mt-4">
              <button
    onClick={() => copyToClipboard(JSON.stringify(showViewPolicyDoc.document, null, 2), "doc")}
    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
  >
                {copiedKey === "doc" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                Copy Document JSON
              </button>

              <button
    onClick={() => setShowViewPolicyDoc(null)}
    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
  >
                Close
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 6: CONFIRM DETACH POLICY (SAFE IN-APP MODAL, NO WINDOW.CONFIRM) */
  }
      {
    /* ============================================================== */
  }
      {policyToDetach && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <MinusCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Detach Policy</h3>
                <p className="text-xs text-slate-400">Remove policy from {currentUser.username}</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
              <p>
                Are you sure you want to detach policy <strong className="text-rose-300 font-mono">{policyToDetach}</strong> from user <strong className="text-cyan-300 font-mono">{currentUser.username}</strong>?
              </p>
              <p className="text-[11px] text-slate-400">
                This user will immediately lose all permissions granted directly by this policy. (Inherited group policies will not be affected).
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
    type="button"
    onClick={() => setPolicyToDetach(null)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                Cancel
              </button>
              <button
    type="button"
    disabled={isSubmittingPolicies}
    onClick={handleConfirmDetach}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
  >
                {isSubmittingPolicies ? "Detaching..." : "Detach Policy"}
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 7: CONFIRM DELETE CUSTOM POLICY */
  }
      {
    /* ============================================================== */
  }
      {policyToDelete && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Delete Customer Policy</h3>
                <p className="text-xs text-slate-400">Permanent catalog deletion</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
              <p>
                Are you sure you want to permanently delete custom policy <strong className="text-rose-300 font-mono">{policyToDelete.name}</strong>?
              </p>
              <p className="text-[11px] text-slate-400">
                This will delete the policy document from the account. Any users or roles currently attached to this policy will have it detached.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
    type="button"
    onClick={() => setPolicyToDelete(null)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                Cancel
              </button>
              <button
    type="button"
    disabled={isSubmittingPolicies}
    onClick={handleConfirmDeletePolicy}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm"
  >
                {isSubmittingPolicies ? "Deleting..." : "Delete Policy"}
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 8: CONFIRM DELETE INLINE POLICY */
  }
      {
    /* ============================================================== */
  }
      {inlinePolicyToDelete && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Remove Inline Policy</h3>
                <p className="text-xs text-slate-400">Delete embedded policy document</p>
              </div>
            </div>

            <p className="text-xs text-slate-300">
              Are you sure you want to remove embedded inline policy <strong className="text-amber-300 font-mono">{inlinePolicyToDelete}</strong> from <strong className="text-cyan-300 font-mono">{currentUser.username}</strong>?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
    type="button"
    onClick={() => setInlinePolicyToDelete(null)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                Cancel
              </button>
              <button
    type="button"
    onClick={handleConfirmDeleteInlinePolicy}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm"
  >
                Remove Policy
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 9: CONFIRM DELETE ACCESS KEY */
  }
      {
    /* ============================================================== */
  }
      {showDeleteKeyConfirm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Delete Access Key</h3>
                <p className="text-xs text-slate-400">Revoke programmatic credentials</p>
              </div>
            </div>

            <p className="text-xs text-slate-300">
              Are you sure you want to delete the active access key for <strong className="text-cyan-300 font-mono">{currentUser.username}</strong>? Active CLI/SDK sessions using this key will immediately fail with Authentication errors.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
    type="button"
    onClick={() => setShowDeleteKeyConfirm(false)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                Cancel
              </button>
              <button
    type="button"
    onClick={handleConfirmDeleteAccessKey}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm"
  >
                Delete Access Key
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 10: CONFIRM REMOVE USER FROM GROUP */
  }
      {
    /* ============================================================== */
  }
      {groupToRemoveUser && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Remove From Group</h3>
                <p className="text-xs text-slate-400">Membership revocation</p>
              </div>
            </div>

            <p className="text-xs text-slate-300">
              Remove user <strong className="text-cyan-300 font-mono">{currentUser.username}</strong> from user group? They will lose all permissions inherited from that group.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
    type="button"
    onClick={() => setGroupToRemoveUser(null)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                Cancel
              </button>
              <button
    type="button"
    onClick={handleConfirmRemoveFromGroup}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm"
  >
                Remove
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 11: CONFIRM DELETE USER */
  }
      {
    /* ============================================================== */
  }
      {showDeleteUserConfirm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Delete IAM User</h3>
                <p className="text-xs text-slate-400">Permanent identity removal</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
              <p>
                Are you sure you want to permanently delete IAM user <strong className="text-cyan-300 font-mono">{currentUser.username}</strong>?
              </p>
              <p className="text-[11px] text-rose-300">
                All associated access keys, console login passwords, and group memberships will be permanently deleted from the database.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
    type="button"
    onClick={() => setShowDeleteUserConfirm(false)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                Cancel
              </button>
              <button
    type="button"
    onClick={handleConfirmDeleteUser}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm"
  >
                Delete User
              </button>
            </div>
          </div>
        </div>}
    </div>;
};
export {
  UserDetailView
};
