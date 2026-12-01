import { useState } from "react";
import { api } from "../services/api.js";
import { X, Users } from "lucide-react";
const CreateIamGroupModal = ({
  isOpen,
  onClose,
  onGroupCreated,
  provider,
  sandboxId,
  policies,
  users
}) => {
  const [groupName, setGroupName] = useState("");
  const [selectedUsernames, setSelectedUsernames] = useState([]);
  const [selectedPolicies, setSelectedPolicies] = useState(["ReadOnlyAccess"]);
  const [policySearchQuery, setPolicySearchQuery] = useState("");
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  if (!isOpen) return null;
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await api.createIamGroup(provider, {
        sandboxId,
        groupName: groupName.trim(),
        attachedPolicies: selectedPolicies,
        userMembers: selectedUsernames
      });
      onGroupCreated(res.group);
      onClose();
    } catch (err) {
      alert(`Error creating IAM Group: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };
  return <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm font-sans animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          {
    /* Header */
  }
          <div className="flex items-center justify-between p-5 border-b border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-400" />
                <span>Create IAM User Group</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Define a user group, add members, and attach managed policies.
              </p>
            </div>
            <button
    type="button"
    onClick={onClose}
    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
  >
              <X className="w-5 h-5" />
            </button>
          </div>

          {
    /* Body */
  }
          <div className="p-5 overflow-y-auto flex-1 space-y-5 text-xs text-slate-300">
            {
    /* Group Name */
  }
            <div>
              <label className="block text-slate-200 font-bold mb-1">
                User group name <span className="text-rose-400">*</span>
              </label>
              <input
    type="text"
    required
    placeholder="e.g. S3Administrators"
    value={groupName}
    onChange={(e) => setGroupName(e.target.value.replace(/[^a-zA-Z0-9._=@-]/g, ""))}
    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
  />
            </div>

            {
    /* Add Users */
  }
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-slate-200 font-bold">Add users to the group (optional)</label>
                <input
    type="text"
    placeholder="Filter users..."
    value={userSearchQuery}
    onChange={(e) => setUserSearchQuery(e.target.value)}
    className="px-2 py-1 text-[11px] bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
  />
              </div>

              <div className="border border-slate-800 rounded-xl divide-y divide-slate-800/60 max-h-40 overflow-y-auto">
                {users.filter((u) => u.username.toLowerCase().includes(userSearchQuery.toLowerCase())).map((u) => {
    const isChecked = selectedUsernames.includes(u.username);
    return <label key={u.id} className="flex items-center gap-3 p-2.5 hover:bg-slate-800/40 cursor-pointer">
                        <input
      type="checkbox"
      checked={isChecked}
      onChange={(e) => {
        if (e.target.checked) {
          setSelectedUsernames((prev) => [...prev, u.username]);
        } else {
          setSelectedUsernames((prev) => prev.filter((name) => name !== u.username));
        }
      }}
      className="rounded border-slate-700 text-indigo-500"
    />
                        <span className="font-semibold text-slate-200">{u.username}</span>
                        <span className="font-mono text-[10px] text-slate-500 ml-auto">{u.arn}</span>
                      </label>;
  })}
              </div>
            </div>

            {
    /* Attach Policies */
  }
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-slate-200 font-bold">Attach permissions policies ({policies.length})</label>
                <input
    type="text"
    placeholder="Filter policies..."
    value={policySearchQuery}
    onChange={(e) => setPolicySearchQuery(e.target.value)}
    className="px-2 py-1 text-[11px] bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
  />
              </div>

              <div className="border border-slate-800 rounded-xl divide-y divide-slate-800/60 max-h-56 overflow-y-auto">
                {policies.filter((p) => p.name.toLowerCase().includes(policySearchQuery.toLowerCase()) || p.description.toLowerCase().includes(policySearchQuery.toLowerCase())).map((p) => {
    const isChecked = selectedPolicies.includes(p.name);
    return <label key={p.id} className={`flex items-start gap-3 p-2.5 transition-colors cursor-pointer ${isChecked ? "bg-indigo-950/20" : "hover:bg-slate-800/40"}`}>
                        <input
      type="checkbox"
      checked={isChecked}
      onChange={(e) => {
        if (e.target.checked) {
          setSelectedPolicies((prev) => [...prev, p.name]);
        } else {
          setSelectedPolicies((prev) => prev.filter((name) => name !== p.name));
        }
      }}
      className="mt-0.5 rounded border-slate-700 text-indigo-500"
    />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-200">{p.name}</span>
                            <span className="font-mono text-[9px] text-slate-500">{p.policyType}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 truncate">{p.description}</p>
                        </div>
                      </label>;
  })}
              </div>
            </div>
          </div>

          {
    /* Footer */
  }
          <div className="flex items-center justify-between p-4 border-t border-slate-800 bg-slate-950/60">
            <span className="text-xs text-slate-400">
              {selectedPolicies.length} policies • {selectedUsernames.length} users
            </span>
            <div className="flex items-center gap-2">
              <button
    type="button"
    onClick={onClose}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                Cancel
              </button>
              <button
    type="submit"
    disabled={!groupName.trim() || isSubmitting}
    className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
  >
                {isSubmitting ? "Creating group..." : "Create user group"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>;
};
export {
  CreateIamGroupModal
};
