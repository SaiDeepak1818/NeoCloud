import { useState } from "react";
import { api } from "../services/api.js";
import {
  X,
  Users,
  Copy,
  Check,
  CheckCircle2,
  ChevronRight,
  ArrowLeft,
  FileText,
  Download,
  Eye,
  EyeOff
} from "lucide-react";
const CreateIamUserWizardModal = ({
  isOpen,
  onClose,
  onUserCreated,
  onOpenUserSummary,
  provider,
  sandboxId,
  policies,
  groups,
  existingUsers,
  accountId = "516209541825"
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [username, setUsername] = useState("");
  const [provideConsoleAccess, setProvideConsoleAccess] = useState(true);
  const [passwordType, setPasswordType] = useState("custom");
  const [customPassword, setCustomPassword] = useState("NeoCloud@Pass2026");
  const [showPassword, setShowPassword] = useState(false);
  const [requirePasswordReset, setRequirePasswordReset] = useState(true);
  const [generateAccessKeys, setGenerateAccessKeys] = useState(true);
  const [permissionMode, setPermissionMode] = useState("groups");
  const [selectedGroupIds, setSelectedGroupIds] = useState(groups[0] ? [groups[0].id] : []);
  const [copiedUserId, setCopiedUserId] = useState(existingUsers[0]?.id || "");
  const [selectedPolicyNames, setSelectedPolicyNames] = useState(["ReadOnlyAccess"]);
  const [policySearchQuery, setPolicySearchQuery] = useState("");
  const [groupSearchQuery, setGroupSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdUser, setCreatedUser] = useState(null);
  const [rawSecretKey, setRawSecretKey] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  if (!isOpen) return null;
  const handleCopy = (text, field) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2e3);
  };
  const handleDownloadCsv = () => {
    if (!createdUser) return;
    const csvContent = `User name,Password,Access key ID,Secret access key,Console login link
${createdUser.username},"${createdUser.consolePassword || customPassword}",${createdUser.accessKeyId || ""},${rawSecretKey || ""},https://${accountId}.signin.aws.amazon.com/console
`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${createdUser.username}_credentials.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  const getResolvedPoliciesAndGroups = () => {
    if (permissionMode === "groups") {
      const selectedGroups = groups.filter((g) => selectedGroupIds.includes(g.id));
      const groupNames = selectedGroups.map((g) => g.groupName);
      const combinedPolicies = Array.from(new Set(selectedGroups.flatMap((g) => g.attachedPolicies || [])));
      return { policies: combinedPolicies.length > 0 ? combinedPolicies : ["ReadOnlyAccess"], groups: groupNames };
    }
    if (permissionMode === "copy") {
      const sourceUser = existingUsers.find((u) => u.id === copiedUserId);
      return {
        policies: sourceUser?.attachedPolicies || ["ReadOnlyAccess"],
        groups: sourceUser?.groups || ["Developers"]
      };
    }
    return { policies: selectedPolicyNames, groups: [] };
  };
  const handleCreateUser = async () => {
    if (!username.trim()) return;
    setIsSubmitting(true);
    const { policies: finalPolicies, groups: finalGroups } = getResolvedPoliciesAndGroups();
    const effectivePassword = provideConsoleAccess ? passwordType === "autogenerate" ? `Pass@${Math.random().toString(36).substring(2, 8).toUpperCase()}!9` : customPassword : void 0;
    try {
      const res = await api.createIamUser(provider, {
        sandboxId,
        username: username.trim(),
        password: effectivePassword,
        policies: finalPolicies,
        groups: finalGroups,
        generateKeys: generateAccessKeys
      });
      const newUser = {
        ...res.user,
        hasConsoleAccess: provideConsoleAccess,
        consolePassword: effectivePassword,
        passwordResetRequired: requirePasswordReset,
        accessKeyCreatedAt: generateAccessKeys ? (/* @__PURE__ */ new Date()).toISOString() : void 0,
        accessKeyLastUsed: generateAccessKeys ? "Never" : void 0,
        accessKeyStatus: generateAccessKeys ? "Active" : void 0,
        arn: `arn:aws:iam::${accountId}:user/${username.trim()}`
      };
      setCreatedUser(newUser);
      setRawSecretKey(res.rawSecretKey || res.user.rawSecretKey || (generateAccessKeys ? "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY" : null));
      onUserCreated(newUser, rawSecretKey || void 0);
      setCurrentStep(4);
    } catch (err) {
      alert(`User Creation Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };
  return <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm font-sans animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {
    /* Wizard Header */
  }
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-cyan-400" />
              <span>Create IAM user</span>
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
              <span>Step {currentStep} of 4:</span>
              <span className="text-cyan-300 font-medium">
                {currentStep === 1 && "Specify user details"}
                {currentStep === 2 && "Set permissions"}
                {currentStep === 3 && "Review and create"}
                {currentStep === 4 && "Retrieve credentials"}
              </span>
            </div>
          </div>
          <button
    onClick={onClose}
    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
  >
            <X className="w-5 h-5" />
          </button>
        </div>

        {
    /* Wizard Step Stepper */
  }
        {currentStep < 4 && <div className="px-6 py-2.5 bg-slate-950/60 border-b border-slate-800/80 flex items-center justify-between text-xs font-medium">
            <div className={`flex items-center gap-2 ${currentStep === 1 ? "text-cyan-400 font-bold" : currentStep > 1 ? "text-emerald-400" : "text-slate-500"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono ${currentStep === 1 ? "bg-cyan-500 text-slate-950" : currentStep > 1 ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-400"}`}>1</span>
              <span>User details</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <div className={`flex items-center gap-2 ${currentStep === 2 ? "text-cyan-400 font-bold" : currentStep > 2 ? "text-emerald-400" : "text-slate-500"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono ${currentStep === 2 ? "bg-cyan-500 text-slate-950" : currentStep > 2 ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-400"}`}>2</span>
              <span>Set permissions</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <div className={`flex items-center gap-2 ${currentStep === 3 ? "text-cyan-400 font-bold" : "text-slate-500"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono ${currentStep === 3 ? "bg-cyan-500 text-slate-950" : "bg-slate-800 text-slate-400"}`}>3</span>
              <span>Review and create</span>
            </div>
          </div>}

        {
    /* Wizard Body */
  }
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs text-slate-300">
          {
    /* ========================================================== */
  }
          {
    /* STEP 1: USER DETAILS */
  }
          {
    /* ========================================================== */
  }
          {currentStep === 1 && <div className="space-y-6">
              {
    /* User Name input */
  }
              <div className="space-y-2">
                <label className="block text-sm font-bold text-white">
                  User name <span className="text-rose-400">*</span>
                </label>
                <input
    type="text"
    required
    placeholder="e.g. kim"
    value={username}
    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._=@-]/g, ""))}
    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
  />
                <p className="text-[11px] text-slate-400">
                  User name can contain letters, numbers, and the symbols +=,.@-
                </p>
              </div>

              {
    /* Console Access Selection */
  }
              <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
    type="checkbox"
    checked={provideConsoleAccess}
    onChange={(e) => setProvideConsoleAccess(e.target.checked)}
    className="mt-0.5 rounded border-slate-700 text-cyan-500"
  />
                  <div>
                    <span className="font-bold text-sm text-white">
                      Provide user access to the AWS Management Console
                    </span>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Allows this user to sign in to the AWS Management Console with their user name and password.
                    </p>
                  </div>
                </label>

                {provideConsoleAccess && <div className="pl-7 space-y-4 pt-3 border-t border-slate-800/80">
                    <div className="space-y-2">
                      <span className="font-semibold text-white block">Console password</span>
                      <div className="flex items-center gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
    type="radio"
    name="pwdType"
    checked={passwordType === "autogenerate"}
    onChange={() => setPasswordType("autogenerate")}
    className="text-cyan-500"
  />
                          <span>Autogenerated password</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
    type="radio"
    name="pwdType"
    checked={passwordType === "custom"}
    onChange={() => setPasswordType("custom")}
    className="text-cyan-500"
  />
                          <span>Custom password</span>
                        </label>
                      </div>
                    </div>

                    {passwordType === "custom" && <div className="space-y-1">
                        <div className="relative">
                          <input
    type={showPassword ? "text" : "password"}
    value={customPassword}
    onChange={(e) => setCustomPassword(e.target.value)}
    placeholder="Enter password"
    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono text-xs pr-10 focus:outline-none focus:border-cyan-500"
  />
                          <button
    type="button"
    onClick={() => setShowPassword((p) => !p)}
    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
  >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>}

                    <label className="flex items-center gap-2.5 cursor-pointer text-slate-300">
                      <input
    type="checkbox"
    checked={requirePasswordReset}
    onChange={(e) => setRequirePasswordReset(e.target.checked)}
    className="rounded border-slate-700 text-cyan-500"
  />
                      <span>Users must create a new password at next sign-in (Recommended)</span>
                    </label>
                  </div>}
              </div>

              {
    /* Programmatic Access Key Option */
  }
              <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
    type="checkbox"
    checked={generateAccessKeys}
    onChange={(e) => setGenerateAccessKeys(e.target.checked)}
    className="mt-0.5 rounded border-slate-700 text-cyan-500"
  />
                  <div>
                    <span className="font-bold text-sm text-white">
                      Create programmatic access keys (Access key 1)
                    </span>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Generates an Access Key ID and Secret Access Key for AWS CLI, SDK, and terminal emulator commands.
                    </p>
                  </div>
                </label>
              </div>
            </div>}

          {
    /* ========================================================== */
  }
          {
    /* STEP 2: SET PERMISSIONS */
  }
          {
    /* ========================================================== */
  }
          {currentStep === 2 && <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-white">Permissions options</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Choose how you want to assign permissions to this user.
                </p>
              </div>

              {
    /* 3 AWS Permission Option Cards */
  }
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
    type="button"
    onClick={() => setPermissionMode("groups")}
    className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${permissionMode === "groups" ? "bg-cyan-950/40 border-cyan-500 text-white shadow-md" : "bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-950"}`}
  >
                  <div className="flex items-center gap-2 font-bold text-xs text-slate-100">
                    <Users className="w-4 h-4 text-cyan-400" />
                    <span>Add user to group</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    Add the user to an existing group to inherit all attached policies.
                  </p>
                </button>

                <button
    type="button"
    onClick={() => setPermissionMode("copy")}
    className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${permissionMode === "copy" ? "bg-cyan-950/40 border-cyan-500 text-white shadow-md" : "bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-950"}`}
  >
                  <div className="flex items-center gap-2 font-bold text-xs text-slate-100">
                    <Copy className="w-4 h-4 text-indigo-400" />
                    <span>Copy permissions</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    Copy all policy attachments and group memberships from an existing user.
                  </p>
                </button>

                <button
    type="button"
    onClick={() => setPermissionMode("direct")}
    className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${permissionMode === "direct" ? "bg-cyan-950/40 border-cyan-500 text-white shadow-md" : "bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-950"}`}
  >
                  <div className="flex items-center gap-2 font-bold text-xs text-slate-100">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    <span>Attach policies directly</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    Choose from the 35+ AWS managed or customer policies directly.
                  </p>
                </button>
              </div>

              {
    /* Sub-view: Option 1 - Add user to group */
  }
              {permissionMode === "groups" && <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">User groups ({groups.length})</span>
                    <input
    type="text"
    placeholder="Filter groups..."
    value={groupSearchQuery}
    onChange={(e) => setGroupSearchQuery(e.target.value)}
    className="px-2.5 py-1 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
  />
                  </div>

                  <div className="border border-slate-800 rounded-xl divide-y divide-slate-800/60 overflow-hidden max-h-64 overflow-y-auto">
                    {groups.filter((g) => g.groupName.toLowerCase().includes(groupSearchQuery.toLowerCase())).map((g) => {
    const isChecked = selectedGroupIds.includes(g.id);
    return <label
      key={g.id}
      className={`flex items-start gap-3 p-3 transition-colors cursor-pointer ${isChecked ? "bg-cyan-950/30" : "hover:bg-slate-950/50"}`}
    >
                            <input
      type="checkbox"
      checked={isChecked}
      onChange={(e) => {
        if (e.target.checked) {
          setSelectedGroupIds((prev) => [...prev, g.id]);
        } else {
          setSelectedGroupIds((prev) => prev.filter((id) => id !== g.id));
        }
      }}
      className="mt-0.5 rounded border-slate-700 text-cyan-500"
    />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-slate-200">{g.groupName}</span>
                                <span className="font-mono text-[10px] text-slate-500">{g.arn}</span>
                              </div>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {g.attachedPolicies.map((p, idx) => <span key={idx} className="font-mono text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                                    {p}
                                  </span>)}
                              </div>
                            </div>
                          </label>;
  })}
                  </div>
                </div>}

              {
    /* Sub-view: Option 2 - Copy permissions */
  }
              {permissionMode === "copy" && <div className="space-y-3 pt-2">
                  <span className="font-bold text-white">Select user to copy from</span>
                  <div className="border border-slate-800 rounded-xl divide-y divide-slate-800/60 overflow-hidden max-h-64 overflow-y-auto">
                    {existingUsers.map((u) => {
    const isSelected = copiedUserId === u.id;
    return <label
      key={u.id}
      className={`flex items-start gap-3 p-3 transition-colors cursor-pointer ${isSelected ? "bg-indigo-950/30" : "hover:bg-slate-950/50"}`}
    >
                          <input
      type="radio"
      name="copyUser"
      checked={isSelected}
      onChange={() => setCopiedUserId(u.id)}
      className="mt-0.5 text-indigo-500"
    />
                          <div className="flex-1 min-w-0">
                            <span className="font-semibold text-slate-200">{u.username}</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {u.attachedPolicies.map((p, idx) => <span key={idx} className="font-mono text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                                  {p}
                                </span>)}
                            </div>
                          </div>
                        </label>;
  })}
                  </div>
                </div>}

              {
    /* Sub-view: Option 3 - Attach policies directly */
  }
              {permissionMode === "direct" && <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">Permissions policies ({policies.length})</span>
                    <input
    type="text"
    placeholder="Filter policies..."
    value={policySearchQuery}
    onChange={(e) => setPolicySearchQuery(e.target.value)}
    className="px-2.5 py-1 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-200"
  />
                  </div>

                  <div className="border border-slate-800 rounded-xl divide-y divide-slate-800/60 overflow-hidden max-h-64 overflow-y-auto">
                    {policies.filter((p) => p.name.toLowerCase().includes(policySearchQuery.toLowerCase()) || p.description.toLowerCase().includes(policySearchQuery.toLowerCase())).map((p) => {
    const isChecked = selectedPolicyNames.includes(p.name);
    return <label
      key={p.id}
      className={`flex items-start gap-3 p-3 transition-colors cursor-pointer ${isChecked ? "bg-emerald-950/30" : "hover:bg-slate-950/50"}`}
    >
                            <input
      type="checkbox"
      checked={isChecked}
      onChange={(e) => {
        if (e.target.checked) {
          setSelectedPolicyNames((prev) => [...prev, p.name]);
        } else {
          setSelectedPolicyNames((prev) => prev.filter((name) => name !== p.name));
        }
      }}
      className="mt-0.5 rounded border-slate-700 text-emerald-500"
    />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-slate-200">{p.name}</span>
                                <span className="font-mono text-[9px] text-slate-500">{p.policyType}</span>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5">{p.description}</p>
                            </div>
                          </label>;
  })}
                  </div>
                </div>}
            </div>}

          {
    /* ========================================================== */
  }
          {
    /* STEP 3: REVIEW AND CREATE */
  }
          {
    /* ========================================================== */
  }
          {currentStep === 3 && <div className="space-y-6">
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-2">User details</h3>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block">User name</span>
                    <span className="font-bold text-cyan-300 font-mono mt-0.5 block">{username}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Console access</span>
                    <span className="font-semibold text-white mt-0.5 block">
                      {provideConsoleAccess ? "Enabled" : "Disabled"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Password type</span>
                    <span className="text-white mt-0.5 block">
                      {provideConsoleAccess ? passwordType === "autogenerate" ? "Autogenerated" : "Custom password" : "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Programmatic access key</span>
                    <span className="text-white mt-0.5 block">
                      {generateAccessKeys ? "Create Access key 1" : "None"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-2">Permissions summary</h3>
                <div className="space-y-2 text-xs">
                  <span className="text-slate-400 block">
                    Mode: <strong className="text-slate-200 uppercase">{permissionMode}</strong>
                  </span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {getResolvedPoliciesAndGroups().policies.map((p, idx) => <span key={idx} className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-800">
                        {p}
                      </span>)}
                  </div>
                </div>
              </div>
            </div>}

          {
    /* ========================================================== */
  }
          {
    /* STEP 4: RETRIEVE CREDENTIALS / SUCCESS */
  }
          {
    /* ========================================================== */
  }
          {currentStep === 4 && createdUser && <div className="space-y-6">
              <div className="p-4 bg-emerald-950/40 border border-emerald-800/60 rounded-xl flex items-center gap-3 text-emerald-300">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <h4 className="font-bold text-sm text-emerald-200">User {createdUser.username} created successfully!</h4>
                  <p className="text-xs text-emerald-300/80 mt-0.5">
                    Save or download the credentials below. Secret keys cannot be retrieved after closing this window.
                  </p>
                </div>
              </div>

              {
    /* Credentials Table Card */
  }
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <span className="font-bold text-sm text-white">Credentials & Sign-in</span>
                  <button
    onClick={handleDownloadCsv}
    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer"
  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .csv</span>
                  </button>
                </div>

                <div className="space-y-3 font-mono text-xs">
                  {
    /* Console Sign-in link */
  }
                  <div className="p-3 bg-slate-900/80 rounded-lg flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Console sign-in URL</span>
                      <span className="text-cyan-300 truncate block select-all">
                        https://{accountId}.signin.aws.amazon.com/console
                      </span>
                    </div>
                    <button
    onClick={() => handleCopy(`https://${accountId}.signin.aws.amazon.com/console`, "url")}
    className="p-1.5 text-slate-400 hover:text-white rounded"
  >
                      {copiedField === "url" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>

                  {
    /* Username */
  }
                  <div className="p-3 bg-slate-900/80 rounded-lg flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">User name</span>
                      <span className="text-white font-bold select-all">{createdUser.username}</span>
                    </div>
                    <button
    onClick={() => handleCopy(createdUser.username, "user")}
    className="p-1.5 text-slate-400 hover:text-white rounded"
  >
                      {copiedField === "user" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>

                  {
    /* Password */
  }
                  {createdUser.hasConsoleAccess && <div className="p-3 bg-slate-900/80 rounded-lg flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-sans block">Console Password</span>
                        <span className="text-white font-bold select-all">{createdUser.consolePassword || customPassword}</span>
                      </div>
                      <button
    onClick={() => handleCopy(createdUser.consolePassword || customPassword, "pwd")}
    className="p-1.5 text-slate-400 hover:text-white rounded"
  >
                        {copiedField === "pwd" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>}

                  {
    /* Access Key ID */
  }
                  {createdUser.accessKeyId && <div className="p-3 bg-slate-900/80 rounded-lg flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-sans block">Access key ID (Access key 1)</span>
                        <span className="text-cyan-300 font-bold select-all">{createdUser.accessKeyId}</span>
                      </div>
                      <button
    onClick={() => handleCopy(createdUser.accessKeyId, "kid")}
    className="p-1.5 text-slate-400 hover:text-white rounded"
  >
                        {copiedField === "kid" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>}

                  {
    /* Secret Access Key */
  }
                  {rawSecretKey && <div className="p-3 bg-slate-900/80 rounded-lg flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-sans block">Secret access key</span>
                        <span className="text-amber-300 font-bold select-all">{rawSecretKey}</span>
                      </div>
                      <button
    onClick={() => handleCopy(rawSecretKey, "sec")}
    className="p-1.5 text-slate-400 hover:text-white rounded"
  >
                        {copiedField === "sec" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>}
                </div>
              </div>
            </div>}
        </div>

        {
    /* Wizard Footer Controls */
  }
        <div className="flex items-center justify-between p-4 border-t border-slate-800 bg-slate-950/70">
          {currentStep === 1 && <div className="flex items-center justify-between w-full">
              <button
    type="button"
    onClick={onClose}
    className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
  >
                Cancel
              </button>
              <button
    type="button"
    disabled={!username.trim()}
    onClick={() => setCurrentStep(2)}
    className="px-5 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
  >
                Next
              </button>
            </div>}

          {currentStep === 2 && <div className="flex items-center justify-between w-full">
              <button
    type="button"
    onClick={() => setCurrentStep(1)}
    className="flex items-center gap-1 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
  >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <button
    type="button"
    onClick={() => setCurrentStep(3)}
    className="px-5 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer"
  >
                Next
              </button>
            </div>}

          {currentStep === 3 && <div className="flex items-center justify-between w-full">
              <button
    type="button"
    onClick={() => setCurrentStep(2)}
    className="flex items-center gap-1 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
  >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <button
    type="button"
    disabled={isSubmitting}
    onClick={handleCreateUser}
    className="px-5 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 rounded-lg transition-colors cursor-pointer shadow-md"
  >
                {isSubmitting ? "Creating user..." : "Create user"}
              </button>
            </div>}

          {currentStep === 4 && createdUser && <div className="flex items-center justify-between w-full">
              <button
    type="button"
    onClick={onClose}
    className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
  >
                Return to users list
              </button>
              <button
    type="button"
    onClick={() => {
      onClose();
      onOpenUserSummary(createdUser);
    }}
    className="px-5 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors cursor-pointer shadow-md"
  >
                Open user summary
              </button>
            </div>}
        </div>
      </div>
    </div>;
};
export {
  CreateIamUserWizardModal
};
