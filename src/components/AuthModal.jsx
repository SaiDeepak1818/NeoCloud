import { useState } from "react";
import { api } from "../services/api.js";
import { TAB_SESSION_ID } from "../utils/malpracticeDetector.js";
import {
  X,
  Lock,
  User as UserIcon,
  ShieldCheck,
  Key,
  CheckCircle,
  Database,
  ArrowRight,
  AlertTriangle,
  ShieldAlert
} from "lucide-react";
const AuthModal = ({
  isOpen,
  onClose,
  currentUser,
  activeIamUser,
  onLoginSuccess,
  activeProvider,
  sandboxId,
  iamUsers
}) => {
  const [activeTab, setActiveTab] = useState("root_login");
  const [email, setEmail] = useState("");
  const [rootPassword, setRootPassword] = useState("");
  const [accountId, setAccountId] = useState("123456789012");
  const [iamUsername, setIamUsername] = useState("ec2-admin");
  const [iamPassword, setIamPassword] = useState("DevUser@123");
  const [iamProvider, setIamProvider] = useState(activeProvider || "aws");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  if (!isOpen) return null;
  const handleRootLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.login(email.trim(), rootPassword);
      setSuccessMsg(`Welcome, ${res.user.name}.`);
      setTimeout(() => {
        onLoginSuccess(res.user, void 0);
        onClose();
      }, 700);
    } catch (err) {
      setErrorMsg(err.message || "Root authentication failed.");
    } finally {
      setIsLoading(false);
    }
  };
  const handleIamLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    const cleanAccount = accountId.trim();
    const cleanUser = iamUsername.trim();
    const cleanPass = iamPassword.trim();
    if (!cleanAccount) {
      setErrorMsg("Account ID is required for IAM login.");
      setIsLoading(false);
      return;
    }
    if (!cleanUser) {
      setErrorMsg("IAM Username is required.");
      setIsLoading(false);
      return;
    }
    if (!cleanPass) {
      setErrorMsg("IAM Password is required.");
      setIsLoading(false);
      return;
    }
    try {
      const res = await api.iamLogin({
        accountId: cleanAccount,
        username: cleanUser,
        password: cleanPass,
        provider: iamProvider,
        sandboxId,
        clientSessionId: TAB_SESSION_ID
      });
      const policies = res.iamUser.attachedPolicies || [];
      setSuccessMsg(
        `IAM Authenticated: ${res.iamUser.username} (${policies.length > 0 ? policies.join(", ") : "No policies assigned"})`
      );
      setTimeout(() => {
        onLoginSuccess(res.user, res.iamUser);
        onClose();
      }, 700);
    } catch (err) {
      setErrorMsg(err.message || "IAM login failed. Invalid Account ID, Username, or Password.");
    } finally {
      setIsLoading(false);
    }
  };
  const selectIamPreset = (username, policies) => {
    setIamUsername(username);
    setIamPassword("DevUser@123");
    setAccountId("123456789012");
    setErrorMsg(null);
  };
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {
    /* Modal Header */
  }
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">Cloud Authentication & Identity</h2>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Database className="w-3 h-3 text-emerald-400" />
                <span>Authoritative DB: <code className="text-slate-300">PostgreSQL / SQLite</code></span>
              </div>
            </div>
          </div>
          {currentUser && <button
    onClick={onClose}
    className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
  >
            <X className="w-4 h-4" />
          </button>}
        </div>

        {
    /* Primary Mode Tabs */
  }
        <div className="grid grid-cols-2 border-b border-slate-800 bg-slate-950/60 p-1.5 gap-1.5 text-xs font-semibold">
          <button
    onClick={() => {
      setActiveTab("root_login");
      setErrorMsg(null);
      setSuccessMsg(null);
    }}
    className={`py-2.5 px-3 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${activeTab === "root_login" ? "bg-slate-800 text-emerald-400 border border-emerald-500/30 shadow-sm font-bold" : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"}`}
  >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Platform Account Login
          </button>

          <button
    disabled={!currentUser}
    onClick={() => {
      setActiveTab("iam_login");
      setErrorMsg(null);
      setSuccessMsg(null);
    }}
    className={`py-2.5 px-3 rounded-lg transition-all flex items-center justify-center gap-2 ${!currentUser ? "cursor-not-allowed opacity-50" : "cursor-pointer"} ${activeTab === "iam_login" ? "bg-slate-800 text-indigo-300 border border-indigo-500/30 shadow-sm font-bold" : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"}`}
  >
            <Key className="w-4 h-4 text-indigo-400" />
            IAM User Login
          </button>
        </div>

        {
    /* Content Area */
  }
        <div className="p-6 space-y-4">
          {errorMsg && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="font-medium">{errorMsg}</span>
            </div>}

          {successMsg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5 animate-in fade-in">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-medium">{successMsg}</span>
            </div>}

          {
    /* TAB 1: Root User Login */
  }
          {activeTab === "root_login" && <div className="space-y-4">
              <div className="p-3 bg-emerald-950/20 border border-emerald-800/30 rounded-xl text-xs text-slate-300">
                <div className="font-semibold text-emerald-300 flex items-center gap-1.5 mb-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Sign in to NeoCloud
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Use your platform email and password. Super administrators can manage all platform accounts.
                </p>
              </div>

              <form onSubmit={handleRootLogin} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Email address
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                    <input
    required
    type="email"
    autoComplete="username"
    value={email}
    onChange={(e) => setEmail(e.target.value)}
    placeholder="name@example.com"
    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-mono placeholder-slate-600 focus:outline-none focus:border-emerald-400"
  />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                    <input
    type="password"
    required
    autoComplete="current-password"
    value={rootPassword}
    onChange={(e) => setRootPassword(e.target.value)}
    placeholder="Enter your password"
    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-mono placeholder-slate-600 focus:outline-none focus:border-emerald-400"
  />
                  </div>
                </div>

                <button
    type="submit"
    disabled={isLoading}
    className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
  >
                  {isLoading ? "Signing in..." : "Sign In"}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>}

          {
    /* TAB 2: IAM User Login */
  }
          {activeTab === "iam_login" && <div className="space-y-4">
              <div className="p-3 bg-indigo-950/20 border border-indigo-800/30 rounded-xl text-xs text-slate-300">
                <div className="font-semibold text-indigo-300 flex items-center gap-1.5 mb-1">
                  <Key className="w-4 h-4 text-indigo-400" />
                  Cloud IAM User Sign In
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Enter your <strong className="text-slate-200">12-digit Account ID</strong>, <strong className="text-slate-200">IAM Username</strong>, and <strong className="text-slate-200">IAM Password</strong>. Only features explicitly permitted in your policy will be accessible; all others will display <strong className="text-rose-400">"access denied"</strong>.
                </p>
              </div>

              {
    /* Anti-Malpractice Proctoring Security Banner */
  }
              <div className="p-3 bg-rose-950/30 border border-rose-800/50 rounded-xl text-xs text-rose-200 space-y-1">
                <div className="font-bold text-rose-300 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  Anti-Malpractice Active Proctoring
                </div>
                <p className="text-[11px] text-rose-200/90 leading-relaxed font-sans">
                  IAM accounts are strictly monitored for integrity. <strong>Screenshots</strong>, <strong>copy/paste</strong>, <strong>leaving or switching tabs</strong>, <strong>multiple logins</strong>, or <strong>automated input without mouse/keyboard movement</strong> will instantly lock and overwrite the console.
                </p>
              </div>

              <form onSubmit={handleIamLogin} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Cloud Provider</label>
                    <select
    value={iamProvider}
    onChange={(e) => setIamProvider(e.target.value)}
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-400"
  >
                      <option value="aws">AWS (Amazon Web Services)</option>
                      <option value="azure">Microsoft Azure</option>
                      <option value="gcp">Google Cloud Platform</option>
                      <option value="oci">Oracle Cloud Infrastructure</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      12-Digit Account ID
                    </label>
                    <input
    type="text"
    required
    value={accountId}
    onChange={(e) => setAccountId(e.target.value)}
    placeholder="123456789012"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-indigo-400"
  />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    IAM User Name
                  </label>
                  <input
    type="text"
    required
    value={iamUsername}
    onChange={(e) => setIamUsername(e.target.value)}
    placeholder="e.g. ec2-admin"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-indigo-400"
  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    IAM Password
                  </label>
                  <input
    type="password"
    required
    value={iamPassword}
    onChange={(e) => setIamPassword(e.target.value)}
    placeholder="DevUser@123"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-indigo-400"
  />
                </div>

                {
    /* Quick Policy Testing Pills */
  }
                <div className="pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                      Quick Test IAM Accounts (Different Policies):
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
    type="button"
    onClick={() => selectIamPreset("ec2-admin", ["AmazonEC2FullAccess"])}
    className={`p-2 rounded-lg text-left border transition-all text-[11px] ${iamUsername === "ec2-admin" ? "bg-indigo-950/60 border-indigo-500 text-white" : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"}`}
  >
                      <div className="font-bold text-cyan-300 font-mono">ec2-admin</div>
                      <div className="text-[10px] text-slate-400">EC2 only (S3 & VPC locked)</div>
                    </button>

                    <button
    type="button"
    onClick={() => selectIamPreset("s3-storage-user", ["AmazonS3FullAccess"])}
    className={`p-2 rounded-lg text-left border transition-all text-[11px] ${iamUsername === "s3-storage-user" ? "bg-indigo-950/60 border-indigo-500 text-white" : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"}`}
  >
                      <div className="font-bold text-amber-300 font-mono">s3-storage-user</div>
                      <div className="text-[10px] text-slate-400">S3 only (EC2 & VPC locked)</div>
                    </button>

                    <button
    type="button"
    onClick={() => selectIamPreset("network-admin", ["AmazonVPCFullAccess"])}
    className={`p-2 rounded-lg text-left border transition-all text-[11px] ${iamUsername === "network-admin" ? "bg-indigo-950/60 border-indigo-500 text-white" : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"}`}
  >
                      <div className="font-bold text-indigo-300 font-mono">network-admin</div>
                      <div className="text-[10px] text-slate-400">VPC only (EC2 & S3 locked)</div>
                    </button>

                    <button
    type="button"
    onClick={() => selectIamPreset("super-admin-iam", ["AdministratorAccess"])}
    className={`p-2 rounded-lg text-left border transition-all text-[11px] ${iamUsername === "super-admin-iam" ? "bg-indigo-950/60 border-indigo-500 text-white" : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"}`}
  >
                      <div className="font-bold text-emerald-300 font-mono">super-admin-iam</div>
                      <div className="text-[10px] text-slate-400">Full Administrator Access</div>
                    </button>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1.5">
                    Password for all test IAM users: <code className="text-slate-400 font-mono">DevUser@123</code>
                  </div>
                </div>

                <button
    type="submit"
    disabled={isLoading}
    className="w-full py-2.5 px-4 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
  >
                  {isLoading ? "Verifying IAM Credentials..." : "Sign In as IAM User"}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>}
        </div>
      </div>
    </div>;
};
export {
  AuthModal
};
