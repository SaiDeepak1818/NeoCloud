import { db } from "../db.js";
import { flociRuntime } from "./runtimeState.js";
import { sandboxManager } from "../sandboxManager.js";
class FlociCliEngine {
  execute(commandLine, ctx) {
    const trimmed = commandLine.trim();
    if (!trimmed) {
      return { output: "", exitCode: 0 };
    }
    const args = this.tokenize(trimmed);
    if (args[0]?.toLowerCase() === "floci") {
      args.shift();
    }
    if (args.length === 0 || args[0] === "--help" || args[0] === "-h" || args[0] === "help") {
      return { output: this.renderHelp(), exitCode: 0 };
    }
    const command = args[0].toLowerCase();
    switch (command) {
      case "status":
      case "health":
        return this.handleStatus(ctx);
      case "db":
        return this.handleDbCommand(args.slice(1));
      case "iam":
        return this.handleIamCommand(args.slice(1), ctx);
      case "auth":
        return this.handleAuthCommand(args.slice(1));
      case "sandbox":
      case "sandboxes":
        return this.handleSandboxCommand(args.slice(1), ctx);
      case "compute":
        return this.handleComputeCommand(args.slice(1), ctx);
      case "storage":
        return this.handleStorageCommand(args.slice(1), ctx);
      case "network":
        return this.handleNetworkCommand(args.slice(1), ctx);
      case "version":
      case "--version":
      case "-v":
        return {
          output: `\x1B[1;36mFloci Cloud CLI v2026.4.2-enterprise\x1B[0m\r
Attached DB: PostgreSQL 16.0 (Relational Database & WAL Persistence)\r
Active Floci Runtime: Multi-Cloud Emulation Engine (AWS, Azure, GCP, OCI)\r
`,
          exitCode: 0
        };
      default:
        return {
          output: `\x1B[31mfloci: unknown command '${command}'. Type 'floci --help' for available commands.\x1B[0m\r
`,
          exitCode: 1
        };
    }
  }
  handleStatus(ctx) {
    const dbStat = db.getDbStatus();
    const out = [
      "\r\n\x1B[1;36m=== FLOCI MULTI-CLOUD EMULATOR CLUSTER STATUS ===\x1B[0m",
      `Timestamp: ${(/* @__PURE__ */ new Date()).toISOString()}`,
      `Current Sandbox: ${ctx.sandboxId} (${ctx.provider.toUpperCase()})`,
      "",
      "\x1B[1mEmulator Endpoints:\x1B[0m",
      "  \x1B[32m\u25CF\x1B[0m Floci AWS Runtime:    http://floci-aws:4566      \x1B[32mONLINE\x1B[0m (latency: 1ms)",
      "  \x1B[32m\u25CF\x1B[0m Floci Azure Runtime:  http://floci-azure:4577    \x1B[32mONLINE\x1B[0m (latency: 1ms)",
      "  \x1B[32m\u25CF\x1B[0m Floci GCP Runtime:    http://floci-gcp:4588      \x1B[32mONLINE\x1B[0m (latency: 2ms)",
      "  \x1B[32m\u25CF\x1B[0m Floci OCI Runtime:    http://floci-oci:4599      \x1B[32mONLINE\x1B[0m (latency: 2ms)",
      "",
      "\x1B[1mPersistent Database Connection:\x1B[0m",
      `  \x1B[32m\u25CF\x1B[0m Engine:   ${dbStat.dbType}`,
      `  \x1B[32m\u25CF\x1B[0m File:     ${dbStat.dbPath}`,
      `  \x1B[32m\u25CF\x1B[0m Status:   ATTACHED & SYNCHRONIZED`,
      `  \x1B[32m\u25CF\x1B[0m Records:  ${dbStat.userCount} platform users, ${dbStat.iamUserCount} IAM identities, ${dbStat.sandboxCount} sandboxes`,
      ""
    ].join("\r\n");
    return { output: out + "\r\n", exitCode: 0, data: { db: dbStat } };
  }
  handleDbCommand(args) {
    const sub = args[0]?.toLowerCase();
    if (!sub || sub === "status" || sub === "info") {
      const stats = db.getDbStatus();
      const out = [
        "\r\n\x1B[1;36m=== NEOCLOUD PERSISTENT DATABASE STATUS ===\x1B[0m",
        `  Connected:         \x1B[32mYES (true)\x1B[0m`,
        `  Database Driver:   PostgreSQL 16.0 (Relational Database Engine)`,
        `  Database Location: ${stats.dbPath}`,
        `  Total Users:       ${stats.userCount}`,
        `  Total IAM Users:   ${stats.iamUserCount}`,
        `  Total Sandboxes:   ${stats.sandboxCount}`,
        `  Audit Log Entries: ${stats.auditLogCount}`,
        `  Lab Submissions:   ${stats.submissionCount}`,
        ""
      ].join("\r\n");
      return { output: out, exitCode: 0, data: stats };
    }
    if (sub === "tables") {
      const out = [
        "Database Tables in PostgreSQL:",
        "  - users (id UUID, email VARCHAR, name VARCHAR, password_hash VARCHAR, role VARCHAR, institution_id VARCHAR, created_at TIMESTAMP)",
        "  - iam_users (id VARCHAR, username VARCHAR, password VARCHAR, provider VARCHAR, sandbox_id VARCHAR, access_key_id VARCHAR, secret_access_key VARCHAR, attached_policies JSONB, user_groups JSONB, status VARCHAR, arn VARCHAR, last_login TIMESTAMP, created_at TIMESTAMP)",
        "  - sandboxes (sandbox_id VARCHAR, student_id VARCHAR, provider VARCHAR, worker_id VARCHAR, mode VARCHAR, status VARCHAR, lab_id VARCHAR, exam_id VARCHAR, duration_minutes INT, created_at TIMESTAMP, expires_at TIMESTAMP)",
        "  - audit_logs (id VARCHAR, timestamp TIMESTAMP, actor_id VARCHAR, action VARCHAR, target VARCHAR, status VARCHAR, details JSONB)",
        "  - lab_submissions (id VARCHAR, lab_id VARCHAR, student_id VARCHAR, sandbox_id VARCHAR, total_score INT, max_score INT, percentage NUMERIC, passed BOOLEAN, results JSONB, submitted_at TIMESTAMP)",
        ""
      ].join("\r\n");
      return { output: out, exitCode: 0 };
    }
    return { output: `\x1B[33mUsage: floci db [status|tables]\x1B[0m\r
`, exitCode: 1 };
  }
  handleIamCommand(args, ctx) {
    const sub = args[0]?.toLowerCase();
    if (!sub || sub === "help" || sub === "--help") {
      const help = [
        "\r\n\x1B[1mFloci IAM CLI Subcommands:\x1B[0m",
        "  \x1B[36mfloci iam list-users\x1B[0m [--provider <p>]",
        "  \x1B[36mfloci iam create-user\x1B[0m --user-name <name> [--password <pwd>] [--policies <p1,p2>] [--provider <p>]",
        "  \x1B[36mfloci iam get-user\x1B[0m --user-name <name>",
        "  \x1B[36mfloci iam create-access-key\x1B[0m --user-name <name>",
        "  \x1B[36mfloci iam attach-policy\x1B[0m --user-name <name> --policy <name>",
        "  \x1B[36mfloci iam delete-user\x1B[0m --user-name <name>",
        "  \x1B[36mfloci iam login\x1B[0m --username <name> --password <pwd>",
        ""
      ].join("\r\n");
      return { output: help, exitCode: 0 };
    }
    if (sub === "list-users") {
      const providerFlag = this.getFlag(args, "--provider");
      const users = db.listIamUsers(ctx.sandboxId, providerFlag);
      if (users.length === 0) {
        return {
          output: `\x1B[90m(No IAM users found for sandbox '${ctx.sandboxId}'). Use 'floci iam create-user --user-name <name>' to create one.\x1B[0m\r
`,
          exitCode: 0,
          data: { users: [] }
        };
      }
      const tableRows = users.map((u) => ({
        Username: u.username,
        UserId: u.id,
        Provider: u.provider.toUpperCase(),
        Policies: u.attachedPolicies.join(", "),
        AccessKey: u.accessKeyId || "None",
        Console: u.hasConsoleAccess ? "Enabled" : "No",
        CreateDate: String(u.createdAt || "").slice(0, 19).replace("T", " ")
      }));
      const out = [
        "\r\n\x1B[1;36mIAM IDENTITIES (Attached Database: PostgreSQL / iam_users table)\x1B[0m",
        "USER NAME          ID               PROVIDER   ACCESS KEY            CONSOLE   POLICIES",
        "-------------------------------------------------------------------------------------------------",
        ...users.map((u) => {
          const name = u.username.padEnd(18).slice(0, 18);
          const id = u.id.padEnd(16).slice(0, 16);
          const prov = u.provider.toUpperCase().padEnd(10).slice(0, 10);
          const key = (u.accessKeyId || "none").padEnd(21).slice(0, 21);
          const consoleAccess = (u.hasConsoleAccess ? "Enabled" : "Disabled").padEnd(9);
          const pol = u.attachedPolicies.slice(0, 2).join(", ");
          return `${name} ${id} ${prov} ${key} ${consoleAccess} ${pol}`;
        }),
        "",
        `Total: ${users.length} identity user(s)\r
`
      ].join("\r\n");
      return { output: out, exitCode: 0, data: { users } };
    }
    if (sub === "create-user") {
      const username = this.getFlag(args, "--user-name") || this.getFlag(args, "-u");
      if (!username) {
        return {
          output: "\x1B[31mError: --user-name is required. Example: floci iam create-user --user-name dev-alice\x1B[0m\r\n",
          exitCode: 1
        };
      }
      const provider = this.getFlag(args, "--provider") || ctx.provider || "aws";
      const password = this.getFlag(args, "--password") || this.getFlag(args, "-p") || "NeoCloud@Pass2026";
      const rolesStr = this.getFlag(args, "--roles") || this.getFlag(args, "-r");
      const roles = rolesStr ? rolesStr.split(",").map((s) => s.trim()).filter(Boolean) : [];
      const policiesStr = this.getFlag(args, "--policies");
      const policies = policiesStr !== void 0 ? policiesStr.split(",").map((s) => s.trim()).filter(Boolean) : roles.length > 0 ? [] : ["AdministratorAccess"];
      const created = db.createIamUser({
        username,
        provider,
        sandboxId: ctx.sandboxId,
        password,
        policies,
        roles,
        generateKeys: true
      });
      flociRuntime.createIamUser(ctx.sandboxId, username, provider, { password, policies });
      db.insertAuditLog({
        id: `log-${Date.now()}`,
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        actorId: ctx.studentId || "cli-user",
        action: "IAM_USER_CREATED",
        target: username,
        status: "SUCCESS",
        details: { provider, policies, accessKeyId: created.accessKeyId }
      });
      const jsonOutput = {
        User: {
          Path: "/",
          UserName: created.username,
          UserId: created.id,
          Arn: created.arn,
          CreateDate: created.createdAt
        },
        AccessKey: {
          UserName: created.username,
          AccessKeyId: created.accessKeyId,
          Status: "Active",
          SecretAccessKey: created.rawSecretKey,
          CreateDate: created.createdAt
        },
        LoginProfile: {
          UserName: created.username,
          PasswordResetRequired: false,
          ConsoleLoginEnabled: true,
          DefaultPassword: password
        },
        AttachedPolicies: created.attachedPolicies
      };
      const out = [
        "\r\n\x1B[1;32m\u2713 Successfully created IAM User and saved to persistent database!\x1B[0m",
        `\x1B[1mARN:\x1B[0m               ${created.arn}`,
        `\x1B[1mUser ID:\x1B[0m           ${created.id}`,
        `\x1B[1mUser Name:\x1B[0m         ${created.username}`,
        `\x1B[1mAccess Key ID:\x1B[0m     \x1B[36m${created.accessKeyId}\x1B[0m`,
        `\x1B[1mSecret Access Key:\x1B[0m \x1B[33m${created.rawSecretKey}\x1B[0m`,
        `\x1B[1mConsole Password:\x1B[0m  \x1B[35m${password}\x1B[0m`,
        `\x1B[1mAttached Policies:\x1B[0m ${created.attachedPolicies.join(", ")}`,
        "",
        "\x1B[90mCredentials saved in PostgreSQL db (iam_users table). Ready for console login.\x1B[0m",
        ""
      ].join("\r\n");
      return { output: out, exitCode: 0, data: jsonOutput };
    }
    if (sub === "get-user") {
      const username = this.getFlag(args, "--user-name") || this.getFlag(args, "-u") || args[1];
      if (!username) {
        return { output: "\x1B[31mError: --user-name is required.\x1B[0m\r\n", exitCode: 1 };
      }
      const user = db.getIamUserByUsername(username, void 0, ctx.sandboxId);
      if (!user) {
        return { output: `\x1B[31mNoSuchEntity: The user with name ${username} cannot be found.\x1B[0m\r
`, exitCode: 1 };
      }
      const out = {
        User: {
          UserName: user.username,
          UserId: user.id,
          Arn: user.arn,
          CreateDate: user.createdAt,
          AccessKeyId: user.accessKeyId || null,
          AttachedPolicies: user.attachedPolicies,
          Groups: user.groups,
          Status: user.status
        }
      };
      return { output: `${JSON.stringify(out, null, 2)}\r
`, exitCode: 0, data: user };
    }
    if (sub === "create-access-key") {
      const username = this.getFlag(args, "--user-name") || this.getFlag(args, "-u") || args[1];
      if (!username) {
        return { output: "\x1B[31mError: --user-name is required.\x1B[0m\r\n", exitCode: 1 };
      }
      const user = db.getIamUserByUsername(username, void 0, ctx.sandboxId);
      if (!user) {
        return { output: `\x1B[31mUser '${username}' not found in database.\x1B[0m\r
`, exitCode: 1 };
      }
      const newKey = db.createAccessKey(user.id);
      if (!newKey) {
        return { output: "\x1B[31mFailed to generate access key.\x1B[0m\r\n", exitCode: 1 };
      }
      const out = {
        AccessKey: {
          UserName: user.username,
          AccessKeyId: newKey.accessKeyId,
          Status: "Active",
          SecretAccessKey: newKey.secretAccessKey,
          CreateDate: (/* @__PURE__ */ new Date()).toISOString()
        }
      };
      return {
        output: `\x1B[32m${JSON.stringify(out, null, 2)}\x1B[0m\r
`,
        exitCode: 0,
        data: out
      };
    }
    if (sub === "attach-policy") {
      const username = this.getFlag(args, "--user-name") || this.getFlag(args, "-u");
      const policy = this.getFlag(args, "--policy") || this.getFlag(args, "--policy-arn") || args[2];
      if (!username || !policy) {
        return { output: "\x1B[31mError: --user-name and --policy required.\x1B[0m\r\n", exitCode: 1 };
      }
      const user = db.getIamUserByUsername(username, void 0, ctx.sandboxId);
      if (!user) {
        return { output: `\x1B[31mUser '${username}' not found.\x1B[0m\r
`, exitCode: 1 };
      }
      const policies = Array.from(/* @__PURE__ */ new Set([...user.attachedPolicies, policy]));
      db.updateIamUserPolicies(user.id, policies);
      return { output: `\x1B[32mSuccessfully attached policy '${policy}' to user '${username}'.\x1B[0m\r
`, exitCode: 0 };
    }
    if (sub === "delete-user") {
      const username = this.getFlag(args, "--user-name") || this.getFlag(args, "-u") || args[1];
      if (!username) {
        return { output: "\x1B[31mError: --user-name is required.\x1B[0m\r\n", exitCode: 1 };
      }
      const deleted = db.deleteIamUser(username, ctx.sandboxId);
      if (deleted) {
        return { output: `\x1B[32mIAM user '${username}' deleted from PostgreSQL database.\x1B[0m\r
`, exitCode: 0 };
      } else {
        return { output: `\x1B[31mUser '${username}' not found.\x1B[0m\r
`, exitCode: 1 };
      }
    }
    if (sub === "login") {
      const username = this.getFlag(args, "--username") || this.getFlag(args, "-u");
      const password = this.getFlag(args, "--password") || this.getFlag(args, "-p");
      if (!username || !password) {
        return { output: "\x1B[31mUsage: floci iam login --username <name> --password <pwd>\x1B[0m\r\n", exitCode: 1 };
      }
      const loggedIn = db.verifyIamLogin({ username, password, sandboxId: ctx.sandboxId });
      if (!loggedIn) {
        return { output: "\x1B[31mAuthentication failed: Invalid IAM username or password.\x1B[0m\r\n", exitCode: 1 };
      }
      const out = [
        `\x1B[32m\u2713 Successfully authenticated as IAM User: ${loggedIn.username}\x1B[0m`,
        `  ARN:        ${loggedIn.arn}`,
        `  Policies:   ${loggedIn.attachedPolicies.join(", ")}`,
        `  Session:    TOKEN-IAM-${loggedIn.id}-${Date.now()}`,
        ""
      ].join("\r\n");
      return { output: out, exitCode: 0, data: { user: loggedIn } };
    }
    return { output: `\x1B[33mUnknown iam subcommand '${sub}'. Type 'floci iam help'\x1B[0m\r
`, exitCode: 1 };
  }
  handleAuthCommand(args) {
    const sub = args[0]?.toLowerCase();
    if (sub === "login") {
      const email = this.getFlag(args, "--email") || this.getFlag(args, "-e");
      const password = this.getFlag(args, "--password") || this.getFlag(args, "-p");
      if (!email || !password) {
        return { output: "Usage: floci auth login --email <email> --password <password>\r\n", exitCode: 1 };
      }
      const user = db.verifyPassword(email, password);
      if (!user) {
        return { output: "\x1B[31mAuthentication failed: Invalid credentials.\x1B[0m\r\n", exitCode: 1 };
      }
      return {
        output: `\x1B[32mLogged in as ${user.name} (${user.email}) - Role: ${user.role}\x1B[0m\r
`,
        exitCode: 0,
        data: { user, token: `jwt-token-${user.id}` }
      };
    }
    if (sub === "users") {
      const users = db.listUsers();
      const out = [
        "Registered Platform Users:",
        ...users.map((u) => `  - ${u.name} <${u.email}> (${u.role}) ID: ${u.id}`),
        ""
      ].join("\r\n");
      return { output: out, exitCode: 0, data: users };
    }
    return { output: "Usage: floci auth [login|users]\r\n", exitCode: 1 };
  }
  handleSandboxCommand(args, ctx) {
    const sub = args[0]?.toLowerCase();
    if (!sub || sub === "list") {
      const sandboxes = sandboxManager.listSandboxes();
      const out = [
        "\r\n\x1B[1;36mACTIVE STUDENT SANDBOXES\x1B[0m",
        "SANDBOX ID           PROVIDER  STATUS    STUDENT ID   MODE          EXPIRES",
        "-------------------------------------------------------------------------------",
        ...sandboxes.map((s) => {
          const id = s.sandboxId.padEnd(20);
          const prov = s.provider.toUpperCase().padEnd(9);
          const st = s.status.padEnd(9);
          const std = s.studentId.padEnd(12);
          const mode = s.mode.padEnd(13);
          const exp = s.expiresAt.slice(11, 19);
          return `${id} ${prov} ${st} ${std} ${mode} ${exp}`;
        }),
        ""
      ].join("\r\n");
      return { output: out, exitCode: 0, data: sandboxes };
    }
    if (sub === "info") {
      const sId = args[1] || ctx.sandboxId;
      const s = sandboxManager.getSandbox(sId);
      if (!s) return { output: `Sandbox '${sId}' not found.\r
`, exitCode: 1 };
      return { output: `${JSON.stringify(s, null, 2)}\r
`, exitCode: 0, data: s };
    }
    return { output: "Usage: floci sandbox [list|info]\r\n", exitCode: 1 };
  }
  handleComputeCommand(args, ctx) {
    const sub = args[0]?.toLowerCase();
    if (!sub || sub === "list") {
      const list = flociRuntime.listInstances(ctx.sandboxId);
      const out = [
        `\r
Compute Instances in sandbox '${ctx.sandboxId}':`,
        ...list.map((i) => `  [${i.status.toUpperCase()}] ${i.id} - ${i.name} (${i.instanceType}) IP: ${i.privateIp}`),
        list.length === 0 ? "  (No compute instances provisioned)" : "",
        ""
      ].join("\r\n");
      return { output: out, exitCode: 0, data: list };
    }
    return { output: "Usage: floci compute list\r\n", exitCode: 1 };
  }
  handleStorageCommand(args, ctx) {
    const sub = args[0]?.toLowerCase();
    if (!sub || sub === "list") {
      const buckets = flociRuntime.listBuckets(ctx.sandboxId);
      const out = [
        `\r
\x1B[1;36mFloci S3 Emulation Engine - Buckets in sandbox '${ctx.sandboxId}':\x1B[0m`,
        "BUCKET NAME                    REGION         OBJECTS  SIZE (BYTES)  STORAGE CLASS",
        "----------------------------------------------------------------------------------",
        ...buckets.map((b) => {
          const name = b.name.padEnd(30);
          const reg = b.region.padEnd(14);
          const obj = String(b.objectsCount).padEnd(8);
          const sz = String(b.totalSizeBytes).padEnd(13);
          const sc = b.storageClass;
          return `${name} ${reg} ${obj} ${sz} ${sc}`;
        }),
        buckets.length === 0 ? "  (No storage buckets created yet. Run: floci storage create-bucket --name <name>)" : "",
        ""
      ].join("\r\n");
      return { output: out, exitCode: 0, data: buckets };
    }
    if (sub === "check-name") {
      const name = this.getFlag(args, "--name") || this.getFlag(args, "-n") || args[1];
      if (!name) return { output: "\x1B[31mUsage: floci storage check-name --name <bucket-name>\x1B[0m\r\n", exitCode: 1 };
      const res = flociRuntime.validateBucketNameGlobally(name, ctx.sandboxId);
      if (!res.valid) {
        return {
          output: `\x1B[31m\u2716 Bucket name "${name}" is INVALID / UNAVAILABLE:\x1B[0m\r
  ${res.error}\r
`,
          exitCode: 1,
          data: res
        };
      }
      return {
        output: `\x1B[32m\u2714 Bucket name "${name}" is GLOBALLY AVAILABLE in Floci S3 namespace.\x1B[0m\r
`,
        exitCode: 0,
        data: res
      };
    }
    if (sub === "create-bucket" || sub === "mb") {
      const name = this.getFlag(args, "--name") || this.getFlag(args, "-n") || args[1];
      const region = this.getFlag(args, "--region") || this.getFlag(args, "-r") || "us-east-1";
      if (!name) return { output: "\x1B[31mUsage: floci storage create-bucket --name <bucket-name> [--region <region>]\x1B[0m\r\n", exitCode: 1 };
      try {
        const bucket = flociRuntime.createBucket(ctx.sandboxId, {
          name,
          region,
          provider: ctx.provider
        });
        return {
          output: `\x1B[32m\u2713 Created S3 bucket: s3://${bucket.name} (Region: ${bucket.region})\x1B[0m\r
`,
          exitCode: 0,
          data: bucket
        };
      } catch (err) {
        return {
          output: `\x1B[31mAn error occurred (${err.code || "InvalidBucketName"}): ${err.message}\x1B[0m\r
`,
          exitCode: 1
        };
      }
    }
    if (sub === "delete-bucket" || sub === "rb") {
      const name = this.getFlag(args, "--name") || this.getFlag(args, "-n") || args[1];
      const force = args.includes("--force") || args.includes("-f");
      if (!name) return { output: "\x1B[31mUsage: floci storage delete-bucket --name <bucket-name> [--force]\x1B[0m\r\n", exitCode: 1 };
      try {
        const deleted = flociRuntime.deleteBucket(ctx.sandboxId, name, force);
        if (deleted) {
          return { output: `\x1B[32m\u2713 Deleted S3 bucket: s3://${name}\x1B[0m\r
`, exitCode: 0 };
        } else {
          return { output: `\x1B[31mBucket '${name}' not found in sandbox.\x1B[0m\r
`, exitCode: 1 };
        }
      } catch (err) {
        return { output: `\x1B[31mAn error occurred (${err.code || "DeleteError"}): ${err.message}\x1B[0m\r
`, exitCode: 1 };
      }
    }
    if (sub === "put-object" || sub === "cp") {
      const bucket = this.getFlag(args, "--bucket") || this.getFlag(args, "-b") || args[1];
      const key = this.getFlag(args, "--key") || this.getFlag(args, "-k") || args[2];
      const content = this.getFlag(args, "--content") || this.getFlag(args, "-c") || "Hello from Floci CLI";
      if (!bucket || !key) {
        return { output: "Usage: floci storage put-object --bucket <name> --key <path> --content <text>\r\n", exitCode: 1 };
      }
      const obj = flociRuntime.putObject(ctx.sandboxId, bucket, { key, content });
      if (!obj) {
        return { output: `\x1B[31mBucket '${bucket}' not found.\x1B[0m\r
`, exitCode: 1 };
      }
      return {
        output: `\x1B[32m\u2713 Stored object 's3://${bucket}/${key}' (${obj.sizeBytes} bytes, ETag: ${obj.eTag})\x1B[0m\r
`,
        exitCode: 0,
        data: obj
      };
    }
    if (sub === "get-object") {
      const bucket = this.getFlag(args, "--bucket") || this.getFlag(args, "-b") || args[1];
      const key = this.getFlag(args, "--key") || this.getFlag(args, "-k") || args[2];
      if (!bucket || !key) {
        return { output: "Usage: floci storage get-object --bucket <name> --key <path>\r\n", exitCode: 1 };
      }
      const item = flociRuntime.getObject(ctx.sandboxId, bucket, key);
      if (!item) {
        return { output: `\x1B[31mObject '${key}' not found in bucket '${bucket}'.\x1B[0m\r
`, exitCode: 1 };
      }
      const out = [
        `\x1B[1;36m=== OBJECT: s3://${bucket}/${key} ===\x1B[0m`,
        `Size:         ${item.object.sizeBytes} bytes`,
        `Content-Type: ${item.object.contentType}`,
        `ETag:         ${item.object.eTag}`,
        `LastModified: ${item.object.lastModified}`,
        "",
        "\x1B[32m--- Content Payload ---\x1B[0m",
        item.content.length > 500 ? item.content.slice(0, 500) + "... (truncated)" : item.content,
        ""
      ].join("\r\n");
      return { output: out, exitCode: 0, data: item };
    }
    if (sub === "delete-object" || sub === "rm") {
      const bucket = this.getFlag(args, "--bucket") || this.getFlag(args, "-b") || args[1];
      const key = this.getFlag(args, "--key") || this.getFlag(args, "-k") || args[2];
      if (!bucket || !key) {
        return { output: "Usage: floci storage delete-object --bucket <name> --key <path>\r\n", exitCode: 1 };
      }
      const deleted = flociRuntime.deleteObject(ctx.sandboxId, bucket, key);
      if (deleted) {
        return { output: `\x1B[32m\u2713 Detached and deleted object 's3://${bucket}/${key}'\x1B[0m\r
`, exitCode: 0 };
      }
      return { output: `\x1B[31mObject '${key}' not found in bucket '${bucket}'.\x1B[0m\r
`, exitCode: 1 };
    }
    return {
      output: [
        "Usage: floci storage <subcommand> [flags]",
        "Subcommands:",
        "  list                               List all buckets in active sandbox",
        "  check-name --name <name>           Verify global S3 uniqueness & format rules",
        "  create-bucket --name <name>        Create S3 bucket with global uniqueness check",
        "  delete-bucket --name <name>        Delete an empty bucket (use --force to override)",
        "  put-object --bucket <b> --key <k>  Upload object to S3 bucket",
        "  get-object --bucket <b> --key <k>  Retrieve and preview object content",
        "  delete-object --bucket <b> --key <k> Detach and remove object from bucket"
      ].join("\r\n") + "\r\n",
      exitCode: 1
    };
  }
  handleNetworkCommand(args, ctx) {
    const sub = args[0]?.toLowerCase();
    if (!sub || sub === "list") {
      const vpcs = flociRuntime.listVpcs(ctx.sandboxId);
      const out = [
        `\r
VPCs/Networks in sandbox '${ctx.sandboxId}':`,
        ...vpcs.map((v) => `  - ${v.id}: ${v.name} [CIDR: ${v.cidrBlock}] subnets: ${v.subnets.length}`),
        ""
      ].join("\r\n");
      return { output: out, exitCode: 0, data: vpcs };
    }
    return { output: "Usage: floci network list\r\n", exitCode: 1 };
  }
  renderHelp() {
    return [
      "\r\n\x1B[1;36m=== NeoCloud Floci Unified Cloud CLI ===\x1B[0m",
      "The multi-cloud emulator CLI interacting with Floci runtimes and persistent database.",
      "",
      "\x1B[1mUsage:\x1B[0m floci <command> [subcommand] [flags]",
      "",
      "\x1B[1mCommands:\x1B[0m",
      "  \x1B[36mfloci status\x1B[0m                     Display Floci emulator endpoints and DB status",
      "  \x1B[36mfloci db [status|tables]\x1B[0m         Inspect attached SQLite database (/database/neocloud.sqlite)",
      "  \x1B[36mfloci iam list-users\x1B[0m             List IAM users in persistent database & runtime",
      "  \x1B[36mfloci iam create-user\x1B[0m            Create IAM user with credentials and attached policies",
      "  \x1B[36mfloci iam get-user\x1B[0m               Show IAM user details, ARN, and policies",
      "  \x1B[36mfloci iam create-access-key\x1B[0m      Generate programmatic access key & secret key",
      "  \x1B[36mfloci iam attach-policy\x1B[0m          Attach permission policy to an IAM user",
      "  \x1B[36mfloci iam delete-user\x1B[0m            Remove IAM user from database and sandbox",
      "  \x1B[36mfloci iam login\x1B[0m                  Authenticate as an IAM user against database",
      "  \x1B[36mfloci sandbox list\x1B[0m               List active student cloud sandboxes",
      "  \x1B[36mfloci compute list\x1B[0m               List provisioned virtual machines/instances",
      "  \x1B[36mfloci storage list\x1B[0m               List object storage buckets",
      "  \x1B[36mfloci network list\x1B[0m               List VPCs, subnets, and security groups",
      "  \x1B[36mfloci auth [login|users]\x1B[0m         Platform user authentication commands",
      "  \x1B[36mfloci version\x1B[0m                    Show CLI and runtime version",
      "",
      "\x1B[90mTip: You can also run standard native commands: aws, az, gcloud, oci\x1B[0m",
      ""
    ].join("\r\n");
  }
  tokenize(str) {
    const tokens = [];
    let current = "";
    let inQuotes = false;
    let quoteChar = "";
    for (let i = 0; i < str.length; i++) {
      const char = str[i];
      if ((char === '"' || char === "'") && (!inQuotes || char === quoteChar)) {
        inQuotes = !inQuotes;
        quoteChar = inQuotes ? char : "";
      } else if (char === " " && !inQuotes) {
        if (current.length > 0) {
          tokens.push(current);
          current = "";
        }
      } else {
        current += char;
      }
    }
    if (current.length > 0) {
      tokens.push(current);
    }
    return tokens;
  }
  getFlag(args, flag) {
    const idx = args.indexOf(flag);
    if (idx !== -1 && idx + 1 < args.length && !args[idx + 1].startsWith("-")) {
      return args[idx + 1];
    }
    return void 0;
  }
}
const flociCli = new FlociCliEngine();
export {
  FlociCliEngine,
  flociCli
};
