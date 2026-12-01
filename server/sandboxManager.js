import { flociRuntime } from "./floci/runtimeState.js";
import { getProviderAdapter } from "./adapters/index.js";
class SandboxManager {
  constructor() {
    this.sandboxes = /* @__PURE__ */ new Map();
    this.cleanupInterval = null;
    this.cleanupInterval = setInterval(() => {
      this.checkExpirations();
    }, 15e3);
  }
  async createSandbox(options) {
    const sandboxId = `sbx-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`;
    const duration = options.durationMinutes || (options.mode === "exam" ? 60 : 120);
    const now = /* @__PURE__ */ new Date();
    const expiresAt = new Date(now.getTime() + duration * 60 * 1e3);
    const sandbox = {
      sandboxId,
      studentId: options.studentId,
      provider: options.provider,
      workerId: `worker-${Math.floor(Math.random() * 4) + 1}`,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      status: "CREATING",
      mode: options.mode || "free_console",
      labId: options.labId,
      examId: options.examId,
      resourceCounts: {
        compute: 0,
        network: 1,
        // default VPC
        storage: 0,
        identity: 0
      }
    };
    this.sandboxes.set(sandboxId, sandbox);
    flociRuntime.getOrCreateSandboxState(sandboxId, options.provider);
    sandbox.status = "READY";
    setTimeout(() => {
      if (sandbox.status === "READY") {
        sandbox.status = "RUNNING";
      }
    }, 300);
    return sandbox;
  }
  getSandbox(sandboxId) {
    return this.sandboxes.get(sandboxId);
  }
  getSandboxStatus(sandboxId) {
    const sb = this.sandboxes.get(sandboxId);
    return sb ? sb.status : "NOT_FOUND";
  }
  listSandboxes(studentId) {
    const all = Array.from(this.sandboxes.values());
    if (studentId) {
      return all.filter((s) => s.studentId === studentId && s.status !== "DESTROYED");
    }
    return all.filter((s) => s.status !== "DESTROYED");
  }
  async pauseSandbox(sandboxId) {
    const sb = this.sandboxes.get(sandboxId);
    if (!sb || sb.status === "DESTROYED") return null;
    sb.status = "PAUSED";
    return sb;
  }
  async resumeSandbox(sandboxId) {
    const sb = this.sandboxes.get(sandboxId);
    if (!sb || sb.status === "DESTROYED") return null;
    sb.status = "RUNNING";
    return sb;
  }
  async expireSandbox(sandboxId) {
    const sb = this.sandboxes.get(sandboxId);
    if (!sb) return false;
    sb.status = "EXPIRED";
    return true;
  }
  async destroySandbox(sandboxId) {
    const sb = this.sandboxes.get(sandboxId);
    if (!sb) return false;
    sb.status = "DESTROYING";
    flociRuntime.purgeSandboxState(sandboxId);
    sb.status = "DESTROYED";
    return true;
  }
  assignStudent(sandboxId, studentId) {
    const sb = this.sandboxes.get(sandboxId);
    if (!sb) return false;
    sb.studentId = studentId;
    return true;
  }
  async getSandboxResources(sandboxId) {
    const sb = this.sandboxes.get(sandboxId);
    if (!sb) return null;
    const adapter = getProviderAdapter(sb.provider);
    const [instances, networks, buckets, users] = await Promise.all([
      adapter.compute.listInstances(sandboxId),
      adapter.network.listNetworks(sandboxId),
      adapter.storage.listBuckets(sandboxId),
      adapter.identity.listUsers(sandboxId)
    ]);
    sb.resourceCounts = {
      compute: instances.filter((i) => i.status !== "terminated").length,
      network: networks.length,
      storage: buckets.length,
      identity: users.length
    };
    return {
      sandbox: sb,
      instances,
      networks,
      buckets,
      users
    };
  }
  checkExpirations() {
    const now = Date.now();
    for (const [id, sb] of this.sandboxes.entries()) {
      if (sb.status === "RUNNING" || sb.status === "PAUSED") {
        const expiresTime = new Date(sb.expiresAt).getTime();
        if (now >= expiresTime) {
          sb.status = "EXPIRED";
          setTimeout(() => {
            this.destroySandbox(id);
          }, 5e3);
        }
      }
    }
  }
}
const sandboxManager = new SandboxManager();
export {
  sandboxManager
};
