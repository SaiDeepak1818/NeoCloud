import { useState } from "react";
import { api } from "../services/api.js";
import { formatIsoTimestampToAwsStyle } from "../utils/cloudRegions.js";
import {
  ArrowLeft,
  Copy,
  Check,
  Key,
  Lock,
  Plus,
  Trash2,
  Users,
  FileText,
  LogIn,
  Code,
  Shield,
  Clock,
  Layers
} from "lucide-react";
const IamUserDetailView = ({
  user,
  onBack,
  onRefresh,
  policies,
  roles,
  groups,
  users,
  provider,
  sandboxId,
  accountId = "516209541825",
  onLoginAsIamUser
}) => {
  const [activeTab, setActiveTab] = useState("permissions");
  const [copiedText, setCopiedText] = useState(null);
  const [showAttachPolicyModal, setShowAttachPolicyModal] = useState(false);
  const [showCreateInlineModal, setShowCreateInlineModal] = useState(false);
  const [showManageConsoleModal, setShowManageConsoleModal] = useState(false);
  const [showAddToGroupModal, setShowAddToGroupModal] = useState(false);
  const [showViewPolicyModal, setShowViewPolicyModal] = useState(false);
  const [selectedPolicyToView, setSelectedPolicyToView] = useState(null);
  const [selectedPoliciesToAttach, setSelectedPoliciesToAttach] = useState([]);
  const [policySearchQuery, setPolicySearchQuery] = useState("");
  const [inlinePolicyName, setInlinePolicyName] = useState("");
  const [inlinePolicyService, setInlinePolicyService] = useState("s3");
  const [inlinePolicyEffect, setInlinePolicyEffect] = useState("Allow");
  const [inlinePolicyActions, setInlinePolicyActions] = useState("s3:GetObject, s3:ListBucket");
  const [consoleAccessEnabled, setConsoleAccessEnabled] = useState(user.hasConsoleAccess ?? true);
  const [consolePassword, setConsolePassword] = useState(user.consolePassword || "NeoCloud@Pass2026");
  const [selectedGroupsToAdd, setSelectedGroupsToAdd] = useState([]);
  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2e3);
  };
  const userArn = user.arn || `arn:aws:iam::${accountId}:user/${user.username}`;
  const creationDateFormatted = formatIsoTimestampToAwsStyle(user.createdAt);
  const accessKeyDateFormatted = user.accessKeyCreatedAt ? formatIsoTimestampToAwsStyle(user.accessKeyCreatedAt) : "October 09, 2026, 12:47 (UTC+05:30)";
  const lastLoginFormatted = user.lastLogin ? formatIsoTimestampToAwsStyle(user.lastLogin) : "None";
  const userGroups = groups.filter(
    (g) => user.groups && user.groups.includes(g.groupName) || g.userMembers && g.userMembers.includes(user.username)
  );
  const groupPolicies = userGroups.flatMap((g) => g.attachedPolicies || []);
  const handleToggleConsoleAccess = async (e) => {
    e.preventDefault();
    try {
      await api.updateConsoleAccess(provider, user.id, {
        enabled: consoleAccessEnabled,
        password: consolePassword
      });
      setShowManageConsoleModal(false);
      onRefresh();
    } catch (err) {
      alert(`Error updating console access: ${err.message}`);
    }
  };
  const handleCreateAccessKey = async () => {
    try {
      const res = await api.createIamAccessKey(provider, user.id);
      alert(`Access key created successfully!

Access Key ID: ${res.keys.accessKeyId}
Secret Access Key: ${res.keys.secretAccessKey}

Please copy secret key now, it cannot be shown again.`);
      onRefresh();
    } catch (err) {
      alert(`Error creating access key: ${err.message}`);
    }
  };
  const handleDeleteAccessKey = async () => {
    if (!confirm("Are you sure you want to delete this access key? Applications using it will lose access.")) return;
    try {
      await api.deleteIamAccessKey(provider, user.id);
      onRefresh();
    } catch (err) {
      alert(`Error deleting access key: ${err.message}`);
    }
  };
  const handleAttachPolicies = async () => {
    const combined = Array.from(/* @__PURE__ */ new Set([...user.attachedPolicies, ...selectedPoliciesToAttach]));
    try {
      await api.attachIamPolicy(provider, user.id, combined);
      setShowAttachPolicyModal(false);
      setSelectedPoliciesToAttach([]);
      onRefresh();
    } catch (err) {
      alert(`Error attaching policies: ${err.message}`);
    }
  };
  const handleDetachPolicy = async (policyName) => {
    if (!confirm(`Detach policy "${policyName}" from user ${user.username}?`)) return;
    const remaining = user.attachedPolicies.filter((p) => p !== policyName);
    try {
      await api.attachIamPolicy(provider, user.id, remaining);
      onRefresh();
    } catch (err) {
      alert(`Error detaching policy: ${err.message}`);
    }
  };
  const handleCreateInlinePolicy = async (e) => {
    e.preventDefault();
    if (!inlinePolicyName.trim()) return;
    const actionsList = inlinePolicyActions.split(",").map((a) => a.trim()).filter(Boolean);
    const doc = {
      version: "2012-10-17",
      statement: [
        {
          sid: `${inlinePolicyName.replace(/[^a-zA-Z0-9]/g, "")}Statement`,
          effect: inlinePolicyEffect,
          actions: actionsList.length > 0 ? actionsList : [`${inlinePolicyService}:*`],
          resources: ["*"]
        }
      ]
    };
    try {
      await api.addUserInlinePolicy(provider, user.id, {
        policyName: inlinePolicyName.trim(),
        document: doc
      });
      setShowCreateInlineModal(false);
      setInlinePolicyName("");
      onRefresh();
    } catch (err) {
      alert(`Error creating inline policy: ${err.message}`);
    }
  };
  const handleDeleteInlinePolicy = async (policyName) => {
    if (!confirm(`Delete inline policy "${policyName}"?`)) return;
    try {
      await api.deleteUserInlinePolicy(provider, user.id, policyName);
      onRefresh();
    } catch (err) {
      alert(`Error deleting inline policy: ${err.message}`);
    }
  };
  const handleAddUserToGroups = async () => {
    try {
      for (const gId of selectedGroupsToAdd) {
        await api.addUserToGroup(provider, gId, user.username);
      }
      setShowAddToGroupModal(false);
      setSelectedGroupsToAdd([]);
      onRefresh();
    } catch (err) {
      alert(`Error adding user to groups: ${err.message}`);
    }
  };
  const handleRemoveFromGroup = async (groupId) => {
    if (!confirm(`Remove user ${user.username} from this group?`)) return;
    try {
      await api.removeUserFromGroup(provider, groupId, user.username);
      onRefresh();
    } catch (err) {
      alert(`Error removing user from group: ${err.message}`);
    }
  };
  return <div className="space-y-6 font-sans">
      {
    /* Breadcrumb & Navigation */
  }
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2 text-xs">
          <button
    onClick={onBack}
    className="flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
  >
            <ArrowLeft className="w-4 h-4" />
            <span>Users</span>
          </button>
          <span className="text-slate-500">/</span>
          <span className="text-white font-bold">{user.username}</span>
        </div>

        <div className="flex items-center gap-2">
          {onLoginAsIamUser && <button
    onClick={() => onLoginAsIamUser(user)}
    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors shadow-sm cursor-pointer"
  >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in as this user</span>
            </button>}
          <button
    onClick={async () => {
      if (!confirm(`Delete user ${user.username}? All access keys and permissions will be removed.`)) return;
      await api.deleteIamUser(provider, user.id, sandboxId);
      onRefresh();
      onBack();
    }}
    className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
    title="Delete user"
  >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {
    /* ============================================================== */
  }
      {
    /* SUMMARY CARD (EXACT AWS CONSOLE SPECIFICATION) */
  }
      {
    /* ============================================================== */
  }
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-800/60 flex items-center justify-center text-cyan-400">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white tracking-tight">{user.username}</h1>
                <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                  <span>Created {creationDateFormatted}</span>
                  <span>•</span>
                  <span className="text-emerald-400 font-mono">Active User</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
    onClick={() => setShowManageConsoleModal(true)}
    className="px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer"
  >
              Manage Console access
            </button>
          </div>
        </div>

        {
    /* Detailed Attribute Grid (ARN, Console access, Access key, Last console sign-in) */
  }
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-5 border-t border-slate-800/80">
          {
    /* 1. ARN */
  }
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">ARN</div>
            <div className="flex items-center gap-1.5 group">
              <span className="font-mono text-xs text-cyan-300 select-all truncate" title={userArn}>
                {userArn}
              </span>
              <button
    onClick={() => handleCopy(userArn, "arn")}
    className="p-1 text-slate-400 hover:text-white rounded transition-colors shrink-0"
    title="Copy ARN"
  >
                {copiedText === "arn" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {
    /* 2. Console access */
  }
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Console access</div>
            <div className="flex items-center gap-2">
              {user.hasConsoleAccess ? <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Enabled
                </span> : <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                  <span className="w-2 h-2 rounded-full bg-slate-500" />
                  Disabled
                </span>}
              <button
    onClick={() => setShowManageConsoleModal(true)}
    className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
  >
                Manage
              </button>
            </div>
          </div>

          {
    /* 3. Access key 1 & Status */
  }
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Access key 1</div>
            {user.accessKeyId ? <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-200">{user.accessKeyId.slice(0, 8)}...</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 bg-emerald-950/60 text-emerald-300 border border-emerald-800/40 rounded">
                    {user.accessKeyStatus || "Active"}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Created {accessKeyDateFormatted}
                </div>
              </div> : <div>
                <button
    onClick={handleCreateAccessKey}
    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
  >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create access key</span>
                </button>
              </div>}
          </div>

          {
    /* 4. Last console sign-in */
  }
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Last console sign-in</div>
            <div className="text-xs text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>{lastLoginFormatted}</span>
            </div>
          </div>
        </div>
      </div>

      {
    /* ============================================================== */
  }
      {
    /* TABS NAVIGATION */
  }
      {
    /* ============================================================== */
  }
      <div className="flex items-center gap-2 border-b border-slate-800">
        <button
    onClick={() => setActiveTab("permissions")}
    className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${activeTab === "permissions" ? "border-cyan-400 text-cyan-300 bg-cyan-950/20" : "border-transparent text-slate-400 hover:text-slate-200"}`}
  >
          <Shield className="w-4 h-4" />
          Permissions ({user.attachedPolicies.length + (user.inlinePolicies?.length || 0)})
        </button>

        <button
    onClick={() => setActiveTab("groups")}
    className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${activeTab === "groups" ? "border-cyan-400 text-cyan-300 bg-cyan-950/20" : "border-transparent text-slate-400 hover:text-slate-200"}`}
  >
          <Users className="w-4 h-4" />
          Groups ({userGroups.length})
        </button>

        <button
    onClick={() => setActiveTab("credentials")}
    className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${activeTab === "credentials" ? "border-cyan-400 text-cyan-300 bg-cyan-950/20" : "border-transparent text-slate-400 hover:text-slate-200"}`}
  >
          <Key className="w-4 h-4" />
          Security credentials
        </button>

        <button
    onClick={() => setActiveTab("access_advisor")}
    className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${activeTab === "access_advisor" ? "border-cyan-400 text-cyan-300 bg-cyan-950/20" : "border-transparent text-slate-400 hover:text-slate-200"}`}
  >
          <Layers className="w-4 h-4" />
          Access Advisor
        </button>
      </div>

      {
    /* ============================================================== */
  }
      {
    /* TAB 1: PERMISSIONS */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "permissions" && <div className="space-y-4">
          {
    /* Action Toolbar */
  }
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">Permissions policies ({user.attachedPolicies.length + (user.inlinePolicies?.length || 0)})</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Policies define what actions this user can perform across compute, networking, and storage resources.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
    onClick={() => setShowAttachPolicyModal(true)}
    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg transition-colors cursor-pointer font-sans shadow-sm"
  >
                <Plus className="w-3.5 h-3.5" />
                <span>Attach more policies</span>
              </button>

              <button
    onClick={() => setShowCreateInlineModal(true)}
    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer font-sans"
  >
                <Code className="w-3.5 h-3.5 text-amber-400" />
                <span>Create inline policy</span>
              </button>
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
                  <th className="py-3 px-4">Permissions Scope</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {
    /* 1. Directly attached policies */
  }
                {user.attachedPolicies.map((pName) => {
    const policyObj = policies.find((p) => p.name === pName);
    const isManaged = policyObj?.policyType !== "CUSTOM";
    return <tr key={pName} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${isManaged ? "bg-slate-800 border-slate-700 text-cyan-400" : "bg-emerald-950/50 border-emerald-800/50 text-emerald-400"}`}>
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-200">{pName}</div>
                            <div className="font-mono text-[10px] text-slate-500 truncate max-w-xs">
                              {policyObj?.arn || `arn:aws:iam::aws:policy/${pName}`}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${isManaged ? "bg-slate-800 text-slate-300 border border-slate-700" : "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30"}`}>
                          {isManaged ? "AWS managed" : "Customer managed"}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="text-slate-300 font-medium">Directly attached</span>
                      </td>

                      <td className="py-3 px-4 text-slate-400 max-w-xs truncate">
                        {policyObj?.description || "Managed permissions policy"}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {policyObj && <button
      onClick={() => {
        setSelectedPolicyToView(policyObj);
        setShowViewPolicyModal(true);
      }}
      className="px-2 py-1 text-[11px] text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors"
    >
                              View JSON
                            </button>}
                          <button
      onClick={() => handleDetachPolicy(pName)}
      className="px-2 py-1 text-[11px] text-rose-300 hover:text-rose-100 bg-rose-950/40 hover:bg-rose-900/60 rounded border border-rose-800/60 transition-colors"
    >
                            Detach
                          </button>
                        </div>
                      </td>
                    </tr>;
  })}

                {
    /* 2. Customer Inline Policies */
  }
                {user.inlinePolicies && user.inlinePolicies.map((ip) => <tr key={`inline-${ip.policyName}`} className="hover:bg-slate-800/40 transition-colors bg-amber-950/10">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-amber-950/50 border border-amber-800/50 flex items-center justify-center text-amber-400 shrink-0">
                          <Lock className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-amber-200 flex items-center gap-1.5">
                            <span>{ip.policyName}</span>
                            <span className="text-[9px] px-1 rounded bg-amber-900/60 text-amber-300 font-mono">INLINE</span>
                          </div>
                          <div className="font-mono text-[10px] text-slate-500">Embedded User Policy</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                        Inline
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span className="text-amber-300 font-medium">User inline policy</span>
                    </td>

                    <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">
                      {ip.document.statement.map((s) => `${s.effect}: ${s.actions.join(", ")}`).join(" | ")}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
    onClick={() => {
      setSelectedPolicyToView({
        id: `inline-${ip.policyName}`,
        name: ip.policyName,
        arn: `${userArn}/inline/${ip.policyName}`,
        description: "User embedded inline policy",
        provider,
        sandboxId,
        policyType: "INLINE",
        document: ip.document,
        createdAt: user.createdAt
      });
      setShowViewPolicyModal(true);
    }}
    className="px-2 py-1 text-[11px] text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors"
  >
                          View JSON
                        </button>
                        <button
    onClick={() => handleDeleteInlinePolicy(ip.policyName)}
    className="px-2 py-1 text-[11px] text-rose-300 hover:text-rose-100 bg-rose-950/40 hover:bg-rose-900/60 rounded border border-rose-800/60 transition-colors"
  >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>)}

                {
    /* 3. Group Inherited Policies */
  }
                {groupPolicies.map((gpName, idx) => <tr key={`group-${gpName}-${idx}`} className="hover:bg-slate-800/40 transition-colors bg-indigo-950/10">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-indigo-950/50 border border-indigo-800/50 flex items-center justify-center text-indigo-400 shrink-0">
                          <Users className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-indigo-200">{gpName}</div>
                          <div className="font-mono text-[10px] text-slate-500">arn:aws:iam::aws:policy/{gpName}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                        AWS managed
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span className="text-indigo-300 font-medium">Inherited via Group membership</span>
                    </td>

                    <td className="py-3 px-4 text-slate-400 max-w-xs truncate">
                      Granted through User Groups
                    </td>

                    <td className="py-3 px-4 text-right text-slate-500 italic text-[11px]">
                      Manage in Group
                    </td>
                  </tr>)}

                {user.attachedPolicies.length === 0 && (!user.inlinePolicies || user.inlinePolicies.length === 0) && groupPolicies.length === 0 && <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No permissions policies attached to this user. Click &quot;Attach more policies&quot; to grant access.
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
    /* TAB 2: GROUPS */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "groups" && <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Group memberships ({userGroups.length})</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Users inherit all policies attached to the groups they belong to.
              </p>
            </div>

            <button
    onClick={() => setShowAddToGroupModal(true)}
    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
  >
              <Plus className="w-3.5 h-3.5" />
              <span>Add user to groups</span>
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
                {userGroups.map((g) => <tr key={g.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-indigo-950/60 border border-indigo-800/60 flex items-center justify-center text-indigo-400">
                          <Users className="w-4 h-4" />
                        </div>
                        <span className="font-semibold text-slate-200">{g.groupName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-500">
                      {g.arn}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {g.attachedPolicies.map((p, idx) => <span key={idx} className="font-mono text-[9px] px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                            {p}
                          </span>)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
    onClick={() => handleRemoveFromGroup(g.id)}
    className="px-2 py-1 text-[11px] text-rose-300 hover:text-rose-100 bg-rose-950/40 hover:bg-rose-900/60 rounded border border-rose-800/60 transition-colors"
  >
                        Remove
                      </button>
                    </td>
                  </tr>)}
                {userGroups.length === 0 && <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      This user does not belong to any groups.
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
    /* TAB 3: CREDENTIALS */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "credentials" && <div className="space-y-6">
          {
    /* Console credentials card */
  }
          <div className="bg-slate-900/60 rounded-xl border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-cyan-400" />
                  Console sign-in details
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Sign-in URL and credential status for accessing the NeoCloud AWS Management Console.
                </p>
              </div>

              <button
    onClick={() => setShowManageConsoleModal(true)}
    className="px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer"
  >
                Manage Console access
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800 text-xs">
              <div>
                <div className="text-[11px] text-slate-400">Console access</div>
                <div className="font-semibold text-slate-200 mt-0.5">
                  {user.hasConsoleAccess ? "Enabled" : "Disabled"}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400">Sign-in URL</div>
                <div className="font-mono text-cyan-300 mt-0.5 truncate select-all">
                  https://{accountId}.signin.aws.amazon.com/console
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400">Password reset at next login</div>
                <div className="text-slate-300 mt-0.5">
                  {user.passwordResetRequired ? "Required" : "Not required"}
                </div>
              </div>
            </div>
          </div>

          {
    /* Access keys card */
  }
          <div className="bg-slate-900/60 rounded-xl border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Key className="w-4 h-4 text-cyan-400" />
                  Access keys (programmatic access)
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Use access keys to make programmatic requests to AWS CLI, AWS SDKs, or Floci emulator.
                </p>
              </div>

              {!user.accessKeyId && <button
    onClick={handleCreateAccessKey}
    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
  >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create access key</span>
                </button>}
            </div>

            {user.accessKeyId ? <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Access Key ID</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Created</th>
                      <th className="py-2.5 px-3">Last Used</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    <tr>
                      <td className="py-3 px-3 font-mono text-cyan-300 font-bold">
                        {user.accessKeyId}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-emerald-950/60 text-emerald-300 border border-emerald-800/40">
                          {user.accessKeyStatus || "Active"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-300">
                        {accessKeyDateFormatted}
                      </td>
                      <td className="py-3 px-3 text-slate-400">
                        {user.accessKeyLastUsed || "Never"}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
    onClick={handleDeleteAccessKey}
    className="px-2.5 py-1 text-xs text-rose-300 hover:text-white bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 rounded transition-colors"
  >
                          Delete
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div> : <div className="py-6 text-center text-slate-400 text-xs">
                No access keys created for this user.
              </div>}
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* TAB 4: ACCESS ADVISOR */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "access_advisor" && <div className="space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white">Service permissions summary</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Effective service access allowed by attached policies for user {user.username}.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-slate-200">Amazon EC2</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              </div>
              <p className="text-[11px] text-slate-400">Compute instances, AMIs, key pairs, and auto-scaling.</p>
              <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-800/40">
                ALLOWED
              </span>
            </div>

            <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-slate-200">Amazon S3</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              </div>
              <p className="text-[11px] text-slate-400">Storage buckets, object uploads, reads, and downloads.</p>
              <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-800/40">
                ALLOWED
              </span>
            </div>

            <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-slate-200">Amazon VPC</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              </div>
              <p className="text-[11px] text-slate-400">Virtual Private Clouds, subnets, CIDRs, and security groups.</p>
              <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-800/40">
                ALLOWED
              </span>
            </div>

            <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-slate-200">AWS IAM</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              </div>
              <p className="text-[11px] text-slate-400">Identity accounts, user roles, policies, and groups.</p>
              <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-800/40">
                ALLOWED
              </span>
            </div>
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
      {showAttachPolicyModal && <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in">
            <div className="flex items-center justify-between p-5 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Attach permissions policies</h3>
                <p className="text-xs text-slate-400 mt-0.5">Select managed or custom policies to attach to {user.username}.</p>
              </div>
              <button
    onClick={() => setShowAttachPolicyModal(false)}
    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
  >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              <input
    type="text"
    placeholder="Search policies by name or description..."
    value={policySearchQuery}
    onChange={(e) => setPolicySearchQuery(e.target.value)}
    className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-cyan-500"
  />

              <div className="divide-y divide-slate-800/60 border border-slate-800/80 rounded-xl overflow-hidden max-h-72 overflow-y-auto">
                {policies.filter((p) => p.name.toLowerCase().includes(policySearchQuery.toLowerCase()) || p.description.toLowerCase().includes(policySearchQuery.toLowerCase())).map((p) => {
    const isAlreadyAttached = user.attachedPolicies.includes(p.name);
    const isSelected = selectedPoliciesToAttach.includes(p.name);
    return <label
      key={p.id}
      className={`flex items-start gap-3 p-3 transition-colors cursor-pointer ${isAlreadyAttached ? "bg-slate-950/40 opacity-60 cursor-not-allowed" : isSelected ? "bg-cyan-950/30" : "hover:bg-slate-800/40"}`}
    >
                        <input
      type="checkbox"
      disabled={isAlreadyAttached}
      checked={isAlreadyAttached || isSelected}
      onChange={(e) => {
        if (isAlreadyAttached) return;
        if (e.target.checked) {
          setSelectedPoliciesToAttach((prev) => [...prev, p.name]);
        } else {
          setSelectedPoliciesToAttach((prev) => prev.filter((name) => name !== p.name));
        }
      }}
      className="mt-0.5 rounded border-slate-700 text-cyan-500 focus:ring-0"
    />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-xs text-slate-200">{p.name}</span>
                            <span className="font-mono text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700">
                              {p.policyType}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{p.description}</p>
                          {isAlreadyAttached && <span className="text-[10px] text-cyan-400 font-mono">Already attached</span>}
                        </div>
                      </label>;
  })}
              </div>
            </div>

            <div className="flex items-center justify-between p-4 border-t border-slate-800 bg-slate-950/60">
              <span className="text-xs text-slate-400">
                {selectedPoliciesToAttach.length} policies selected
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
    onClick={handleAttachPolicies}
    disabled={selectedPoliciesToAttach.length === 0}
    className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
  >
                  Attach policies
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
      {showCreateInlineModal && <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in">
            <form onSubmit={handleCreateInlinePolicy}>
              <div className="flex items-center justify-between p-5 border-b border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-white">Create user inline policy</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Embeds a custom policy statement directly into {user.username}.</p>
                </div>
                <button
    type="button"
    onClick={() => setShowCreateInlineModal(false)}
    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
  >
                  ✕
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Policy Name</label>
                  <input
    type="text"
    required
    placeholder="e.g. S3BucketInlineAccess"
    value={inlinePolicyName}
    onChange={(e) => setInlinePolicyName(e.target.value)}
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-cyan-500"
  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Service</label>
                    <select
    value={inlinePolicyService}
    onChange={(e) => setInlinePolicyService(e.target.value)}
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
  >
                      <option value="s3">Amazon S3 Storage</option>
                      <option value="ec2">Amazon EC2 Compute</option>
                      <option value="vpc">Amazon VPC Networking</option>
                      <option value="iam">AWS IAM</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Effect</label>
                    <select
    value={inlinePolicyEffect}
    onChange={(e) => setInlinePolicyEffect(e.target.value)}
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
  >
                      <option value="Allow">Allow</option>
                      <option value="Deny">Deny</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Actions (comma-separated)</label>
                  <input
    type="text"
    required
    value={inlinePolicyActions}
    onChange={(e) => setInlinePolicyActions(e.target.value)}
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg font-mono text-cyan-300 text-xs focus:outline-none focus:border-cyan-500"
  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-800 bg-slate-950/60">
                <button
    type="button"
    onClick={() => setShowCreateInlineModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                  Cancel
                </button>
                <button
    type="submit"
    className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer"
  >
                  Create inline policy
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
      {showManageConsoleModal && <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in">
            <form onSubmit={handleToggleConsoleAccess}>
              <div className="flex items-center justify-between p-5 border-b border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-white">Manage Console access</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Control console sign-in for user {user.username}.</p>
                </div>
                <button
    type="button"
    onClick={() => setShowManageConsoleModal(false)}
    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
  >
                  ✕
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs">
                <label className="flex items-start gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800 cursor-pointer">
                  <input
    type="checkbox"
    checked={consoleAccessEnabled}
    onChange={(e) => setConsoleAccessEnabled(e.target.checked)}
    className="mt-0.5 rounded border-slate-700 text-cyan-500"
  />
                  <div>
                    <span className="font-semibold text-slate-200">Enable console access</span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Allows this user to sign in using their username and password.
                    </p>
                  </div>
                </label>

                {consoleAccessEnabled && <div>
                    <label className="block text-slate-300 font-semibold mb-1">Console Password</label>
                    <input
    type="text"
    required
    value={consolePassword}
    onChange={(e) => setConsolePassword(e.target.value)}
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg font-mono text-slate-200"
  />
                  </div>}
              </div>

              <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-800 bg-slate-950/60">
                <button
    type="button"
    onClick={() => setShowManageConsoleModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                  Cancel
                </button>
                <button
    type="submit"
    className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer"
  >
                  Save settings
                </button>
              </div>
            </form>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 4: ADD USER TO GROUP */
  }
      {
    /* ============================================================== */
  }
      {showAddToGroupModal && <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in">
            <div className="flex items-center justify-between p-5 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Add user to groups</h3>
                <p className="text-xs text-slate-400 mt-0.5">Choose groups for {user.username} to join.</p>
              </div>
              <button
    type="button"
    onClick={() => setShowAddToGroupModal(false)}
    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
  >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-3 max-h-72 overflow-y-auto">
              {groups.map((g) => {
    const isMember = userGroups.some((ug) => ug.id === g.id);
    const isSelected = selectedGroupsToAdd.includes(g.id);
    return <label
      key={g.id}
      className={`flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${isMember ? "bg-slate-950/40 opacity-60 border-slate-800/40 cursor-not-allowed" : isSelected ? "bg-indigo-950/30 border-indigo-800/50" : "bg-slate-950 border-slate-800 hover:bg-slate-800/40"}`}
    >
                    <input
      type="checkbox"
      disabled={isMember}
      checked={isMember || isSelected}
      onChange={(e) => {
        if (isMember) return;
        if (e.target.checked) {
          setSelectedGroupsToAdd((prev) => [...prev, g.id]);
        } else {
          setSelectedGroupsToAdd((prev) => prev.filter((id) => id !== g.id));
        }
      }}
      className="mt-0.5 rounded border-slate-700 text-indigo-500"
    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-slate-200">{g.groupName}</span>
                        {isMember && <span className="text-[10px] font-mono text-cyan-400">Current Member</span>}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {g.attachedPolicies.map((p, idx) => <span key={idx} className="font-mono text-[9px] px-1.5 py-0.2 bg-slate-900 text-slate-400 rounded">
                            {p}
                          </span>)}
                      </div>
                    </div>
                  </label>;
  })}
            </div>

            <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-800 bg-slate-950/60">
              <button
    type="button"
    onClick={() => setShowAddToGroupModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                Cancel
              </button>
              <button
    type="button"
    onClick={handleAddUserToGroups}
    disabled={selectedGroupsToAdd.length === 0}
    className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
  >
                Add to groups
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL 5: VIEW POLICY JSON */
  }
      {
    /* ============================================================== */
  }
      {showViewPolicyModal && selectedPolicyToView && <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in">
            <div className="flex items-center justify-between p-5 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">{selectedPolicyToView.name}</h3>
                <p className="font-mono text-xs text-slate-400 mt-0.5">{selectedPolicyToView.arn}</p>
              </div>
              <button
    onClick={() => setShowViewPolicyModal(false)}
    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
  >
                ✕
              </button>
            </div>

            <div className="p-5 max-h-96 overflow-y-auto">
              <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-cyan-300 overflow-x-auto">
                {JSON.stringify(selectedPolicyToView.document, null, 2)}
              </pre>
            </div>

            <div className="flex items-center justify-end p-4 border-t border-slate-800 bg-slate-950/60">
              <button
    onClick={() => setShowViewPolicyModal(false)}
    className="px-4 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg"
  >
                Close
              </button>
            </div>
          </div>
        </div>}
    </div>;
};
export {
  IamUserDetailView
};
