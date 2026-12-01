import { useState } from "react";
import { api } from "../../services/api.js";
import {
  Users,
  Plus,
  Trash2,
  Copy,
  Check,
  X,
  Search,
  Sliders
} from "lucide-react";
import { Modal, Toast, Button } from "../../design-system/index.jsx";
const GroupsTab = ({
  groups,
  users,
  policies,
  provider,
  sandboxId,
  onRefresh
}) => {
  const [copiedKey, setCopiedKey] = useState(null);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [createSelectedPolicies, setCreateSelectedPolicies] = useState(["AdministratorAccess"]);
  const [createSelectedUsers, setCreateSelectedUsers] = useState([]);
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);
  const [policySearch, setPolicySearch] = useState("");
  const [selectedGroupToManage, setSelectedGroupToManage] = useState(null);
  const [manageTab, setManageTab] = useState("users");
  const [manageUserToAdd, setManageUserToAdd] = useState("");
  const [managePolicySearch, setManagePolicySearch] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [toast, setToast] = useState(null);
  const showToast = (msg, tone = "bad") => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 4000);
  };
  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    setIsSubmittingCreate(true);
    try {
      await api.createIamGroup(provider, {
        sandboxId,
        groupName: newGroupName.trim(),
        attachedPolicies: createSelectedPolicies,
        userMembers: createSelectedUsers
      });
      setShowCreateGroupModal(false);
      setNewGroupName("");
      setCreateSelectedPolicies(["AdministratorAccess"]);
      setCreateSelectedUsers([]);
      onRefresh();
    } catch (err) {
      showToast(`Error creating group: ${err.message}`, "bad");
    } finally {
      setIsSubmittingCreate(false);
    }
  };
  const handleDeleteGroup = (groupId, groupName) => {
    setConfirmAction({
      title: "Delete IAM Group",
      message: `Are you sure you want to delete IAM group "${groupName}"?`,
      confirmLabel: "Delete Group",
      onConfirm: async () => {
        try {
          await api.deleteIamGroup(provider, groupId);
          onRefresh();
        } catch (err) {
          showToast(`Error deleting group: ${err.message}`, "bad");
        }
      }
    });
  };
  const handleAddUserToGroup = async (groupId, username) => {
    if (!username) return;
    try {
      await api.addUserToGroup(provider, groupId, username);
      setManageUserToAdd("");
      onRefresh();
      if (selectedGroupToManage && selectedGroupToManage.id === groupId) {
        setSelectedGroupToManage({
          ...selectedGroupToManage,
          userMembers: Array.from(new Set([...selectedGroupToManage.userMembers, username]))
        });
      }
    } catch (err) {
      showToast(`Error adding user: ${err.message}`, "bad");
    }
  };
  const handleRemoveUserFromGroup = (groupId, username) => {
    setConfirmAction({
      title: "Remove User from Group",
      message: `Remove user "${username}" from this group?`,
      confirmLabel: "Remove User",
      onConfirm: async () => {
        try {
          await api.removeUserFromGroup(provider, groupId, username);
          onRefresh();
          if (selectedGroupToManage && selectedGroupToManage.id === groupId) {
            setSelectedGroupToManage({
              ...selectedGroupToManage,
              userMembers: selectedGroupToManage.userMembers.filter((u) => u !== username)
            });
          }
        } catch (err) {
          showToast(`Error removing user: ${err.message}`, "bad");
        }
      }
    });
  };
  const handleAttachPolicyToGroup = async (groupId, policyName) => {
    try {
      await api.attachPolicyToGroup(provider, groupId, policyName);
      onRefresh();
      if (selectedGroupToManage && selectedGroupToManage.id === groupId) {
        setSelectedGroupToManage({
          ...selectedGroupToManage,
          attachedPolicies: Array.from(new Set([...selectedGroupToManage.attachedPolicies, policyName]))
        });
      }
    } catch (err) {
      showToast(`Error attaching policy: ${err.message}`, "bad");
    }
  };
  const handleDetachPolicyFromGroup = (groupId, policyName) => {
    setConfirmAction({
      title: "Detach Policy",
      message: `Detach policy "${policyName}" from this group?`,
      confirmLabel: "Detach Policy",
      onConfirm: async () => {
        try {
          await api.detachPolicyFromGroup(provider, groupId, policyName);
          onRefresh();
          if (selectedGroupToManage && selectedGroupToManage.id === groupId) {
            setSelectedGroupToManage({
              ...selectedGroupToManage,
              attachedPolicies: selectedGroupToManage.attachedPolicies.filter((p) => p !== policyName)
            });
          }
        } catch (err) {
          showToast(`Error detaching policy: ${err.message}`, "bad");
        }
      }
    });
  };
  return <div className="space-y-4 animate-in fade-in duration-150">
      {
    /* Header & Create Button */
  }
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            IAM User Groups
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Groups allow you to specify permissions for multiple users, making permissions easier to manage.
          </p>
        </div>

        <button
    onClick={() => setShowCreateGroupModal(true)}
    className="px-3.5 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm self-start sm:self-auto"
  >
          <Plus className="w-3.5 h-3.5" />
          Create user group
        </button>
      </div>

      {
    /* Groups Table */
  }
      <div className="bg-slate-900/50 rounded-xl border border-slate-800/80 overflow-hidden shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-3 px-4">Group Name</th>
              <th className="py-3 px-4">ARN</th>
              <th className="py-3 px-4">Users ({users.length})</th>
              <th className="py-3 px-4">Attached Policies</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {groups.map((g) => <tr key={g.id} className="hover:bg-slate-800/30 transition-colors">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                      <Users className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="font-semibold text-white text-xs">{g.groupName}</span>
                      <div className="text-[10px] text-slate-500">
                        Created: {new Date(g.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </td>

                <td className="py-3 px-4">
                  <div className="flex items-center gap-1.5 max-w-xs">
                    <span className="font-mono text-[11px] text-slate-400 truncate select-all">
                      {g.arn}
                    </span>
                    <button
    onClick={() => copyToClipboard(g.arn, g.id)}
    className="text-slate-500 hover:text-white p-0.5"
    title="Copy ARN"
  >
                      {copiedKey === g.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </td>

                <td className="py-3 px-4">
                  {g.userMembers.length > 0 ? <div className="flex flex-wrap gap-1 max-w-xs">
                      {g.userMembers.map((uName) => <span
    key={uName}
    className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-950 text-indigo-300 border border-indigo-800/40"
  >
                          {uName}
                        </span>)}
                    </div> : <span className="text-[11px] text-slate-500 italic">0 users</span>}
                </td>

                <td className="py-3 px-4">
                  {g.attachedPolicies.length > 0 ? <div className="flex flex-wrap gap-1 max-w-xs">
                      {g.attachedPolicies.map((pName) => <span
    key={pName}
    className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-950 text-cyan-300 border border-cyan-800/40"
  >
                          {pName}
                        </span>)}
                    </div> : <span className="text-[11px] text-slate-500 italic">No policies</span>}
                </td>

                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
    onClick={() => {
      setSelectedGroupToManage(g);
      setManageTab("users");
    }}
    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
  >
                      <Sliders className="w-3 h-3 text-cyan-400" />
                      Manage
                    </button>

                    <button
    onClick={() => handleDeleteGroup(g.id, g.groupName)}
    className="p-1 text-slate-500 hover:text-rose-400 rounded transition-colors cursor-pointer"
    title="Delete group"
  >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>)}

            {groups.length === 0 && <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500 italic">
                  No IAM user groups created yet. Click "Create user group" to define one.
                </td>
              </tr>}
          </tbody>
        </table>
      </div>

      {
    /* ============================================================== */
  }
      {
    /* MODAL: CREATE IAM GROUP */
  }
      {
    /* ============================================================== */
  }
      {showCreateGroupModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">Create User Group</h3>
              </div>
              <button onClick={() => setShowCreateGroupModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="mt-4 space-y-4 overflow-y-auto pr-1 flex-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  User group name <span className="text-rose-400">*</span>
                </label>
                <input
    type="text"
    required
    value={newGroupName}
    onChange={(e) => setNewGroupName(e.target.value)}
    placeholder="e.g. Developers, SecurityAuditors, DataEngineers"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
  />
              </div>

              {
    /* Add Users */
  }
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Add users to group (Optional)
                </label>
                <div className="space-y-1 max-h-32 overflow-y-auto p-1.5 bg-slate-950 rounded-lg border border-slate-800">
                  {users.map((u) => {
    const isSelected = createSelectedUsers.includes(u.username);
    return <div
      key={u.id}
      onClick={() => {
        if (isSelected) {
          setCreateSelectedUsers(createSelectedUsers.filter((x) => x !== u.username));
        } else {
          setCreateSelectedUsers([...createSelectedUsers, u.username]);
        }
      }}
      className={`p-1.5 rounded text-xs cursor-pointer flex items-center justify-between transition-colors ${isSelected ? "bg-indigo-950/40 text-indigo-200" : "text-slate-400 hover:text-white"}`}
    >
                        <div className="flex items-center gap-2">
                          <input
      type="checkbox"
      checked={isSelected}
      readOnly
      className="rounded text-indigo-500 pointer-events-none"
    />
                          <span>{u.username}</span>
                        </div>
                      </div>;
  })}
                </div>
              </div>

              {
    /* Attach Policies */
  }
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Attach permissions policies
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                  <input
    type="text"
    value={policySearch}
    onChange={(e) => setPolicySearch(e.target.value)}
    placeholder="Search policies..."
    className="w-full pl-8 pr-2 py-1 bg-slate-950 border border-slate-800 rounded text-xs text-white"
  />
                </div>

                <div className="space-y-1 max-h-40 overflow-y-auto p-1.5 bg-slate-950 rounded-lg border border-slate-800">
                  {policies.filter((p) => !policySearch || p.name.toLowerCase().includes(policySearch.toLowerCase())).map((p) => {
    const isSelected = createSelectedPolicies.includes(p.name);
    return <div
      key={p.id}
      onClick={() => {
        if (isSelected) {
          setCreateSelectedPolicies(createSelectedPolicies.filter((x) => x !== p.name));
        } else {
          setCreateSelectedPolicies([...createSelectedPolicies, p.name]);
        }
      }}
      className={`p-1.5 rounded text-xs cursor-pointer flex items-center justify-between transition-colors ${isSelected ? "bg-cyan-950/40 text-cyan-200" : "text-slate-400 hover:text-white"}`}
    >
                          <div className="flex items-center gap-2">
                            <input
      type="checkbox"
      checked={isSelected}
      readOnly
      className="rounded text-cyan-500 pointer-events-none"
    />
                            <span className="font-mono text-[11px]">{p.name}</span>
                          </div>
                        </div>;
  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
    type="button"
    onClick={() => setShowCreateGroupModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                  Cancel
                </button>
                <button
    type="submit"
    disabled={isSubmittingCreate || !newGroupName.trim()}
    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-50 cursor-pointer"
  >
                  {isSubmittingCreate ? "Creating..." : "Create group"}
                </button>
              </div>
            </form>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: MANAGE IAM GROUP */
  }
      {
    /* ============================================================== */
  }
      {selectedGroupToManage && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">
                  Manage Group: <code className="text-cyan-300 font-mono">{selectedGroupToManage.groupName}</code>
                </h3>
              </div>
              <button onClick={() => setSelectedGroupToManage(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {
    /* ARN Bar */
  }
            <div className="mt-3 p-2 bg-slate-950 rounded-lg border border-slate-800 font-mono text-[11px] text-slate-400 truncate">
              ARN: <span className="text-slate-300">{selectedGroupToManage.arn}</span>
            </div>

            {
    /* Inner Tabs */
  }
            <div className="flex items-center gap-4 border-b border-slate-800 mt-3 text-xs font-semibold">
              <button
    onClick={() => setManageTab("users")}
    className={`pb-2 border-b-2 transition-colors cursor-pointer ${manageTab === "users" ? "border-cyan-400 text-cyan-300" : "border-transparent text-slate-400 hover:text-white"}`}
  >
                Users ({selectedGroupToManage.userMembers.length})
              </button>
              <button
    onClick={() => setManageTab("permissions")}
    className={`pb-2 border-b-2 transition-colors cursor-pointer ${manageTab === "permissions" ? "border-cyan-400 text-cyan-300" : "border-transparent text-slate-400 hover:text-white"}`}
  >
                Permissions ({selectedGroupToManage.attachedPolicies.length})
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto space-y-3">
              {
    /* Manage Users Tab */
  }
              {manageTab === "users" && <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <select
    value={manageUserToAdd}
    onChange={(e) => setManageUserToAdd(e.target.value)}
    className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
  >
                      <option value="">Select a user to add...</option>
                      {users.filter((u) => !selectedGroupToManage.userMembers.includes(u.username)).map((u) => <option key={u.id} value={u.username}>{u.username}</option>)}
                    </select>

                    <button
    type="button"
    disabled={!manageUserToAdd}
    onClick={() => handleAddUserToGroup(selectedGroupToManage.id, manageUserToAdd)}
    className="px-3 py-1.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-lg text-xs disabled:opacity-50 cursor-pointer"
  >
                      Add user
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-56 overflow-y-auto">
                    {selectedGroupToManage.userMembers.map((uName) => <div
    key={uName}
    className="p-2 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-between text-xs"
  >
                        <span className="font-semibold text-white">{uName}</span>
                        <button
    onClick={() => handleRemoveUserFromGroup(selectedGroupToManage.id, uName)}
    className="text-slate-500 hover:text-rose-400 text-[11px] cursor-pointer"
  >
                          Remove
                        </button>
                      </div>)}

                    {selectedGroupToManage.userMembers.length === 0 && <div className="text-center text-slate-500 text-xs py-4 italic">
                        No users currently in this group.
                      </div>}
                  </div>
                </div>}

              {
    /* Manage Permissions Tab */
  }
              {manageTab === "permissions" && <div className="space-y-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                    <input
    type="text"
    value={managePolicySearch}
    onChange={(e) => setManagePolicySearch(e.target.value)}
    placeholder="Attach more policies..."
    className="w-full pl-8 pr-2 py-1 bg-slate-950 border border-slate-800 rounded text-xs text-white"
  />
                  </div>

                  {managePolicySearch && <div className="space-y-1 max-h-32 overflow-y-auto p-1.5 bg-slate-950 rounded-lg border border-slate-800">
                      {policies.filter((p) => !selectedGroupToManage.attachedPolicies.includes(p.name) && p.name.toLowerCase().includes(managePolicySearch.toLowerCase())).map((p) => <div
    key={p.id}
    onClick={() => handleAttachPolicyToGroup(selectedGroupToManage.id, p.name)}
    className="p-1 rounded text-xs text-slate-300 hover:text-white hover:bg-slate-900 cursor-pointer flex items-center justify-between"
  >
                            <span className="font-mono text-[11px]">{p.name}</span>
                            <Plus className="w-3.5 h-3.5 text-cyan-400" />
                          </div>)}
                    </div>}

                  <div className="space-y-1.5 max-h-56 overflow-y-auto">
                    {selectedGroupToManage.attachedPolicies.map((pName) => <div
    key={pName}
    className="p-2 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-between text-xs"
  >
                        <span className="font-semibold text-cyan-300 font-mono text-[11px]">{pName}</span>
                        <button
    onClick={() => handleDetachPolicyFromGroup(selectedGroupToManage.id, pName)}
    className="text-slate-500 hover:text-rose-400 text-[11px] cursor-pointer"
  >
                          Detach
                        </button>
                      </div>)}
                  </div>
                </div>}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800 mt-4">
              <button
    onClick={() => setSelectedGroupToManage(null)}
    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
  >
                Done
              </button>
            </div>
          </div>
        </div>}
      <Modal
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.title || "Confirm Action"}
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirmAction(null)}>Cancel</Button>
            <Button
              variant="danger"
              size="sm"
              onClick={async () => {
                const fn = confirmAction?.onConfirm;
                setConfirmAction(null);
                if (fn) await fn();
              }}
            >
              {confirmAction?.confirmLabel || "Confirm"}
            </Button>
          </>
        }
      >
        <p style={{ fontSize: 13, color: "var(--tx2)", margin: 0 }}>{confirmAction?.message}</p>
      </Modal>
      {toast && <Toast tone={toast.tone} message={toast.msg} onClose={() => setToast(null)} />}
    </div>;
};
export {
  GroupsTab
};
