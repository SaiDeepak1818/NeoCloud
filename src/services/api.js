const API_BASE = "/api";
let activeIamUsername = null;
let activeRoleName = null;
const setActiveIdentityContext = (username, roleName) => {
  activeIamUsername = username;
  activeRoleName = roleName;
};
const inFlightRequests = /* @__PURE__ */ new Map();
async function fetchJson(url, options, maxRetries = 3) {
  const method = (options?.method || "GET").toUpperCase();
  const isGet = method === "GET";
  const authHeaders = {};
  if (activeIamUsername) {
    authHeaders["x-iam-user"] = activeIamUsername;
  }
  if (activeRoleName) {
    authHeaders["x-role"] = activeRoleName;
  }
  const cacheKey = `${url}::${activeIamUsername || "root"}::${activeRoleName || "none"}`;
  if (isGet && inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }
  const execute = async () => {
    let attempt = 0;
    while (attempt <= maxRetries) {
      try {
        const res = await fetch(`${API_BASE}${url}`, {
          headers: {
            "Content-Type": "application/json",
            ...authHeaders,
            ...options?.headers
          },
          ...options
        });
        if ((res.status === 429 || res.status === 503 || res.status === 504) && attempt < maxRetries) {
          attempt++;
          const retryAfter = res.headers.get("Retry-After");
          const delay = retryAfter ? Math.max(parseInt(retryAfter, 10) * 1e3, 600) : Math.min(400 * Math.pow(2, attempt) + Math.random() * 200, 3e3);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        if (!res.ok) {
          const errorData = await res.json().catch(() => ({ error: res.statusText }));
          throw new Error(errorData.error || `Request failed with status ${res.status}`);
        }
        return await res.json();
      } catch (err) {
        if (attempt < maxRetries && (err?.message?.includes("429") || err?.message?.includes("Failed to fetch") || err?.name === "TypeError")) {
          attempt++;
          const delay = Math.min(400 * Math.pow(2, attempt) + Math.random() * 200, 3e3);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        throw err;
      }
    }
    throw new Error(`Request failed after ${maxRetries} retries`);
  };
  if (isGet) {
    const promise = execute().finally(() => {
      inFlightRequests.delete(url);
    });
    inFlightRequests.set(url, promise);
    return promise;
  }
  return execute();
}
const api = {
  // Auth
  login: (email, password) => fetchJson("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  }),
  logout: () => fetchJson("/auth/logout", {
    method: "POST",
    body: JSON.stringify({})
  }),
  createAccount: (params) => fetchJson("/auth/accounts", {
    method: "POST",
    body: JSON.stringify(params)
  }),
  iamLogin: (params) => fetchJson("/auth/iam-login", {
    method: "POST",
    body: JSON.stringify(params)
  }),
  getMe: () => fetchJson("/auth/me"),
  getUsers: () => fetchJson("/auth/users"),
  // Sandboxes
  listSandboxes: (studentId) => fetchJson(`/sandboxes${studentId ? `?studentId=${studentId}` : ""}`),
  createSandbox: (params) => fetchJson("/sandboxes", {
    method: "POST",
    body: JSON.stringify(params)
  }),
  getSandbox: (id) => fetchJson(`/sandboxes/${id}`),
  getSandboxResources: (id) => fetchJson(`/sandboxes/${id}/resources`),
  pauseSandbox: (id) => fetchJson(`/sandboxes/${id}/pause`, { method: "POST" }),
  resumeSandbox: (id) => fetchJson(`/sandboxes/${id}/resume`, { method: "POST" }),
  destroySandbox: (id) => fetchJson(`/sandboxes/${id}`, { method: "DELETE" }),
  // Cloud Resources (via Floci runtime)
  listInstances: (provider, sandboxId) => fetchJson(`/cloud/${provider}/instances?sandboxId=${sandboxId}`),
  createInstance: (provider, params) => fetchJson(`/cloud/${provider}/instances`, {
    method: "POST",
    body: JSON.stringify(params)
  }),
  startInstance: (provider, id, sandboxId) => fetchJson(`/cloud/${provider}/instances/${id}/start`, {
    method: "POST",
    body: JSON.stringify({ sandboxId })
  }),
  stopInstance: (provider, id, sandboxId) => fetchJson(`/cloud/${provider}/instances/${id}/stop`, {
    method: "POST",
    body: JSON.stringify({ sandboxId })
  }),
  terminateInstance: (provider, id, sandboxId) => fetchJson(`/cloud/${provider}/instances/${id}/terminate`, {
    method: "POST",
    body: JSON.stringify({ sandboxId })
  }),
  // Networks
  listNetworks: (provider, sandboxId) => fetchJson(`/cloud/${provider}/networks?sandboxId=${sandboxId}`),
  createNetwork: (provider, params) => fetchJson(`/cloud/${provider}/networks`, {
    method: "POST",
    body: JSON.stringify(params)
  }),
  createSubnet: (provider, vpcId, params) => fetchJson(`/cloud/${provider}/networks/${vpcId}/subnets`, {
    method: "POST",
    body: JSON.stringify(params)
  }),
  createSecurityGroup: (provider, vpcId, params) => fetchJson(`/cloud/${provider}/networks/${vpcId}/security-groups`, {
    method: "POST",
    body: JSON.stringify(params)
  }),
  // Storage (Floci S3 Emulation)
  checkBucketName: (provider, name, sandboxId) => fetchJson(
    `/cloud/${provider}/buckets/check-name?name=${encodeURIComponent(name)}&sandboxId=${sandboxId || ""}`
  ),
  listBuckets: (provider, sandboxId) => fetchJson(`/cloud/${provider}/buckets?sandboxId=${sandboxId}`),
  createBucket: (provider, params) => fetchJson(`/cloud/${provider}/buckets`, {
    method: "POST",
    body: JSON.stringify(params)
  }),
  deleteBucket: (provider, name, sandboxId, force) => fetchJson(`/cloud/${provider}/buckets/${name}?sandboxId=${sandboxId}${force ? "&force=true" : ""}`, {
    method: "DELETE"
  }),
  getObject: (provider, bucketName, key, sandboxId) => fetchJson(`/cloud/${provider}/buckets/${bucketName}/objects/${encodeURIComponent(key)}?sandboxId=${sandboxId}`),
  putObject: (provider, bucketName, params) => fetchJson(`/cloud/${provider}/buckets/${bucketName}/objects`, {
    method: "POST",
    body: JSON.stringify(params)
  }),
  deleteObject: (provider, bucketName, key, sandboxId) => fetchJson(`/cloud/${provider}/buckets/${bucketName}/objects/${encodeURIComponent(key)}?sandboxId=${sandboxId}`, {
    method: "DELETE"
  }),
  emptyBucket: (provider, bucketName, sandboxId) => fetchJson(`/cloud/${provider}/buckets/${bucketName}/empty`, {
    method: "POST",
    body: JSON.stringify({ sandboxId })
  }),
  getBucketPolicy: (provider, bucketName, sandboxId) => fetchJson(`/cloud/${provider}/buckets/${bucketName}/policy?sandboxId=${sandboxId}`),
  setBucketPolicy: (provider, bucketName, sandboxId, policy) => fetchJson(`/cloud/${provider}/buckets/${bucketName}/policy`, {
    method: "PUT",
    body: JSON.stringify({ sandboxId, policy })
  }),
  deleteBucketPolicy: (provider, bucketName, sandboxId) => fetchJson(`/cloud/${provider}/buckets/${bucketName}/policy?sandboxId=${sandboxId}`, {
    method: "DELETE"
  }),
  updateBucketProperties: (provider, bucketName, params) => fetchJson(`/cloud/${provider}/buckets/${bucketName}/properties`, {
    method: "PUT",
    body: JSON.stringify(params)
  }),
  getBucketWebsiteConfig: (provider, bucketName, sandboxId) => fetchJson(`/cloud/${provider}/buckets/${bucketName}/website?sandboxId=${sandboxId}`),
  setBucketWebsiteConfig: (provider, bucketName, params) => fetchJson(`/cloud/${provider}/buckets/${bucketName}/website`, {
    method: "PUT",
    body: JSON.stringify(params)
  }),
  deleteBucketWebsiteConfig: (provider, bucketName, sandboxId) => fetchJson(`/cloud/${provider}/buckets/${bucketName}/website?sandboxId=${sandboxId}`, {
    method: "DELETE"
  }),
  // IAM
  listIam: (provider, sandboxId) => fetchJson(`/cloud/${provider}/iam?sandboxId=${sandboxId}`),
  createIamUser: (provider, params) => fetchJson(`/cloud/${provider}/iam`, {
    method: "POST",
    body: JSON.stringify(params)
  }),
  createIamAccessKey: (provider, userId) => fetchJson(`/cloud/${provider}/iam/${userId}/keys`, {
    method: "POST"
  }),
  attachIamPolicy: (provider, userId, policies) => fetchJson(`/cloud/${provider}/iam/${userId}/policies`, {
    method: "POST",
    body: JSON.stringify({ policies })
  }),
  attachPolicyToUser: (provider, userId, policyName) => fetchJson(`/cloud/${provider}/iam/${userId}/policies/attach`, {
    method: "POST",
    body: JSON.stringify({ policyName })
  }),
  detachPolicyFromUser: (provider, userId, policyName) => fetchJson(`/cloud/${provider}/iam/${userId}/policies/${encodeURIComponent(policyName)}`, {
    method: "DELETE"
  }),
  deleteIamUser: (provider, userId, sandboxId) => fetchJson(`/cloud/${provider}/iam/${userId}${sandboxId ? `?sandboxId=${sandboxId}` : ""}`, {
    method: "DELETE"
  }),
  attachRoleToUser: (provider, userId, roleName) => fetchJson(`/cloud/${provider}/iam/${userId}/roles`, {
    method: "POST",
    body: JSON.stringify({ roleName })
  }),
  detachRoleFromUser: (provider, userId, roleName) => fetchJson(`/cloud/${provider}/iam/${userId}/roles/${roleName}`, {
    method: "DELETE"
  }),
  addUserInlinePolicy: (provider, userId, inlinePolicy) => fetchJson(`/cloud/${provider}/iam/${userId}/inline-policy`, {
    method: "POST",
    body: JSON.stringify(inlinePolicy)
  }),
  deleteUserInlinePolicy: (provider, userId, policyName) => fetchJson(`/cloud/${provider}/iam/${userId}/inline-policy/${policyName}`, {
    method: "DELETE"
  }),
  updateConsoleAccess: (provider, userId, params) => fetchJson(`/cloud/${provider}/iam/${userId}/console-access`, {
    method: "POST",
    body: JSON.stringify(params)
  }),
  deleteIamAccessKey: (provider, userId) => fetchJson(`/cloud/${provider}/iam/${userId}/keys`, {
    method: "DELETE"
  }),
  // IAM Groups
  listIamGroups: (provider, sandboxId) => fetchJson(`/cloud/${provider}/iam/groups?sandboxId=${sandboxId || "sbx-default"}`),
  createIamGroup: (provider, params) => fetchJson(`/cloud/${provider}/iam/groups`, {
    method: "POST",
    body: JSON.stringify(params)
  }),
  deleteIamGroup: (provider, groupId) => fetchJson(`/cloud/${provider}/iam/groups/${groupId}`, {
    method: "DELETE"
  }),
  addUserToGroup: (provider, groupId, username) => fetchJson(`/cloud/${provider}/iam/groups/${groupId}/users`, {
    method: "POST",
    body: JSON.stringify({ username })
  }),
  removeUserFromGroup: (provider, groupId, username) => fetchJson(`/cloud/${provider}/iam/groups/${groupId}/users/${username}`, {
    method: "DELETE"
  }),
  attachPolicyToGroup: (provider, groupId, policyName) => fetchJson(`/cloud/${provider}/iam/groups/${groupId}/policies`, {
    method: "POST",
    body: JSON.stringify({ policyName })
  }),
  detachPolicyFromGroup: (provider, groupId, policyName) => fetchJson(`/cloud/${provider}/iam/groups/${groupId}/policies/${policyName}`, {
    method: "DELETE"
  }),
  // Policies (Custom Policies & Managed)
  listPolicies: (provider, sandboxId) => fetchJson(`/cloud/${provider}/policies?sandboxId=${sandboxId || "sbx-default"}`),
  createPolicy: (provider, params) => fetchJson(`/cloud/${provider}/policies`, {
    method: "POST",
    body: JSON.stringify(params)
  }),
  deletePolicy: (provider, policyId) => fetchJson(`/cloud/${provider}/policies/${policyId}`, {
    method: "DELETE"
  }),
  // Roles
  listRoles: (provider, sandboxId) => fetchJson(`/cloud/${provider}/roles?sandboxId=${sandboxId || "sbx-default"}`),
  createRole: (provider, params) => fetchJson(`/cloud/${provider}/roles`, {
    method: "POST",
    body: JSON.stringify(params)
  }),
  deleteRole: (provider, roleId) => fetchJson(`/cloud/${provider}/roles/${roleId}`, {
    method: "DELETE"
  }),
  attachPolicyToRole: (provider, roleId, policyName) => fetchJson(`/cloud/${provider}/roles/${roleId}/policies`, {
    method: "POST",
    body: JSON.stringify({ policyName })
  }),
  detachPolicyFromRole: (provider, roleId, policyName) => fetchJson(`/cloud/${provider}/roles/${roleId}/policies/${policyName}`, {
    method: "DELETE"
  }),
  addRoleInlinePolicy: (provider, roleId, inlinePolicy) => fetchJson(`/cloud/${provider}/roles/${roleId}/inline-policy`, {
    method: "POST",
    body: JSON.stringify(inlinePolicy)
  }),
  deleteRoleInlinePolicy: (provider, roleId, policyName) => fetchJson(`/cloud/${provider}/roles/${roleId}/inline-policy/${policyName}`, {
    method: "DELETE"
  }),
  // Assume Role
  assumeRole: (params) => fetchJson("/auth/assume-role", {
    method: "POST",
    body: JSON.stringify(params)
  }),
  // Labs
  getLabs: () => fetchJson("/labs"),
  getLab: (id) => fetchJson(`/labs/${id}`),
  validateLab: (id, sandboxId) => fetchJson(`/labs/${id}/validate`, {
    method: "POST",
    body: JSON.stringify({ sandboxId })
  }),
  submitLab: (id, sandboxId, studentId) => fetchJson(`/labs/${id}/submit`, {
    method: "POST",
    body: JSON.stringify({ sandboxId, studentId })
  }),
  // Exams
  getExams: () => fetchJson("/exams"),
  getExam: (id) => fetchJson(`/exams/${id}`),
  startExam: (id, studentId) => fetchJson(`/exams/${id}/start`, {
    method: "POST",
    body: JSON.stringify({ studentId })
  }),
  submitExam: (id, sandboxId, studentId) => fetchJson(`/exams/${id}/submit`, {
    method: "POST",
    body: JSON.stringify({ sandboxId, studentId })
  }),
  // Terminal
  createTerminalSession: (sandboxId, provider, mode) => fetchJson("/terminal/sessions", {
    method: "POST",
    body: JSON.stringify({ sandboxId, provider, mode })
  }),
  execTerminalCommand: (sandboxId, command, provider, mode) => fetchJson("/terminal/exec", {
    method: "POST",
    body: JSON.stringify({ sandboxId, command, provider, mode })
  }),
  // Monitoring & Floci
  execFloci: (command, sandboxId, provider, studentId) => fetchJson("/floci/exec", {
    method: "POST",
    body: JSON.stringify({ command, sandboxId, provider, studentId })
  }),
  getFlociStatus: () => fetchJson("/floci/status"),
  getDbStatus: () => fetchJson("/db/status"),
  getFlociHealth: () => fetchJson("/monitoring/floci"),
  getSystemMetrics: () => fetchJson("/monitoring/system"),
  getAuditLogs: (limit) => fetchJson(`/monitoring/audit-logs${limit ? `?limit=${limit}` : ""}`),
  // Proctoring & Anti-Malpractice Security
  reportMalpractice: (incident) => fetchJson("/security/malpractice", {
    method: "POST",
    body: JSON.stringify(incident)
  }),
  getMalpracticeStatus: (username) => fetchJson(
    `/security/malpractice-status${username ? `?username=${encodeURIComponent(username)}` : ""}`
  ),
  sendMalpracticeHeartbeat: (params) => fetchJson(
    "/security/malpractice-heartbeat",
    {
      method: "POST",
      body: JSON.stringify(params)
    }
  ),
  unlockMalpractice: (params) => fetchJson("/security/malpractice-unlock", {
    method: "POST",
    body: JSON.stringify(params)
  }),
  getMalpracticeIncidents: () => fetchJson("/security/malpractice-incidents"),
  recordTelemetryAuditBatch: (logs) => fetchJson("/security/telemetry-batch", {
    method: "POST",
    body: JSON.stringify({ logs })
  }),
  getTelemetryLogs: (limit = 200) => fetchJson(`/security/telemetry-logs?limit=${limit}`)
};
export {
  api,
  setActiveIdentityContext
};
