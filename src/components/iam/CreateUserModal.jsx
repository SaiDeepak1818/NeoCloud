import { useState } from "react";
import { api } from "../../services/api.js";
import {
  Users,
  Copy,
  Check,
  X,
  Search,
  FileText,
  ArrowLeft,
  ArrowRight,
  Eye,
  CheckCircle2,
  Download
} from "lucide-react";
const CreateUserModal = ({
  provider,
  sandboxId,
  policies,
  groups,
  existingUsers,
  onClose,
  onSuccess,
  onOpenUserDetail
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [username, setUsername] = useState("");
  const [hasConsoleAccess, setHasConsoleAccess] = useState(true);
  const [passwordType, setPasswordType] = useState("custom");
  const [consolePassword, setConsolePassword] = useState("NeoCloud@Pass2026");
  const [showPassword, setShowPassword] = useState(false);
  const [requirePasswordReset, setRequirePasswordReset] = useState(true);
  const [permissionsOption, setPermissionsOption] = useState("group");
  const [selectedGroupIds, setSelectedGroupIds] = useState(["grp-view-only"]);
  const [selectedPolicyNames, setSelectedPolicyNames] = useState(["AmazonS3ReadOnlyAccess", "AmazonEC2ReadOnlyAccess"]);
  const [copiedFromUserId, setCopiedFromUserId] = useState("");
  const [policySearch, setPolicySearch] = useState("");
  const [generateKeys, setGenerateKeys] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState(null);
  const [createdUser, setCreatedUser] = useState(null);
  const [rawSecretKey, setRawSecretKey] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2e3);
  };
  const handleSelectCopyUser = (userId) => {
    setCopiedFromUserId(userId);
    const targetUser = existingUsers.find((u) => u.id === userId);
    if (targetUser) {
      setSelectedPolicyNames([...targetUser.attachedPolicies]);
      if (targetUser.groups) {
        const matchingGroupIds = groups.filter((g) => targetUser.groups?.includes(g.groupName)).map((g) => g.id);
        setSelectedGroupIds(matchingGroupIds);
      }
    }
  };
  const handleCreateUser = async () => {
    if (!username.trim()) {
      setSubmissionError("User name is required.");
      setCurrentStep(1);
      return;
    }
    setIsSubmitting(true);
    setSubmissionError(null);
    try {
      let finalPolicies = [];
      let finalGroups = [];
      if (permissionsOption === "group") {
        finalGroups = groups.filter((g) => selectedGroupIds.includes(g.id)).map((g) => g.groupName);
        finalPolicies = [];
      } else if (permissionsOption === "direct") {
        finalPolicies = selectedPolicyNames;
        finalGroups = [];
      } else if (permissionsOption === "copy") {
        finalPolicies = selectedPolicyNames;
        finalGroups = groups.filter((g) => selectedGroupIds.includes(g.id)).map((g) => g.groupName);
      }
      const generatedPwd = hasConsoleAccess ? passwordType === "custom" ? consolePassword.trim() : `AWS-${Math.random().toString(36).slice(2, 10)}!2026` : void 0;
      const res = await api.createIamUser(provider, {
        sandboxId,
        username: username.trim(),
        password: generatedPwd,
        policies: finalPolicies,
        groups: finalGroups,
        generateKeys
      });
      const userCreated = res.user;
      setCreatedUser(userCreated);
      for (const grpId of selectedGroupIds) {
        try {
          await api.addUserToGroup(provider, grpId, username.trim());
        } catch {
        }
      }
      if (userCreated.secretAccessKey) {
        setRawSecretKey(userCreated.secretAccessKey);
      }
      onSuccess(userCreated);
      setCurrentStep(4);
    } catch (err) {
      setSubmissionError(err.message || "Failed to create IAM user");
    } finally {
      setIsSubmitting(false);
    }
  };
  const downloadCsvCredentials = () => {
    if (!createdUser) return;
    const csvContent = `User name,Password,Access key ID,Secret access key,Console login link
${createdUser.username},${hasConsoleAccess ? consolePassword : "N/A"},${createdUser.accessKeyId || "N/A"},${rawSecretKey || "N/A"},https://516209541825.signin.aws.amazon.com/console`;
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${createdUser.username}_credentials.csv`;
    a.click();
  };
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 overflow-hidden max-h-[92vh] flex flex-col">
        {
    /* Header with Title and Close button */
  }
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">
              Create User <span className="text-slate-500 font-normal">| AWS IAM</span>
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {
    /* Multi-Step Wizard Progress Bar */
  }
        {currentStep < 4 && <div className="pt-3 pb-2 border-b border-slate-800/60">
            <div className="flex items-center justify-between text-xs font-semibold px-2">
              <div className={`flex items-center gap-2 ${currentStep === 1 ? "text-cyan-400 font-bold" : currentStep > 1 ? "text-emerald-400" : "text-slate-500"}`}>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${currentStep === 1 ? "bg-cyan-500/20 border border-cyan-400 text-cyan-300" : currentStep > 1 ? "bg-emerald-500/20 border border-emerald-400 text-emerald-300" : "bg-slate-800 text-slate-500"}`}>
                  1
                </span>
                <span>User details</span>
              </div>

              <div className="h-0.5 w-12 bg-slate-800">
                <div className={`h-full ${currentStep > 1 ? "bg-emerald-500" : "bg-transparent"}`} />
              </div>

              <div className={`flex items-center gap-2 ${currentStep === 2 ? "text-cyan-400 font-bold" : currentStep > 2 ? "text-emerald-400" : "text-slate-500"}`}>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${currentStep === 2 ? "bg-cyan-500/20 border border-cyan-400 text-cyan-300" : currentStep > 2 ? "bg-emerald-500/20 border border-emerald-400 text-emerald-300" : "bg-slate-800 text-slate-500"}`}>
                  2
                </span>
                <span>Set permissions</span>
              </div>

              <div className="h-0.5 w-12 bg-slate-800">
                <div className={`h-full ${currentStep > 2 ? "bg-emerald-500" : "bg-transparent"}`} />
              </div>

              <div className={`flex items-center gap-2 ${currentStep === 3 ? "text-cyan-400 font-bold" : "text-slate-500"}`}>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${currentStep === 3 ? "bg-cyan-500/20 border border-cyan-400 text-cyan-300" : "bg-slate-800 text-slate-500"}`}>
                  3
                </span>
                <span>Review and create</span>
              </div>
            </div>
          </div>}

        {
    /* Error notification banner */
  }
        {submissionError && <div className="mt-3 p-3 bg-rose-950/60 border border-rose-800 rounded-lg text-xs text-rose-300">
            {submissionError}
          </div>}

        {
    /* ============================================================== */
  }
        {
    /* STEP 1: USER DETAILS */
  }
        {
    /* ============================================================== */
  }
        {currentStep === 1 && <div className="mt-4 space-y-4 overflow-y-auto pr-1 flex-1">
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1">
                User name <span className="text-rose-400">*</span>
              </label>
              <input
    type="text"
    required
    autoFocus
    value={username}
    onChange={(e) => setUsername(e.target.value)}
    placeholder="e.g. kim, alex-developer"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400"
  />
              <p className="text-[10px] text-slate-400 mt-1">
                User names can be between 1 and 64 characters long and can contain letters, numbers, and symbols.
              </p>
            </div>

            {
    /* AWS Console Access Toggle */
  }
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
    type="checkbox"
    checked={hasConsoleAccess}
    onChange={(e) => setHasConsoleAccess(e.target.checked)}
    className="rounded text-cyan-500 mt-0.5"
  />
                <div>
                  <span className="text-xs font-semibold text-white block">
                    Provide user access to the AWS Management Console - Recommended
                  </span>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Gives user sign-in permissions to the AWS Management Console with an account password.
                  </span>
                </div>
              </label>

              {hasConsoleAccess && <div className="pt-3 border-t border-slate-800/80 space-y-3 pl-6">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Console password
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
    type="radio"
    name="pwdType"
    checked={passwordType === "custom"}
    onChange={() => setPasswordType("custom")}
    className="text-cyan-500"
  />
                        <span>Custom password</span>
                      </label>

                      {passwordType === "custom" && <div className="relative max-w-sm pl-4">
                          <input
    type={showPassword ? "text" : "password"}
    value={consolePassword}
    onChange={(e) => setConsolePassword(e.target.value)}
    placeholder="Enter password"
    className="w-full px-3 py-1.5 pr-8 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white"
  />
                          <button
    type="button"
    onClick={() => setShowPassword((p) => !p)}
    className="absolute right-2.5 top-2 text-slate-400 hover:text-white"
  >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>}

                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
    type="radio"
    name="pwdType"
    checked={passwordType === "auto"}
    onChange={() => setPasswordType("auto")}
    className="text-cyan-500"
  />
                        <span>Autogenerated password</span>
                      </label>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer pt-1">
                    <input
    type="checkbox"
    checked={requirePasswordReset}
    onChange={(e) => setRequirePasswordReset(e.target.checked)}
    className="rounded text-cyan-500"
  />
                    <span>Users must create a new password at next sign-in (recommended)</span>
                  </label>
                </div>}
            </div>
          </div>}

        {
    /* ============================================================== */
  }
        {
    /* STEP 2: SET PERMISSIONS */
  }
        {
    /* ============================================================== */
  }
        {currentStep === 2 && <div className="mt-4 space-y-4 overflow-y-auto pr-1 flex-1">
            <div>
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wide mb-2">
                Permissions options
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
    type="button"
    onClick={() => setPermissionsOption("group")}
    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${permissionsOption === "group" ? "bg-cyan-950/40 border-cyan-500/60 shadow-sm" : "bg-slate-950 border-slate-800 hover:border-slate-700"}`}
  >
                  <div className="font-semibold text-xs text-white flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Add user to group</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Attach user to IAM user groups to inherit configured policies.
                  </p>
                </button>

                <button
    type="button"
    onClick={() => setPermissionsOption("direct")}
    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${permissionsOption === "direct" ? "bg-cyan-950/40 border-cyan-500/60 shadow-sm" : "bg-slate-950 border-slate-800 hover:border-slate-700"}`}
  >
                  <div className="font-semibold text-xs text-white flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Attach policies directly</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Select and attach AWS managed or custom policies directly to this user.
                  </p>
                </button>

                <button
    type="button"
    onClick={() => setPermissionsOption("copy")}
    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${permissionsOption === "copy" ? "bg-cyan-950/40 border-cyan-500/60 shadow-sm" : "bg-slate-950 border-slate-800 hover:border-slate-700"}`}
  >
                  <div className="font-semibold text-xs text-white flex items-center gap-1.5">
                    <Copy className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Copy permissions</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Clone permissions and group memberships from an existing IAM user.
                  </p>
                </button>
              </div>
            </div>

            {
    /* Sub-view: Option 1 - Add user to group */
  }
            {permissionsOption === "group" && <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">User groups ({groups.length})</span>
                  <span className="text-slate-400 text-[11px]">Selected: {selectedGroupIds.length}</span>
                </div>

                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {groups.map((g) => {
    const isSelected = selectedGroupIds.includes(g.id);
    return <div
      key={g.id}
      onClick={() => {
        if (isSelected) {
          setSelectedGroupIds(selectedGroupIds.filter((x) => x !== g.id));
        } else {
          setSelectedGroupIds([...selectedGroupIds, g.id]);
        }
      }}
      className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between transition-colors ${isSelected ? "bg-cyan-950/40 border-cyan-700/60 text-cyan-200" : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"}`}
    >
                        <div className="flex items-center gap-2">
                          <input
      type="checkbox"
      checked={isSelected}
      readOnly
      className="rounded text-cyan-500 pointer-events-none"
    />
                          <div>
                            <span className="font-semibold text-white">{g.groupName}</span>
                            <div className="text-[10px] text-slate-400 flex items-center gap-2">
                              <span>{g.attachedPolicies.length} policies</span>
                              <span>•</span>
                              <span>{g.userMembers.length} users</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1 max-w-xs justify-end">
                          {g.attachedPolicies.slice(0, 2).map((p) => <span key={p} className="text-[9px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-800 text-slate-300 font-mono">
                              {p}
                            </span>)}
                          {g.attachedPolicies.length > 2 && <span className="text-[9px] text-slate-500">+{g.attachedPolicies.length - 2} more</span>}
                        </div>
                      </div>;
  })}
                </div>
              </div>}

            {
    /* Sub-view: Option 2 - Attach policies directly */
  }
            {permissionsOption === "direct" && <div className="space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
    type="text"
    value={policySearch}
    onChange={(e) => setPolicySearch(e.target.value)}
    placeholder="Filter policies by name..."
    className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
  />
                </div>

                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {policies.filter((p) => !policySearch || p.name.toLowerCase().includes(policySearch.toLowerCase())).map((p) => {
    const isSelected = selectedPolicyNames.includes(p.name);
    return <div
      key={p.id}
      onClick={() => {
        if (isSelected) {
          setSelectedPolicyNames(selectedPolicyNames.filter((x) => x !== p.name));
        } else {
          setSelectedPolicyNames([...selectedPolicyNames, p.name]);
        }
      }}
      className={`p-2 rounded-lg border text-xs cursor-pointer flex items-center justify-between transition-colors ${isSelected ? "bg-cyan-950/40 border-cyan-700/60 text-cyan-200" : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"}`}
    >
                          <div className="flex items-center gap-2">
                            <input
      type="checkbox"
      checked={isSelected}
      readOnly
      className="rounded text-cyan-500 pointer-events-none"
    />
                            <div>
                              <span className="font-semibold text-white font-mono text-xs">{p.name}</span>
                              <div className="text-[10px] text-slate-400 truncate max-w-md">{p.description}</div>
                            </div>
                          </div>

                          <span className="text-[9px] px-1.5 py-0.2 rounded font-mono bg-slate-900 border border-slate-800 text-slate-400 shrink-0">
                            {p.policyType || "MANAGED"}
                          </span>
                        </div>;
  })}
                </div>
              </div>}

            {
    /* Sub-view: Option 3 - Copy permissions */
  }
            {permissionsOption === "copy" && <div className="space-y-2">
                <span className="text-xs text-slate-300 block font-semibold">
                  Select an existing IAM user to clone permissions from:
                </span>

                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {existingUsers.map((u) => {
    const isSelected = copiedFromUserId === u.id;
    return <div
      key={u.id}
      onClick={() => handleSelectCopyUser(u.id)}
      className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between transition-colors ${isSelected ? "bg-indigo-950/40 border-indigo-700/60 text-indigo-200" : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"}`}
    >
                        <div className="flex items-center gap-2">
                          <input
      type="radio"
      name="copyUser"
      checked={isSelected}
      readOnly
      className="text-indigo-500 pointer-events-none"
    />
                          <div>
                            <span className="font-semibold text-white">{u.username}</span>
                            <div className="text-[10px] text-slate-400">
                              {u.attachedPolicies.length} attached policies • {u.groups?.length || 0} groups
                            </div>
                          </div>
                        </div>

                        <div className="text-[11px] font-mono text-slate-400">
                          {u.attachedPolicies.slice(0, 2).join(", ")}
                        </div>
                      </div>;
  })}
                </div>
              </div>}
          </div>}

        {
    /* ============================================================== */
  }
        {
    /* STEP 3: REVIEW AND CREATE */
  }
        {
    /* ============================================================== */
  }
        {currentStep === 3 && <div className="mt-4 space-y-4 overflow-y-auto pr-1 flex-1">
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 border-b border-slate-800/80 pb-2">
                User Details Summary
              </h4>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">User Name</span>
                  <span className="text-white font-bold font-mono text-sm">{username}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Console Access</span>
                  <span className={`font-semibold ${hasConsoleAccess ? "text-emerald-400" : "text-slate-400"}`}>
                    {hasConsoleAccess ? `Enabled (${passwordType === "custom" ? "Custom password" : "Autogenerated"})` : "Disabled"}
                  </span>
                </div>
              </div>
            </div>

            {
    /* Permissions Summary Card */
  }
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 border-b border-slate-800/80 pb-2">
                Permissions Summary
              </h4>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold block mb-1">
                    Groups to be added ({selectedGroupIds.length}):
                  </span>
                  {selectedGroupIds.length > 0 ? <div className="flex flex-wrap gap-1">
                      {groups.filter((g) => selectedGroupIds.includes(g.id)).map((g) => <span key={g.id} className="text-[10px] px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800/40 font-mono">
                          {g.groupName}
                        </span>)}
                    </div> : <span className="text-slate-500 italic text-[11px]">None</span>}
                </div>

                <div>
                  <span className="text-slate-400 font-semibold block mb-1">
                    Directly attached policies ({selectedPolicyNames.length}):
                  </span>
                  {selectedPolicyNames.length > 0 ? <div className="flex flex-wrap gap-1">
                      {selectedPolicyNames.map((p) => <span key={p} className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/40 font-mono">
                          {p}
                        </span>)}
                    </div> : <span className="text-slate-500 italic text-[11px]">None</span>}
                </div>
              </div>
            </div>

            {
    /* Access Key Option */
  }
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-white block">Create programmatic access key</span>
                <span className="text-[10px] text-slate-400">Enables CLI and SDK access (AKIA...)</span>
              </div>
              <input
    type="checkbox"
    checked={generateKeys}
    onChange={(e) => setGenerateKeys(e.target.checked)}
    className="rounded text-cyan-500"
  />
            </div>
          </div>}

        {
    /* ============================================================== */
  }
        {
    /* STEP 4: SUCCESS / RETRIEVE CREDENTIALS */
  }
        {
    /* ============================================================== */
  }
        {currentStep === 4 && createdUser && <div className="mt-4 space-y-4 overflow-y-auto pr-1 flex-1 animate-in zoom-in-95">
            <div className="p-4 bg-emerald-950/40 border border-emerald-600/60 rounded-xl text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <h3 className="text-sm font-bold text-white">User {createdUser.username} created successfully!</h3>
              <p className="text-xs text-emerald-300/90">
                ARN: <span className="font-mono text-white">{createdUser.arn || `arn:aws:iam::516209541825:user/${createdUser.username}`}</span>
              </p>
            </div>

            {
    /* Credentials Card */
  }
            <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-slate-200 uppercase tracking-wide text-[11px]">User Credentials</span>
                <button
    onClick={downloadCsvCredentials}
    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
  >
                  <Download className="w-3 h-3" />
                  Download .csv
                </button>
              </div>

              <div className="space-y-2 font-mono text-xs">
                <div className="flex items-center justify-between bg-slate-900 p-2 rounded">
                  <span className="text-slate-400">User name:</span>
                  <span className="text-white font-bold">{createdUser.username}</span>
                </div>

                {hasConsoleAccess && <div className="flex items-center justify-between bg-slate-900 p-2 rounded">
                    <span className="text-slate-400">Console password:</span>
                    <span className="text-cyan-300 font-bold">{consolePassword}</span>
                  </div>}

                {createdUser.accessKeyId && <div className="flex items-center justify-between bg-slate-900 p-2 rounded">
                    <span className="text-slate-400">Access key ID:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-cyan-300 font-bold">{createdUser.accessKeyId}</span>
                      <button onClick={() => copyToClipboard(createdUser.accessKeyId, "ak")} className="text-slate-400 hover:text-white">
                        {copiedKey === "ak" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>}

                {rawSecretKey && <div className="flex items-center justify-between bg-slate-900 p-2 rounded">
                    <span className="text-slate-400">Secret access key:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-300 font-bold">{rawSecretKey}</span>
                      <button onClick={() => copyToClipboard(rawSecretKey, "sk")} className="text-slate-400 hover:text-white">
                        {copiedKey === "sk" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>}

                <div className="flex items-center justify-between bg-slate-900 p-2 rounded">
                  <span className="text-slate-400">Console login link:</span>
                  <span className="text-cyan-400 text-[11px] truncate max-w-xs">
                    https://516209541825.signin.aws.amazon.com/console
                  </span>
                </div>
              </div>
            </div>
          </div>}

        {
    /* Wizard Footer Controls */
  }
        <div className="flex items-center justify-between pt-3 border-t border-slate-800 mt-4">
          {currentStep > 1 && currentStep < 4 ? <button
    type="button"
    onClick={() => setCurrentStep((s) => s - 1)}
    className="px-3 py-1.5 text-xs text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
  >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous
            </button> : <div />}

          <div className="flex items-center gap-2">
            {currentStep < 3 && <button
    type="button"
    onClick={() => {
      if (currentStep === 1 && !username.trim()) {
        setSubmissionError("Please enter a user name.");
        return;
      }
      setSubmissionError(null);
      setCurrentStep((s) => s + 1);
    }}
    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 flex items-center gap-1 cursor-pointer"
  >
                Next
                <ArrowRight className="w-3.5 h-3.5" />
              </button>}

            {currentStep === 3 && <button
    type="button"
    disabled={isSubmitting}
    onClick={handleCreateUser}
    className="px-5 py-1.5 text-xs font-bold rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-50 cursor-pointer shadow-md"
  >
                {isSubmitting ? "Creating User..." : "Create user"}
              </button>}

            {currentStep === 4 && <>
                {onOpenUserDetail && createdUser && <button
    type="button"
    onClick={() => {
      onClose();
      onOpenUserDetail(createdUser);
    }}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
  >
                    Open User Summary
                  </button>}
                <button
    type="button"
    onClick={onClose}
    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
  >
                  Return to Users
                </button>
              </>}
          </div>
        </div>
      </div>
    </div>;
};
export {
  CreateUserModal
};
