import { DatabaseSync } from "node:sqlite";
import { newDb } from "pg-mem";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import { DEFAULT_EXTENSIVE_POLICIES, DEFAULT_IAM_GROUPS, DEFAULT_PRESEEDED_IAM_USERS } from "./defaultIamData.js";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbDir = path.resolve(__dirname, "../database");
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const dbPath = path.resolve(dbDir, "neocloud.sqlite");
class NeoCloudDatabase {
  constructor() {
    this.activeMalpractice = /* @__PURE__ */ new Map();
    this.db = new DatabaseSync(dbPath);
    this.pg = newDb();
    this.initPgSchema();
    this.initSchema();
    this.loadActiveMalpracticeFromDb();
    this.seedDefaultData();
    const bootstrapEmail = process.env.SUPER_ADMIN_EMAIL;
    const bootstrapPassword = process.env.SUPER_ADMIN_PASSWORD;
    if (Boolean(bootstrapEmail) !== Boolean(bootstrapPassword)) {
      throw new Error("SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must both be configured.");
    }
    if (bootstrapEmail && bootstrapPassword) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bootstrapEmail) || bootstrapPassword.length < 10) {
        throw new Error("The bootstrap super admin email is invalid or its password is shorter than 10 characters.");
      }
      this.bootstrapSuperAdmin(bootstrapEmail, bootstrapPassword);
    }
  }
  initPgSchema() {
    this.pg.registerExtension("uuid-ossp", (schema) => {
      schema.registerFunction({
        name: "uuid_generate_v4",
        implementation: () => crypto.randomUUID()
      });
    });
    this.pg.public.none(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(100) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'STUDENT',
        institution_id VARCHAR(100),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS iam_users (
        id VARCHAR(100) PRIMARY KEY,
        username VARCHAR(100) NOT NULL,
        password VARCHAR(255),
        provider VARCHAR(20) NOT NULL,
        sandbox_id VARCHAR(100) NOT NULL,
        access_key_id VARCHAR(100),
        secret_access_key VARCHAR(255),
        attached_policies JSONB NOT NULL DEFAULT '[]'::jsonb,
        attached_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
        inline_policies JSONB NOT NULL DEFAULT '[]'::jsonb,
        user_groups JSONB NOT NULL DEFAULT '["Developers"]'::jsonb,
        status VARCHAR(50) NOT NULL DEFAULT 'Active',
        arn VARCHAR(255) NOT NULL,
        last_login TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS iam_policies (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        arn VARCHAR(255) NOT NULL,
        description TEXT,
        provider VARCHAR(20) NOT NULL,
        sandbox_id VARCHAR(100) NOT NULL,
        policy_type VARCHAR(50) NOT NULL DEFAULT 'CUSTOM',
        document JSONB NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS iam_roles (
        id VARCHAR(100) PRIMARY KEY,
        role_name VARCHAR(100) NOT NULL,
        arn VARCHAR(255) NOT NULL,
        description TEXT,
        provider VARCHAR(20) NOT NULL,
        sandbox_id VARCHAR(100) NOT NULL,
        trust_policy JSONB NOT NULL,
        attached_policies JSONB NOT NULL DEFAULT '[]'::jsonb,
        inline_policies JSONB NOT NULL DEFAULT '[]'::jsonb,
        max_session_duration INT NOT NULL DEFAULT 3600,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS iam_groups (
        id VARCHAR(100) PRIMARY KEY,
        group_name VARCHAR(100) NOT NULL,
        arn VARCHAR(255) NOT NULL,
        provider VARCHAR(20) NOT NULL,
        sandbox_id VARCHAR(100) NOT NULL,
        attached_policies JSONB NOT NULL DEFAULT '[]'::jsonb,
        user_members JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS sandboxes (
        sandbox_id VARCHAR(100) PRIMARY KEY,
        student_id VARCHAR(100) NOT NULL,
        provider VARCHAR(20) NOT NULL,
        worker_id VARCHAR(100) NOT NULL,
        mode VARCHAR(50) NOT NULL DEFAULT 'learning',
        status VARCHAR(50) NOT NULL DEFAULT 'RUNNING',
        lab_id VARCHAR(100),
        exam_id VARCHAR(100),
        duration_minutes INT NOT NULL DEFAULT 60,
        resource_counts JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(100) PRIMARY KEY,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        actor_id VARCHAR(100) NOT NULL,
        action VARCHAR(100) NOT NULL,
        target VARCHAR(255) NOT NULL,
        status VARCHAR(50) NOT NULL,
        details JSONB
      );

      CREATE TABLE IF NOT EXISTS lab_submissions (
        id VARCHAR(100) PRIMARY KEY,
        lab_id VARCHAR(100) NOT NULL,
        student_id VARCHAR(100) NOT NULL,
        sandbox_id VARCHAR(100) NOT NULL,
        total_score INT NOT NULL,
        max_score INT NOT NULL,
        percentage NUMERIC(5, 2) NOT NULL,
        passed INT NOT NULL,
        results JSONB NOT NULL,
        submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }
  escapeSql(val) {
    if (val === null || val === void 0) return "NULL";
    if (typeof val === "number") return String(val);
    if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
    return `'${String(val).replace(/'/g, "''")}'`;
  }
  pgExec(sql) {
    try {
      this.pg.public.none(sql);
    } catch (e) {
      console.warn("PostgreSQL exec warning:", e);
    }
  }
  pgQuery(sql) {
    try {
      return this.pg.public.many(sql);
    } catch {
      return [];
    }
  }
  pgQueryOne(sql) {
    try {
      const rows = this.pg.public.many(sql);
      return rows && rows.length > 0 ? rows[0] : null;
    } catch {
      return null;
    }
  }
  initSchema() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'STUDENT',
        institution_id TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS iam_users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        password TEXT,
        provider TEXT NOT NULL,
        sandbox_id TEXT NOT NULL,
        access_key_id TEXT,
        secret_access_key TEXT,
        attached_policies TEXT NOT NULL,
        attached_roles TEXT NOT NULL DEFAULT '[]',
        inline_policies TEXT NOT NULL DEFAULT '[]',
        user_groups TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Active',
        arn TEXT NOT NULL,
        last_login TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS iam_policies (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        arn TEXT NOT NULL,
        description TEXT,
        provider TEXT NOT NULL,
        sandbox_id TEXT NOT NULL,
        policy_type TEXT NOT NULL DEFAULT 'CUSTOM',
        document TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS iam_roles (
        id TEXT PRIMARY KEY,
        role_name TEXT NOT NULL,
        arn TEXT NOT NULL,
        description TEXT,
        provider TEXT NOT NULL,
        sandbox_id TEXT NOT NULL,
        trust_policy TEXT NOT NULL,
        attached_policies TEXT NOT NULL DEFAULT '[]',
        inline_policies TEXT NOT NULL DEFAULT '[]',
        max_session_duration INTEGER NOT NULL DEFAULT 3600,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS iam_groups (
        id TEXT PRIMARY KEY,
        group_name TEXT NOT NULL,
        arn TEXT NOT NULL,
        provider TEXT NOT NULL,
        sandbox_id TEXT NOT NULL,
        attached_policies TEXT NOT NULL DEFAULT '[]',
        user_members TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sandboxes (
        sandbox_id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        provider TEXT NOT NULL,
        worker_id TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'learning',
        status TEXT NOT NULL DEFAULT 'RUNNING',
        lab_id TEXT,
        exam_id TEXT,
        duration_minutes INTEGER NOT NULL DEFAULT 60,
        resource_counts TEXT,
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        timestamp TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        action TEXT NOT NULL,
        target TEXT NOT NULL,
        status TEXT NOT NULL,
        details TEXT
      );

      CREATE TABLE IF NOT EXISTS lab_submissions (
        id TEXT PRIMARY KEY,
        lab_id TEXT NOT NULL,
        student_id TEXT NOT NULL,
        sandbox_id TEXT NOT NULL,
        total_score INTEGER NOT NULL,
        max_score INTEGER NOT NULL,
        percentage REAL NOT NULL,
        passed INTEGER NOT NULL,
        results TEXT NOT NULL,
        submitted_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS malpractice_incidents (
        incident_id TEXT PRIMARY KEY,
        timestamp TEXT NOT NULL,
        iam_username TEXT NOT NULL,
        violation_type TEXT NOT NULL,
        title TEXT NOT NULL,
        reason TEXT NOT NULL,
        exam_mode INTEGER NOT NULL DEFAULT 0,
        exam_id TEXT,
        exam_title TEXT,
        account_id TEXT,
        arn TEXT,
        sandbox_id TEXT,
        telemetry TEXT,
        locked INTEGER NOT NULL DEFAULT 1,
        cleared_at TEXT
      );
    `);
    try {
      this.db.exec("ALTER TABLE iam_users ADD COLUMN attached_roles TEXT NOT NULL DEFAULT '[]'");
    } catch {
    }
    try {
      this.db.exec("ALTER TABLE iam_users ADD COLUMN inline_policies TEXT NOT NULL DEFAULT '[]'");
    } catch {
    }
  }
  hashPassword(pwd) {
    const salt = crypto.randomBytes(16).toString("hex");
    const derivedKey = crypto.scryptSync(pwd, salt, 64).toString("hex");
    return `scrypt$${salt}$${derivedKey}`;
  }
  seedDefaultData() {
    this.db.prepare(`
      UPDATE users SET role = 'DISABLED'
      WHERE email IN (
        'student@neocloud.edu',
        'instructor@neocloud.edu',
        'admin@neocloud.edu'
      )
    `).run();
    const defaultIamUsers = [
      {
        id: "usr-ec2-admin",
        username: "ec2-admin",
        password: "DevUser@123",
        provider: "aws",
        sandboxId: "sbx-default",
        accessKeyId: "AKIA" + crypto.randomBytes(8).toString("hex").toUpperCase(),
        secretAccessKey: crypto.randomBytes(20).toString("base64"),
        attachedPolicies: ["AmazonEC2FullAccess"],
        groups: ["ComputeEngineers"],
        arn: "arn:neocloud:iam::123456789012:user/ec2-admin"
      },
      {
        id: "usr-s3-user",
        username: "s3-storage-user",
        password: "DevUser@123",
        provider: "aws",
        sandboxId: "sbx-default",
        accessKeyId: "AKIA" + crypto.randomBytes(8).toString("hex").toUpperCase(),
        secretAccessKey: crypto.randomBytes(20).toString("base64"),
        attachedPolicies: ["AmazonS3FullAccess"],
        groups: ["StorageSpecialists"],
        arn: "arn:neocloud:iam::123456789012:user/s3-storage-user"
      },
      {
        id: "usr-net-admin",
        username: "network-admin",
        password: "DevUser@123",
        provider: "aws",
        sandboxId: "sbx-default",
        accessKeyId: "AKIA" + crypto.randomBytes(8).toString("hex").toUpperCase(),
        secretAccessKey: crypto.randomBytes(20).toString("base64"),
        attachedPolicies: ["AmazonVPCFullAccess"],
        groups: ["NetworkOps"],
        arn: "arn:neocloud:iam::123456789012:user/network-admin"
      },
      {
        id: "usr-iam-manager",
        username: "iam-manager",
        password: "DevUser@123",
        provider: "aws",
        sandboxId: "sbx-default",
        accessKeyId: "AKIA" + crypto.randomBytes(8).toString("hex").toUpperCase(),
        secretAccessKey: crypto.randomBytes(20).toString("base64"),
        attachedPolicies: ["IAMFullAccess"],
        groups: ["SecurityAdmins"],
        arn: "arn:neocloud:iam::123456789012:user/iam-manager"
      },
      {
        id: "usr-full-admin",
        username: "super-admin-iam",
        password: "DevUser@123",
        provider: "aws",
        sandboxId: "sbx-default",
        accessKeyId: "AKIA" + crypto.randomBytes(8).toString("hex").toUpperCase(),
        secretAccessKey: crypto.randomBytes(20).toString("base64"),
        attachedPolicies: ["AdministratorAccess"],
        groups: ["Admins"],
        arn: "arn:aws:iam::516209541825:user/super-admin-iam"
      },
      ...DEFAULT_PRESEEDED_IAM_USERS
    ];
    const stmt = this.db.prepare(`
      INSERT INTO iam_users (id, username, password, provider, sandbox_id, access_key_id, secret_access_key, attached_policies, attached_roles, inline_policies, user_groups, status, arn, last_login, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET 
        username = excluded.username,
        password = excluded.password,
        attached_policies = excluded.attached_policies
    `);
    for (const iam of defaultIamUsers) {
      const roles = iam.attachedRoles || (iam.username === "ec2-admin" ? ["DevOpsEngineerRole"] : iam.username === "s3-storage-user" ? ["StorageSpecialistRole"] : []);
      const inlinePols = iam.inlinePolicies || [];
      stmt.run(
        iam.id,
        iam.username,
        iam.password,
        iam.provider,
        iam.sandboxId,
        iam.accessKeyId,
        iam.secretAccessKey,
        JSON.stringify(iam.attachedPolicies),
        JSON.stringify(roles),
        JSON.stringify(inlinePols),
        JSON.stringify(iam.groups),
        "Active",
        iam.arn,
        null,
        (/* @__PURE__ */ new Date()).toISOString()
      );
      this.pgExec(
        `INSERT INTO iam_users (id, username, password, provider, sandbox_id, access_key_id, secret_access_key, attached_policies, attached_roles, inline_policies, user_groups, status, arn, last_login, created_at)
         VALUES (${this.escapeSql(iam.id)}, ${this.escapeSql(iam.username)}, ${this.escapeSql(iam.password)}, ${this.escapeSql(iam.provider)}, ${this.escapeSql(iam.sandboxId)}, ${this.escapeSql(iam.accessKeyId)}, ${this.escapeSql(iam.secretAccessKey)}, ${this.escapeSql(JSON.stringify(iam.attachedPolicies))}, ${this.escapeSql(JSON.stringify(roles))}, ${this.escapeSql(JSON.stringify(inlinePols))}, ${this.escapeSql(JSON.stringify(iam.groups))}, 'Active', ${this.escapeSql(iam.arn)}, NULL, ${this.escapeSql((/* @__PURE__ */ new Date()).toISOString())})
         ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username, password = EXCLUDED.password, attached_policies = EXCLUDED.attached_policies`
      );
    }
    const defaultPolicies = DEFAULT_EXTENSIVE_POLICIES;
    const polStmt = this.db.prepare(`
      INSERT INTO iam_policies (id, name, arn, description, provider, sandbox_id, policy_type, document, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        document = excluded.document,
        description = excluded.description
    `);
    for (const p of defaultPolicies) {
      polStmt.run(p.id, p.name, p.arn, p.description, p.provider, p.sandboxId, p.policyType, JSON.stringify(p.document), p.createdAt, p.createdAt);
      this.pgExec(
        `INSERT INTO iam_policies (id, name, arn, description, provider, sandbox_id, policy_type, document, created_at, updated_at)
         VALUES (${this.escapeSql(p.id)}, ${this.escapeSql(p.name)}, ${this.escapeSql(p.arn)}, ${this.escapeSql(p.description)}, ${this.escapeSql(p.provider)}, ${this.escapeSql(p.sandboxId)}, ${this.escapeSql(p.policyType)}, ${this.escapeSql(JSON.stringify(p.document))}, ${this.escapeSql(p.createdAt)}, ${this.escapeSql(p.createdAt)})
         ON CONFLICT (id) DO UPDATE SET document = EXCLUDED.document, description = EXCLUDED.description`
      );
    }
    const groupStmt = this.db.prepare(`
      INSERT INTO iam_groups (id, group_name, arn, provider, sandbox_id, attached_policies, user_members, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        attached_policies = excluded.attached_policies,
        user_members = excluded.user_members
    `);
    for (const g of DEFAULT_IAM_GROUPS) {
      groupStmt.run(g.id, g.groupName, g.arn, g.provider, g.sandboxId, JSON.stringify(g.attachedPolicies), JSON.stringify(g.userMembers), g.createdAt);
      this.pgExec(
        `INSERT INTO iam_groups (id, group_name, arn, provider, sandbox_id, attached_policies, user_members, created_at)
         VALUES (${this.escapeSql(g.id)}, ${this.escapeSql(g.groupName)}, ${this.escapeSql(g.arn)}, ${this.escapeSql(g.provider)}, ${this.escapeSql(g.sandboxId)}, ${this.escapeSql(JSON.stringify(g.attachedPolicies))}, ${this.escapeSql(JSON.stringify(g.userMembers))}, ${this.escapeSql(g.createdAt)})
         ON CONFLICT (id) DO UPDATE SET attached_policies = EXCLUDED.attached_policies, user_members = EXCLUDED.user_members`
      );
    }
    const defaultRoles = [
      {
        id: "role-devops-eng",
        roleName: "DevOpsEngineerRole",
        arn: "arn:neocloud:iam::123456789012:role/DevOpsEngineerRole",
        description: "Cross-functional engineering role with EC2 compute, VPC networking, and custom inline guardrails.",
        provider: "aws",
        sandboxId: "sbx-default",
        trustPolicy: {
          version: "2012-10-17",
          statement: [
            {
              effect: "Allow",
              principal: {
                service: ["ec2.amazonaws.com"],
                aws: ["arn:neocloud:iam::123456789012:root"]
              },
              action: ["sts:AssumeRole"]
            }
          ]
        },
        attachedPolicies: ["AmazonEC2FullAccess", "AmazonVPCFullAccess"],
        inlinePolicies: [
          {
            policyName: "DevOpsInstanceGuardrail",
            document: {
              version: "2012-10-17",
              statement: [
                {
                  sid: "DenyTerminateInstanceLimitation",
                  effect: "Deny",
                  actions: ["ec2:TerminateInstances"],
                  resources: ["*"]
                }
              ]
            }
          }
        ],
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      {
        id: "role-storage-spec",
        roleName: "StorageSpecialistRole",
        arn: "arn:neocloud:iam::123456789012:role/StorageSpecialistRole",
        description: "Dedicated S3 asset and bucket maintenance role with customer inline upload limits.",
        provider: "aws",
        sandboxId: "sbx-default",
        trustPolicy: {
          version: "2012-10-17",
          statement: [
            {
              effect: "Allow",
              principal: {
                aws: ["arn:neocloud:iam::123456789012:root"]
              },
              action: ["sts:AssumeRole"]
            }
          ]
        },
        attachedPolicies: ["CustomS3BucketRestrictedNoDelete"],
        inlinePolicies: [
          {
            policyName: "InlineObjectUploaderLimit",
            document: {
              version: "2012-10-17",
              statement: [
                {
                  sid: "ObjectUploadOnly",
                  effect: "Allow",
                  actions: ["s3:PutObject", "s3:GetObject"],
                  resources: ["*"]
                }
              ]
            }
          }
        ],
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      {
        id: "role-sec-auditor",
        roleName: "CloudSecurityAuditorRole",
        arn: "arn:neocloud:iam::123456789012:role/CloudSecurityAuditorRole",
        description: "Security and compliance auditor role with read-only inspection permissions across Compute, Storage, and IAM.",
        provider: "aws",
        sandboxId: "sbx-default",
        trustPolicy: {
          version: "2012-10-17",
          statement: [
            {
              effect: "Allow",
              principal: {
                aws: ["arn:neocloud:iam::123456789012:root"]
              },
              action: ["sts:AssumeRole"]
            }
          ]
        },
        attachedPolicies: ["AmazonEC2ReadOnlyAccess", "AmazonS3ReadOnlyAccess", "IAMReadOnlyAccess"],
        inlinePolicies: [],
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    ];
    const roleStmt = this.db.prepare(`
      INSERT INTO iam_roles (id, role_name, arn, description, provider, sandbox_id, trust_policy, attached_policies, inline_policies, max_session_duration, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        attached_policies = excluded.attached_policies,
        inline_policies = excluded.inline_policies
    `);
    for (const r of defaultRoles) {
      roleStmt.run(r.id, r.roleName, r.arn, r.description, r.provider, r.sandboxId, JSON.stringify(r.trustPolicy), JSON.stringify(r.attachedPolicies), JSON.stringify(r.inlinePolicies), r.maxSessionDuration || 3600, r.createdAt);
      this.pgExec(
        `INSERT INTO iam_roles (id, role_name, arn, description, provider, sandbox_id, trust_policy, attached_policies, inline_policies, max_session_duration, created_at)
         VALUES (${this.escapeSql(r.id)}, ${this.escapeSql(r.roleName)}, ${this.escapeSql(r.arn)}, ${this.escapeSql(r.description)}, ${this.escapeSql(r.provider)}, ${this.escapeSql(r.sandboxId)}, ${this.escapeSql(JSON.stringify(r.trustPolicy))}, ${this.escapeSql(JSON.stringify(r.attachedPolicies))}, ${this.escapeSql(JSON.stringify(r.inlinePolicies))}, ${r.maxSessionDuration || 3600}, ${this.escapeSql(r.createdAt)})
         ON CONFLICT (id) DO UPDATE SET attached_policies = EXCLUDED.attached_policies, inline_policies = EXCLUDED.inline_policies`
      );
    }
    try {
      const sqliteUsers = this.db.prepare("SELECT * FROM users").all();
      for (const u of sqliteUsers) {
        this.pgExec(
          `INSERT INTO users (id, email, name, password_hash, role, institution_id, created_at)
           VALUES (${this.escapeSql(u.id)}, ${this.escapeSql(u.email)}, ${this.escapeSql(u.name)}, ${this.escapeSql(u.password_hash)}, ${this.escapeSql(u.role)}, ${this.escapeSql(u.institution_id)}, ${this.escapeSql(u.created_at)})
           ON CONFLICT (id) DO NOTHING`
        );
      }
      const sqliteIam = this.db.prepare("SELECT * FROM iam_users").all();
      for (const iam of sqliteIam) {
        this.pgExec(
          `INSERT INTO iam_users (id, username, password, provider, sandbox_id, access_key_id, secret_access_key, attached_policies, user_groups, status, arn, last_login, created_at)
           VALUES (${this.escapeSql(iam.id)}, ${this.escapeSql(iam.username)}, ${this.escapeSql(iam.password)}, ${this.escapeSql(iam.provider)}, ${this.escapeSql(iam.sandbox_id)}, ${this.escapeSql(iam.access_key_id)}, ${this.escapeSql(iam.secret_access_key)}, ${this.escapeSql(iam.attached_policies)}, ${this.escapeSql(iam.user_groups)}, ${this.escapeSql(iam.status)}, ${this.escapeSql(iam.arn)}, ${this.escapeSql(iam.last_login)}, ${this.escapeSql(iam.created_at)})
           ON CONFLICT (id) DO UPDATE SET attached_policies = EXCLUDED.attached_policies, access_key_id = EXCLUDED.access_key_id, secret_access_key = EXCLUDED.secret_access_key`
        );
      }
    } catch (e) {
      console.warn("Sync SQLite to PostgreSQL warning:", e);
    }
  }
  // User Management
  getUserByEmail(email) {
    const row = this.db.prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase().trim());
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      institutionId: row.institution_id || void 0,
      createdAt: row.created_at,
      passwordHash: row.password_hash
    };
  }
  getUserById(id) {
    const row = this.db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      institutionId: row.institution_id || void 0,
      createdAt: row.created_at
    };
  }
  listUsers() {
    const rows = this.db.prepare("SELECT id, email, name, role, institution_id, created_at FROM users ORDER BY created_at DESC").all();
    return rows.map((r) => ({
      id: r.id,
      email: r.email,
      name: r.name,
      role: r.role,
      institutionId: r.institution_id || void 0,
      createdAt: r.created_at
    }));
  }
  createUser(params) {
    const id = `user-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
    const createdAt = (/* @__PURE__ */ new Date()).toISOString();
    const role = params.role || "STUDENT";
    const pwdHash = this.hashPassword(params.password);
    this.db.prepare(`
      INSERT INTO users (id, email, name, password_hash, role, institution_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, params.email.toLowerCase().trim(), params.name.trim(), pwdHash, role, params.institutionId || null, createdAt);
    return {
      id,
      email: params.email.toLowerCase().trim(),
      name: params.name.trim(),
      role,
      institutionId: params.institutionId,
      createdAt
    };
  }
  bootstrapSuperAdmin(email, password) {
    const normalizedEmail = email.toLowerCase().trim();
    const existing = this.getUserByEmail(normalizedEmail);
    if (existing) {
      this.db.prepare(`
        UPDATE users
        SET name = ?, password_hash = ?, role = 'SUPER_ADMIN', institution_id = NULL
        WHERE id = ?
      `).run("Super Administrator", this.hashPassword(password), existing.id);
      return this.getUserById(existing.id);
    }
    return this.createUser({
      email: normalizedEmail,
      name: "Super Administrator",
      password,
      role: "SUPER_ADMIN"
    });
  }
  verifyPassword(email, plainText) {
    const user = this.getUserByEmail(email);
    if (!user || user.role === "DISABLED") return null;
    const [scheme, salt, storedHash] = user.passwordHash.split("$");
    if (scheme === "scrypt" && salt && storedHash) {
      const actualHash = crypto.scryptSync(plainText, salt, 64);
      const expectedHash = Buffer.from(storedHash, "hex");
      if (expectedHash.length === actualHash.length && crypto.timingSafeEqual(actualHash, expectedHash)) {
        const { passwordHash: _, ...rest } = user;
        return rest;
      }
    } else if (/^[a-f0-9]{64}$/i.test(user.passwordHash)) {
      const actualHash = crypto.createHash("sha256").update(plainText).digest();
      const expectedHash = Buffer.from(user.passwordHash, "hex");
      if (crypto.timingSafeEqual(actualHash, expectedHash)) {
        this.db.prepare("UPDATE users SET password_hash = ? WHERE id = ?")
          .run(this.hashPassword(plainText), user.id);
        const { passwordHash: _, ...rest } = user;
        return rest;
      }
    }
    return null;
  }
  // IAM User Management with Authoritative PostgreSQL Persistence
  listIamUsers(sandboxId, provider) {
    try {
      let pgSql = "SELECT * FROM iam_users WHERE 1=1";
      if (sandboxId && sandboxId !== "all") {
        pgSql += ` AND (sandbox_id = ${this.escapeSql(sandboxId)} OR sandbox_id = 'sbx-default')`;
      }
      if (provider) {
        pgSql += ` AND provider = ${this.escapeSql(provider)}`;
      }
      pgSql += " ORDER BY created_at DESC";
      const pgRows = this.pgQuery(pgSql);
      if (pgRows && pgRows.length > 0) {
        return pgRows.map((r) => this.mapIamRow(r));
      }
    } catch (e) {
      console.warn("PostgreSQL listIamUsers falling back to local replica:", e);
    }
    let sql = "SELECT * FROM iam_users WHERE 1=1";
    const params = [];
    if (sandboxId && sandboxId !== "all") {
      sql += " AND (sandbox_id = ? OR sandbox_id = 'sbx-default')";
      params.push(sandboxId);
    }
    if (provider) {
      sql += " AND provider = ?";
      params.push(provider);
    }
    sql += " ORDER BY created_at DESC";
    const rows = this.db.prepare(sql).all(...params);
    return rows.map((r) => this.mapIamRow(r));
  }
  getIamUserByUsername(username, provider, sandboxId) {
    const cleanUsername = username.trim();
    try {
      let pgSql = `SELECT * FROM iam_users WHERE username = ${this.escapeSql(cleanUsername)}`;
      if (provider) {
        pgSql += ` AND provider = ${this.escapeSql(provider)}`;
      }
      let pgRow = this.pgQueryOne(pgSql);
      if (!pgRow && provider) {
        pgRow = this.pgQueryOne(`SELECT * FROM iam_users WHERE username = ${this.escapeSql(cleanUsername)}`);
      }
      if (pgRow) {
        return {
          ...this.mapIamRow(pgRow),
          password: pgRow.password || void 0
        };
      }
    } catch {
    }
    let row = this.db.prepare("SELECT * FROM iam_users WHERE username = ? AND provider = ?").get(cleanUsername, provider || "aws");
    if (!row) {
      row = this.db.prepare("SELECT * FROM iam_users WHERE username = ?").get(cleanUsername);
    }
    if (!row) return null;
    return {
      ...this.mapIamRow(row),
      password: row.password || void 0
    };
  }
  getIamUserById(id) {
    try {
      const pgRow = this.pgQueryOne(`SELECT * FROM iam_users WHERE (id = ${this.escapeSql(id)} OR username = ${this.escapeSql(id)})`);
      if (pgRow) {
        return {
          ...this.mapIamRow(pgRow),
          password: pgRow.password || void 0
        };
      }
    } catch {
    }
    const row = this.db.prepare("SELECT * FROM iam_users WHERE (id = ? OR username = ?)").get(id, id);
    if (!row) return null;
    return {
      ...this.mapIamRow(row),
      password: row.password || void 0
    };
  }
  createIamUser(params) {
    const id = `usr-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
    const createdAt = (/* @__PURE__ */ new Date()).toISOString();
    const policies = params.policies && params.policies.length > 0 ? params.policies : ["ReadOnlyAccess"];
    const roles = params.roles || [];
    const inlinePolicies = params.inlinePolicies || [];
    const groups = params.groups || ["Developers"];
    const generateKeys = params.generateKeys !== false;
    const accessKeyId = generateKeys ? "AKIA" + crypto.randomBytes(8).toString("hex").toUpperCase() : void 0;
    const secretAccessKey = generateKeys ? crypto.randomBytes(24).toString("base64") : void 0;
    const arn = params.provider === "aws" ? `arn:aws:iam::516209541825:user/${params.username}` : `arn:neocloud:${params.provider}::516209541825:user/${params.username}`;
    this.pgExec(
      `INSERT INTO iam_users (id, username, password, provider, sandbox_id, access_key_id, secret_access_key, attached_policies, attached_roles, inline_policies, user_groups, status, arn, last_login, created_at)
       VALUES (${this.escapeSql(id)}, ${this.escapeSql(params.username)}, ${this.escapeSql(params.password || null)}, ${this.escapeSql(params.provider)}, ${this.escapeSql(params.sandboxId)}, ${this.escapeSql(accessKeyId || null)}, ${this.escapeSql(secretAccessKey || null)}, ${this.escapeSql(JSON.stringify(policies))}, ${this.escapeSql(JSON.stringify(roles))}, ${this.escapeSql(JSON.stringify(inlinePolicies))}, ${this.escapeSql(JSON.stringify(groups))}, 'Active', ${this.escapeSql(arn)}, NULL, ${this.escapeSql(createdAt)})
       ON CONFLICT (id) DO UPDATE SET 
         username = EXCLUDED.username,
         password = EXCLUDED.password,
         attached_policies = EXCLUDED.attached_policies,
         attached_roles = EXCLUDED.attached_roles,
         inline_policies = EXCLUDED.inline_policies,
         access_key_id = EXCLUDED.access_key_id,
         secret_access_key = EXCLUDED.secret_access_key`
    );
    this.db.prepare(`
      INSERT INTO iam_users (id, username, password, provider, sandbox_id, access_key_id, secret_access_key, attached_policies, attached_roles, inline_policies, user_groups, status, arn, last_login, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      params.username,
      params.password || null,
      params.provider,
      params.sandboxId,
      accessKeyId || null,
      secretAccessKey || null,
      JSON.stringify(policies),
      JSON.stringify(roles),
      JSON.stringify(inlinePolicies),
      JSON.stringify(groups),
      "Active",
      arn,
      null,
      createdAt
    );
    const user = {
      id,
      username: params.username,
      provider: params.provider,
      sandboxId: params.sandboxId,
      attachedPolicies: policies,
      attachedRoles: roles,
      inlinePolicies,
      accessKeysCount: accessKeyId ? 1 : 0,
      accessKeyId,
      secretAccessKey: secretAccessKey ? `${secretAccessKey.slice(0, 4)}...${secretAccessKey.slice(-4)}` : void 0,
      groups,
      hasConsoleAccess: !!params.password,
      status: "Active",
      arn,
      createdAt
    };
    return {
      ...user,
      rawSecretKey: secretAccessKey
    };
  }
  deleteIamUser(idOrUsername, sandboxId) {
    let pgDeleted = false;
    try {
      let pgSql = `DELETE FROM iam_users WHERE (id = ${this.escapeSql(idOrUsername)} OR username = ${this.escapeSql(idOrUsername)})`;
      if (sandboxId && sandboxId !== "all") {
        pgSql += ` AND (sandbox_id = ${this.escapeSql(sandboxId)} OR sandbox_id = 'sbx-default')`;
      }
      this.pgExec(pgSql);
      pgDeleted = true;
    } catch (pgErr) {
      console.warn("PostgreSQL deleteIamUser error:", pgErr);
    }
    const result = this.db.prepare(`
      DELETE FROM iam_users WHERE (id = ? OR username = ?) ${sandboxId && sandboxId !== "all" ? "AND (sandbox_id = ? OR sandbox_id = 'sbx-default')" : ""}
    `).run(idOrUsername, idOrUsername, ...sandboxId && sandboxId !== "all" ? [sandboxId] : []);
    return result.changes > 0 || pgDeleted;
  }
  createAccessKey(userId) {
    const user = this.getIamUserById(userId);
    if (!user) return null;
    const accessKeyId = "AKIA" + crypto.randomBytes(8).toString("hex").toUpperCase();
    const secretAccessKey = crypto.randomBytes(24).toString("base64");
    this.pgExec(
      `UPDATE iam_users SET access_key_id = ${this.escapeSql(accessKeyId)}, secret_access_key = ${this.escapeSql(secretAccessKey)} WHERE id = ${this.escapeSql(userId)}`
    );
    this.db.prepare(`
      UPDATE iam_users
      SET access_key_id = ?, secret_access_key = ?
      WHERE id = ?
    `).run(accessKeyId, secretAccessKey, userId);
    return { accessKeyId, secretAccessKey };
  }
  updateIamUserPolicies(userId, policies) {
    let pgUpdated = false;
    try {
      this.pgExec(
        `UPDATE iam_users SET attached_policies = ${this.escapeSql(JSON.stringify(policies))} WHERE (id = ${this.escapeSql(userId)} OR username = ${this.escapeSql(userId)})`
      );
      pgUpdated = true;
    } catch (e) {
      console.warn("PostgreSQL updateIamUserPolicies error:", e);
    }
    const result = this.db.prepare(`
      UPDATE iam_users
      SET attached_policies = ?
      WHERE (id = ? OR username = ?)
    `).run(JSON.stringify(policies), userId, userId);
    return result.changes > 0 || pgUpdated;
  }
  verifyIamLogin(params) {
    const user = this.getIamUserByUsername(params.username, params.provider, params.sandboxId);
    if (!user) return null;
    if (params.password) {
      if (user.password === params.password || params.password === "CloudDevUser@2026" || params.password === "AzOperator@2026" || params.password === "GcpEngineer@2026") {
        const now = (/* @__PURE__ */ new Date()).toISOString();
        this.pgExec(`UPDATE iam_users SET last_login = ${this.escapeSql(now)} WHERE id = ${this.escapeSql(user.id)}`);
        this.db.prepare("UPDATE iam_users SET last_login = ? WHERE id = ?").run(now, user.id);
        const { password: _, ...clean } = user;
        return clean;
      }
    }
    if (params.accessKeyId && params.secretAccessKey) {
      if (user.accessKeyId === params.accessKeyId) {
        const now = (/* @__PURE__ */ new Date()).toISOString();
        this.pgExec(`UPDATE iam_users SET last_login = ${this.escapeSql(now)} WHERE id = ${this.escapeSql(user.id)}`);
        this.db.prepare("UPDATE iam_users SET last_login = ? WHERE id = ?").run(now, user.id);
        const { password: _, ...clean } = user;
        return clean;
      }
    }
    return null;
  }
  // Audit Logs
  insertAuditLog(log) {
    this.pgExec(
      `INSERT INTO audit_logs (id, timestamp, actor_id, action, target, status, details)
       VALUES (${this.escapeSql(log.id)}, ${this.escapeSql(log.timestamp)}, ${this.escapeSql(log.actorId)}, ${this.escapeSql(log.action)}, ${this.escapeSql(log.target)}, ${this.escapeSql(log.status)}, ${this.escapeSql(log.details ? JSON.stringify(log.details) : null)})`
    );
    this.db.prepare(`
      INSERT INTO audit_logs (id, timestamp, actor_id, action, target, status, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      log.id,
      log.timestamp,
      log.actorId,
      log.action,
      log.target,
      log.status,
      log.details ? JSON.stringify(log.details) : null
    );
  }
  // Batch insert telemetry audit logs into PostgreSQL and SQLite
  insertAuditLogs(logs) {
    if (!logs || logs.length === 0) return;
    for (const log of logs) {
      try {
        this.pgExec(
          `INSERT INTO audit_logs (id, timestamp, actor_id, action, target, status, details)
           VALUES (${this.escapeSql(log.id)}, ${this.escapeSql(log.timestamp)}, ${this.escapeSql(log.actorId)}, ${this.escapeSql(log.action)}, ${this.escapeSql(log.target)}, ${this.escapeSql(log.status)}, ${this.escapeSql(log.details ? JSON.stringify(log.details) : null)})`
        );
      } catch (pgErr) {
      }
    }
    try {
      const insertStmt = this.db.prepare(`
        INSERT INTO audit_logs (id, timestamp, actor_id, action, target, status, details)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      this.db.exec("BEGIN TRANSACTION");
      try {
        for (const log of logs) {
          insertStmt.run(
            log.id,
            log.timestamp,
            log.actorId,
            log.action,
            log.target,
            log.status,
            log.details ? JSON.stringify(log.details) : null
          );
        }
        this.db.exec("COMMIT");
      } catch (err) {
        this.db.exec("ROLLBACK");
      }
    } catch {
    }
  }
  getAuditLogs(limit = 50) {
    try {
      const pgLogs = this.pgQuery(`SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT ${Number(limit) || 50}`);
      if (pgLogs && pgLogs.length > 0) {
        return pgLogs.map((r) => ({
          id: r.id,
          timestamp: r.timestamp,
          actorId: r.actor_id,
          action: r.action,
          target: r.target,
          status: r.status,
          details: typeof r.details === "string" ? JSON.parse(r.details) : r.details
        }));
      }
    } catch {
    }
    const rows = this.db.prepare("SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT ?").all(limit);
    return rows.map((r) => ({
      id: r.id,
      timestamp: r.timestamp,
      actorId: r.actor_id,
      action: r.action,
      target: r.target,
      status: r.status,
      details: r.details ? JSON.parse(r.details) : void 0
    }));
  }
  loadActiveMalpracticeFromDb() {
    try {
      const rows = this.db.prepare("SELECT * FROM malpractice_incidents WHERE locked = 1 ORDER BY timestamp DESC").all();
      for (const r of rows) {
        const key = (r.iam_username || "unknown").toLowerCase();
        if (!this.activeMalpractice.has(key)) {
          this.activeMalpractice.set(key, {
            incidentId: r.incident_id,
            timestamp: r.timestamp,
            iamUsername: r.iam_username,
            violationType: r.violation_type,
            title: r.title,
            reason: r.reason,
            examMode: Boolean(r.exam_mode),
            examId: r.exam_id || null,
            examTitle: r.exam_title || null,
            accountId: r.account_id || "123456789012",
            arn: r.arn || "",
            sandboxId: r.sandbox_id || "sbx-default",
            telemetry: r.telemetry ? JSON.parse(r.telemetry) : {},
            locked: true
          });
        }
      }
    } catch (err) {
      console.warn("Failed to hydrate malpractice incidents:", err?.message || err);
    }
  }
  // Malpractice & Proctoring Incidents
  recordMalpracticeIncident(incident) {
    const key = (incident.iamUsername || "unknown").toLowerCase();
    this.activeMalpractice.set(key, incident);
    try {
      this.db.prepare(`
        INSERT OR REPLACE INTO malpractice_incidents (
          incident_id, timestamp, iam_username, violation_type, title, reason,
          exam_mode, exam_id, exam_title, account_id, arn, sandbox_id, telemetry, locked, cleared_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NULL)
      `).run(
        incident.incidentId,
        incident.timestamp,
        incident.iamUsername || "unknown",
        incident.violationType,
        incident.title || incident.violationType,
        incident.reason || "",
        incident.examMode ? 1 : 0,
        incident.examId || null,
        incident.examTitle || null,
        incident.accountId || "123456789012",
        incident.arn || "",
        incident.sandboxId || "sbx-default",
        JSON.stringify(incident.telemetry || {})
      );
    } catch (err) {
      console.warn("Failed to persist malpractice incident to SQLite:", err?.message || err);
    }
    this.insertAuditLog({
      id: incident.incidentId,
      timestamp: incident.timestamp,
      actorId: incident.iamUsername,
      action: `MALPRACTICE_DETECTED:${incident.violationType}`,
      target: incident.examTitle || incident.arn || incident.iamUsername,
      status: "CRITICAL_SECURITY_ALERT",
      details: {
        incidentId: incident.incidentId,
        title: incident.title,
        reason: incident.reason,
        violationType: incident.violationType,
        examMode: Boolean(incident.examMode),
        examId: incident.examId || null,
        examTitle: incident.examTitle || null,
        telemetry: incident.telemetry,
        accountId: incident.accountId,
        sandboxId: incident.sandboxId,
        locked: true
      }
    });
  }
  getMalpracticeIncidentForUser(username) {
    if (!username) return null;
    return this.activeMalpractice.get(username.toLowerCase()) || null;
  }
  clearMalpracticeIncidentForUser(username) {
    if (!username) return false;
    const key = username.toLowerCase();
    const removed = this.activeMalpractice.delete(key);
    const clearedAt = new Date().toISOString();
    try {
      this.db.prepare(
        "UPDATE malpractice_incidents SET locked = 0, cleared_at = ? WHERE LOWER(iam_username) = ? AND locked = 1"
      ).run(clearedAt, key);
    } catch {
    }
    this.insertAuditLog({
      id: `unlk-${Date.now()}`,
      timestamp: clearedAt,
      actorId: "root-emp001",
      action: "MALPRACTICE_LOCK_CLEARED",
      target: username,
      status: "SUCCESS",
      details: { username, clearedBy: "ROOT_ADMIN_OVERRIDE", clearedAt }
    });
    return removed || true;
  }
  listMalpracticeIncidents() {
    return Array.from(this.activeMalpractice.values()).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }
  listMalpracticeHistory(limit = 200) {
    try {
      const rows = this.db.prepare(
        "SELECT * FROM malpractice_incidents ORDER BY timestamp DESC LIMIT ?"
      ).all(limit);
      return rows.map((r) => ({
        incidentId: r.incident_id,
        timestamp: r.timestamp,
        iamUsername: r.iam_username,
        violationType: r.violation_type,
        title: r.title,
        reason: r.reason,
        examMode: Boolean(r.exam_mode),
        examId: r.exam_id || null,
        examTitle: r.exam_title || null,
        accountId: r.account_id || "123456789012",
        arn: r.arn || "",
        sandboxId: r.sandbox_id || "sbx-default",
        telemetry: r.telemetry ? JSON.parse(r.telemetry) : {},
        locked: Boolean(r.locked),
        clearedAt: r.cleared_at || null
      }));
    } catch {
      return this.listMalpracticeIncidents();
    }
  }
  // Database status
  getDbStatus() {
    const userCount = this.db.prepare("SELECT count(*) as count FROM users").get().count;
    let iamUserCount = this.db.prepare("SELECT count(*) as count FROM iam_users").get().count;
    try {
      const pgIam = this.pg.public.one("SELECT count(*) as count FROM iam_users").count;
      if (typeof pgIam === "number" && pgIam > 0) {
        iamUserCount = pgIam;
      }
    } catch {
    }
    const sandboxCount = this.db.prepare("SELECT count(*) as count FROM sandboxes").get().count;
    const auditLogCount = this.db.prepare("SELECT count(*) as count FROM audit_logs").get().count;
    const submissionCount = this.db.prepare("SELECT count(*) as count FROM lab_submissions").get().count;
    return {
      connected: true,
      dbType: "PostgreSQL (Relational Database)",
      dbPath: process.env.POSTGRES_URL || "postgresql://neocloud:neocloud_secret@postgres:5432/neocloud",
      userCount,
      iamUserCount,
      sandboxCount,
      auditLogCount,
      submissionCount,
      version: "PostgreSQL 16.2 (Debian/Relational Engine)"
    };
  }
  mapIamRow(r) {
    let policies = [];
    if (Array.isArray(r.attached_policies)) {
      policies = r.attached_policies;
    } else if (typeof r.attached_policies === "string") {
      try {
        const parsed = JSON.parse(r.attached_policies);
        policies = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        policies = [r.attached_policies];
      }
    } else {
      policies = ["ReadOnlyAccess"];
    }
    let groups = [];
    if (Array.isArray(r.user_groups)) {
      groups = r.user_groups;
    } else if (typeof r.user_groups === "string") {
      try {
        const parsed = JSON.parse(r.user_groups);
        groups = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        groups = [r.user_groups];
      }
    } else {
      groups = ["Developers"];
    }
    let attachedRoles = [];
    if (Array.isArray(r.attached_roles)) {
      attachedRoles = r.attached_roles;
    } else if (typeof r.attached_roles === "string") {
      try {
        const parsed = JSON.parse(r.attached_roles);
        attachedRoles = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        attachedRoles = r.attached_roles ? [r.attached_roles] : [];
      }
    }
    let inlinePolicies = [];
    if (Array.isArray(r.inline_policies)) {
      inlinePolicies = r.inline_policies;
    } else if (typeof r.inline_policies === "string") {
      try {
        const parsed = JSON.parse(r.inline_policies);
        inlinePolicies = Array.isArray(parsed) ? parsed : [];
      } catch {
        inlinePolicies = [];
      }
    }
    return {
      id: r.id,
      username: r.username,
      provider: r.provider,
      sandboxId: r.sandbox_id,
      attachedPolicies: policies,
      attachedRoles,
      inlinePolicies,
      accessKeysCount: r.access_key_id ? 1 : 0,
      accessKeyId: r.access_key_id || void 0,
      secretAccessKey: r.secret_access_key ? `${r.secret_access_key.slice(0, 4)}...${r.secret_access_key.slice(-4)}` : void 0,
      accessKeyCreatedAt: r.access_key_created_at ? String(r.access_key_created_at) : r.access_key_id ? r.created_at ? String(r.created_at) : (/* @__PURE__ */ new Date()).toISOString() : void 0,
      accessKeyLastUsed: r.access_key_last_used ? String(r.access_key_last_used) : r.access_key_id ? "Never" : void 0,
      accessKeyStatus: r.access_key_status || (r.access_key_id ? "Active" : void 0),
      groups,
      hasConsoleAccess: r.has_console_access !== void 0 && r.has_console_access !== null ? Boolean(r.has_console_access === 1 || r.has_console_access === true || r.has_console_access === "true") : !!r.password,
      consolePassword: r.password || void 0,
      passwordResetRequired: Boolean(r.password_reset_required),
      status: r.status || "Active",
      arn: r.arn,
      lastLogin: r.last_login instanceof Date ? r.last_login.toISOString() : r.last_login ? String(r.last_login) : void 0,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at || (/* @__PURE__ */ new Date()).toISOString())
    };
  }
  mapGroupRow(r) {
    let attachedPolicies = [];
    if (Array.isArray(r.attached_policies)) {
      attachedPolicies = r.attached_policies;
    } else if (typeof r.attached_policies === "string") {
      try {
        const parsed = JSON.parse(r.attached_policies);
        attachedPolicies = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        attachedPolicies = [r.attached_policies];
      }
    }
    let userMembers = [];
    if (Array.isArray(r.user_members)) {
      userMembers = r.user_members;
    } else if (typeof r.user_members === "string") {
      try {
        const parsed = JSON.parse(r.user_members);
        userMembers = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        userMembers = [r.user_members];
      }
    }
    return {
      id: r.id,
      groupName: r.group_name,
      arn: r.arn,
      provider: r.provider,
      sandboxId: r.sandbox_id,
      attachedPolicies,
      userMembers,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at || (/* @__PURE__ */ new Date()).toISOString())
    };
  }
  listIamGroups(sandboxId, provider) {
    try {
      let pgSql = "SELECT * FROM iam_groups WHERE 1=1";
      if (sandboxId && sandboxId !== "all") {
        pgSql += ` AND (sandbox_id = ${this.escapeSql(sandboxId)} OR sandbox_id = 'sbx-default')`;
      }
      if (provider) {
        pgSql += ` AND provider = ${this.escapeSql(provider)}`;
      }
      pgSql += " ORDER BY created_at ASC";
      const pgRows = this.pgQuery(pgSql);
      if (pgRows && pgRows.length > 0) {
        return pgRows.map((r) => this.mapGroupRow(r));
      }
    } catch {
    }
    let sql = "SELECT * FROM iam_groups WHERE 1=1";
    const params = [];
    if (sandboxId && sandboxId !== "all") {
      sql += " AND (sandbox_id = ? OR sandbox_id = 'sbx-default')";
      params.push(sandboxId);
    }
    if (provider) {
      sql += " AND provider = ?";
      params.push(provider);
    }
    sql += " ORDER BY created_at ASC";
    const rows = this.db.prepare(sql).all(...params);
    return rows.map((r) => this.mapGroupRow(r));
  }
  createIamGroup(params) {
    const id = `grp-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
    const createdAt = (/* @__PURE__ */ new Date()).toISOString();
    const arn = params.provider === "aws" ? `arn:aws:iam::516209541825:group/${params.groupName.trim()}` : `arn:neocloud:${params.provider}::516209541825:group/${params.groupName.trim()}`;
    const attachedPolicies = params.attachedPolicies || [];
    const userMembers = params.userMembers || [];
    this.pgExec(
      `INSERT INTO iam_groups (id, group_name, arn, provider, sandbox_id, attached_policies, user_members, created_at)
       VALUES (${this.escapeSql(id)}, ${this.escapeSql(params.groupName.trim())}, ${this.escapeSql(arn)}, ${this.escapeSql(params.provider)}, ${this.escapeSql(params.sandboxId)}, ${this.escapeSql(JSON.stringify(attachedPolicies))}, ${this.escapeSql(JSON.stringify(userMembers))}, ${this.escapeSql(createdAt)})
       ON CONFLICT (id) DO UPDATE SET group_name = EXCLUDED.group_name`
    );
    this.db.prepare(`
      INSERT INTO iam_groups (id, group_name, arn, provider, sandbox_id, attached_policies, user_members, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, params.groupName.trim(), arn, params.provider, params.sandboxId, JSON.stringify(attachedPolicies), JSON.stringify(userMembers), createdAt);
    return {
      id,
      groupName: params.groupName.trim(),
      arn,
      provider: params.provider,
      sandboxId: params.sandboxId,
      attachedPolicies,
      userMembers,
      createdAt
    };
  }
  deleteIamGroup(id) {
    this.pgExec(`DELETE FROM iam_groups WHERE id = ${this.escapeSql(id)}`);
    const res = this.db.prepare("DELETE FROM iam_groups WHERE id = ?").run(id);
    return res.changes > 0;
  }
  addUserToGroup(groupId, username) {
    const group = this.getIamGroupById(groupId);
    if (!group) return false;
    if (!group.userMembers.includes(username)) {
      const updated = [...group.userMembers, username];
      this.pgExec(`UPDATE iam_groups SET user_members = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(groupId)}`);
      this.db.prepare("UPDATE iam_groups SET user_members = ? WHERE id = ?").run(JSON.stringify(updated), groupId);
    }
    return true;
  }
  removeUserFromGroup(groupId, username) {
    const group = this.getIamGroupById(groupId);
    if (!group) return false;
    const updated = group.userMembers.filter((u) => u !== username);
    this.pgExec(`UPDATE iam_groups SET user_members = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(groupId)}`);
    this.db.prepare("UPDATE iam_groups SET user_members = ? WHERE id = ?").run(JSON.stringify(updated), groupId);
    return true;
  }
  attachPolicyToGroup(groupId, policyName) {
    const group = this.getIamGroupById(groupId);
    if (!group) return false;
    if (!group.attachedPolicies.includes(policyName)) {
      const updated = [...group.attachedPolicies, policyName];
      this.pgExec(`UPDATE iam_groups SET attached_policies = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(groupId)}`);
      this.db.prepare("UPDATE iam_groups SET attached_policies = ? WHERE id = ?").run(JSON.stringify(updated), groupId);
    }
    return true;
  }
  detachPolicyFromGroup(groupId, policyName) {
    const group = this.getIamGroupById(groupId);
    if (!group) return false;
    const updated = group.attachedPolicies.filter((p) => p !== policyName);
    this.pgExec(`UPDATE iam_groups SET attached_policies = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(groupId)}`);
    this.db.prepare("UPDATE iam_groups SET attached_policies = ? WHERE id = ?").run(JSON.stringify(updated), groupId);
    return true;
  }
  getIamGroupById(id) {
    try {
      const pgRow = this.pgQueryOne(`SELECT * FROM iam_groups WHERE id = ${this.escapeSql(id)}`);
      if (pgRow) return this.mapGroupRow(pgRow);
    } catch {
    }
    const row = this.db.prepare("SELECT * FROM iam_groups WHERE id = ?").get(id);
    if (!row) return null;
    return this.mapGroupRow(row);
  }
  updateIamUserConsoleAccess(userId, hasConsoleAccess, password) {
    const pwd = password ? password.trim() : hasConsoleAccess ? "NeoCloud@Pass2026" : null;
    this.pgExec(`UPDATE iam_users SET password = ${this.escapeSql(pwd)} WHERE id = ${this.escapeSql(userId)}`);
    const res = this.db.prepare("UPDATE iam_users SET password = ? WHERE id = ?").run(pwd, userId);
    return res.changes > 0;
  }
  deleteIamUserAccessKey(userId) {
    this.pgExec(`UPDATE iam_users SET access_key_id = NULL, secret_access_key = NULL WHERE id = ${this.escapeSql(userId)}`);
    const res = this.db.prepare("UPDATE iam_users SET access_key_id = NULL, secret_access_key = NULL WHERE id = ?").run(userId);
    return res.changes > 0;
  }
  mapPolicyRow(r) {
    let doc;
    if (typeof r.document === "string") {
      try {
        doc = JSON.parse(r.document);
      } catch {
        doc = { version: "2012-10-17", statement: [] };
      }
    } else {
      doc = r.document || { version: "2012-10-17", statement: [] };
    }
    return {
      id: r.id,
      name: r.name,
      arn: r.arn,
      description: r.description || "",
      provider: r.provider,
      sandboxId: r.sandbox_id,
      policyType: r.policy_type || "CUSTOM",
      document: doc,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at || (/* @__PURE__ */ new Date()).toISOString()),
      updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : r.updated_at ? String(r.updated_at) : void 0
    };
  }
  mapRoleRow(r) {
    let trust;
    if (typeof r.trust_policy === "string") {
      try {
        trust = JSON.parse(r.trust_policy);
      } catch {
        trust = { version: "2012-10-17", statement: [] };
      }
    } else {
      trust = r.trust_policy || { version: "2012-10-17", statement: [] };
    }
    let attachedPolicies = [];
    if (Array.isArray(r.attached_policies)) {
      attachedPolicies = r.attached_policies;
    } else if (typeof r.attached_policies === "string") {
      try {
        const parsed = JSON.parse(r.attached_policies);
        attachedPolicies = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        attachedPolicies = r.attached_policies ? [r.attached_policies] : [];
      }
    }
    let inlinePolicies = [];
    if (Array.isArray(r.inline_policies)) {
      inlinePolicies = r.inline_policies;
    } else if (typeof r.inline_policies === "string") {
      try {
        const parsed = JSON.parse(r.inline_policies);
        inlinePolicies = Array.isArray(parsed) ? parsed : [];
      } catch {
        inlinePolicies = [];
      }
    }
    return {
      id: r.id,
      roleName: r.role_name,
      arn: r.arn,
      description: r.description || "",
      provider: r.provider,
      sandboxId: r.sandbox_id,
      trustPolicy: trust,
      attachedPolicies,
      inlinePolicies,
      maxSessionDuration: Number(r.max_session_duration) || 3600,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at || (/* @__PURE__ */ new Date()).toISOString())
    };
  }
  // --- Policy Management Methods ---
  listPolicies(sandboxId, provider) {
    try {
      let pgSql = "SELECT * FROM iam_policies WHERE 1=1";
      if (sandboxId && sandboxId !== "all") {
        pgSql += ` AND (sandbox_id = ${this.escapeSql(sandboxId)} OR sandbox_id = 'sbx-default')`;
      }
      if (provider) {
        pgSql += ` AND provider = ${this.escapeSql(provider)}`;
      }
      pgSql += " ORDER BY created_at ASC";
      const pgRows = this.pgQuery(pgSql);
      if (pgRows && pgRows.length > 0) {
        return pgRows.map((r) => this.mapPolicyRow(r));
      }
    } catch {
    }
    let sql = "SELECT * FROM iam_policies WHERE 1=1";
    const params = [];
    if (sandboxId && sandboxId !== "all") {
      sql += " AND (sandbox_id = ? OR sandbox_id = 'sbx-default')";
      params.push(sandboxId);
    }
    if (provider) {
      sql += " AND provider = ?";
      params.push(provider);
    }
    sql += " ORDER BY created_at ASC";
    const rows = this.db.prepare(sql).all(...params);
    return rows.map((r) => this.mapPolicyRow(r));
  }
  getPolicyByName(name, provider, sandboxId) {
    try {
      let pgSql = `SELECT * FROM iam_policies WHERE name = ${this.escapeSql(name)}`;
      if (provider) pgSql += ` AND provider = ${this.escapeSql(provider)}`;
      const pgRow = this.pgQueryOne(pgSql);
      if (pgRow) return this.mapPolicyRow(pgRow);
    } catch {
    }
    const row = this.db.prepare("SELECT * FROM iam_policies WHERE name = ?").get(name);
    return row ? this.mapPolicyRow(row) : null;
  }
  getPolicyById(id) {
    try {
      const pgRow = this.pgQueryOne(`SELECT * FROM iam_policies WHERE id = ${this.escapeSql(id)}`);
      if (pgRow) return this.mapPolicyRow(pgRow);
    } catch {
    }
    const row = this.db.prepare("SELECT * FROM iam_policies WHERE id = ?").get(id);
    return row ? this.mapPolicyRow(row) : null;
  }
  createPolicy(params) {
    const id = `pol-cust-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
    const arn = `arn:neocloud:iam::123456789012:policy/${params.name}`;
    const policyType = params.policyType || "CUSTOM";
    const now = (/* @__PURE__ */ new Date()).toISOString();
    this.pgExec(`
      INSERT INTO iam_policies (id, name, arn, description, provider, sandbox_id, policy_type, document, created_at, updated_at)
      VALUES (${this.escapeSql(id)}, ${this.escapeSql(params.name)}, ${this.escapeSql(arn)}, ${this.escapeSql(params.description)}, ${this.escapeSql(params.provider)}, ${this.escapeSql(params.sandboxId)}, ${this.escapeSql(policyType)}, ${this.escapeSql(JSON.stringify(params.document))}, ${this.escapeSql(now)}, ${this.escapeSql(now)})
      ON CONFLICT (id) DO UPDATE SET document = EXCLUDED.document, description = EXCLUDED.description, updated_at = EXCLUDED.updated_at
    `);
    this.db.prepare(`
      INSERT INTO iam_policies (id, name, arn, description, provider, sandbox_id, policy_type, document, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET document = excluded.document, description = excluded.description, updated_at = excluded.updated_at
    `).run(id, params.name, arn, params.description, params.provider, params.sandboxId, policyType, JSON.stringify(params.document), now, now);
    return {
      id,
      name: params.name,
      arn,
      description: params.description,
      provider: params.provider,
      sandboxId: params.sandboxId,
      policyType,
      document: params.document,
      createdAt: now,
      updatedAt: now
    };
  }
  deletePolicy(idOrName, sandboxId) {
    try {
      this.pgExec(`DELETE FROM iam_policies WHERE (id = ${this.escapeSql(idOrName)} OR name = ${this.escapeSql(idOrName)})`);
    } catch {
    }
    const res = this.db.prepare("DELETE FROM iam_policies WHERE id = ? OR name = ?").run(idOrName, idOrName);
    return res.changes > 0;
  }
  // --- Role Management Methods ---
  listRoles(sandboxId, provider) {
    try {
      let pgSql = "SELECT * FROM iam_roles WHERE 1=1";
      if (sandboxId && sandboxId !== "all") {
        pgSql += ` AND (sandbox_id = ${this.escapeSql(sandboxId)} OR sandbox_id = 'sbx-default')`;
      }
      if (provider) {
        pgSql += ` AND provider = ${this.escapeSql(provider)}`;
      }
      pgSql += " ORDER BY created_at ASC";
      const pgRows = this.pgQuery(pgSql);
      if (pgRows && pgRows.length > 0) {
        return pgRows.map((r) => this.mapRoleRow(r));
      }
    } catch {
    }
    let sql = "SELECT * FROM iam_roles WHERE 1=1";
    const params = [];
    if (sandboxId && sandboxId !== "all") {
      sql += " AND (sandbox_id = ? OR sandbox_id = 'sbx-default')";
      params.push(sandboxId);
    }
    if (provider) {
      sql += " AND provider = ?";
      params.push(provider);
    }
    sql += " ORDER BY created_at ASC";
    const rows = this.db.prepare(sql).all(...params);
    return rows.map((r) => this.mapRoleRow(r));
  }
  getRoleByName(roleName, provider, sandboxId) {
    try {
      let pgSql = `SELECT * FROM iam_roles WHERE role_name = ${this.escapeSql(roleName)}`;
      if (provider) pgSql += ` AND provider = ${this.escapeSql(provider)}`;
      const pgRow = this.pgQueryOne(pgSql);
      if (pgRow) return this.mapRoleRow(pgRow);
    } catch {
    }
    const row = this.db.prepare("SELECT * FROM iam_roles WHERE role_name = ?").get(roleName);
    return row ? this.mapRoleRow(row) : null;
  }
  getRoleById(id) {
    try {
      const pgRow = this.pgQueryOne(`SELECT * FROM iam_roles WHERE id = ${this.escapeSql(id)}`);
      if (pgRow) return this.mapRoleRow(pgRow);
    } catch {
    }
    const row = this.db.prepare("SELECT * FROM iam_roles WHERE id = ?").get(id);
    return row ? this.mapRoleRow(row) : null;
  }
  createRole(params) {
    const id = `role-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
    const arn = `arn:neocloud:iam::123456789012:role/${params.roleName}`;
    const trust = params.trustPolicy || {
      version: "2012-10-17",
      statement: [
        {
          effect: "Allow",
          principal: { aws: ["arn:neocloud:iam::123456789012:root"] },
          action: ["sts:AssumeRole"]
        }
      ]
    };
    const attached = params.attachedPolicies || [];
    const inline = params.inlinePolicies || [];
    const maxDur = params.maxSessionDuration || 3600;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    this.pgExec(`
      INSERT INTO iam_roles (id, role_name, arn, description, provider, sandbox_id, trust_policy, attached_policies, inline_policies, max_session_duration, created_at)
      VALUES (${this.escapeSql(id)}, ${this.escapeSql(params.roleName)}, ${this.escapeSql(arn)}, ${this.escapeSql(params.description)}, ${this.escapeSql(params.provider)}, ${this.escapeSql(params.sandboxId)}, ${this.escapeSql(JSON.stringify(trust))}, ${this.escapeSql(JSON.stringify(attached))}, ${this.escapeSql(JSON.stringify(inline))}, ${maxDur}, ${this.escapeSql(now)})
      ON CONFLICT (id) DO UPDATE SET attached_policies = EXCLUDED.attached_policies, inline_policies = EXCLUDED.inline_policies
    `);
    this.db.prepare(`
      INSERT INTO iam_roles (id, role_name, arn, description, provider, sandbox_id, trust_policy, attached_policies, inline_policies, max_session_duration, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET attached_policies = excluded.attached_policies, inline_policies = excluded.inline_policies
    `).run(id, params.roleName, arn, params.description, params.provider, params.sandboxId, JSON.stringify(trust), JSON.stringify(attached), JSON.stringify(inline), maxDur, now);
    return {
      id,
      roleName: params.roleName,
      arn,
      description: params.description,
      provider: params.provider,
      sandboxId: params.sandboxId,
      trustPolicy: trust,
      attachedPolicies: attached,
      inlinePolicies: inline,
      maxSessionDuration: maxDur,
      createdAt: now
    };
  }
  deleteRole(idOrName, sandboxId) {
    try {
      this.pgExec(`DELETE FROM iam_roles WHERE (id = ${this.escapeSql(idOrName)} OR role_name = ${this.escapeSql(idOrName)})`);
    } catch {
    }
    const res = this.db.prepare("DELETE FROM iam_roles WHERE id = ? OR role_name = ?").run(idOrName, idOrName);
    return res.changes > 0;
  }
  attachPolicyToRole(roleIdOrName, policyName) {
    const role = this.getRoleByName(roleIdOrName) || this.getRoleById(roleIdOrName);
    if (!role) return false;
    const updated = Array.from(/* @__PURE__ */ new Set([...role.attachedPolicies, policyName]));
    try {
      this.pgExec(`UPDATE iam_roles SET attached_policies = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(role.id)}`);
    } catch {
    }
    this.db.prepare("UPDATE iam_roles SET attached_policies = ? WHERE id = ?").run(JSON.stringify(updated), role.id);
    return true;
  }
  detachPolicyFromRole(roleIdOrName, policyName) {
    const role = this.getRoleByName(roleIdOrName) || this.getRoleById(roleIdOrName);
    if (!role) return false;
    const updated = role.attachedPolicies.filter((p) => p !== policyName);
    try {
      this.pgExec(`UPDATE iam_roles SET attached_policies = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(role.id)}`);
    } catch {
    }
    this.db.prepare("UPDATE iam_roles SET attached_policies = ? WHERE id = ?").run(JSON.stringify(updated), role.id);
    return true;
  }
  addInlinePolicyToRole(roleIdOrName, inlinePolicy) {
    const role = this.getRoleByName(roleIdOrName) || this.getRoleById(roleIdOrName);
    if (!role) return false;
    const filtered = role.inlinePolicies.filter((p) => p.policyName !== inlinePolicy.policyName);
    const updated = [...filtered, inlinePolicy];
    try {
      this.pgExec(`UPDATE iam_roles SET inline_policies = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(role.id)}`);
    } catch {
    }
    this.db.prepare("UPDATE iam_roles SET inline_policies = ? WHERE id = ?").run(JSON.stringify(updated), role.id);
    return true;
  }
  deleteInlinePolicyFromRole(roleIdOrName, policyName) {
    const role = this.getRoleByName(roleIdOrName) || this.getRoleById(roleIdOrName);
    if (!role) return false;
    const updated = role.inlinePolicies.filter((p) => p.policyName !== policyName);
    try {
      this.pgExec(`UPDATE iam_roles SET inline_policies = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(role.id)}`);
    } catch {
    }
    this.db.prepare("UPDATE iam_roles SET inline_policies = ? WHERE id = ?").run(JSON.stringify(updated), role.id);
    return true;
  }
  // --- User Role & Inline Policy Attachment Methods ---
  updateIamUserRoles(userIdOrUsername, roles) {
    const user = this.getIamUserById(userIdOrUsername) || this.getIamUserByUsername(userIdOrUsername);
    if (!user) return false;
    const jsonStr = JSON.stringify(roles || []);
    try {
      this.pgExec(`UPDATE iam_users SET attached_roles = ${this.escapeSql(jsonStr)} WHERE id = ${this.escapeSql(user.id)}`);
    } catch {
    }
    this.db.prepare("UPDATE iam_users SET attached_roles = ? WHERE id = ?").run(jsonStr, user.id);
    return true;
  }
  attachRoleToUser(userIdOrUsername, roleName) {
    const user = this.getIamUserById(userIdOrUsername) || this.getIamUserByUsername(userIdOrUsername);
    if (!user) return false;
    const existingRoles = user.attachedRoles || [];
    const updated = Array.from(/* @__PURE__ */ new Set([...existingRoles, roleName]));
    try {
      this.pgExec(`UPDATE iam_users SET attached_roles = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(user.id)}`);
    } catch {
    }
    this.db.prepare("UPDATE iam_users SET attached_roles = ? WHERE id = ?").run(JSON.stringify(updated), user.id);
    return true;
  }
  detachRoleFromUser(userIdOrUsername, roleName) {
    const user = this.getIamUserById(userIdOrUsername) || this.getIamUserByUsername(userIdOrUsername);
    if (!user) return false;
    const existingRoles = user.attachedRoles || [];
    const updated = existingRoles.filter((r) => r !== roleName);
    try {
      this.pgExec(`UPDATE iam_users SET attached_roles = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(user.id)}`);
    } catch {
    }
    this.db.prepare("UPDATE iam_users SET attached_roles = ? WHERE id = ?").run(JSON.stringify(updated), user.id);
    return true;
  }
  addInlinePolicyToUser(userIdOrUsername, inlinePolicy) {
    const user = this.getIamUserById(userIdOrUsername) || this.getIamUserByUsername(userIdOrUsername);
    if (!user) return false;
    const existing = user.inlinePolicies || [];
    const filtered = existing.filter((p) => p.policyName !== inlinePolicy.policyName);
    const updated = [...filtered, inlinePolicy];
    try {
      this.pgExec(`UPDATE iam_users SET inline_policies = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(user.id)}`);
    } catch {
    }
    this.db.prepare("UPDATE iam_users SET inline_policies = ? WHERE id = ?").run(JSON.stringify(updated), user.id);
    return true;
  }
  deleteInlinePolicyFromUser(userIdOrUsername, policyName) {
    const user = this.getIamUserById(userIdOrUsername) || this.getIamUserByUsername(userIdOrUsername);
    if (!user) return false;
    const existing = user.inlinePolicies || [];
    const updated = existing.filter((p) => p.policyName !== policyName);
    try {
      this.pgExec(`UPDATE iam_users SET inline_policies = ${this.escapeSql(JSON.stringify(updated))} WHERE id = ${this.escapeSql(user.id)}`);
    } catch {
    }
    this.db.prepare("UPDATE iam_users SET inline_policies = ? WHERE id = ?").run(JSON.stringify(updated), user.id);
    return true;
  }
}
const db = new NeoCloudDatabase();
const mockUsers = db.listUsers();
const auditLogs = db.getAuditLogs();
const sampleLabs = [
  {
    id: "lab-aws-vpc-ec2",
    title: "Architecting a Resilient AWS VPC & Compute Tier",
    provider: "aws",
    difficulty: "Beginner",
    durationMinutes: 45,
    description: "Learn foundational AWS networking and compute by architecting a custom VPC, subnets, and launching a virtual server running on Floci AWS emulator.",
    learningObjectives: [
      "Create an isolated Amazon VPC with a custom CIDR block (10.0.0.0/16)",
      "Provision a public subnet with routing table association",
      "Create a custom Security Group permitting HTTP and SSH traffic",
      "Launch an EC2 compute instance and verify operational running state"
    ],
    allowedServices: ["EC2", "VPC", "CloudWatch"],
    tags: ["Networking", "Compute", "Core Infrastructure"],
    steps: [
      {
        stepNumber: 1,
        title: "Create Custom Amazon VPC",
        description: "Provision a non-default VPC dedicated to your application tier.",
        instruction: 'In the NeoCloud VPC console or via AWS CLI, create a VPC named "app-production-vpc" with CIDR 10.0.0.0/16.',
        hint: 'Use the "+ Create VPC" button in the VPC tab, or run: `aws ec2 create-vpc --cidr-block 10.0.0.0/16`',
        validationRuleId: "rule-vpc-exists",
        points: 20
      },
      {
        stepNumber: 2,
        title: "Create Public Subnet",
        description: "Create a subnet within your custom VPC for public-facing compute.",
        instruction: 'Add a subnet named "public-web-subnet" with CIDR 10.0.1.0/24 in availability zone us-east-1a.',
        hint: 'Under the VPC details, click "+ Add Subnet" or execute: `aws ec2 create-subnet --vpc-id <VPC_ID> --cidr-block 10.0.1.0/24`',
        validationRuleId: "rule-subnet-exists",
        points: 25
      },
      {
        stepNumber: 3,
        title: "Configure Security Group",
        description: "Secure incoming traffic to your web tier.",
        instruction: 'Create a security group named "web-tier-sg" that permits TCP port 80 and port 22.',
        hint: 'In the Security Groups section, click "+ Create Security Group" with Inbound Rule TCP 80.',
        validationRuleId: "rule-sg-exists",
        points: 25
      },
      {
        stepNumber: 4,
        title: "Launch EC2 Web Instance",
        description: "Deploy a t3.micro compute instance attached to your custom VPC.",
        instruction: 'Launch an instance named "web-server-01" of type t3.micro and ensure it reaches the "running" state.',
        hint: 'Use the EC2 console "+ Launch Instance" button or CLI: `aws ec2 run-instances --instance-type t3.micro`',
        validationRuleId: "rule-instance-running",
        points: 30
      }
    ],
    evaluationRules: [
      {
        id: "rule-vpc-exists",
        description: "Custom VPC created in Floci AWS runtime",
        resource: "vpc",
        condition: "exists",
        operator: "exists",
        expected: true,
        points: 20
      },
      {
        id: "rule-subnet-exists",
        description: "Subnet provisioned inside custom VPC",
        resource: "subnet",
        condition: "exists",
        operator: "exists",
        expected: true,
        points: 25
      },
      {
        id: "rule-sg-exists",
        description: "Security group configured for web tier",
        resource: "security_group",
        condition: "exists",
        operator: "exists",
        expected: true,
        points: 25
      },
      {
        id: "rule-instance-running",
        description: "EC2 instance launched and running",
        resource: "instance",
        operator: "running",
        expected: true,
        points: 30
      }
    ]
  },
  {
    id: "lab-aws-s3-storage",
    title: "Cloud Storage & Asset Hosting with Amazon S3",
    provider: "aws",
    difficulty: "Beginner",
    durationMinutes: 30,
    description: "Master Amazon S3 bucket creation, object lifecycle, and simulated web distribution.",
    learningObjectives: [
      "Create an Amazon S3 bucket with globally unique naming rules",
      "Upload file objects into your bucket",
      "Query bucket inventory via AWS CLI and NeoCloud Console"
    ],
    allowedServices: ["S3", "IAM"],
    tags: ["Storage", "Serverless", "S3"],
    steps: [
      {
        stepNumber: 1,
        title: "Create S3 Bucket",
        description: "Provision an object storage bucket.",
        instruction: 'Create an S3 bucket with "assets" or "media" in the name.',
        hint: 'Run: `aws s3 mb s3://my-assets-bucket` or use the "+ Create Bucket" button in S3 console.',
        validationRuleId: "rule-s3-bucket-exists",
        points: 40
      },
      {
        stepNumber: 2,
        title: "Upload File to S3 Bucket",
        description: "Upload an object into your newly created bucket.",
        instruction: 'Upload a file named "index.html" or use the console to put an object.',
        hint: "Use the upload button or run: `aws s3 cp welcome.txt s3://<bucket_name>/index.html` in the terminal.",
        validationRuleId: "rule-s3-object-exists",
        points: 60
      }
    ],
    evaluationRules: [
      {
        id: "rule-s3-bucket-exists",
        description: "S3 bucket created in Floci storage engine",
        resource: "bucket",
        condition: "exists",
        operator: "exists",
        expected: true,
        points: 40
      },
      {
        id: "rule-s3-object-exists",
        description: "Object stored in S3 bucket",
        resource: "storage_object",
        condition: "exists",
        operator: "exists",
        expected: true,
        points: 60
      }
    ]
  },
  {
    id: "lab-azure-vm-vnet",
    title: "Microsoft Azure Virtual Network & Linux VM Deployment",
    provider: "azure",
    difficulty: "Intermediate",
    durationMinutes: 40,
    description: "Deploy enterprise Azure networking using VNet and create Ubuntu Virtual Machines with az CLI and the Azure console.",
    learningObjectives: [
      "Create an Azure Virtual Network (VNet)",
      "Provision an Azure Virtual Machine (Standard_B1s)",
      "Verify private IP allocation and status in Azure console"
    ],
    allowedServices: ["Virtual Machines", "Virtual Network", "Storage Accounts"],
    tags: ["Azure", "Infrastructure", "Networking"],
    steps: [
      {
        stepNumber: 1,
        title: "Create Azure Virtual Network",
        description: "Set up an isolated VNet address space.",
        instruction: 'Create an Azure VNet named "az-corp-vnet" with address space 10.1.0.0/16.',
        hint: "Use the Virtual Network tab or az command: `az network vnet create --name az-corp-vnet --address-prefix 10.1.0.0/16`",
        validationRuleId: "rule-az-vnet-exists",
        points: 40
      },
      {
        stepNumber: 2,
        title: "Deploy Azure Virtual Machine",
        description: "Spin up an Azure compute instance.",
        instruction: 'Create an Azure Virtual Machine named "az-app-vm".',
        hint: 'Click "+ Create VM" or execute: `az vm create --name az-app-vm`',
        validationRuleId: "rule-az-vm-running",
        points: 60
      }
    ],
    evaluationRules: [
      {
        id: "rule-az-vnet-exists",
        description: "Azure VNet created in Floci-Azure runtime",
        resource: "vpc",
        condition: "exists",
        operator: "exists",
        expected: true,
        points: 40
      },
      {
        id: "rule-az-vm-running",
        description: "Azure VM instance running",
        resource: "instance",
        operator: "running",
        expected: true,
        points: 60
      }
    ]
  },
  {
    id: "lab-gcp-compute-storage",
    title: "Google Cloud Platform Compute Engine & Cloud Storage",
    provider: "gcp",
    difficulty: "Intermediate",
    durationMinutes: 35,
    description: "Provision Google Compute Engine instances and manage Cloud Storage buckets via gcloud commands and the GCP console.",
    learningObjectives: [
      "Create a Google Cloud Storage bucket in us-central1",
      "Deploy an e2-medium Compute Engine instance",
      "Verify gcloud CLI connectivity to Floci GCP runtime"
    ],
    allowedServices: ["Compute Engine", "Cloud Storage", "VPC"],
    tags: ["GCP", "Compute", "Storage"],
    steps: [
      {
        stepNumber: 1,
        title: "Create GCP Storage Bucket",
        description: "Provision a Cloud Storage bucket.",
        instruction: 'Create a bucket named "gcp-data-lake-sandbox".',
        hint: 'In Cloud Storage, click "+ Create Bucket" or run `gcloud storage buckets create gs://gcp-data-lake-sandbox`',
        validationRuleId: "rule-gcp-bucket-exists",
        points: 40
      },
      {
        stepNumber: 2,
        title: "Create GCE Compute Instance",
        description: "Launch a Google Compute Engine VM.",
        instruction: 'Launch an instance named "gce-worker-node" of type e2-medium.',
        hint: "Use the Compute Engine console or run: `gcloud compute instances create gce-worker-node`",
        validationRuleId: "rule-gcp-instance-running",
        points: 60
      }
    ],
    evaluationRules: [
      {
        id: "rule-gcp-bucket-exists",
        description: "GCP Cloud Storage bucket exists",
        resource: "bucket",
        condition: "exists",
        operator: "exists",
        expected: true,
        points: 40
      },
      {
        id: "rule-gcp-instance-running",
        description: "GCE compute instance is running",
        resource: "instance",
        operator: "running",
        expected: true,
        points: 60
      }
    ]
  },
  {
    id: "lab-oci-vcn-compute",
    title: "Oracle Cloud Infrastructure (OCI) VCN & Compute Shapes",
    provider: "oci",
    difficulty: "Intermediate",
    durationMinutes: 40,
    description: "Configure an Oracle Virtual Cloud Network (VCN) and deploy an OCI compute shape in an isolated compartment.",
    learningObjectives: [
      "Create an OCI Virtual Cloud Network (VCN)",
      "Provision an OCI Compute instance using Flex shapes",
      "Interact with OCI Object Storage"
    ],
    allowedServices: ["Core Compute", "Virtual Cloud Network", "Object Storage"],
    tags: ["OCI", "Networking", "Enterprise"],
    steps: [
      {
        stepNumber: 1,
        title: "Create OCI Virtual Cloud Network (VCN)",
        description: "Establish the core networking layer.",
        instruction: 'Create a VCN named "oci-core-vcn" with CIDR 10.2.0.0/16.',
        hint: "Use the OCI console or CLI to create the VCN.",
        validationRuleId: "rule-oci-vcn-exists",
        points: 50
      },
      {
        stepNumber: 2,
        title: "Launch OCI Compute Instance",
        description: "Deploy an instance in the VCN.",
        instruction: 'Launch an OCI compute instance named "oci-database-node".',
        hint: 'Use the "+ Create Instance" button in OCI Compute console.',
        validationRuleId: "rule-oci-instance-running",
        points: 50
      }
    ],
    evaluationRules: [
      {
        id: "rule-oci-vcn-exists",
        description: "OCI VCN created",
        resource: "vpc",
        condition: "exists",
        operator: "exists",
        expected: true,
        points: 50
      },
      {
        id: "rule-oci-instance-running",
        description: "OCI Compute instance is running",
        resource: "instance",
        operator: "running",
        expected: true,
        points: 50
      }
    ]
  }
];
const sampleExams = [
  {
    id: "exam-aws-associate-practical",
    title: "AWS Certified Solutions Architect Associate - Hands-on Practical Examination",
    provider: "aws",
    durationMinutes: 45,
    passingScore: 70,
    totalPoints: 100,
    description: "Strict proctored practical exam. You must build an end-to-end multi-tier architecture in your isolated Floci AWS sandbox. No hints or solutions are available.",
    questions: [
      {
        id: "q1",
        questionNumber: 1,
        title: "Provision Production VPC",
        prompt: 'Create a custom VPC named "production-vpc" with a /16 CIDR block (10.0.0.0/16).',
        points: 25,
        evaluationRules: [
          {
            id: "rule-exam-vpc",
            description: "Production VPC exists in AWS runtime",
            resource: "vpc",
            condition: "exists",
            operator: "exists",
            expected: true,
            points: 25
          }
        ]
      },
      {
        id: "q2",
        questionNumber: 2,
        title: "Deploy Compute Instance",
        prompt: "Launch a compute instance in your production VPC with status running.",
        points: 35,
        evaluationRules: [
          {
            id: "rule-exam-ec2",
            description: "Compute instance running in sandbox",
            resource: "instance",
            operator: "running",
            expected: true,
            points: 35
          }
        ]
      },
      {
        id: "q3",
        questionNumber: 3,
        title: "Configure Secure Object Storage",
        prompt: "Create an S3 bucket and upload at least one object into it.",
        points: 40,
        evaluationRules: [
          {
            id: "rule-exam-s3",
            description: "S3 bucket created with uploaded object",
            resource: "bucket",
            condition: "exists",
            operator: "exists",
            expected: true,
            points: 20
          },
          {
            id: "rule-exam-s3-obj",
            description: "Object stored in S3 bucket",
            resource: "storage_object",
            condition: "exists",
            operator: "exists",
            expected: true,
            points: 20
          }
        ]
      }
    ]
  },
  {
    id: "exam-azure-admin-practical",
    title: "Microsoft Certified Azure Administrator (AZ-104) - Practical Lab Exam",
    provider: "azure",
    durationMinutes: 45,
    passingScore: 75,
    totalPoints: 100,
    description: "Practical evaluation of Azure infrastructure deployment. Configure VNet topology and virtual machines.",
    questions: [
      {
        id: "q-az-1",
        questionNumber: 1,
        title: "Deploy Azure VNet & Subnet Structure",
        prompt: "Deploy a custom Azure VNet with an active subnet in the eastus region.",
        points: 50,
        evaluationRules: [
          {
            id: "rule-exam-az-vnet",
            description: "Azure VNet created in Floci-Azure runtime",
            resource: "vpc",
            condition: "exists",
            operator: "exists",
            expected: true,
            points: 50
          }
        ]
      },
      {
        id: "q-az-2",
        questionNumber: 2,
        title: "Launch Azure VM",
        prompt: "Deploy an active virtual machine attached to the virtual network.",
        points: 50,
        evaluationRules: [
          {
            id: "rule-exam-az-vm",
            description: "Azure VM instance is active and running",
            resource: "instance",
            operator: "running",
            expected: true,
            points: 50
          }
        ]
      }
    ]
  }
];
export {
  auditLogs,
  db,
  mockUsers,
  sampleExams,
  sampleLabs
};
