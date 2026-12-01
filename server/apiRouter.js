import { Router } from "express";
import { sandboxManager } from "./sandboxManager.js";
import { getProviderAdapter, adapters } from "./adapters/index.js";
import { evaluationEngine } from "./evaluationEngine.js";
import { terminalGateway } from "./terminalGateway.js";
import { flociRuntime } from "./floci/runtimeState.js";
import { flociCli } from "./floci/flociCli.js";
import { db, sampleLabs, sampleExams } from "./db.js";
import { checkActionPermission } from "../src/utils/policyGuard.js";
import crypto from "node:crypto";
const apiRouter = Router();
const activeIamSessions = /* @__PURE__ */ new Map();
const platformSessions = /* @__PURE__ */ new Map();
const SESSION_COOKIE = "neocloud_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function getSessionToken(req) {
  const cookie = req.headers.cookie?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return cookie ? cookie.slice(SESSION_COOKIE.length + 1) : null;
}

function getSessionUser(req) {
  const token = getSessionToken(req);
  const session = token ? platformSessions.get(token) : null;
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    platformSessions.delete(token);
    return null;
  }
  const user = db.getUserById(session.userId);
  if (!user || user.role === "DISABLED") {
    platformSessions.delete(token);
    return null;
  }
  return { ...user, loginType: user.role === "SUPER_ADMIN" ? "ROOT" : "PLATFORM" };
}

function isAuthenticatedRequest(req) {
  return Boolean(getSessionUser(req));
}

function requirePlatformSession(req, res, next) {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Please sign in to continue." });
  req.authUser = user;
  next();
}

function requireSuperAdmin(req, res, next) {
  if (req.authUser?.role !== "SUPER_ADMIN") {
    return res.status(403).json({ error: "Super administrator access is required." });
  }
  next();
}

function authorizeAction(req, res, action) {
  const callerUser = req.headers["x-iam-user"] || req.query.iamUser || req.body?.iamUser;
  const callerRole = req.headers["x-role"] || req.query.role || req.body?.role;
  if (!callerUser && !callerRole) {
    return true;
  }
  if (callerUser) {
    const lockedIncident = db.getMalpracticeIncidentForUser(callerUser);
    if (lockedIncident) {
      res.status(403).json({
        error: `MALPRACTICE_DETECTED: Console access is permanently blocked for IAM user '${callerUser}'. Incident ${lockedIncident.incidentId}: ${lockedIncident.title}`,
        malpractice: true,
        incident: lockedIncident
      });
      return false;
    }
  }
  const allPolicies = db.listPolicies("all");
  const allRoles = db.listRoles("all");
  const iamUserObj = callerUser ? db.getIamUserByUsername(callerUser) || db.getIamUserById(callerUser) : null;
  const assumedRoleObj = callerRole ? db.getRoleByName(callerRole) || db.getRoleById(callerRole) : null;
  const check = checkActionPermission(
    action,
    null,
    iamUserObj,
    "123456789012",
    assumedRoleObj,
    allPolicies,
    allRoles
  );
  if (!check.allowed) {
    res.status(403).json({
      error: check.reason || `AccessDeniedException: User ${check.userArn} is not authorized to perform: ${action}`,
      deniedBy: check.deniedBy,
      action
    });
    return false;
  }
  return true;
}
apiRouter.post("/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }
  const user = db.verifyPassword(email, password);
  if (!user) return res.status(401).json({ error: "Invalid email or password." });
  const token = crypto.randomBytes(32).toString("hex");
  platformSessions.set(token, { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS });
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${SESSION_TTL_MS / 1000}${secure}`
  );
  const sessionUser = { ...user, loginType: user.role === "SUPER_ADMIN" ? "ROOT" : "PLATFORM" };
  db.insertAuditLog({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    actorId: user.id,
    action: "USER_LOGIN",
    target: user.email,
    status: "SUCCESS"
  });
  res.json({ user: sessionUser });
});
apiRouter.post("/auth/logout", (req, res) => {
  const token = getSessionToken(req);
  if (token) platformSessions.delete(token);
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0`);
  res.json({ success: true });
});
apiRouter.get("/auth/me", (req, res) => {
  res.json({ user: getSessionUser(req) });
});
apiRouter.get("/auth/users", requirePlatformSession, requireSuperAdmin, (_req, res) => {
  res.json({ users: db.listUsers() });
});
apiRouter.post("/auth/accounts", requirePlatformSession, requireSuperAdmin, (req, res) => {
  const { email, name, password, role, institutionId } = req.body;
  const allowedRoles = new Set(["TRAINER", "STUDENT", "MANAGER", "SUPER_ADMIN"]);
  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof name !== "string" ||
    !name.trim() ||
    typeof password !== "string" ||
    password.length < 10 ||
    !allowedRoles.has(role)
  ) {
    return res.status(400).json({
      error: "Provide a valid email, name, role, and a password of at least 10 characters."
    });
  }
  try {
    const user = db.createUser({ email, name, password, role, institutionId });
    db.insertAuditLog({
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorId: req.authUser.id,
      action: "USER_CREATED",
      target: user.email,
      status: "SUCCESS",
      details: { role: user.role }
    });
    res.status(201).json({ user });
  } catch (err) {
    if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    console.error("Failed to create platform account:", err);
    res.status(500).json({ error: "Could not create the account." });
  }
});
apiRouter.use(requirePlatformSession);
apiRouter.post("/auth/iam-login", (req, res) => {
  const { accountId, username, password, accessKeyId, secretAccessKey, provider, sandboxId } = req.body;
  if (!accountId) {
    return res.status(400).json({ error: "Account ID is required for IAM user login" });
  }
  if (!username && !accessKeyId) {
    return res.status(400).json({ error: "IAM Username and Password are required" });
  }
  const cleanAccountId = accountId.toString().trim();
  const cleanUsername = username ? username.toString().trim() : "";
  const clientSessionId = req.body?.clientSessionId || req.headers["x-session-id"] || `sess-${Date.now()}`;
  const existingLockout = db.getMalpracticeIncidentForUser(cleanUsername);
  if (existingLockout) {
    return res.status(403).json({
      error: `MALPRACTICE_DETECTED: Account '${cleanUsername}' is locked due to an unaddressed security violation (${existingLockout.title}). Console access is blocked and overwritten.`,
      malpractice: true,
      incident: existingLockout
    });
  }
  const iamUser = db.verifyIamLogin({
    username: cleanUsername,
    password: password ? password.toString().trim() : void 0,
    accessKeyId,
    secretAccessKey,
    provider: provider || "aws",
    sandboxId: sandboxId || "sbx-default"
  });
  if (!iamUser) {
    return res.status(401).json({
      error: `Access Denied: Invalid IAM credentials for '${cleanUsername}' under Account ID ${cleanAccountId}.`
    });
  }
  const activeSess = activeIamSessions.get(cleanUsername.toLowerCase());
  const now = Date.now();
  if (activeSess && activeSess.sessionId !== clientSessionId && now - activeSess.lastSeen < 45e3) {
    const concurrentIncident = {
      incidentId: `INC-MALP-CONCUR-${Date.now().toString(36).toUpperCase()}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      violationType: "CONCURRENT_LOGIN_DETECTED",
      title: "Multiple Concurrent Logins Detected for IAM User",
      reason: `Malpractice detected: Simultaneous multiple login detected for IAM user account '${cleanUsername}'. Existing active session (${activeSess.sessionId.slice(0, 8)}...) detected while new session (${String(clientSessionId).slice(0, 8)}...) attempted authentication.`,
      iamUsername: cleanUsername,
      accountId: cleanAccountId,
      arn: iamUser.arn || `arn:aws:iam::${cleanAccountId}:user/${cleanUsername}`,
      sandboxId: sandboxId || "sbx-default",
      telemetry: {
        eventType: "MULTIPLE_LOGIN_CONFLICT",
        tabSessionId: String(clientSessionId),
        concurrentSessionId: activeSess.sessionId,
        userAgent: req.headers["user-agent"]
      },
      locked: true
    };
    db.recordMalpracticeIncident(concurrentIncident);
    return res.status(403).json({
      error: `MALPRACTICE_DETECTED: Multiple logins detected for IAM user account '${cleanUsername}'. The console is blocked and overwritten.`,
      malpractice: true,
      incident: concurrentIncident
    });
  }
  activeIamSessions.set(cleanUsername.toLowerCase(), {
    sessionId: String(clientSessionId),
    username: cleanUsername,
    lastSeen: now,
    ip: req.ip || "127.0.0.1"
  });
  const synthUser = {
    id: `iam-${iamUser.id}`,
    email: `${iamUser.username}@${cleanAccountId}.iam`,
    name: `${iamUser.username} (IAM)`,
    role: "STUDENT",
    loginType: "IAM",
    createdAt: iamUser.createdAt
  };
  db.insertAuditLog({
    id: `log-${Date.now()}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    actorId: iamUser.id,
    action: "IAM_CONSOLE_LOGIN",
    target: iamUser.username,
    status: "SUCCESS",
    details: { accountId: cleanAccountId, provider: iamUser.provider, arn: iamUser.arn, policies: iamUser.attachedPolicies }
  });
  res.json({
    token: `jwt-iam-${iamUser.id}`,
    iamUser,
    user: synthUser,
    accountId: cleanAccountId,
    activeRole: "IAM_USER",
    message: `Authenticated as IAM User: ${iamUser.username}`
  });
});
apiRouter.get("/sandboxes", (req, res) => {
  const studentId = req.query.studentId;
  const sandboxes = sandboxManager.listSandboxes(studentId);
  res.json({ sandboxes });
});
apiRouter.post("/sandboxes", async (req, res) => {
  const { studentId, provider, mode, labId, examId, durationMinutes } = req.body;
  try {
    const sandbox = await sandboxManager.createSandbox({
      studentId: studentId || "user-std-1",
      provider: provider || "aws",
      mode: mode || "free_console",
      labId,
      examId,
      durationMinutes
    });
    db.insertAuditLog({
      id: `log-${Date.now()}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      actorId: studentId || "user-std-1",
      action: "SANDBOX_CREATED",
      target: sandbox.sandboxId,
      status: "SUCCESS",
      details: { provider, mode }
    });
    const resources = await sandboxManager.getSandboxResources(sandbox.sandboxId);
    if (resources) {
      const dbUsers = db.listIamUsers(sandbox.sandboxId, sandbox.provider);
      if (dbUsers.length > 0) {
        resources.users = dbUsers;
      }
    }
    res.status(201).json({ sandbox, resources });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.get("/sandboxes/:id", (req, res) => {
  const sandbox = sandboxManager.getSandbox(req.params.id);
  if (!sandbox) {
    return res.status(404).json({ error: "Sandbox not found" });
  }
  res.json({ sandbox });
});
apiRouter.get("/sandboxes/:id/resources", async (req, res) => {
  const data = await sandboxManager.getSandboxResources(req.params.id);
  if (!data) {
    return res.status(404).json({ error: "Sandbox not found" });
  }
  const dbUsers = db.listIamUsers(req.params.id, data.sandbox.provider);
  if (dbUsers.length > 0) {
    data.users = dbUsers;
  }
  res.json(data);
});
apiRouter.post("/sandboxes/:id/pause", async (req, res) => {
  const sandbox = await sandboxManager.pauseSandbox(req.params.id);
  if (!sandbox) return res.status(404).json({ error: "Sandbox not found" });
  res.json({ sandbox });
});
apiRouter.post("/sandboxes/:id/resume", async (req, res) => {
  const sandbox = await sandboxManager.resumeSandbox(req.params.id);
  if (!sandbox) return res.status(404).json({ error: "Sandbox not found" });
  res.json({ sandbox });
});
apiRouter.delete("/sandboxes/:id", async (req, res) => {
  const success = await sandboxManager.destroySandbox(req.params.id);
  if (!success) return res.status(404).json({ error: "Sandbox not found" });
  db.insertAuditLog({
    id: `log-${Date.now()}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    actorId: "student",
    action: "SANDBOX_DESTROYED",
    target: req.params.id,
    status: "SUCCESS"
  });
  res.json({ message: "Sandbox destroyed successfully" });
});
apiRouter.post("/floci/exec", (req, res) => {
  const { command, sandboxId, provider, studentId } = req.body;
  if (!command) {
    return res.status(400).json({ error: "command is required" });
  }
  const result = flociCli.execute(command, {
    sandboxId: sandboxId || "sbx-default",
    provider: provider || "aws",
    studentId: studentId || "user-std-1"
  });
  res.json(result);
});
apiRouter.get("/floci/status", async (_req, res) => {
  const providers = ["aws", "azure", "gcp", "oci"];
  const emulators = await Promise.all(providers.map(async (p) => {
    const adapter = adapters[p];
    const health = await adapter.checkHealth();
    return {
      provider: p,
      name: `Floci ${p.toUpperCase()} Emulator`,
      endpoint: adapter.emulatorEndpoint,
      status: health.status,
      latencyMs: health.latencyMs,
      activeSandboxes: sandboxManager.listSandboxes().filter((s) => s.provider === p).length,
      version: "v2026.4-prod"
    };
  }));
  const dbStatus = db.getDbStatus();
  res.json({ emulators, dbStatus });
});
apiRouter.get("/db/status", (_req, res) => {
  res.json(db.getDbStatus());
});
apiRouter.get("/cloud/:provider/instances", async (req, res) => {
  const sandboxId = req.query.sandboxId;
  if (!sandboxId) return res.status(400).json({ error: "sandboxId is required" });
  const adapter = getProviderAdapter(req.params.provider);
  const instances = await adapter.compute.listInstances(sandboxId);
  res.json({ instances });
});
apiRouter.post("/cloud/:provider/instances", async (req, res) => {
  if (!authorizeAction(req, res, "ec2:RunInstances")) return;
  const { sandboxId, name, instanceType, vpcId, subnetId, tags } = req.body;
  if (!sandboxId) return res.status(400).json({ error: "sandboxId is required" });
  const adapter = getProviderAdapter(req.params.provider);
  const instance = await adapter.compute.createInstance(sandboxId, {
    name,
    instanceType,
    vpcId,
    subnetId,
    tags
  });
  res.status(201).json({ instance });
});
apiRouter.post("/cloud/:provider/instances/:id/start", async (req, res) => {
  if (!authorizeAction(req, res, "ec2:StartInstances")) return;
  const { sandboxId } = req.body;
  const adapter = getProviderAdapter(req.params.provider);
  const instance = await adapter.compute.startInstance(sandboxId, req.params.id);
  res.json({ instance });
});
apiRouter.post("/cloud/:provider/instances/:id/stop", async (req, res) => {
  if (!authorizeAction(req, res, "ec2:StopInstances")) return;
  const { sandboxId } = req.body;
  const adapter = getProviderAdapter(req.params.provider);
  const instance = await adapter.compute.stopInstance(sandboxId, req.params.id);
  res.json({ instance });
});
apiRouter.post("/cloud/:provider/instances/:id/terminate", async (req, res) => {
  if (!authorizeAction(req, res, "ec2:TerminateInstances")) return;
  const { sandboxId } = req.body;
  const adapter = getProviderAdapter(req.params.provider);
  await adapter.compute.terminateInstance(sandboxId, req.params.id);
  res.json({ message: "Instance terminated" });
});
apiRouter.get("/cloud/:provider/networks", async (req, res) => {
  const sandboxId = req.query.sandboxId;
  if (!sandboxId) return res.status(400).json({ error: "sandboxId is required" });
  const adapter = getProviderAdapter(req.params.provider);
  const networks = await adapter.network.listNetworks(sandboxId);
  res.json({ networks });
});
apiRouter.post("/cloud/:provider/networks", async (req, res) => {
  const { sandboxId, name, cidrBlock } = req.body;
  if (!sandboxId) return res.status(400).json({ error: "sandboxId is required" });
  const adapter = getProviderAdapter(req.params.provider);
  const network = await adapter.network.createNetwork(sandboxId, {
    name: name || "custom-vpc",
    cidrBlock: cidrBlock || "10.0.0.0/16"
  });
  res.status(201).json({ network });
});
apiRouter.post("/cloud/:provider/networks/:id/subnets", async (req, res) => {
  const { sandboxId, name, cidrBlock, availabilityZone } = req.body;
  const adapter = getProviderAdapter(req.params.provider);
  const subnet = await adapter.network.createSubnet(sandboxId, {
    vpcId: req.params.id,
    name: name || "custom-subnet",
    cidrBlock: cidrBlock || "10.0.1.0/24",
    availabilityZone
  });
  res.status(201).json({ subnet });
});
apiRouter.post("/cloud/:provider/networks/:id/security-groups", async (req, res) => {
  const { sandboxId, name, description, rules } = req.body;
  const adapter = getProviderAdapter(req.params.provider);
  const sg = await adapter.network.createSecurityGroup(sandboxId, {
    vpcId: req.params.id,
    name: name || "custom-sg",
    description: description || "Custom security group",
    rules
  });
  res.status(201).json({ securityGroup: sg });
});
apiRouter.get("/cloud/:provider/buckets/check-name", async (req, res) => {
  const name = req.query.name;
  const sandboxId = req.query.sandboxId;
  const adapter = getProviderAdapter(req.params.provider);
  const result = adapter.storage.validateBucketName ? adapter.storage.validateBucketName(name, sandboxId) : { valid: true };
  res.json(result);
});
apiRouter.get("/cloud/:provider/buckets", async (req, res) => {
  const sandboxId = req.query.sandboxId;
  if (!sandboxId) return res.status(400).json({ error: "sandboxId is required" });
  const adapter = getProviderAdapter(req.params.provider);
  const buckets = await adapter.storage.listBuckets(sandboxId);
  res.json({ buckets });
});
apiRouter.post("/cloud/:provider/buckets", async (req, res) => {
  if (!authorizeAction(req, res, "s3:CreateBucket")) return;
  const { sandboxId, name, region, versioning, blockPublicAccess, tags } = req.body;
  if (!sandboxId) return res.status(400).json({ error: "sandboxId is required" });
  if (!name) return res.status(400).json({ error: "Bucket name is required" });
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const bucket = await adapter.storage.createBucket(sandboxId, {
      name,
      region,
      versioning,
      blockPublicAccess,
      tags
    });
    res.status(201).json({ bucket });
  } catch (err) {
    const status = err.code === "BucketAlreadyExists" ? 409 : 400;
    res.status(status).json({
      error: err.message,
      code: err.code || "InvalidBucketName"
    });
  }
});
apiRouter.delete("/cloud/:provider/buckets/:name", async (req, res) => {
  if (!authorizeAction(req, res, "s3:DeleteBucket")) return;
  const sandboxId = req.query.sandboxId;
  const force = req.query.force === "true";
  try {
    const adapter = getProviderAdapter(req.params.provider);
    await adapter.storage.deleteBucket(sandboxId, req.params.name, force);
    res.json({ message: `Bucket ${req.params.name} deleted successfully` });
  } catch (err) {
    const status = err.code === "BucketNotEmpty" ? 409 : 400;
    res.status(status).json({ error: err.message, code: err.code || "DeleteBucketError" });
  }
});
apiRouter.get("/cloud/:provider/buckets/:name/objects/:key(*)", async (req, res) => {
  const sandboxId = req.query.sandboxId;
  if (!sandboxId) return res.status(400).json({ error: "sandboxId is required" });
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const found = adapter.storage.getObject ? await adapter.storage.getObject(sandboxId, req.params.name, req.params.key) : null;
    if (!found) {
      return res.status(404).json({ error: "NoSuchKey: The specified key does not exist.", code: "NoSuchKey" });
    }
    res.json(found);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.post("/cloud/:provider/buckets/:name/objects", async (req, res) => {
  if (!authorizeAction(req, res, "s3:PutObject")) return;
  const { sandboxId, key, content, contentType, sizeBytes, storageClass } = req.body;
  const adapter = getProviderAdapter(req.params.provider);
  try {
    const obj = await adapter.storage.putObject(sandboxId, req.params.name, {
      key: key || "index.html",
      content: content ?? "Hello from NeoCloud Storage Object",
      contentType,
      sizeBytes,
      storageClass
    });
    if (!obj) {
      return res.status(404).json({
        error: `NoSuchBucket: The specified bucket "${req.params.name}" does not exist.`,
        code: "NoSuchBucket"
      });
    }
    res.status(201).json({ object: obj });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.delete("/cloud/:provider/buckets/:name/objects/:key(*)", async (req, res) => {
  if (!authorizeAction(req, res, "s3:DeleteObject")) return;
  const sandboxId = req.query.sandboxId;
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const success = adapter.storage.deleteObject ? await adapter.storage.deleteObject(sandboxId, req.params.name, req.params.key) : false;
    res.json({ message: "Object detached and deleted successfully", key: req.params.key, success });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.post("/cloud/:provider/buckets/:name/empty", async (req, res) => {
  if (!authorizeAction(req, res, "s3:DeleteObject")) return;
  const { sandboxId } = req.body;
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const success = adapter.storage.emptyBucket ? await adapter.storage.emptyBucket(sandboxId, req.params.name) : false;
    res.json({ message: `Bucket ${req.params.name} emptied successfully`, success });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.get("/cloud/:provider/buckets/:name/policy", async (req, res) => {
  const sandboxId = req.query.sandboxId;
  const adapter = getProviderAdapter(req.params.provider);
  const policy = adapter.storage.getBucketPolicy ? await adapter.storage.getBucketPolicy(sandboxId, req.params.name) : null;
  res.json({ policy });
});
apiRouter.put("/cloud/:provider/buckets/:name/policy", async (req, res) => {
  if (!authorizeAction(req, res, "s3:PutBucketPolicy")) return;
  const { sandboxId, policy } = req.body;
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const success = adapter.storage.setBucketPolicy ? await adapter.storage.setBucketPolicy(sandboxId, req.params.name, policy) : false;
    res.json({ message: "Bucket policy attached successfully", success });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.delete("/cloud/:provider/buckets/:name/policy", async (req, res) => {
  if (!authorizeAction(req, res, "s3:DeleteBucketPolicy")) return;
  const sandboxId = req.query.sandboxId;
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const success = adapter.storage.deleteBucketPolicy ? await adapter.storage.deleteBucketPolicy(sandboxId, req.params.name) : false;
    res.json({ message: "Bucket policy detached successfully", success });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.put("/cloud/:provider/buckets/:name/properties", async (req, res) => {
  const { sandboxId, versioning, blockPublicAccess, defaultEncryption, tags } = req.body;
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const updated = adapter.storage.updateBucketProperties ? await adapter.storage.updateBucketProperties(sandboxId, req.params.name, {
      versioning,
      blockPublicAccess,
      defaultEncryption,
      tags
    }) : null;
    res.json({ bucket: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.get("/cloud/:provider/buckets/:name/website", async (req, res) => {
  const sandboxId = req.query.sandboxId || "";
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const website = adapter.storage.getBucketWebsiteConfig ? await adapter.storage.getBucketWebsiteConfig(sandboxId, req.params.name) : null;
    res.json({ website });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.put("/cloud/:provider/buckets/:name/website", async (req, res) => {
  if (!authorizeAction(req, res, "s3:PutBucketWebsite")) return;
  const { sandboxId, enabled, indexDocument, errorDocument } = req.body;
  try {
    const adapter = getProviderAdapter(req.params.provider);
    if (!adapter.storage.setBucketWebsiteConfig) {
      throw new Error("Static website hosting not supported by provider adapter");
    }
    const config = await adapter.storage.setBucketWebsiteConfig(sandboxId, req.params.name, {
      enabled: enabled ?? true,
      indexDocument,
      errorDocument
    });
    res.json({ message: "Static website hosting configuration updated", website: config });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.delete("/cloud/:provider/buckets/:name/website", async (req, res) => {
  if (!authorizeAction(req, res, "s3:DeleteBucketWebsite")) return;
  const sandboxId = req.query.sandboxId || req.body?.sandboxId || "";
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const success = adapter.storage.deleteBucketWebsiteConfig ? await adapter.storage.deleteBucketWebsiteConfig(sandboxId, req.params.name) : false;
    res.json({ message: "Static website hosting disabled", success });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
function serveStaticWebsiteAsset(req, res, sandboxId, bucketName, subPath) {
  const result = flociRuntime.resolveWebsiteAsset(sandboxId, bucketName, subPath);
  res.status(result.status);
  res.setHeader("Content-Type", result.contentType);
  if (result.eTag) {
    res.setHeader("ETag", result.eTag);
  }
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  if (result.isBinary && result.buffer) {
    res.setHeader("Content-Length", result.buffer.length);
    return res.end(result.buffer);
  }
  return res.send(result.body ?? "");
}
apiRouter.get([
  "/s3-website/:sandboxId/:provider/:name",
  "/s3-website/:sandboxId/:provider/:name/*"
], (req, res) => {
  const sandboxId = req.params.sandboxId;
  const bucketName = req.params.name;
  const subPath = req.params[0] || "";
  serveStaticWebsiteAsset(req, res, sandboxId, bucketName, subPath);
});
apiRouter.get([
  "/s3-website/:provider/:name",
  "/s3-website/:provider/:name/*"
], (req, res) => {
  const sandboxId = req.query.sandboxId || "";
  const bucketName = req.params.name;
  const subPath = req.params[0] || "";
  serveStaticWebsiteAsset(req, res, sandboxId, bucketName, subPath);
});
apiRouter.get("/cloud/:provider/iam", async (req, res) => {
  const sandboxId = req.query.sandboxId || "sbx-default";
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const users = await adapter.identity.listUsers(sandboxId);
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.post("/cloud/:provider/iam", async (req, res) => {
  const { sandboxId, username, password, policies, roles, inlinePolicies, groups, generateKeys } = req.body;
  if (!username) {
    return res.status(400).json({ error: "Username is required" });
  }
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const user = await adapter.identity.createUser(sandboxId || "sbx-default", username, {
      password: password || "NeoCloud@Pass2026",
      policies: Array.isArray(policies) ? policies : roles?.length ? [] : req.params.provider === "aws" ? ["AdministratorAccess"] : ["Contributor"],
      roles: roles || [],
      inlinePolicies: inlinePolicies || [],
      groups: groups || ["Developers"],
      generateKeys: generateKeys !== false
    });
    res.status(201).json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.post("/cloud/:provider/iam/:id/keys", async (req, res) => {
  const sandboxId = req.query.sandboxId || "sbx-default";
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const keys = await adapter.identity.createAccessKey(sandboxId, req.params.id);
    if (!keys) return res.status(404).json({ error: "IAM User not found" });
    res.status(201).json({ keys });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.post("/cloud/:provider/iam/:id/policies", async (req, res) => {
  const { policies, sandboxId } = req.body;
  if (!Array.isArray(policies)) {
    return res.status(400).json({ error: "policies must be an array" });
  }
  try {
    const updated = db.updateIamUserPolicies(req.params.id, policies);
    if (!updated) return res.status(404).json({ error: "IAM User not found" });
    try {
      const state = flociRuntime.getSandboxState(sandboxId || "sbx-default");
      if (state) {
        for (const [, u] of state.iamUsers.entries()) {
          if (u.id === req.params.id || u.username === req.params.id) {
            u.attachedPolicies = policies;
          }
        }
      }
    } catch {
    }
    res.json({ success: true, policies });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.post("/cloud/:provider/iam/:id/policies/attach", async (req, res) => {
  const { policyName, sandboxId } = req.body;
  if (!policyName) {
    return res.status(400).json({ error: "policyName is required" });
  }
  try {
    const user = db.getIamUserById(req.params.id) || db.getIamUserByUsername(req.params.id);
    if (!user) return res.status(404).json({ error: "IAM User not found" });
    const newPolicies = Array.from(/* @__PURE__ */ new Set([...user.attachedPolicies, policyName]));
    db.updateIamUserPolicies(user.id, newPolicies);
    try {
      const state = flociRuntime.getSandboxState(sandboxId || "sbx-default");
      if (state) {
        for (const [, u] of state.iamUsers.entries()) {
          if (u.id === user.id || u.username === user.username) {
            u.attachedPolicies = newPolicies;
          }
        }
      }
    } catch {
    }
    res.json({ success: true, policies: newPolicies });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.delete("/cloud/:provider/iam/:id/policies/:policyName", async (req, res) => {
  const { id, policyName } = req.params;
  const decoded = decodeURIComponent(policyName);
  const sandboxId = req.query.sandboxId || "sbx-default";
  try {
    const user = db.getIamUserById(id) || db.getIamUserByUsername(id);
    if (!user) return res.status(404).json({ error: "IAM User not found" });
    const newPolicies = user.attachedPolicies.filter((p) => p !== decoded && p !== policyName);
    db.updateIamUserPolicies(user.id, newPolicies);
    try {
      const state = flociRuntime.getSandboxState(sandboxId);
      if (state) {
        for (const [, u] of state.iamUsers.entries()) {
          if (u.id === user.id || u.username === user.username) {
            u.attachedPolicies = newPolicies;
          }
        }
      }
    } catch {
    }
    res.json({ success: true, policies: newPolicies });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.delete("/cloud/:provider/iam/:id", async (req, res) => {
  const sandboxId = req.query.sandboxId || "sbx-default";
  try {
    const adapter = getProviderAdapter(req.params.provider);
    const deleted = await adapter.identity.deleteUser(sandboxId, req.params.id);
    if (!deleted) return res.status(404).json({ error: "IAM User not found" });
    res.json({ message: "IAM User deleted from PostgreSQL database" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.post("/cloud/:provider/iam/:id/roles", (req, res) => {
  const { roleName } = req.body;
  if (!roleName) return res.status(400).json({ error: "roleName is required" });
  const success = db.attachRoleToUser(req.params.id, roleName);
  if (!success) return res.status(404).json({ error: "IAM User not found" });
  res.json({ success: true, roleName });
});
apiRouter.delete("/cloud/:provider/iam/:id/roles/:roleName", (req, res) => {
  const success = db.detachRoleFromUser(req.params.id, req.params.roleName);
  if (!success) return res.status(404).json({ error: "IAM User not found" });
  res.json({ success: true, roleName: req.params.roleName });
});
apiRouter.post("/cloud/:provider/iam/:id/inline-policy", (req, res) => {
  const { policyName, document } = req.body;
  if (!policyName || !document) return res.status(400).json({ error: "policyName and document are required" });
  const success = db.addInlinePolicyToUser(req.params.id, { policyName, document });
  if (!success) return res.status(404).json({ error: "IAM User not found" });
  res.json({ success: true, policyName });
});
apiRouter.delete("/cloud/:provider/iam/:id/inline-policy/:policyName", (req, res) => {
  const success = db.deleteInlinePolicyFromUser(req.params.id, req.params.policyName);
  if (!success) return res.status(404).json({ error: "IAM User not found" });
  res.json({ success: true, policyName: req.params.policyName });
});
apiRouter.post("/cloud/:provider/iam/:id/console-access", (req, res) => {
  const { enabled, password } = req.body;
  const success = db.updateIamUserConsoleAccess(req.params.id, Boolean(enabled), password);
  if (!success) return res.status(404).json({ error: "IAM User not found" });
  res.json({ success: true, enabled, password });
});
apiRouter.delete("/cloud/:provider/iam/:id/keys", (req, res) => {
  const success = db.deleteIamUserAccessKey(req.params.id);
  if (!success) return res.status(404).json({ error: "IAM User not found" });
  res.json({ success: true, message: "Access key deleted" });
});
apiRouter.get("/cloud/:provider/iam/groups", (req, res) => {
  const sandboxId = req.query.sandboxId || "sbx-default";
  const groups = db.listIamGroups(sandboxId, req.params.provider);
  res.json({ groups });
});
apiRouter.post("/cloud/:provider/iam/groups", (req, res) => {
  const { groupName, sandboxId, attachedPolicies, userMembers } = req.body;
  if (!groupName) return res.status(400).json({ error: "Group name is required" });
  const group = db.createIamGroup({
    groupName,
    provider: req.params.provider,
    sandboxId: sandboxId || "sbx-default",
    attachedPolicies: attachedPolicies || [],
    userMembers: userMembers || []
  });
  res.status(201).json({ group });
});
apiRouter.delete("/cloud/:provider/iam/groups/:id", (req, res) => {
  const success = db.deleteIamGroup(req.params.id);
  if (!success) return res.status(404).json({ error: "IAM Group not found" });
  res.json({ success: true, message: "IAM Group deleted" });
});
apiRouter.post("/cloud/:provider/iam/groups/:id/users", (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: "Username is required" });
  const success = db.addUserToGroup(req.params.id, username);
  if (!success) return res.status(404).json({ error: "Group not found" });
  res.json({ success: true, username });
});
apiRouter.delete("/cloud/:provider/iam/groups/:id/users/:username", (req, res) => {
  const success = db.removeUserFromGroup(req.params.id, req.params.username);
  if (!success) return res.status(404).json({ error: "Group not found" });
  res.json({ success: true, username: req.params.username });
});
apiRouter.post("/cloud/:provider/iam/groups/:id/policies", (req, res) => {
  const { policyName } = req.body;
  if (!policyName) return res.status(400).json({ error: "policyName is required" });
  const success = db.attachPolicyToGroup(req.params.id, policyName);
  if (!success) return res.status(404).json({ error: "Group not found" });
  res.json({ success: true, policyName });
});
apiRouter.delete("/cloud/:provider/iam/groups/:id/policies/:policyName", (req, res) => {
  const success = db.detachPolicyFromGroup(req.params.id, req.params.policyName);
  if (!success) return res.status(404).json({ error: "Group not found" });
  res.json({ success: true, policyName: req.params.policyName });
});
apiRouter.get("/cloud/:provider/policies", (req, res) => {
  const sandboxId = req.query.sandboxId || "sbx-default";
  const policies = db.listPolicies(sandboxId, req.params.provider);
  res.json({ policies });
});
apiRouter.post("/cloud/:provider/policies", (req, res) => {
  const { sandboxId, name, description, document, policyType } = req.body;
  if (!name || !document) {
    return res.status(400).json({ error: "Policy name and document are required" });
  }
  try {
    const policy = db.createPolicy({
      name: name.trim(),
      description: description || "",
      provider: req.params.provider,
      sandboxId: sandboxId || "sbx-default",
      document,
      policyType: policyType || "CUSTOM"
    });
    res.status(201).json({ policy });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.delete("/cloud/:provider/policies/:id", (req, res) => {
  const sandboxId = req.query.sandboxId || "sbx-default";
  const success = db.deletePolicy(req.params.id, sandboxId);
  if (!success) return res.status(404).json({ error: "Policy not found" });
  res.json({ message: "Policy deleted successfully" });
});
apiRouter.get("/cloud/:provider/roles", (req, res) => {
  const sandboxId = req.query.sandboxId || "sbx-default";
  const roles = db.listRoles(sandboxId, req.params.provider);
  res.json({ roles });
});
apiRouter.post("/cloud/:provider/roles", (req, res) => {
  const { sandboxId, roleName, description, trustPolicy, attachedPolicies, inlinePolicies, maxSessionDuration } = req.body;
  if (!roleName) {
    return res.status(400).json({ error: "roleName is required" });
  }
  try {
    const role = db.createRole({
      roleName: roleName.trim(),
      description: description || "",
      provider: req.params.provider,
      sandboxId: sandboxId || "sbx-default",
      trustPolicy,
      attachedPolicies: attachedPolicies || [],
      inlinePolicies: inlinePolicies || [],
      maxSessionDuration: maxSessionDuration || 3600
    });
    res.status(201).json({ role });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.delete("/cloud/:provider/roles/:id", (req, res) => {
  const sandboxId = req.query.sandboxId || "sbx-default";
  const success = db.deleteRole(req.params.id, sandboxId);
  if (!success) return res.status(404).json({ error: "Role not found" });
  res.json({ message: "Role deleted successfully" });
});
apiRouter.post("/cloud/:provider/roles/:id/policies", (req, res) => {
  const { policyName } = req.body;
  if (!policyName) return res.status(400).json({ error: "policyName is required" });
  const success = db.attachPolicyToRole(req.params.id, policyName);
  if (!success) return res.status(404).json({ error: "Role not found" });
  res.json({ success: true, policyName });
});
apiRouter.delete("/cloud/:provider/roles/:id/policies/:policyName", (req, res) => {
  const success = db.detachPolicyFromRole(req.params.id, req.params.policyName);
  if (!success) return res.status(404).json({ error: "Role not found" });
  res.json({ success: true, policyName: req.params.policyName });
});
apiRouter.post("/cloud/:provider/roles/:id/inline-policy", (req, res) => {
  const { policyName, document } = req.body;
  if (!policyName || !document) return res.status(400).json({ error: "policyName and document are required" });
  const success = db.addInlinePolicyToRole(req.params.id, { policyName, document });
  if (!success) return res.status(404).json({ error: "Role not found" });
  res.json({ success: true, policyName });
});
apiRouter.delete("/cloud/:provider/roles/:id/inline-policy/:policyName", (req, res) => {
  const success = db.deleteInlinePolicyFromRole(req.params.id, req.params.policyName);
  if (!success) return res.status(404).json({ error: "Role not found" });
  res.json({ success: true, policyName: req.params.policyName });
});
apiRouter.post("/auth/assume-role", (req, res) => {
  const { roleArn, roleName, roleSessionName, durationSeconds, provider, sandboxId } = req.body;
  const targetName = roleName || (roleArn ? roleArn.split("/").pop() : "");
  if (!targetName) return res.status(400).json({ error: "roleArn or roleName is required" });
  const role = db.getRoleByName(targetName, provider, sandboxId) || db.getRoleById(targetName);
  if (!role) {
    return res.status(404).json({ error: `NoSuchEntityException: Role '${targetName}' does not exist.` });
  }
  const sessionToken = `sts-session-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 10)}`;
  const expiresAt = new Date(Date.now() + (durationSeconds || 3600) * 1e3).toISOString();
  const assumedSession = {
    role,
    sessionName: roleSessionName || `session-${Date.now()}`,
    assumedAt: (/* @__PURE__ */ new Date()).toISOString(),
    credentials: {
      accessKeyId: "ASIA" + Math.random().toString(36).substring(2, 10).toUpperCase(),
      secretAccessKey: Math.random().toString(36).substring(2, 20),
      sessionToken,
      expiration: expiresAt
    }
  };
  db.insertAuditLog({
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    actorId: req.headers["x-iam-user"]?.toString() || "anonymous",
    action: "sts:AssumeRole",
    target: role.arn,
    status: "SUCCESS",
    details: { roleName: role.roleName, sessionName: assumedSession.sessionName }
  });
  res.json({ session: assumedSession });
});
apiRouter.get("/labs", (_req, res) => {
  res.json({ labs: sampleLabs });
});
apiRouter.get("/labs/:id", (req, res) => {
  const lab = sampleLabs.find((l) => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: "Lab not found" });
  res.json({ lab });
});
apiRouter.post("/labs/:id/validate", (req, res) => {
  const { sandboxId } = req.body;
  const lab = sampleLabs.find((l) => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: "Lab not found" });
  if (!sandboxId) return res.status(400).json({ error: "sandboxId is required" });
  const report = evaluationEngine.evaluateAll(sandboxId, lab.evaluationRules);
  report.labId = lab.id;
  res.json({ report });
});
apiRouter.post("/labs/:id/submit", async (req, res) => {
  const { sandboxId, studentId } = req.body;
  const lab = sampleLabs.find((l) => l.id === req.params.id);
  if (!lab) return res.status(404).json({ error: "Lab not found" });
  const report = evaluationEngine.evaluateAll(sandboxId, lab.evaluationRules);
  report.labId = lab.id;
  report.studentId = studentId || "user-std-1";
  db.insertAuditLog({
    id: `log-${Date.now()}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    actorId: report.studentId,
    action: "LAB_SUBMITTED",
    target: lab.id,
    status: report.passed ? "SUCCESS" : "FAILED",
    details: { score: report.totalScore, maxScore: report.maxScore, percentage: report.percentage }
  });
  await sandboxManager.destroySandbox(sandboxId);
  res.json({ report, sandboxDestroyed: true });
});
apiRouter.get("/exams", (_req, res) => {
  res.json({ exams: sampleExams });
});
apiRouter.get("/exams/:id", (req, res) => {
  const exam = sampleExams.find((e) => e.id === req.params.id);
  if (!exam) return res.status(404).json({ error: "Exam not found" });
  res.json({ exam });
});
apiRouter.post("/exams/:id/start", async (req, res) => {
  const { studentId } = req.body;
  const exam = sampleExams.find((e) => e.id === req.params.id);
  if (!exam) return res.status(404).json({ error: "Exam not found" });
  const sandbox = await sandboxManager.createSandbox({
    studentId: studentId || "user-std-1",
    provider: exam.provider,
    mode: "exam",
    examId: exam.id,
    durationMinutes: exam.durationMinutes
  });
  res.status(201).json({ sandbox, exam });
});
apiRouter.post("/exams/:id/submit", async (req, res) => {
  const { sandboxId, studentId } = req.body;
  const exam = sampleExams.find((e) => e.id === req.params.id);
  if (!exam) return res.status(404).json({ error: "Exam not found" });
  const allRules = exam.questions.flatMap((q) => q.evaluationRules);
  const report = evaluationEngine.evaluateAll(sandboxId, allRules);
  report.labId = exam.id;
  report.studentId = studentId || "user-std-1";
  await sandboxManager.destroySandbox(sandboxId);
  db.insertAuditLog({
    id: `log-${Date.now()}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    actorId: report.studentId,
    action: "EXAM_SUBMITTED",
    target: exam.id,
    status: report.passed ? "SUCCESS" : "FAILED",
    details: { score: report.totalScore, maxScore: report.maxScore, passed: report.passed }
  });
  res.json({ report, sandboxDestroyed: true });
});
apiRouter.post("/terminal/sessions", (req, res) => {
  const { sandboxId, provider, mode } = req.body;
  if (!sandboxId) return res.status(400).json({ error: "sandboxId is required" });
  const session = terminalGateway.createSession(sandboxId, provider || "aws", mode || "cloud_cli");
  res.status(201).json({ sessionId: session.sessionId, mode: session.mode });
});
apiRouter.post("/terminal/exec", (req, res) => {
  const { sandboxId, command, provider, mode } = req.body;
  if (!sandboxId || !command) return res.status(400).json({ error: "sandboxId and command are required" });
  let output = "";
  const session = terminalGateway.createSession(sandboxId, provider || "aws", mode || "cloud_cli");
  session.send = (text) => {
    output += text;
  };
  session.handleInput(`${command}\r`);
  res.json({ output });
});
apiRouter.get("/monitoring/floci", async (_req, res) => {
  const providers = ["aws", "azure", "gcp", "oci"];
  const results = await Promise.all(providers.map(async (p) => {
    const adapter = adapters[p];
    const health = await adapter.checkHealth();
    return {
      provider: p,
      name: `Floci ${p.toUpperCase()} Emulator`,
      endpoint: adapter.emulatorEndpoint,
      status: health.status,
      latencyMs: health.latencyMs,
      activeSandboxes: sandboxManager.listSandboxes().filter((s) => s.provider === p).length,
      version: "v2026.4-prod"
    };
  }));
  res.json({ emulators: results, dbStatus: db.getDbStatus() });
});
apiRouter.get("/monitoring/system", (_req, res) => {
  const sandboxes = sandboxManager.listSandboxes();
  const dbStatus = db.getDbStatus();
  res.json({
    activeSandboxes: sandboxes.length,
    totalWorkers: 4,
    cpuUsage: 14.2,
    memoryUsageMb: 512,
    redisStatus: "CONNECTED",
    postgresStatus: "CONNECTED",
    dbStatus,
    uptimeSeconds: Math.floor(process.uptime())
  });
});
apiRouter.get("/monitoring/audit-logs", (req, res) => {
  const limit = Number(req.query.limit) || 200;
  const logs = db.getAuditLogs(limit);
  res.json({ auditLogs: logs });
});
apiRouter.get("/admin/users", (_req, res) => {
  res.json({ users: db.listUsers() });
});
apiRouter.post("/security/malpractice", (req, res) => {
  const incident = req.body;
  if (!incident || !incident.iamUsername || !incident.violationType) {
    return res.status(400).json({ error: "Valid MalpracticeIncident payload with iamUsername and violationType is required." });
  }
  incident.incidentId = incident.incidentId || `INC-MALP-${Date.now().toString(36).toUpperCase()}`;
  incident.timestamp = incident.timestamp || (/* @__PURE__ */ new Date()).toISOString();
  incident.locked = true;
  db.recordMalpracticeIncident(incident);
  res.status(201).json({
    success: true,
    message: `MALPRACTICE RECORDED: Console access blocked and overwritten for '${incident.iamUsername}'.`,
    incident
  });
});
apiRouter.get("/security/malpractice-status", (req, res) => {
  const username = req.query.username || req.headers["x-iam-user"];
  if (!username) {
    return res.json({ isLocked: false, incident: null });
  }
  const incident = db.getMalpracticeIncidentForUser(username);
  res.json({
    isLocked: !!incident,
    incident
  });
});
apiRouter.post("/security/malpractice-heartbeat", (req, res) => {
  const { username, sessionId, telemetry, sandboxId, accountId } = req.body;
  if (!username || !sessionId) {
    return res.status(400).json({ error: "username and sessionId are required for heartbeat." });
  }
  const cleanUser = username.toString().trim();
  const now = Date.now();
  const existingIncident = db.getMalpracticeIncidentForUser(cleanUser);
  if (existingIncident) {
    return res.json({
      malpractice: true,
      reason: "ACCOUNT_ALREADY_LOCKED",
      incident: existingIncident
    });
  }
  const existingSession = activeIamSessions.get(cleanUser.toLowerCase());
  if (existingSession && existingSession.sessionId !== sessionId && now - existingSession.lastSeen < 45e3) {
    const concurrentIncident = {
      incidentId: `INC-MALP-CONCUR-${Date.now().toString(36).toUpperCase()}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      violationType: "CONCURRENT_LOGIN_DETECTED",
      title: "Multiple Concurrent Logins Detected for IAM User",
      reason: `Simultaneous multiple sessions detected for IAM user account '${cleanUser}'. Session A (${existingSession.sessionId.slice(0, 8)}...) is active concurrently with Session B (${sessionId.slice(0, 8)}...).`,
      iamUsername: cleanUser,
      accountId: accountId || "123456789012",
      arn: `arn:aws:iam::${accountId || "123456789012"}:user/${cleanUser}`,
      sandboxId: sandboxId || "sbx-default",
      telemetry: {
        eventType: "CONCURRENT_SESSION_HEARTBEAT",
        tabSessionId: sessionId,
        concurrentSessionId: existingSession.sessionId,
        ...telemetry
      },
      locked: true
    };
    db.recordMalpracticeIncident(concurrentIncident);
    return res.json({
      malpractice: true,
      reason: "CONCURRENT_LOGIN_DETECTED",
      incident: concurrentIncident
    });
  }
  activeIamSessions.set(cleanUser.toLowerCase(), {
    sessionId,
    username: cleanUser,
    lastSeen: now,
    ip: req.ip || "127.0.0.1"
  });
  res.json({
    malpractice: false,
    ok: true,
    lastSeen: now
  });
});
apiRouter.post("/security/malpractice-unlock", (req, res) => {
  const { username } = req.body;
  if (req.authUser?.role !== "SUPER_ADMIN") {
    return res.status(403).json({ error: "Super administrator access is required." });
  }
  if (!username) return res.status(400).json({ error: "Target username is required to clear the lock." });
  const cleared = db.clearMalpracticeIncidentForUser(username.toString().trim());
  activeIamSessions.delete(username.toString().trim().toLowerCase());
  res.json({
    success: true,
    cleared,
    message: `Proctoring malpractice lock successfully cleared for IAM user '${username}'. Console unlocked.`
  });
});
apiRouter.get("/security/malpractice-incidents", (_req, res) => {
  const incidents = db.listMalpracticeIncidents();
  const history = db.listMalpracticeHistory(200);
  const logs = db.getAuditLogs(100).filter((l) => l.action.startsWith("MALPRACTICE_DETECTED:"));
  res.json({ incidents, history, auditLogs: logs });
});
apiRouter.post("/security/telemetry-batch", (req, res) => {
  const logs = Array.isArray(req.body) ? req.body : req.body?.logs || [];
  if (!logs || logs.length === 0) {
    return res.json({ success: true, count: 0 });
  }
  const sanitizedLogs = logs.map((l) => ({
    id: l.id || `aud-tel-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: l.timestamp || (/* @__PURE__ */ new Date()).toISOString(),
    actorId: l.actorId || "iam-user",
    action: l.action || "USER_TELEMETRY",
    target: l.target || "WINDOW_CONSOLE",
    status: l.status || "SUCCESS",
    details: l.details || {}
  }));
  db.insertAuditLogs(sanitizedLogs);
  res.status(201).json({
    success: true,
    count: sanitizedLogs.length,
    message: `${sanitizedLogs.length} telemetry records committed to PostgreSQL audit_logs table.`
  });
});
apiRouter.get("/security/telemetry-logs", (req, res) => {
  const limit = Number(req.query.limit) || 200;
  const logs = db.getAuditLogs(limit);
  const telemetry = logs.filter((l) => l.action.startsWith("USER_"));
  res.json({ telemetry, total: telemetry.length });
});
export {
  activeIamSessions,
  apiRouter,
  isAuthenticatedRequest
};
