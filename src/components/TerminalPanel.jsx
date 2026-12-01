import { useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { malpracticeDetector } from "../utils/malpracticeDetector.js";
import { Terminal as TerminalIcon, X, Maximize2, Minimize2, Trash2, Send, Check } from "lucide-react";
const TerminalPanel = ({
  sandboxId,
  provider,
  mode: initialMode = "cloud_cli",
  onClose,
  isFloating = false
}) => {
  const [mode, setMode] = useState(initialMode);
  const [output, setOutput] = useState([]);
  const [input, setInput] = useState("");
  const [isMaximized, setIsMaximized] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [copiedCmd, setCopiedCmd] = useState(null);
  const terminalEndRef = useRef(null);
  const inputRef = useRef(null);
  const wsRef = useRef(null);
  useEffect(() => {
    setOutput([
      `\x1B[36m=== NeoCloud Isolated Sandbox Terminal ===\x1B[0m`,
      `\x1B[90mConnected to sandbox: ${sandboxId} | Provider: ${provider.toUpperCase()}\x1B[0m`,
      mode === "cloud_cli" ? `\x1B[33mActive CLI: ${provider.toUpperCase()} CLI. Type 'help' or try '${provider === "aws" ? "aws ec2 describe-instances" : provider === "azure" ? "az vm list" : provider === "gcp" ? "gcloud compute instances list" : "oci compute instance list"}'\x1B[0m` : `\x1B[32mActive Shell: Linux /bin/bash sandbox environment. Type 'ls', 'whoami', 'cat welcome.txt'\x1B[0m`,
      ""
    ]);
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/terminal?sandboxId=${encodeURIComponent(sandboxId)}&provider=${provider}&mode=${mode}`;
    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      ws.onopen = () => {
        setWsConnected(true);
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "output" && msg.data) {
            appendRawOutput(msg.data);
          }
        } catch {
          appendRawOutput(event.data);
        }
      };
      ws.onclose = () => {
        setWsConnected(false);
      };
      ws.onerror = () => {
        setWsConnected(false);
      };
    } catch {
      setWsConnected(false);
    }
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [sandboxId, provider]);
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [output]);
  const appendRawOutput = (text) => {
    const lines = text.split(/\r?\n/);
    setOutput((prev) => [...prev, ...lines]);
  };
  const handleModeSwitch = (newMode) => {
    setMode(newMode);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "switch_mode", mode: newMode }));
    } else {
      setOutput((prev) => [
        ...prev,
        `\x1B[36m[Switched terminal mode to: ${newMode === "cloud_cli" ? "Cloud CLI" : "Linux Instance Shell"}]\x1B[0m`
      ]);
    }
  };
  const handleCommandSubmit = async (e) => {
    e.preventDefault();
    const cmd = input.trim();
    if (!cmd) return;
    if (!malpracticeDetector.verifyHumanInteraction(`Terminal Execute: ${cmd.slice(0, 30)}`, e)) {
      return;
    }
    setHistory((prev) => [...prev, cmd]);
    setHistoryIndex(-1);
    const promptSymbol = mode === "cloud_cli" ? `neocloud-${provider}:~$` : `student@neocloud-sandbox:~$`;
    setOutput((prev) => [...prev, `${promptSymbol} ${cmd}`]);
    setInput("");
    if (cmd === "clear") {
      setOutput([]);
      return;
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "input", data: `${cmd}\r` }));
    } else {
      try {
        const res = await api.execTerminalCommand(sandboxId, cmd, provider, mode);
        appendRawOutput(res.output);
      } catch (err) {
        setOutput((prev) => [...prev, `\x1B[31mExecution error: ${err.message}\x1B[0m`]);
      }
    }
  };
  const handleKeyDown = (e) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length > 0) {
        const nextIdx = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(nextIdx);
        setInput(history[nextIdx] || "");
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex >= 0) {
        const nextIdx = historyIndex + 1;
        if (nextIdx < history.length) {
          setHistoryIndex(nextIdx);
          setInput(history[nextIdx]);
        } else {
          setHistoryIndex(-1);
          setInput("");
        }
      }
    } else if (e.ctrlKey && e.key === "c") {
      e.preventDefault();
      setOutput((prev) => [...prev, "^C"]);
      setInput("");
    } else if (e.ctrlKey && e.key === "l") {
      e.preventDefault();
      setOutput([]);
    }
  };
  const quickCommands = mode === "cloud_cli" ? [
    "floci status",
    "floci db status",
    "floci iam list-users",
    "floci iam create-user --user-name dev-student",
    provider === "aws" ? "aws ec2 describe-instances" : provider === "azure" ? "az vm list" : provider === "gcp" ? "gcloud compute instances list" : "oci compute instance list",
    provider === "aws" ? "aws iam list-users" : "floci --help"
  ] : [
    "floci status",
    "ls -la",
    "cat welcome.txt",
    "whoami",
    "uname -a"
  ];
  const runQuickCommand = (cmd) => {
    setInput(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 1500);
    inputRef.current?.focus();
  };
  const renderFormattedLine = (line, index) => {
    const clean = line.replace(/\x1b\[[0-9;]*m/g, "");
    let colorClass = "text-slate-300";
    if (line.includes("\x1B[32m") || line.includes("\x1B[1;32m")) colorClass = "text-emerald-400";
    if (line.includes("\x1B[31m")) colorClass = "text-rose-400";
    if (line.includes("\x1B[33m")) colorClass = "text-amber-300";
    if (line.includes("\x1B[36m") || line.includes("\x1B[1;36m")) colorClass = "text-cyan-400";
    if (line.includes("\x1B[34m") || line.includes("\x1B[1;34m")) colorClass = "text-sky-400";
    if (line.includes("\x1B[90m")) colorClass = "text-slate-500";
    return <div key={index} className={`font-mono text-xs leading-relaxed whitespace-pre-wrap break-all ${colorClass}`}>
        {clean}
      </div>;
  };
  return <div className={`flex flex-col bg-slate-950 border border-slate-800 shadow-2xl overflow-hidden transition-all ${isFloating ? isMaximized ? "fixed inset-4 z-50 rounded-xl" : "fixed bottom-4 right-4 w-[680px] h-[460px] z-50 rounded-xl" : "w-full h-full rounded-lg"}`}>
      {
    /* Terminal Title Bar */
  }
      <div className="flex items-center justify-between px-3 py-2 bg-slate-900 border-b border-slate-800 select-none">
        <div className="flex items-center gap-2">
          <TerminalIcon className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-semibold text-slate-200">Terminal Gateway</span>
          <span className="text-[11px] text-slate-500 font-mono">({sandboxId})</span>
          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {wsConnected ? "Connected" : "Active (REST)"}
          </span>
        </div>

        {
    /* Mode switcher tabs */
  }
        <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-md border border-slate-800">
          <button
    onClick={() => handleModeSwitch("cloud_cli")}
    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${mode === "cloud_cli" ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30" : "text-slate-400 hover:text-slate-200"}`}
  >
            {provider.toUpperCase()} CLI
          </button>
          <button
    onClick={() => handleModeSwitch("instance_shell")}
    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${mode === "instance_shell" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" : "text-slate-400 hover:text-slate-200"}`}
  >
            Linux Shell
          </button>
        </div>

        {
    /* Actions */
  }
        <div className="flex items-center gap-1">
          <button
    onClick={() => setOutput([])}
    title="Clear output"
    className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors"
  >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          {isFloating && <button
    onClick={() => setIsMaximized(!isMaximized)}
    title={isMaximized ? "Restore" : "Maximize"}
    className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors"
  >
              {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>}
          {onClose && <button
    onClick={onClose}
    title="Close Terminal"
    className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
  >
              <X className="w-3.5 h-3.5" />
            </button>}
        </div>
      </div>

      {
    /* Quick Snippets Bar */
  }
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/60 border-b border-slate-800/80 overflow-x-auto text-[11px]">
        <span className="text-slate-400 shrink-0 font-medium">Quick run:</span>
        {quickCommands.map((cmd, i) => <button
    key={i}
    onClick={() => runQuickCommand(cmd)}
    className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded font-mono text-[10px] shrink-0 border border-slate-700/60 transition-colors flex items-center gap-1"
  >
            {cmd}
            {copiedCmd === cmd && <Check className="w-2.5 h-2.5 text-emerald-400" />}
          </button>)}
      </div>

      {
    /* Terminal Screen */
  }
      <div
    onClick={() => inputRef.current?.focus()}
    className="flex-1 p-3 overflow-y-auto bg-slate-950 font-mono text-xs select-text cursor-text min-h-0"
  >
        {output.map((line, i) => renderFormattedLine(line, i))}
        <div ref={terminalEndRef} />
      </div>

      {
    /* Terminal Prompt Input */
  }
      <form onSubmit={handleCommandSubmit} className="flex items-center px-3 py-2 bg-slate-900 border-t border-slate-800">
        <span className="font-mono text-xs text-cyan-400 font-semibold shrink-0 mr-2 select-none">
          {mode === "cloud_cli" ? `neocloud-${provider}:~$` : `student@sandbox:~$`}
        </span>
        <input
    ref={inputRef}
    type="text"
    value={input}
    onChange={(e) => setInput(e.target.value)}
    onKeyDown={handleKeyDown}
    placeholder="Enter command (e.g. aws ec2 describe-instances, ls, help)..."
    className="flex-1 bg-transparent font-mono text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
    autoFocus
  />
        <button
    type="submit"
    className="ml-2 p-1 text-slate-400 hover:text-cyan-400 transition-colors"
    title="Run command"
  >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>;
};
export {
  TerminalPanel
};
