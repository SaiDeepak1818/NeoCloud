import { api } from "../services/api.js";

const TAB_SESSION_ID = `iam-tab-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
const STORAGE_ACTIVE_KEY = "neocloud_malpractice_incident";
const STORAGE_HISTORY_KEY = "neocloud_malpractice_history";

class MalpracticeDetectorService {
  constructor() {
    this.activeIamUser = null;
    this.examContext = null;
    this.accountId = "123456789012";
    this.sandboxId = "sbx-default";
    this.listeners = new Set();
    this.historyListeners = new Set();
    this.isMonitoring = false;
    this.currentIncident = null;
    this.violationHistory = [];

    // Telemetry Metrics
    this.lastMouseMoveTime = Date.now();
    this.lastKeyDownTime = Date.now();
    this.mouseMovementsCount = 0;
    this.keyStrokeCount = 0;
    this.clicksCount = 0;
    this.lastHumanActivityTime = Date.now();
    this.initTime = Date.now();

    // Baseline viewport metrics for minimize / split-screen / devtools detection
    this.baselineWidth = 0;
    this.baselineHeight = 0;
    this.baselineOuterDeltaW = 0;
    this.baselineOuterDeltaH = 0;
    this.wasFullscreen = false;

    // Media capture intercept handles
    this.origGetDisplayMedia = null;
    this.origGetUserMedia = null;

    // Multi-login & timers
    this.broadcastChannel = null;
    this.heartbeatTimer = null;
    this.watchdogTimer = null;
    this.cleanupListeners = [];

    // Telemetry Audit Queue
    this.telemetryBuffer = [];
    this.isFlushingTelemetry = false;
    this.telemetryFlushTimer = null;

    this.initBroadcastChannel();
    this.loadPersistedState();
  }

  isProctoringActive() {
    return Boolean(this.activeIamUser || this.examContext);
  }

  getActiveActorName() {
    if (this.activeIamUser?.username) return this.activeIamUser.username;
    if (this.examContext?.actorId) return this.examContext.actorId;
    return "exam-candidate";
  }

  initBroadcastChannel() {
    try {
      if (typeof window !== "undefined" && "BroadcastChannel" in window) {
        this.broadcastChannel = new BroadcastChannel("neocloud_iam_security_guard");
        this.broadcastChannel.onmessage = (event) => {
          const data = event.data;
          if (!data || !this.isProctoringActive()) return;
          if (data.type === "IAM_MALPRACTICE_LOCKOUT" && data.incident) {
            if (!this.currentIncident) {
              this.currentIncident = data.incident;
              this.persistIncident(data.incident);
              this.notifyListeners(data.incident);
            }
            return;
          }
          const activeUser = this.getActiveActorName();
          if (
            (data.type === "IAM_PRESENCE_PING" || data.type === "IAM_LOGIN_ANNOUNCE") &&
            data.username &&
            activeUser &&
            data.username.toLowerCase() === activeUser.toLowerCase() &&
            data.sessionId !== TAB_SESSION_ID &&
            !this.currentIncident
          ) {
            this.triggerMalpractice({
              violationType: "CONCURRENT_LOGIN_DETECTED",
              title: "Multiple Concurrent Tabs / Sessions Detected",
              reason: `Simultaneous session detected for '${activeUser}'. Another browser tab or window (Session ${data.sessionId.slice(0, 8)}...) is active concurrently during proctoring.`,
              telemetry: {
                eventType: "BROADCAST_CHANNEL_CONFLICT",
                tabSessionId: TAB_SESSION_ID,
                concurrentSessionId: data.sessionId
              }
            });
          }
        };
      }
    } catch (err) {
      console.warn("BroadcastChannel initialization fallback:", err);
    }
  }

  loadPersistedState() {
    if (typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem(STORAGE_ACTIVE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.locked) {
          this.currentIncident = parsed;
        }
      }
    } catch {
      // ignore
    }
    try {
      const hist = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (hist) {
        const parsed = JSON.parse(hist);
        if (Array.isArray(parsed)) {
          this.violationHistory = parsed;
        }
      }
    } catch {
      // ignore
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    if (this.currentIncident) {
      listener(this.currentIncident);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  subscribeHistory(listener) {
    this.historyListeners.add(listener);
    listener([...this.violationHistory]);
    return () => {
      this.historyListeners.delete(listener);
    };
  }

  getIncident() {
    return this.currentIncident;
  }

  getViolationHistory() {
    return [...this.violationHistory];
  }

  isLocked() {
    return Boolean(this.currentIncident);
  }

  queueTelemetryLog(action, target, details, status = "SUCCESS") {
    const actorId = this.getActiveActorName();
    const log = {
      id: `aud-tel-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toISOString(),
      actorId,
      action,
      target,
      status,
      details: {
        ...details,
        iamUsername: actorId,
        examMode: Boolean(this.examContext),
        examId: this.examContext?.examId || null,
        tabSessionId: TAB_SESSION_ID,
        accountId: this.accountId,
        sandboxId: this.sandboxId
      }
    };
    this.telemetryBuffer.push(log);
    if (this.telemetryBuffer.length >= 25) {
      this.flushTelemetry();
    }
  }

  async flushTelemetry() {
    if (this.telemetryBuffer.length === 0 || this.isFlushingTelemetry) return;
    this.isFlushingTelemetry = true;
    const batch = this.telemetryBuffer.splice(0, 50);
    try {
      await api.recordTelemetryAuditBatch(batch);
    } catch {
      if (this.telemetryBuffer.length < 150) {
        this.telemetryBuffer.unshift(...batch);
      }
    } finally {
      this.isFlushingTelemetry = false;
    }
  }

  /**
   * Update proctoring context.
   * Activates strict surveillance whenever an IAM user is active OR a Practical Exam is active!
   */
  updateContext(iamUser, accountId = "123456789012", sandboxId = "sbx-default", examContext = null) {
    this.activeIamUser = iamUser || null;
    this.accountId = accountId;
    this.sandboxId = sandboxId;
    this.examContext = examContext || null;

    if (this.isProctoringActive()) {
      const actor = this.getActiveActorName();
      if (
        this.currentIncident &&
        (this.currentIncident.iamUsername?.toLowerCase() === actor.toLowerCase() ||
          (this.examContext && this.currentIncident.examMode))
      ) {
        this.notifyListeners(this.currentIncident);
        return;
      }
      this.startSurveillance();
      this.announceSessionPresence("IAM_LOGIN_ANNOUNCE");
      this.checkServerLockoutStatus(actor);
    } else {
      this.stopSurveillance();
      if (this.currentIncident && !this.currentIncident.examMode) {
        this.currentIncident = null;
        try {
          localStorage.removeItem(STORAGE_ACTIVE_KEY);
        } catch {
          // ignore
        }
      }
    }
  }

  async checkServerLockoutStatus(username) {
    try {
      const res = await api.getMalpracticeStatus(username);
      if (res && res.isLocked && res.incident) {
        this.currentIncident = res.incident;
        this.persistIncident(res.incident);
        this.recordHistoryEntry(res.incident);
        this.notifyListeners(res.incident);
      }
    } catch (err) {
      console.warn("Unable to verify server lockout status:", err);
    }
  }

  announceSessionPresence(type) {
    if (!this.isProctoringActive()) return;
    const payload = {
      type,
      username: this.getActiveActorName(),
      sessionId: TAB_SESSION_ID,
      timestamp: Date.now()
    };
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(payload);
      } catch {
        // ignore
      }
    }
    try {
      localStorage.setItem("neocloud_active_iam_session", JSON.stringify(payload));
    } catch {
      // ignore
    }
  }

  installScreenRecordingInterceptors() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices) return;
    try {
      const md = navigator.mediaDevices;
      if (!this.origGetDisplayMedia && typeof md.getDisplayMedia === "function") {
        this.origGetDisplayMedia = md.getDisplayMedia.bind(md);
        md.getDisplayMedia = (...args) => {
          if (this.isProctoringActive()) {
            this.triggerMalpractice({
              violationType: "SCREEN_RECORDING_DETECTED",
              title: "Screen Recording / Display Capture Attempt Blocked",
              reason: "Browser screen recording or display capture API (getDisplayMedia) was invoked during a proctored session. Screen recording is strictly prohibited and the exam has been blocked.",
              telemetry: {
                eventType: "MEDIA_DEVICES_GET_DISPLAY_MEDIA",
                detectedShortcut: "navigator.mediaDevices.getDisplayMedia()"
              }
            });
            return Promise.reject(new DOMException("Screen recording blocked by exam proctoring.", "NotAllowedError"));
          }
          return this.origGetDisplayMedia(...args);
        };
      }
      if (!this.origGetUserMedia && typeof md.getUserMedia === "function") {
        this.origGetUserMedia = md.getUserMedia.bind(md);
        md.getUserMedia = (constraints, ...rest) => {
          const video = constraints && typeof constraints === "object" ? constraints.video : null;
          const mandatory = video && typeof video === "object" ? video.mandatory : null;
          const isDesktopCapture =
            mandatory &&
            (mandatory.chromeMediaSource === "desktop" ||
              mandatory.chromeMediaSource === "screen" ||
              mandatory.chromeMediaSource === "window");
          if (this.isProctoringActive() && isDesktopCapture) {
            this.triggerMalpractice({
              violationType: "SCREEN_RECORDING_DETECTED",
              title: "Desktop / Window Screen Recording Attempt Blocked",
              reason: "Desktop screen capture stream (chromeMediaSource) was requested during a proctored session. Screen recording is strictly prohibited.",
              telemetry: {
                eventType: "MEDIA_DEVICES_DESKTOP_CAPTURE",
                detectedShortcut: `chromeMediaSource:${mandatory.chromeMediaSource}`
              }
            });
            return Promise.reject(new DOMException("Screen recording blocked by exam proctoring.", "NotAllowedError"));
          }
          return this.origGetUserMedia(constraints, ...rest);
        };
      }
    } catch {
      // Some browsers lock mediaDevices properties
    }
  }

  restoreScreenRecordingInterceptors() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices) return;
    try {
      if (this.origGetDisplayMedia) {
        navigator.mediaDevices.getDisplayMedia = this.origGetDisplayMedia;
        this.origGetDisplayMedia = null;
      }
      if (this.origGetUserMedia) {
        navigator.mediaDevices.getUserMedia = this.origGetUserMedia;
        this.origGetUserMedia = null;
      }
    } catch {
      // ignore
    }
  }

  captureViewportBaseline() {
    if (typeof window === "undefined") return;
    this.baselineWidth = window.innerWidth || 1280;
    this.baselineHeight = window.innerHeight || 720;
    this.baselineOuterDeltaW = Math.max(0, (window.outerWidth || 0) - (window.innerWidth || 0));
    this.baselineOuterDeltaH = Math.max(0, (window.outerHeight || 0) - (window.innerHeight || 0));
    this.wasFullscreen = Boolean(document.fullscreenElement);
  }

  startSurveillance() {
    if (this.isMonitoring) return;
    this.isMonitoring = true;
    this.initTime = Date.now();
    this.lastHumanActivityTime = Date.now();
    this.mouseMovementsCount = 0;
    this.keyStrokeCount = 0;
    this.clicksCount = 0;
    this.captureViewportBaseline();
    this.installScreenRecordingInterceptors();

    const handleMouseMove = (e) => {
      if (e.isTrusted && (e.movementX !== 0 || e.movementY !== 0)) {
        this.mouseMovementsCount++;
        this.lastMouseMoveTime = Date.now();
        this.lastHumanActivityTime = Date.now();
      }
    };

    const handleMouseDown = (e) => {
      if (e.isTrusted) {
        this.clicksCount++;
        this.lastHumanActivityTime = Date.now();
      }
    };

    const handleKeyDown = (e) => {
      if (e.isTrusted) {
        this.keyStrokeCount++;
        this.lastKeyDownTime = Date.now();
        this.lastHumanActivityTime = Date.now();
      }
      this.checkScreenshotAndRecordingKeys(e, "KEYDOWN");
      this.checkClipboardHotkeys(e);
      this.checkDevToolsHotkeys(e);
      this.checkPrintAndNavigationHotkeys(e);
    };

    const handleKeyUp = (e) => {
      // PrintScreen often ONLY fires on keyup on Windows/Linux!
      this.checkScreenshotAndRecordingKeys(e, "KEYUP");
    };

    const handleCopy = (e) => {
      if (!this.isProctoringActive()) return;
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "COPY_PASTE_DETECTED",
        title: "Unauthorized Clipboard Copy Operation",
        reason: "Attempted to copy content from the proctored workspace. Copying text, policies, code, or exam questions is strictly prohibited.",
        telemetry: {
          eventType: "CLIPBOARD_COPY",
          detectedShortcut: "Ctrl+C / Copy Event",
          targetElement: e.target?.tagName || "DOCUMENT"
        }
      });
    };

    const handlePaste = (e) => {
      if (!this.isProctoringActive()) return;
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "COPY_PASTE_DETECTED",
        title: "Unauthorized Clipboard Paste Operation",
        reason: "Attempted to paste external content into the proctored workspace. Pasting answers, scripts, or screenshots is strictly prohibited.",
        telemetry: {
          eventType: "CLIPBOARD_PASTE",
          detectedShortcut: "Ctrl+V / Paste Event",
          targetElement: e.target?.tagName || "INPUT"
        }
      });
    };

    const handleCut = (e) => {
      if (!this.isProctoringActive()) return;
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "COPY_PASTE_DETECTED",
        title: "Unauthorized Clipboard Cut Operation",
        reason: "Attempted to cut content from the proctored workspace.",
        telemetry: {
          eventType: "CLIPBOARD_CUT",
          detectedShortcut: "Ctrl+X / Cut Event",
          targetElement: e.target?.tagName || "DOCUMENT"
        }
      });
    };

    const handleVisibilityChange = () => {
      const isHidden = document.hidden || document.visibilityState === "hidden";
      this.queueTelemetryLog(
        isHidden ? "USER_WINDOW_HIDDEN" : "USER_WINDOW_VISIBLE",
        "DOCUMENT_VISIBILITY",
        {
          eventType: "visibilitychange",
          visibilityState: document.visibilityState,
          hidden: isHidden,
          documentHasFocus: typeof document !== "undefined" ? document.hasFocus() : false
        },
        isHidden ? "CRITICAL_SECURITY_ALERT" : "SUCCESS"
      );
      if (!this.isProctoringActive()) return;
      if (isHidden) {
        const looksMinimized =
          (typeof window.outerWidth === "number" && window.outerWidth === 0) ||
          (typeof window.outerHeight === "number" && window.outerHeight === 0) ||
          window.innerHeight < 180;
        this.triggerMalpractice({
          violationType: looksMinimized ? "WINDOW_MINIMIZED" : "TAB_SWITCH_DETECTED",
          title: looksMinimized
            ? "Exam Window Minimized Detected"
            : "Tab Switch / Window Minimized Detected",
          reason: looksMinimized
            ? "Browser window was minimized during an active proctored exam/session. Minimizing the exam window is strictly prohibited."
            : "You switched browser tabs, minimized the browser window, or switched to another application during an active proctored session.",
          telemetry: {
            eventType: looksMinimized ? "WINDOW_MINIMIZE_HIDDEN" : "VISIBILITY_CHANGE_HIDDEN",
            visibilityState: document.visibilityState,
            viewport: `${window.innerWidth}x${window.innerHeight}`
          }
        });
      }
    };

    const handlePageHide = () => {
      if (!this.isProctoringActive()) return;
      this.triggerMalpractice({
        violationType: "WINDOW_MINIMIZED",
        title: "Window Hidden / Navigated Away",
        reason: "The proctored exam tab was hidden, minimized, or closed unexpectedly.",
        telemetry: {
          eventType: "PAGEHIDE",
          visibilityState: document.visibilityState
        }
      });
    };

    const handleWindowBlur = () => {
      this.queueTelemetryLog(
        "USER_WINDOW_BLUR",
        "WINDOW_CONSOLE",
        {
          eventType: "blur",
          documentHasFocus: false,
          visibilityState: document.visibilityState
        },
        "CRITICAL_SECURITY_ALERT"
      );
      if (!this.isProctoringActive()) return;
      setTimeout(() => {
        if (!this.isProctoringActive()) return;
        // Allow focus moving into an internal S3 preview iframe inside our own console
        const activeTag = document.activeElement?.tagName;
        if (activeTag === "IFRAME") return;

        if (!document.hasFocus() || document.hidden) {
          this.triggerMalpractice({
            violationType: document.hidden ? "TAB_SWITCH_DETECTED" : "CONSOLE_FOCUS_LOST",
            title: document.hidden
              ? "Tab Switch / Window Minimized Detected"
              : "Window Focus Lost (Switched App / Overlay / Snipping Tool)",
            reason:
              "Focus left the proctored exam window (Alt+Tab, clicking another window/monitor, minimizing, or invoking an external screenshot/recording overlay).",
            telemetry: {
              eventType: "WINDOW_BLUR",
              visibilityState: document.visibilityState,
              viewport: `${window.innerWidth}x${window.innerHeight}`
            }
          });
        }
      }, 150);
    };

    const handleWindowResize = () => {
      if (!this.isProctoringActive()) return;
      const w = window.innerWidth;
      const h = window.innerHeight;

      // 1. Window minimized or collapsed into split-screen
      const isCollapsed =
        w < 360 ||
        h < 220 ||
        (this.baselineWidth > 600 && w < this.baselineWidth * 0.62) ||
        (this.baselineHeight > 450 && h < this.baselineHeight * 0.62);

      if (isCollapsed) {
        this.triggerMalpractice({
          violationType: "WINDOW_MINIMIZED",
          title: "Window Minimized or Split-Screen Resized",
          reason: `Exam window viewport shrank abruptly from ${this.baselineWidth}x${this.baselineHeight} to ${w}x${h}. Minimizing or splitting the screen during an exam is prohibited.`,
          telemetry: {
            eventType: "WINDOW_RESIZE_MINIMIZE",
            baselineViewport: `${this.baselineWidth}x${this.baselineHeight}`,
            currentViewport: `${w}x${h}`
          }
        });
        return;
      }

      // 2. Docked DevTools opened (outer - inner delta jumps suddenly by >180px)
      const curDeltaW = Math.max(0, (window.outerWidth || 0) - w);
      const curDeltaH = Math.max(0, (window.outerHeight || 0) - h);
      if (
        curDeltaW - this.baselineOuterDeltaW > 180 ||
        curDeltaH - this.baselineOuterDeltaH > 180
      ) {
        this.triggerMalpractice({
          violationType: "DEVTOOLS_INSPECTION_ATTEMPT",
          title: "Browser Developer Tools Opened",
          reason: "A docked Developer Tools panel or inspector window was detected via sudden viewport chrome expansion.",
          telemetry: {
            eventType: "DEVTOOLS_VIEWPORT_DELTA",
            deltaW: curDeltaW - this.baselineOuterDeltaW,
            deltaH: curDeltaH - this.baselineOuterDeltaH
          }
        });
      }
    };

    const handleFullscreenChange = () => {
      if (!this.isProctoringActive()) return;
      const isNowFullscreen = Boolean(document.fullscreenElement);
      if (isNowFullscreen) {
        this.wasFullscreen = true;
        this.captureViewportBaseline();
      } else if (this.wasFullscreen) {
        this.wasFullscreen = false;
        this.triggerMalpractice({
          violationType: "FULLSCREEN_EXITED",
          title: "Proctored Fullscreen Mode Exited",
          reason: "Exited mandatory exam fullscreen mode (Esc or window minimize). Remaining in fullscreen is required for proctored exams.",
          telemetry: {
            eventType: "FULLSCREEN_EXIT"
          }
        });
      }
    };

    const handleBeforePrint = () => {
      if (!this.isProctoringActive()) return;
      this.triggerMalpractice({
        violationType: "PRINT_EXPORT_ATTEMPT",
        title: "Print / Save Exam as PDF Attempt Detected",
        reason: "Browser print dialog (beforeprint) was invoked during a proctored session.",
        telemetry: {
          eventType: "BEFORE_PRINT"
        }
      });
    };

    const handleEnterPiP = () => {
      if (!this.isProctoringActive()) return;
      this.triggerMalpractice({
        violationType: "SCREEN_RECORDING_DETECTED",
        title: "Picture-in-Picture / Screen Overlay Detected",
        reason: "Picture-in-Picture overlay was activated during a proctored session.",
        telemetry: {
          eventType: "ENTER_PICTURE_IN_PICTURE"
        }
      });
    };

    const handleContextMenu = (e) => {
      if (!this.isProctoringActive()) return;
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "RIGHT_CLICK_INSPECT_ATTEMPT",
        title: "Unauthorized Context Menu / Element Inspect Attempt",
        reason: "Right-clicking to inspect elements, view source, or copy exam material is prohibited under active proctoring.",
        telemetry: {
          eventType: "CONTEXT_MENU",
          targetElement: e.target?.tagName || "ELEMENT"
        }
      });
    };

    const handleDrop = (e) => {
      if (!this.isProctoringActive()) return;
      // Allow S3 local file drag-drop when not in exam mode
      if (this.examContext && e.dataTransfer?.getData("text/plain")) {
        e.preventDefault();
        this.triggerMalpractice({
          violationType: "COPY_PASTE_DETECTED",
          title: "External Drag-and-Drop Content Injection",
          reason: "Dragging external text into the exam workspace is prohibited.",
          telemetry: {
            eventType: "EXTERNAL_TEXT_DROP"
          }
        });
      }
    };

    const handleStorage = (e) => {
      if (!this.isProctoringActive() || this.currentIncident) return;
      if (e.key === "neocloud_active_iam_session" && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          const activeUser = this.getActiveActorName();
          if (
            parsed.username &&
            activeUser &&
            parsed.username.toLowerCase() === activeUser.toLowerCase() &&
            parsed.sessionId !== TAB_SESSION_ID
          ) {
            this.triggerMalpractice({
              violationType: "CONCURRENT_LOGIN_DETECTED",
              title: "Multiple Concurrent Tabs / Sessions Detected",
              reason: `Simultaneous session detected for '${activeUser}' in another tab (Session ${parsed.sessionId.slice(0, 8)}...).`,
              telemetry: {
                eventType: "STORAGE_EVENT_CONFLICT",
                tabSessionId: TAB_SESSION_ID,
                concurrentSessionId: parsed.sessionId
              }
            });
          }
        } catch {
          // ignore
        }
      }
    };

    const handleBeforeUnload = () => {
      this.flushTelemetry();
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mousedown", handleMouseDown, { passive: true });
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("keyup", handleKeyUp, true);
    window.addEventListener("copy", handleCopy, true);
    window.addEventListener("paste", handlePaste, true);
    window.addEventListener("cut", handleCut, true);
    document.addEventListener("visibilitychange", handleVisibilityChange, true);
    window.addEventListener("pagehide", handlePageHide, true);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("resize", handleWindowResize);
    document.addEventListener("fullscreenchange", handleFullscreenChange, true);
    window.addEventListener("beforeprint", handleBeforePrint, true);
    document.addEventListener("enterpictureinpicture", handleEnterPiP, true);
    window.addEventListener("contextmenu", handleContextMenu, true);
    window.addEventListener("drop", handleDrop, true);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("beforeunload", handleBeforeUnload);

    this.cleanupListeners = [
      () => window.removeEventListener("mousemove", handleMouseMove),
      () => window.removeEventListener("mousedown", handleMouseDown),
      () => window.removeEventListener("keydown", handleKeyDown, true),
      () => window.removeEventListener("keyup", handleKeyUp, true),
      () => window.removeEventListener("copy", handleCopy, true),
      () => window.removeEventListener("paste", handlePaste, true),
      () => window.removeEventListener("cut", handleCut, true),
      () => document.removeEventListener("visibilitychange", handleVisibilityChange, true),
      () => window.removeEventListener("pagehide", handlePageHide, true),
      () => window.removeEventListener("blur", handleWindowBlur),
      () => window.removeEventListener("resize", handleWindowResize),
      () => document.removeEventListener("fullscreenchange", handleFullscreenChange, true),
      () => window.removeEventListener("beforeprint", handleBeforePrint, true),
      () => document.removeEventListener("enterpictureinpicture", handleEnterPiP, true),
      () => window.removeEventListener("contextmenu", handleContextMenu, true),
      () => window.removeEventListener("drop", handleDrop, true),
      () => window.removeEventListener("storage", handleStorage),
      () => window.removeEventListener("beforeunload", handleBeforeUnload)
    ];

    // Periodic watchdog check (catches cases where OS minimize/overlay stole focus without firing blur)
    this.watchdogTimer = setInterval(() => {
      if (!this.isProctoringActive() || this.currentIncident) return;
      if (document.hidden || document.visibilityState === "hidden") {
        this.triggerMalpractice({
          violationType: "WINDOW_MINIMIZED",
          title: "Window Hidden / Minimized Detected by Watchdog",
          reason: "Proctoring watchdog detected that the exam window is hidden or minimized.",
          telemetry: {
            eventType: "WATCHDOG_VISIBILITY_HIDDEN",
            visibilityState: document.visibilityState
          }
        });
      }
    }, 1000);

    this.telemetryFlushTimer = setInterval(() => {
      this.flushTelemetry();
    }, 1500);

    this.heartbeatTimer = setInterval(() => {
      this.sendHeartbeat();
    }, 4000);
  }

  stopSurveillance() {
    this.isMonitoring = false;
    this.restoreScreenRecordingInterceptors();
    this.cleanupListeners.forEach((cleanup) => cleanup());
    this.cleanupListeners = [];
    if (this.watchdogTimer) {
      clearInterval(this.watchdogTimer);
      this.watchdogTimer = null;
    }
    if (this.telemetryFlushTimer) {
      clearInterval(this.telemetryFlushTimer);
      this.telemetryFlushTimer = null;
    }
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.flushTelemetry();
  }

  checkScreenshotAndRecordingKeys(e, phase = "KEYDOWN") {
    if (!this.isProctoringActive()) return;
    const key = (e.key || "").toLowerCase();
    const code = e.code || "";

    // PrintScreen (bare or with Alt/Meta/Ctrl/Shift)
    if (key === "printscreen" || code === "PrintScreen" || e.keyCode === 44) {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "SCREENSHOT_DETECTED",
        title: "Screenshot Capture Attempt Detected (PrintScreen)",
        reason: "Proctoring security detected a PrintScreen key capture attempt. Screenshots and screen captures are strictly prohibited.",
        telemetry: {
          eventType: `${phase}_PRINTSCREEN`,
          detectedShortcut: `${e.metaKey ? "Meta+" : ""}${e.altKey ? "Alt+" : ""}${e.ctrlKey ? "Ctrl+" : ""}${e.shiftKey ? "Shift+" : ""}PrintScreen`
        }
      });
      return;
    }

    // Windows Screen Recording (Win+Alt+R, Win+G Xbox Game Bar, Win+Shift+R)
    if (
      (e.metaKey && e.altKey && (key === "r" || code === "KeyR")) ||
      (e.metaKey && !e.shiftKey && !e.ctrlKey && !e.altKey && (key === "g" || code === "KeyG")) ||
      (e.metaKey && e.shiftKey && (key === "r" || code === "KeyR"))
    ) {
      e.preventDefault();
      const shortcut = e.altKey ? "Win+Alt+R" : e.shiftKey ? "Win+Shift+R" : "Win+G (Game Bar)";
      this.triggerMalpractice({
        violationType: "SCREEN_RECORDING_DETECTED",
        title: `OS Screen Recording Shortcut Detected (${shortcut})`,
        reason: `Proctoring security detected a screen recording hotkey (${shortcut}). Screen recording is strictly prohibited during exams.`,
        telemetry: {
          eventType: `${phase}_SCREEN_RECORDING_SHORTCUT`,
          detectedShortcut: shortcut
        }
      });
      return;
    }

    // Windows Snipping Tool (Win+Shift+S)
    if (e.metaKey && e.shiftKey && (key === "s" || code === "KeyS")) {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "SCREENSHOT_DETECTED",
        title: "Snipping Tool / Screen Area Capture Detected (Win+Shift+S)",
        reason: "Proctoring security detected the Windows Snipping Tool shortcut (Win+Shift+S). Capturing exam screens is strictly prohibited.",
        telemetry: {
          eventType: `${phase}_SNIPPING_TOOL_SHORTCUT`,
          detectedShortcut: "Meta+Shift+S"
        }
      });
      return;
    }

    // macOS Screen Recording (Cmd+Shift+5) & Screenshots (Cmd+Shift+3 / 4 / 6)
    if (e.metaKey && e.shiftKey && ["3", "4", "5", "6"].includes(e.key)) {
      e.preventDefault();
      const isRecording = e.key === "5";
      this.triggerMalpractice({
        violationType: isRecording ? "SCREEN_RECORDING_DETECTED" : "SCREENSHOT_DETECTED",
        title: isRecording
          ? "macOS Screen Recording Toolbar Detected (Cmd+Shift+5)"
          : `macOS Screenshot Shortcut Detected (Cmd+Shift+${e.key})`,
        reason: isRecording
          ? "Proctoring security detected macOS screen recording shortcut (Cmd+Shift+5)."
          : `Proctoring security detected macOS screen capture shortcut (Cmd+Shift+${e.key}).`,
        telemetry: {
          eventType: isRecording ? "MAC_SCREEN_RECORDING_SHORTCUT" : "MAC_SCREENSHOT_SHORTCUT",
          detectedShortcut: `Cmd+Shift+${e.key}`
        }
      });
    }
  }

  checkClipboardHotkeys(e) {
    if (!this.isProctoringActive()) return;
    const isCtrlOrMeta = e.ctrlKey || e.metaKey;
    const key = (e.key || "").toLowerCase();
    if (isCtrlOrMeta && key === "c" && !e.shiftKey) {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "COPY_PASTE_DETECTED",
        title: "Unauthorized Copy Shortcut Detected (Ctrl+C / Cmd+C)",
        reason: "Attempted to copy proctored exam or console contents using Ctrl+C / Cmd+C.",
        telemetry: { eventType: "SHORTCUT_COPY", detectedShortcut: "Ctrl+C / Cmd+C" }
      });
      return;
    }
    if (isCtrlOrMeta && key === "v") {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "COPY_PASTE_DETECTED",
        title: "Unauthorized Paste Shortcut Detected (Ctrl+V / Cmd+V)",
        reason: "Attempted to paste external content using Ctrl+V / Cmd+V.",
        telemetry: { eventType: "SHORTCUT_PASTE", detectedShortcut: "Ctrl+V / Cmd+V" }
      });
      return;
    }
    if (isCtrlOrMeta && key === "x") {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "COPY_PASTE_DETECTED",
        title: "Unauthorized Cut Shortcut Detected (Ctrl+X / Cmd+X)",
        reason: "Attempted to cut content from the workspace.",
        telemetry: { eventType: "SHORTCUT_CUT", detectedShortcut: "Ctrl+X / Cmd+X" }
      });
      return;
    }
    if (e.shiftKey && e.key === "Insert") {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "COPY_PASTE_DETECTED",
        title: "Unauthorized Paste Shortcut Detected (Shift+Insert)",
        reason: "Attempted to paste content using Shift+Insert.",
        telemetry: { eventType: "SHORTCUT_PASTE_INSERT", detectedShortcut: "Shift+Insert" }
      });
      return;
    }
    if (e.ctrlKey && e.key === "Insert") {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "COPY_PASTE_DETECTED",
        title: "Unauthorized Copy Shortcut Detected (Ctrl+Insert)",
        reason: "Attempted to copy content using Ctrl+Insert.",
        telemetry: { eventType: "SHORTCUT_COPY_INSERT", detectedShortcut: "Ctrl+Insert" }
      });
    }
  }

  checkDevToolsHotkeys(e) {
    if (!this.isProctoringActive()) return;
    const key = (e.key || "").toLowerCase();
    const code = e.code || "";
    if (e.key === "F12" || e.keyCode === 123) {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "DEVTOOLS_INSPECTION_ATTEMPT",
        title: "Developer Tools Shortcut (F12) Detected",
        reason: "Attempted to open Developer Tools via F12 during a proctored session.",
        telemetry: { eventType: "DEVTOOLS_F12", detectedShortcut: "F12" }
      });
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (key === "i" || code === "KeyI" || key === "c" || code === "KeyC")) {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "DEVTOOLS_INSPECTION_ATTEMPT",
        title: `Inspect Element Shortcut Detected (Ctrl+Shift+${key.toUpperCase()})`,
        reason: "Attempted to inspect DOM elements or open developer tools.",
        telemetry: { eventType: "DEVTOOLS_INSPECT", detectedShortcut: `Ctrl+Shift+${key.toUpperCase()}` }
      });
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (key === "j" || code === "KeyJ")) {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "DEVTOOLS_INSPECTION_ATTEMPT",
        title: "Developer Console Shortcut Detected (Ctrl+Shift+J)",
        reason: "Attempted to open browser JavaScript console.",
        telemetry: { eventType: "DEVTOOLS_CONSOLE", detectedShortcut: "Ctrl+Shift+J" }
      });
      return;
    }
    if ((e.ctrlKey || e.metaKey) && key === "u") {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "DEVTOOLS_INSPECTION_ATTEMPT",
        title: "View Source Shortcut Detected (Ctrl+U)",
        reason: "Attempted to view application source code.",
        telemetry: { eventType: "VIEW_SOURCE", detectedShortcut: "Ctrl+U" }
      });
    }
  }

  checkPrintAndNavigationHotkeys(e) {
    if (!this.isProctoringActive()) return;
    const isCtrlOrMeta = e.ctrlKey || e.metaKey;
    const key = (e.key || "").toLowerCase();

    if (isCtrlOrMeta && key === "p") {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "PRINT_EXPORT_ATTEMPT",
        title: "Print / Save as PDF Shortcut Detected (Ctrl+P / Cmd+P)",
        reason: "Attempted to print or export the proctored exam page to PDF.",
        telemetry: { eventType: "SHORTCUT_PRINT", detectedShortcut: "Ctrl+P / Cmd+P" }
      });
      return;
    }

    if (isCtrlOrMeta && (key === "t" || key === "n" || key === "w")) {
      e.preventDefault();
      this.triggerMalpractice({
        violationType: "TAB_SWITCH_DETECTED",
        title: `New Tab / Window Shortcut Blocked (Ctrl+${key.toUpperCase()})`,
        reason: `Attempted to open or close a browser tab/window (Ctrl+${key.toUpperCase()}) during a proctored exam.`,
        telemetry: { eventType: "SHORTCUT_TAB_WINDOW", detectedShortcut: `Ctrl+${key.toUpperCase()}` }
      });
    }
  }

  verifyHumanInteraction(actionDescription, event) {
    if (!this.isProctoringActive() || this.currentIncident) return true;
    if (event && event.isTrusted === false) {
      this.triggerMalpractice({
        violationType: "SYNTHETIC_SCRIPT_AUTOMATION",
        title: "Automated Bot / Synthetic Event Dispatch Detected",
        reason: `Action '${actionDescription}' was triggered by an untrusted synthetic script dispatch (event.isTrusted === false).`,
        telemetry: {
          eventType: "SYNTHETIC_EVENT_DISPATCH",
          targetElement: actionDescription
        }
      });
      return false;
    }
    const now = Date.now();
    const timeSinceMovement = now - Math.max(this.lastMouseMoveTime, this.lastKeyDownTime);
    const elapsedSinceInit = now - this.initTime;
    if (elapsedSinceInit > 2000 && this.mouseMovementsCount === 0 && this.keyStrokeCount === 0) {
      this.triggerMalpractice({
        violationType: "NO_MOUSE_KEYBOARD_MOVEMENT",
        title: "Action Without Keyboard or Mouse Movement",
        reason: `Action '${actionDescription}' was submitted with zero recorded human mouse or keyboard movement.`,
        telemetry: {
          eventType: "ZERO_MOVEMENT_SUBMISSION",
          targetElement: actionDescription,
          keysInLastInterval: 0,
          mouseMovesInLastInterval: 0,
          timeSinceLastPhysicalActivityMs: timeSinceMovement
        }
      });
      return false;
    }
    return true;
  }

  async sendHeartbeat() {
    if (!this.isProctoringActive() || this.currentIncident) return;
    const actor = this.getActiveActorName();
    this.announceSessionPresence("IAM_PRESENCE_PING");
    try {
      const res = await api.sendMalpracticeHeartbeat({
        username: actor,
        sessionId: TAB_SESSION_ID,
        accountId: this.accountId,
        sandboxId: this.sandboxId,
        telemetry: {
          mouseMoves: this.mouseMovementsCount,
          keys: this.keyStrokeCount,
          clicks: this.clicksCount,
          timeSinceLastPhysicalActivityMs: Date.now() - this.lastHumanActivityTime,
          userAgent: navigator.userAgent
        }
      });
      if (res && res.malpractice && res.incident) {
        this.triggerMalpractice(res.incident, false);
      }
    } catch {
      // ignore transient heartbeat failure
    }
  }

  /**
   * Trigger malpractice: permanently record incident with exact timestamp and block exam/console!
   */
  triggerMalpractice(details, reportToServer = true) {
    const now = new Date();
    const username = this.getActiveActorName();
    const incident = {
      incidentId:
        details.incidentId ||
        `INC-MALP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      timestamp: details.timestamp || now.toISOString(),
      timestampLocal: now.toLocaleString(),
      timestampEpoch: now.getTime(),
      violationType: details.violationType,
      title: details.title,
      reason: details.reason,
      examMode: Boolean(this.examContext || details.examMode),
      examId: this.examContext?.examId || details.examId || null,
      examTitle: this.examContext?.examTitle || details.examTitle || null,
      iamUsername: username,
      accountId: this.accountId,
      arn: this.activeIamUser?.arn || `arn:aws:iam::${this.accountId}:user/${username}`,
      sandboxId: this.sandboxId,
      telemetry: {
        keysInLastInterval: this.keyStrokeCount,
        mouseMovesInLastInterval: this.mouseMovementsCount,
        timeSinceLastPhysicalActivityMs: Date.now() - this.lastHumanActivityTime,
        tabSessionId: TAB_SESSION_ID,
        userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "unknown",
        ...details.telemetry
      },
      locked: true
    };

    // Always append to persistent timestamped history (even if already locked and user tries another shortcut)
    this.recordHistoryEntry(incident);

    const isFirstLock = !this.currentIncident;
    if (isFirstLock) {
      this.currentIncident = incident;
      this.persistIncident(incident);
      this.notifyListeners(incident);
      if (this.broadcastChannel) {
        try {
          this.broadcastChannel.postMessage({
            type: "IAM_MALPRACTICE_LOCKOUT",
            incident
          });
        } catch {
          // ignore
        }
      }
    } else {
      // Keep original primary lockout incident active while recording follow-up attempt
      this.currentIncident = {
        ...this.currentIncident,
        additionalViolationsCount: (this.currentIncident.additionalViolationsCount || 0) + 1
      };
      this.persistIncident(this.currentIncident);
      this.notifyListeners(this.currentIncident);
    }

    this.flushTelemetry();
    if (reportToServer) {
      api.reportMalpractice(incident).catch((err) => {
        console.warn("Failed to sync malpractice with backend audit log:", err);
      });
    }
  }

  recordHistoryEntry(incident) {
    const exists = this.violationHistory.some((h) => h.incidentId === incident.incidentId);
    if (!exists) {
      this.violationHistory = [incident, ...this.violationHistory].slice(0, 100);
      try {
        localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(this.violationHistory));
      } catch {
        // ignore
      }
      this.historyListeners.forEach((fn) => {
        try {
          fn([...this.violationHistory]);
        } catch {
          // ignore
        }
      });
    }
  }

  persistIncident(incident) {
    try {
      localStorage.setItem(STORAGE_ACTIVE_KEY, JSON.stringify(incident));
    } catch {
      // ignore
    }
  }

  notifyListeners(incident) {
    this.listeners.forEach((listener) => {
      try {
        listener(incident);
      } catch (err) {
        console.error("Error notifying malpractice listener:", err);
      }
    });
  }

  /**
   * Root Administrator Override: clear the active lockout (history record stays preserved!)
   */
  clearLockout() {
    this.currentIncident = null;
    try {
      localStorage.removeItem(STORAGE_ACTIVE_KEY);
    } catch {
      // ignore
    }
    this.lastHumanActivityTime = Date.now();
    this.mouseMovementsCount = 0;
    this.keyStrokeCount = 0;
    this.captureViewportBaseline();
  }
}

const malpracticeDetector = new MalpracticeDetectorService();
export { TAB_SESSION_ID, malpracticeDetector };
