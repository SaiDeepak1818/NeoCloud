import { flociCli } from "../floci/flociCli.js";
import { flociRuntime } from "../floci/runtimeState.js";
import { db } from "../db.js";
class IamAdapter {
  constructor(provider = "aws") {
    this.provider = provider;
  }
  /**
   * List IAM users within a student sandbox via Floci CLI execution & PostgreSQL query.
   */
  async listUsers(sandboxId) {
    const sId = sandboxId || "sbx-default";
    const cliResult = flociCli.execute(`floci iam list-users --provider ${this.provider}`, {
      sandboxId: sId,
      provider: this.provider
    });
    const pgUsers = db.listIamUsers(sId, this.provider);
    if (pgUsers && pgUsers.length > 0) {
      return pgUsers;
    }
    if (cliResult.data?.users && Array.isArray(cliResult.data.users)) {
      return cliResult.data.users;
    }
    return flociRuntime.listIamUsers(sId, this.provider);
  }
  /**
   * Create an IAM user in the student sandbox interfacing with the Floci CLI and persisting to PostgreSQL.
   */
  async createUser(sandboxId, username, options) {
    const sId = sandboxId || "sbx-default";
    const pwd = options?.password || "NeoCloud@Pass2026";
    const pols = Array.isArray(options?.policies) ? options.policies : options?.roles && options.roles.length > 0 ? [] : this.provider === "aws" ? ["AdministratorAccess"] : this.provider === "azure" ? ["Contributor"] : ["roles/viewer"];
    const groups = options?.groups || ["Developers"];
    const roles = options?.roles || [];
    const inlinePolicies = options?.inlinePolicies || [];
    const policiesArg = pols.join(",");
    const rolesArg = roles.join(",");
    const cliCommand = `floci iam create-user --user-name "${username}" --provider ${this.provider} --password "${pwd}" --policies "${policiesArg}" --roles "${rolesArg}"`;
    const cliResult = flociCli.execute(cliCommand, {
      sandboxId: sId,
      provider: this.provider
    });
    let pgUser = db.getIamUserByUsername(username, this.provider, sId);
    if (!pgUser) {
      pgUser = db.createIamUser({
        username,
        provider: this.provider,
        sandboxId: sId,
        password: pwd,
        policies: pols,
        roles,
        inlinePolicies,
        groups,
        generateKeys: options?.generateKeys !== false
      });
    } else {
      if (roles.length > 0) {
        db.updateIamUserRoles(pgUser.id, roles);
      }
      if (Array.isArray(options?.policies)) {
        db.updateIamUserPolicies(pgUser.id, pols);
      }
      pgUser = db.getIamUserById(pgUser.id) || pgUser;
    }
    flociRuntime.createIamUser(sId, username, this.provider, {
      password: pwd,
      policies: pols,
      groups,
      generateKeys: options?.generateKeys !== false
    });
    db.insertAuditLog({
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      actorId: "iam-adapter",
      action: "IAM_USER_CREATED",
      target: username,
      status: "SUCCESS",
      details: {
        provider: this.provider,
        sandboxId: sId,
        cliExecuted: true,
        cliExitCode: cliResult.exitCode,
        arn: pgUser.arn,
        accessKeyId: pgUser.accessKeyId
      }
    });
    return pgUser;
  }
  /**
   * Delete an IAM user from the student sandbox via Floci CLI and PostgreSQL database.
   */
  async deleteUser(sandboxId, usernameOrId) {
    const sId = sandboxId || "sbx-default";
    const cliResult = flociCli.execute(`floci iam delete-user --user-name "${usernameOrId}"`, {
      sandboxId: sId,
      provider: this.provider
    });
    const dbDeleted = db.deleteIamUser(usernameOrId, sId);
    const state = flociRuntime.getSandboxState(sId);
    if (state) {
      state.iamUsers.delete(usernameOrId);
      for (const [key, user] of state.iamUsers.entries()) {
        if (user.id === usernameOrId || user.username === usernameOrId) {
          state.iamUsers.delete(key);
        }
      }
    }
    db.insertAuditLog({
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      actorId: "iam-adapter",
      action: "IAM_USER_DELETED",
      target: usernameOrId,
      status: dbDeleted || cliResult.exitCode === 0 ? "SUCCESS" : "FAILED",
      details: {
        provider: this.provider,
        sandboxId: sId,
        cliExecuted: true,
        cliExitCode: cliResult.exitCode,
        dbDeleted
      }
    });
    return dbDeleted || cliResult.exitCode === 0;
  }
  /**
   * Get an IAM user by username or ID
   */
  async getUser(sandboxId, usernameOrId) {
    const sId = sandboxId || "sbx-default";
    let user = db.getIamUserByUsername(usernameOrId, this.provider, sId);
    if (!user) {
      user = db.getIamUserById(usernameOrId);
    }
    if (user) return user;
    const cliResult = flociCli.execute(`floci iam get-user --user-name "${usernameOrId}"`, {
      sandboxId: sId,
      provider: this.provider
    });
    if (cliResult.data && cliResult.exitCode === 0) {
      return cliResult.data;
    }
    return null;
  }
  /**
   * Create programmatic API access keys for an IAM user
   */
  async createAccessKey(sandboxId, usernameOrId) {
    const sId = sandboxId || "sbx-default";
    const user = await this.getUser(sId, usernameOrId);
    if (!user) return null;
    flociCli.execute(`floci iam create-access-key --user-name "${user.username}"`, {
      sandboxId: sId,
      provider: this.provider
    });
    const keys = db.createAccessKey(user.id);
    return keys;
  }
  /**
   * Attach permission policy to an IAM user
   */
  async attachPolicy(sandboxId, username, policyName) {
    const sId = sandboxId || "sbx-default";
    flociCli.execute(`floci iam attach-policy --user-name "${username}" --policy "${policyName}"`, {
      sandboxId: sId,
      provider: this.provider
    });
    const user = await this.getUser(sId, username);
    if (!user) return false;
    const policies = Array.from(/* @__PURE__ */ new Set([...user.attachedPolicies, policyName]));
    return db.updateIamUserPolicies(user.id, policies);
  }
  /**
   * Attach IAM role to an IAM user
   */
  async attachRole(userId, roleName) {
    return db.attachRoleToUser(userId, roleName);
  }
  /**
   * Detach IAM role from an IAM user
   */
  async detachRole(userId, roleName) {
    return db.detachRoleFromUser(userId, roleName);
  }
  /**
   * Add inline policy to an IAM user
   */
  async addInlinePolicy(userId, inlinePolicy) {
    return db.addInlinePolicyToUser(userId, inlinePolicy);
  }
  /**
   * Delete inline policy from an IAM user
   */
  async deleteInlinePolicy(userId, policyName) {
    return db.deleteInlinePolicyFromUser(userId, policyName);
  }
}
const awsIamAdapter = new IamAdapter("aws");
const azureIamAdapter = new IamAdapter("azure");
const gcpIamAdapter = new IamAdapter("gcp");
const ociIamAdapter = new IamAdapter("oci");
export {
  IamAdapter,
  awsIamAdapter,
  azureIamAdapter,
  gcpIamAdapter,
  ociIamAdapter
};
