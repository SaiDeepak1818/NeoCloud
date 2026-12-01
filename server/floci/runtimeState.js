import crypto from "node:crypto";
import { db } from "../db.js";
const GLOBALLY_RESERVED_BUCKET_NAMES = /* @__PURE__ */ new Set([
  "aws",
  "amazon",
  "s3",
  "google",
  "gcp",
  "azure",
  "microsoft",
  "oracle",
  "oci",
  "root",
  "admin",
  "system",
  "backup",
  "backups",
  "config",
  "public",
  "private",
  "static",
  "assets",
  "logs",
  "audit",
  "media",
  "data",
  "database",
  "neocloud",
  "floci",
  "flocii",
  "test",
  "prod",
  "production",
  "dev",
  "development",
  "storage",
  "bucket",
  "archive",
  "compliance",
  "security",
  "vault"
]);
class FlociRuntimeEngine {
  constructor() {
    this.sandboxes = /* @__PURE__ */ new Map();
  }
  getOrCreateSandboxState(sandboxId, provider) {
    if (!this.sandboxes.has(sandboxId)) {
      const defaultVpcId = `vpc-${Math.random().toString(36).substring(2, 8)}`;
      const defaultSubnetId = `subnet-${Math.random().toString(36).substring(2, 8)}`;
      const defaultSgId = `sg-${Math.random().toString(36).substring(2, 8)}`;
      const defaultVpc = {
        id: defaultVpcId,
        name: "default-vpc",
        provider,
        sandboxId,
        cidrBlock: "10.0.0.0/16",
        status: "available",
        isDefault: true,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        subnets: [
          {
            id: defaultSubnetId,
            vpcId: defaultVpcId,
            name: "default-public-subnet",
            cidrBlock: "10.0.1.0/24",
            availabilityZone: provider === "aws" ? "us-east-1a" : provider === "azure" ? "eastus-1" : provider === "gcp" ? "us-central1-a" : "us-ashburn-1",
            isPublic: true
          }
        ],
        securityGroups: [
          {
            id: defaultSgId,
            vpcId: defaultVpcId,
            name: "default",
            description: "Default security group allowing SSH and HTTP",
            rules: [
              { protocol: "tcp", portRange: "22", source: "0.0.0.0/0", type: "inbound" },
              { protocol: "tcp", portRange: "80", source: "0.0.0.0/0", type: "inbound" },
              { protocol: "all", portRange: "all", source: "0.0.0.0/0", type: "outbound" }
            ]
          }
        ]
      };
      const initialFilesystem = {
        "/etc/hostname": `sandbox-${sandboxId.slice(0, 8)}`,
        "/etc/hosts": "127.0.0.1 localhost\n::1 localhost ip6-localhost ip6-loopback",
        "/etc/os-release": 'NAME="NeoCloud Linux Sandbox"\nVERSION="2026.04 (Noble Cloud)"\nID=neocloud\nID_LIKE=debian',
        "/home/student/.bashrc": '# NeoCloud Isolated Student Environment\nexport PS1="\\[\\e[38;5;39m\\]student@neocloud-sandbox\\[\\e[0m\\]:\\[\\e[38;5;118m\\]\\w\\[\\e[0m\\]\\$ "\nalias ll="ls -la"\n',
        "/home/student/welcome.txt": "Welcome to your isolated NeoCloud sandbox.\nNo host ports or real cloud credentials are leaked.\nUse AWS CLI (aws), Azure CLI (az), GCP (gcloud), or OCI (oci) to interact.\n"
      };
      const state = {
        sandboxId,
        provider,
        instances: /* @__PURE__ */ new Map(),
        vpcs: /* @__PURE__ */ new Map([[defaultVpcId, defaultVpc]]),
        buckets: /* @__PURE__ */ new Map(),
        iamUsers: /* @__PURE__ */ new Map(),
        commandHistory: [],
        filesystem: initialFilesystem
      };
      this.sandboxes.set(sandboxId, state);
    }
    return this.sandboxes.get(sandboxId);
  }
  getSandboxState(sandboxId) {
    return this.sandboxes.get(sandboxId);
  }
  purgeSandboxState(sandboxId) {
    return this.sandboxes.delete(sandboxId);
  }
  // Compute Operations
  listInstances(sandboxId) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return [];
    return Array.from(state.instances.values());
  }
  createInstance(sandboxId, params) {
    const state = this.getOrCreateSandboxState(sandboxId, params.provider);
    const idPrefix = params.provider === "aws" ? "i-" : params.provider === "azure" ? "vm-" : params.provider === "gcp" ? "gce-" : "ocid1.instance.";
    const id = `${idPrefix}${Math.random().toString(36).substring(2, 10)}`;
    const privateIp = `10.0.1.${Math.floor(Math.random() * 200) + 20}`;
    const publicIp = `54.${Math.floor(Math.random() * 200) + 10}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
    const vpc = params.vpcId ? state.vpcs.get(params.vpcId) : Array.from(state.vpcs.values())[0];
    const instance = {
      id,
      name: params.name || `instance-${id.slice(-4)}`,
      provider: params.provider,
      sandboxId,
      instanceType: params.instanceType || (params.provider === "aws" ? "t3.micro" : params.provider === "azure" ? "Standard_B1s" : params.provider === "gcp" ? "e2-micro" : "VM.Standard.E4.Flex"),
      status: "running",
      privateIp,
      publicIp,
      vpcId: vpc ? vpc.id : "vpc-default",
      subnetId: params.subnetId || vpc?.subnets[0]?.id,
      imageId: params.imageId || "ami-neocloud-linux-2026",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      tags: params.tags || { Environment: "Sandbox", ManagedBy: "NeoCloud" },
      osType: "linux"
    };
    state.instances.set(id, instance);
    return instance;
  }
  updateInstanceStatus(sandboxId, instanceId, status) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return null;
    const instance = state.instances.get(instanceId);
    if (!instance) return null;
    if (status === "terminated") {
      instance.status = "terminated";
    } else {
      instance.status = status;
    }
    return instance;
  }
  // Network Operations
  listVpcs(sandboxId) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return [];
    return Array.from(state.vpcs.values());
  }
  createVpc(sandboxId, params) {
    const state = this.getOrCreateSandboxState(sandboxId, params.provider);
    const prefix = params.provider === "aws" ? "vpc-" : params.provider === "azure" ? "vnet-" : params.provider === "gcp" ? "vpc-" : "ocid1.vcn.";
    const id = `${prefix}${Math.random().toString(36).substring(2, 8)}`;
    const vpc = {
      id,
      name: params.name,
      provider: params.provider,
      sandboxId,
      cidrBlock: params.cidrBlock,
      status: "available",
      isDefault: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      subnets: [],
      securityGroups: [
        {
          id: `sg-${Math.random().toString(36).substring(2, 8)}`,
          vpcId: id,
          name: `${params.name}-default-sg`,
          description: "Default security group",
          rules: [
            { protocol: "all", portRange: "all", source: "0.0.0.0/0", type: "outbound" }
          ]
        }
      ]
    };
    state.vpcs.set(id, vpc);
    return vpc;
  }
  createSubnet(sandboxId, params) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return null;
    const vpc = state.vpcs.get(params.vpcId);
    if (!vpc) return null;
    const prefix = state.provider === "aws" ? "subnet-" : state.provider === "azure" ? "snet-" : "sub-";
    const subnet = {
      id: `${prefix}${Math.random().toString(36).substring(2, 8)}`,
      vpcId: params.vpcId,
      name: params.name,
      cidrBlock: params.cidrBlock,
      availabilityZone: params.availabilityZone || "zone-a",
      isPublic: params.isPublic ?? true
    };
    vpc.subnets.push(subnet);
    return subnet;
  }
  createSecurityGroup(sandboxId, params) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return null;
    const vpc = state.vpcs.get(params.vpcId);
    if (!vpc) return null;
    const sg = {
      id: `sg-${Math.random().toString(36).substring(2, 8)}`,
      vpcId: params.vpcId,
      name: params.name,
      description: params.description,
      rules: params.rules || [{ protocol: "tcp", portRange: "22", source: "0.0.0.0/0", type: "inbound" }]
    };
    vpc.securityGroups.push(sg);
    return sg;
  }
  // Storage Operations (Floci S3 Emulation Engine)
  validateBucketNameGlobally(name, excludeSandboxId, excludeBucketName) {
    if (!name || typeof name !== "string") {
      return { valid: false, error: "Bucket name cannot be empty.", errorCode: "InvalidBucketName" };
    }
    const trimmed = name.trim();
    if (trimmed.length < 3) {
      return {
        valid: false,
        error: "Bucket name must be at least 3 characters long. S3 requires names between 3 and 63 characters.",
        errorCode: "InvalidBucketName"
      };
    }
    if (trimmed.length > 63) {
      return {
        valid: false,
        error: "Bucket name cannot exceed 63 characters. S3 requires names between 3 and 63 characters.",
        errorCode: "InvalidBucketName"
      };
    }
    if (/[A-Z]/.test(trimmed)) {
      return {
        valid: false,
        error: "Bucket name must not contain uppercase letters. All characters must be lowercase (S3 global naming rule).",
        errorCode: "InvalidBucketName"
      };
    }
    if (/[^a-z0-9.-]/.test(trimmed)) {
      return {
        valid: false,
        error: "Bucket name can only contain lowercase letters, numbers, hyphens (-), and periods (.).",
        errorCode: "InvalidBucketName"
      };
    }
    if (/^[.-]|[.-]$/.test(trimmed)) {
      return {
        valid: false,
        error: "Bucket name must begin and end with a letter or number (cannot start or end with a hyphen or dot).",
        errorCode: "InvalidBucketName"
      };
    }
    if (/\.\./.test(trimmed)) {
      return {
        valid: false,
        error: "Bucket name must not contain two adjacent periods (..).",
        errorCode: "InvalidBucketName"
      };
    }
    if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(trimmed)) {
      return {
        valid: false,
        error: "Bucket name must not be formatted as an IP address (e.g., 192.168.5.4).",
        errorCode: "InvalidBucketName"
      };
    }
    const normalized = trimmed.toLowerCase();
    if (GLOBALLY_RESERVED_BUCKET_NAMES.has(normalized)) {
      return {
        valid: false,
        error: `BucketAlreadyExists: The requested bucket name "${normalized}" is reserved and unavailable globally in Amazon S3. Please choose a different name.`,
        errorCode: "BucketAlreadyExists"
      };
    }
    const stripped = normalized.replace(/[^a-z0-9]/g, "");
    for (const [sId, sState] of this.sandboxes.entries()) {
      for (const [bName, b] of sState.buckets.entries()) {
        if (sId === excludeSandboxId && bName === excludeBucketName) continue;
        if (bName.toLowerCase() === normalized) {
          return {
            valid: false,
            error: `BucketAlreadyExists: The requested bucket name "${normalized}" is not available. The S3 bucket namespace is shared by all users of the system globally.`,
            errorCode: "BucketAlreadyExists"
          };
        }
        const existingStripped = bName.toLowerCase().replace(/[^a-z0-9]/g, "");
        if (existingStripped === stripped) {
          return {
            valid: false,
            error: `BucketAlreadyExists: The bucket name "${normalized}" is too similar to existing global bucket "${bName}". Amazon S3 disallows confusingly similar bucket names globally.`,
            errorCode: "BucketAlreadyExists"
          };
        }
      }
    }
    return { valid: true, normalized };
  }
  listBuckets(sandboxId) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return [];
    return Array.from(state.buckets.values());
  }
  getBucket(sandboxId, bucketName) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return null;
    return state.buckets.get(bucketName) || null;
  }
  createBucket(sandboxId, params) {
    const validation = this.validateBucketNameGlobally(params.name);
    if (!validation.valid) {
      const err = new Error(validation.error || "Invalid bucket name");
      err.code = validation.errorCode || "InvalidBucketName";
      throw err;
    }
    const state = this.getOrCreateSandboxState(sandboxId, params.provider);
    const normalizedName = validation.normalized || params.name.toLowerCase();
    const bucket = {
      id: `bkt-${Math.random().toString(36).substring(2, 8)}`,
      name: normalizedName,
      provider: params.provider,
      sandboxId,
      region: params.region || (params.provider === "aws" ? "us-east-1" : params.provider === "azure" ? "eastus" : params.provider === "gcp" ? "us-central1" : "us-ashburn-1"),
      storageClass: "STANDARD",
      objectsCount: 0,
      totalSizeBytes: 0,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      objects: [],
      versioning: params.versioning || "Suspended",
      blockPublicAccess: params.blockPublicAccess || {
        blockPublicAcls: true,
        ignorePublicAcls: true,
        blockPublicPolicy: true,
        restrictPublicBuckets: true
      },
      defaultEncryption: "AES256 (SSE-S3)",
      tags: params.tags || { ManagedBy: "Floci-S3", Environment: "Sandbox" }
    };
    state.buckets.set(bucket.name, bucket);
    return bucket;
  }
  deleteBucket(sandboxId, bucketName, force) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return false;
    const bucket = state.buckets.get(bucketName);
    if (!bucket) return false;
    if (!force && bucket.objects.length > 0) {
      const err = new Error("BucketNotEmpty: The bucket you are trying to delete is not empty. Detach or delete all objects before deleting the bucket.");
      err.code = "BucketNotEmpty";
      throw err;
    }
    return state.buckets.delete(bucketName);
  }
  putObject(sandboxId, bucketName, object) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return null;
    const bucket = state.buckets.get(bucketName);
    if (!bucket) return null;
    let cleanKey = object.key.trim().replace(/^\/+/, "");
    if (!cleanKey) cleanKey = `object-${Date.now()}`;
    let sizeBytes = object.sizeBytes;
    if (typeof sizeBytes !== "number" || sizeBytes <= 0) {
      if (object.content.startsWith("data:")) {
        const base64Part = object.content.split(",")[1] || "";
        sizeBytes = Math.floor(base64Part.length * 3 / 4);
      } else {
        sizeBytes = Buffer.byteLength(object.content, "utf8");
      }
    }
    const md5sum = crypto.createHash("md5");
    md5sum.update(object.content);
    const eTag = `"${md5sum.digest("hex")}"`;
    const existingIndex = bucket.objects.findIndex((o) => o.key === cleanKey);
    const obj = {
      key: cleanKey,
      sizeBytes,
      lastModified: (/* @__PURE__ */ new Date()).toISOString(),
      contentType: object.contentType || this.guessContentType(cleanKey),
      eTag,
      storageClass: object.storageClass || "STANDARD",
      content: object.content
    };
    if (existingIndex >= 0) {
      bucket.objects[existingIndex] = obj;
    } else {
      bucket.objects.push(obj);
    }
    bucket.objectsCount = bucket.objects.length;
    bucket.totalSizeBytes = bucket.objects.reduce((acc, curr) => acc + curr.sizeBytes, 0);
    return obj;
  }
  getObject(sandboxId, bucketName, key) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return null;
    const bucket = state.buckets.get(bucketName);
    if (!bucket) return null;
    const cleanKey = key.replace(/^\/+/, "");
    const obj = bucket.objects.find((o) => o.key === cleanKey);
    if (!obj) return null;
    return {
      object: obj,
      content: obj.content || ""
    };
  }
  deleteObject(sandboxId, bucketName, key) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return false;
    const bucket = state.buckets.get(bucketName);
    if (!bucket) return false;
    const cleanKey = key.replace(/^\/+/, "");
    const initialLen = bucket.objects.length;
    bucket.objects = bucket.objects.filter((o) => o.key !== cleanKey);
    if (bucket.objects.length !== initialLen) {
      bucket.objectsCount = bucket.objects.length;
      bucket.totalSizeBytes = bucket.objects.reduce((acc, curr) => acc + curr.sizeBytes, 0);
      return true;
    }
    return false;
  }
  emptyBucket(sandboxId, bucketName) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return false;
    const bucket = state.buckets.get(bucketName);
    if (!bucket) return false;
    bucket.objects = [];
    bucket.objectsCount = 0;
    bucket.totalSizeBytes = 0;
    return true;
  }
  setBucketPolicy(sandboxId, bucketName, policyJson) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return false;
    const bucket = state.buckets.get(bucketName);
    if (!bucket) return false;
    try {
      JSON.parse(policyJson);
      bucket.policy = policyJson;
      return true;
    } catch {
      throw new Error("MalformedPolicy: The specified bucket policy syntax is invalid JSON.");
    }
  }
  getBucketPolicy(sandboxId, bucketName) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return null;
    const bucket = state.buckets.get(bucketName);
    if (!bucket) return null;
    return bucket.policy || null;
  }
  deleteBucketPolicy(sandboxId, bucketName) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return false;
    const bucket = state.buckets.get(bucketName);
    if (!bucket) return false;
    delete bucket.policy;
    return true;
  }
  setBucketCors(sandboxId, bucketName, corsJson) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return false;
    const bucket = state.buckets.get(bucketName);
    if (!bucket) return false;
    try {
      JSON.parse(corsJson);
      bucket.cors = corsJson;
      return true;
    } catch {
      throw new Error("MalformedCORS: The specified CORS configuration is invalid JSON.");
    }
  }
  updateBucketProperties(sandboxId, bucketName, props) {
    const state = this.getSandboxState(sandboxId);
    if (!state) return null;
    const bucket = state.buckets.get(bucketName);
    if (!bucket) return null;
    if (props.versioning) bucket.versioning = props.versioning;
    if (props.blockPublicAccess) bucket.blockPublicAccess = props.blockPublicAccess;
    if (props.defaultEncryption) bucket.defaultEncryption = props.defaultEncryption;
    if (props.tags) bucket.tags = { ...bucket.tags, ...props.tags };
    return bucket;
  }
  setBucketWebsiteConfig(sandboxId, bucketName, config) {
    let bucket = null;
    const state = this.getSandboxState(sandboxId);
    if (state) {
      bucket = state.buckets.get(bucketName) || null;
    }
    if (!bucket) {
      for (const s of this.sandboxes.values()) {
        const found = s.buckets.get(bucketName);
        if (found) {
          bucket = found;
          break;
        }
      }
    }
    if (!bucket) throw new Error(`NoSuchBucket: The specified bucket "${bucketName}" does not exist.`);
    const indexDoc = (config.indexDocument || "index.html").trim() || "index.html";
    const errorDoc = config.errorDocument ? config.errorDocument.trim() : void 0;
    const endpoint = `http://${bucket.name}.s3-website.${bucket.region}.floci.local`;
    bucket.websiteConfig = {
      enabled: config.enabled,
      indexDocument: indexDoc,
      errorDocument: errorDoc,
      endpoint: config.enabled ? endpoint : void 0
    };
    return bucket.websiteConfig;
  }
  getBucketWebsiteConfig(sandboxId, bucketName) {
    let bucket = null;
    const state = this.getSandboxState(sandboxId);
    if (state) {
      bucket = state.buckets.get(bucketName) || null;
    }
    if (!bucket) {
      for (const s of this.sandboxes.values()) {
        const found = s.buckets.get(bucketName);
        if (found) {
          bucket = found;
          break;
        }
      }
    }
    if (!bucket) return null;
    return bucket.websiteConfig || {
      enabled: false,
      indexDocument: "index.html",
      errorDocument: "error.html"
    };
  }
  deleteBucketWebsiteConfig(sandboxId, bucketName) {
    let bucket = null;
    const state = this.getSandboxState(sandboxId);
    if (state) {
      bucket = state.buckets.get(bucketName) || null;
    }
    if (!bucket) {
      for (const s of this.sandboxes.values()) {
        const found = s.buckets.get(bucketName);
        if (found) {
          bucket = found;
          break;
        }
      }
    }
    if (!bucket) return false;
    bucket.websiteConfig = {
      enabled: false,
      indexDocument: "index.html",
      errorDocument: "error.html"
    };
    return true;
  }
  resolveWebsiteAsset(sandboxId, bucketName, rawPath) {
    let bucket = null;
    const state = this.getSandboxState(sandboxId);
    if (state) {
      bucket = state.buckets.get(bucketName) || null;
    }
    if (!bucket) {
      for (const s of this.sandboxes.values()) {
        const found = s.buckets.get(bucketName);
        if (found) {
          bucket = found;
          break;
        }
      }
    }
    if (!bucket) {
      return {
        status: 404,
        contentType: "text/html; charset=utf-8",
        body: `<!DOCTYPE html><html><head><title>404 NoSuchBucket</title><style>body{font-family:system-ui,-apple-system,sans-serif;padding:3rem;background:#090d16;color:#f8fafc;}h1{color:#f43f5e;font-size:1.5rem;}pre{background:#1e293b;padding:1rem;border-radius:6px;color:#94a3b8;overflow-x:auto;}</style></head><body><h1>404 NoSuchBucket</h1><p>The specified bucket <code>${bucketName}</code> does not exist in this environment.</p></body></html>`
      };
    }
    if (!bucket.websiteConfig || !bucket.websiteConfig.enabled) {
      return {
        status: 403,
        contentType: "text/html; charset=utf-8",
        body: `<!DOCTYPE html><html><head><title>403 WebsiteHostingNotEnabled</title><style>body{font-family:system-ui,-apple-system,sans-serif;padding:3rem;background:#090d16;color:#f8fafc;}h1{color:#fbbf24;font-size:1.5rem;}code{color:#38bdf8;background:#1e293b;padding:0.2rem 0.4rem;border-radius:4px;}</style></head><body><h1>403 WebsiteHostingNotEnabled</h1><p>Static website hosting is currently disabled for bucket <code>${bucketName}</code>.</p><p style="color:#94a3b8;margin-top:1rem;">To enable it, open Bucket Properties in the NeoCloud console and enable <strong>Static website hosting</strong>.</p></body></html>`
      };
    }
    const indexDocument = bucket.websiteConfig.indexDocument || "index.html";
    const errorDocument = bucket.websiteConfig.errorDocument;
    let decodedPath = "";
    try {
      decodedPath = decodeURIComponent(rawPath || "");
    } catch {
      decodedPath = rawPath || "";
    }
    decodedPath = decodedPath.replace(/^\/+/, "");
    let targetKey = decodedPath;
    if (!targetKey || targetKey.endsWith("/")) {
      targetKey = targetKey ? `${targetKey}${indexDocument}` : indexDocument;
    }
    let matchedObj = bucket.objects.find((o) => o.key === targetKey);
    if (!matchedObj && !targetKey.includes(".")) {
      matchedObj = bucket.objects.find((o) => o.key === `${targetKey}/${indexDocument}`) || bucket.objects.find((o) => o.key === `${targetKey}.html`);
    }
    if (!matchedObj) {
      matchedObj = bucket.objects.find((o) => o.key.toLowerCase() === targetKey.toLowerCase());
    }
    if (!matchedObj && (targetKey === "" || targetKey === "/")) {
      matchedObj = bucket.objects.find((o) => o.key === indexDocument);
    }
    if (matchedObj) {
      const content = matchedObj.content || "";
      const dataUrlMatch = content.match(/^data:([^;]+);base64,(.+)$/);
      if (dataUrlMatch) {
        const mime = dataUrlMatch[1];
        const buffer = Buffer.from(dataUrlMatch[2], "base64");
        return {
          status: 200,
          contentType: mime || matchedObj.contentType || this.guessContentType(matchedObj.key),
          buffer,
          isBinary: true,
          eTag: matchedObj.eTag
        };
      }
      return {
        status: 200,
        contentType: matchedObj.contentType || this.guessContentType(matchedObj.key),
        body: content,
        eTag: matchedObj.eTag
      };
    }
    if (errorDocument) {
      const errObj = bucket.objects.find((o) => o.key === errorDocument || o.key.toLowerCase() === errorDocument.toLowerCase());
      if (errObj) {
        const errContent = errObj.content || "";
        const errDataUrlMatch = errContent.match(/^data:([^;]+);base64,(.+)$/);
        if (errDataUrlMatch) {
          return {
            status: 404,
            contentType: errDataUrlMatch[1] || "text/html; charset=utf-8",
            buffer: Buffer.from(errDataUrlMatch[2], "base64"),
            isBinary: true,
            eTag: errObj.eTag
          };
        }
        return {
          status: 404,
          contentType: errObj.contentType || "text/html; charset=utf-8",
          body: errContent,
          eTag: errObj.eTag
        };
      }
    }
    return {
      status: 404,
      contentType: "text/html; charset=utf-8",
      body: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>404 Not Found</title>
  <style>
    body { font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; background-color: #0b0f19; color: #f1f5f9; padding: 3rem; margin: 0; }
    .card { background-color: #111827; border: 1px solid #1f2937; border-radius: 8px; max-width: 680px; margin: 0 auto; padding: 2rem; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5); }
    h1 { color: #f43f5e; font-size: 1.5rem; margin-top: 0; font-weight: 700; letter-spacing: -0.025em; }
    p { color: #94a3b8; font-size: 0.95rem; line-height: 1.5; }
    ul { list-style: none; padding: 0; margin: 1.5rem 0; background: #0f172a; border: 1px solid #1e293b; border-radius: 6px; }
    li { padding: 0.65rem 1rem; border-bottom: 1px solid #1e293b; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.85rem; display: flex; }
    li:last-child { border-bottom: none; }
    li span.label { width: 140px; color: #64748b; font-weight: 600; flex-shrink: 0; }
    li span.val { color: #38bdf8; word-break: break-all; }
    .footer { margin-top: 1.5rem; font-size: 0.8rem; color: #475569; text-align: right; }
  </style>
</head>
<body>
  <div class="card">
    <h1>404 Not Found</h1>
    <p>The file or object you requested could not be located in this S3 bucket static website distribution.</p>
    <ul>
      <li><span class="label">Code:</span><span class="val">NoSuchKey</span></li>
      <li><span class="label">Key:</span><span class="val">${targetKey || "(root)"}</span></li>
      <li><span class="label">Bucket:</span><span class="val">${bucketName}</span></li>
      <li><span class="label">Region:</span><span class="val">${bucket.region}</span></li>
    </ul>
    <div class="footer">AmazonS3 Static Website Hosting Emulator &bull; NeoCloud Engine</div>
  </div>
</body>
</html>`
    };
  }
  guessContentType(key) {
    const ext = key.split(".").pop()?.toLowerCase();
    switch (ext) {
      case "html":
      case "htm":
        return "text/html; charset=utf-8";
      case "json":
        return "application/json; charset=utf-8";
      case "js":
      case "mjs":
        return "application/javascript; charset=utf-8";
      case "css":
        return "text/css; charset=utf-8";
      case "txt":
      case "log":
        return "text/plain; charset=utf-8";
      case "csv":
        return "text/csv; charset=utf-8";
      case "xml":
        return "application/xml; charset=utf-8";
      case "pdf":
        return "application/pdf";
      case "png":
        return "image/png";
      case "jpg":
      case "jpeg":
        return "image/jpeg";
      case "gif":
        return "image/gif";
      case "svg":
        return "image/svg+xml";
      case "webp":
        return "image/webp";
      case "ico":
        return "image/x-icon";
      case "woff":
        return "font/woff";
      case "woff2":
        return "font/woff2";
      case "ttf":
        return "font/ttf";
      case "otf":
        return "font/otf";
      case "zip":
        return "application/zip";
      case "tar":
        return "application/x-tar";
      case "gz":
        return "application/gzip";
      case "mp3":
        return "audio/mpeg";
      case "mp4":
        return "video/mp4";
      default:
        return "application/octet-stream";
    }
  }
  // IAM Operations
  listIamUsers(sandboxId, provider) {
    try {
      const dbUsers = db.listIamUsers(sandboxId, provider);
      if (dbUsers.length > 0) return dbUsers;
    } catch (e) {
      console.warn("DB listIamUsers fallback to memory:", e);
    }
    const state = this.getSandboxState(sandboxId);
    if (!state) return [];
    return Array.from(state.iamUsers.values());
  }
  createIamUser(sandboxId, username, provider, options) {
    const state = this.getOrCreateSandboxState(sandboxId, provider);
    let created;
    try {
      created = db.createIamUser({
        username,
        provider,
        sandboxId,
        password: options?.password,
        policies: options?.policies,
        groups: options?.groups,
        generateKeys: options?.generateKeys
      });
    } catch {
      created = {
        id: `usr-${Math.random().toString(36).substring(2, 8)}`,
        username,
        provider,
        sandboxId,
        attachedPolicies: options?.policies || ["ReadOnlyAccess"],
        accessKeysCount: 1,
        accessKeyId: "AKIA" + Math.random().toString(36).substring(2, 10).toUpperCase(),
        arn: `arn:neocloud:${provider}::123456789012:user/${username}`,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
    }
    state.iamUsers.set(username, created);
    return created;
  }
}
const flociRuntime = new FlociRuntimeEngine();
export {
  GLOBALLY_RESERVED_BUCKET_NAMES,
  flociRuntime
};
