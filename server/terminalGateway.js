import { flociRuntime } from "./floci/runtimeState.js";
import { sandboxManager } from "./sandboxManager.js";
import { flociCli } from "./floci/flociCli.js";
import { db } from "./db.js";
import { WebSocket } from "ws";
class TerminalSession {
  constructor(sessionId, sandboxId, provider, mode = "cloud_cli") {
    this.currentDir = "/home/student";
    this.inputBuffer = "";
    this.history = [];
    this.historyIndex = -1;
    this.ws = null;
    this.sessionId = sessionId;
    this.sandboxId = sandboxId;
    this.provider = provider;
    this.mode = mode;
  }
  attachSocket(ws) {
    this.ws = ws;
    this.sendBanner();
    this.sendPrompt();
  }
  send(text) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: "output", data: text }));
    }
  }
  sendBanner() {
    this.send("\r\n\x1B[1;36m=== NeoCloud Isolated Sandbox Terminal ===\x1B[0m\r\n");
    this.send(`\x1B[90mSession: ${this.sessionId} | Sandbox: ${this.sandboxId} | Provider: ${this.provider.toUpperCase()} | DB: SQLite (node:sqlite)\x1B[0m\r
`);
    if (this.mode === "cloud_cli") {
      this.send(`\x1B[33mMode: Cloud CLI Console (${this.provider.toUpperCase()} CLI active. Type 'floci help' or 'help' for examples)\x1B[0m\r
\r
`);
    } else {
      this.send(`\x1B[32mMode: Linux Instance Shell (/bin/bash, Isolated container filesystem)\x1B[0m\r
\r
`);
    }
  }
  sendPrompt() {
    if (this.mode === "cloud_cli") {
      const promptSymbol = this.provider === "aws" ? "aws" : this.provider === "azure" ? "az" : this.provider === "gcp" ? "gcloud" : "oci";
      this.send(`\x1B[1;34mneocloud-${promptSymbol}\x1B[0m:\x1B[32m~\x1B[0m$ `);
    } else {
      this.send(`\x1B[1;32mstudent@neocloud-sandbox\x1B[0m:\x1B[34m${this.currentDir}\x1B[0m$ `);
    }
  }
  handleInput(raw) {
    for (let i = 0; i < raw.length; i++) {
      const char = raw[i];
      const code = char.charCodeAt(0);
      if (code === 3) {
        this.send("^C\r\n");
        this.inputBuffer = "";
        this.sendPrompt();
        continue;
      }
      if (code === 4) {
        if (this.inputBuffer.length === 0) {
          this.send("\r\nlogout\r\n");
          this.sendPrompt();
        }
        continue;
      }
      if (char === "\r" || char === "\n") {
        this.send("\r\n");
        const cmd = this.inputBuffer.trim();
        if (cmd.length > 0) {
          this.history.push(cmd);
          this.historyIndex = this.history.length;
          this.executeCommand(cmd);
        } else {
          this.sendPrompt();
        }
        this.inputBuffer = "";
        continue;
      }
      if (code === 127 || code === 8) {
        if (this.inputBuffer.length > 0) {
          this.inputBuffer = this.inputBuffer.slice(0, -1);
          this.send("\b \b");
        }
        continue;
      }
      if (raw.slice(i, i + 3) === "\x1B[A") {
        i += 2;
        if (this.historyIndex > 0) {
          this.historyIndex--;
          this.replaceCurrentLine(this.history[this.historyIndex]);
        }
        continue;
      }
      if (raw.slice(i, i + 3) === "\x1B[B") {
        i += 2;
        if (this.historyIndex < this.history.length - 1) {
          this.historyIndex++;
          this.replaceCurrentLine(this.history[this.historyIndex]);
        } else {
          this.historyIndex = this.history.length;
          this.replaceCurrentLine("");
        }
        continue;
      }
      if (code >= 32) {
        this.inputBuffer += char;
        this.send(char);
      }
    }
  }
  replaceCurrentLine(newLine) {
    while (this.inputBuffer.length > 0) {
      this.send("\b \b");
      this.inputBuffer = this.inputBuffer.slice(0, -1);
    }
    this.inputBuffer = newLine;
    this.send(newLine);
  }
  switchMode(newMode) {
    this.mode = newMode;
    this.send(`\r
\x1B[36m[Switched terminal mode to: ${newMode === "cloud_cli" ? "Cloud CLI" : "Linux Instance Shell"}]\x1B[0m\r
`);
    this.sendPrompt();
  }
  executeCommand(fullCommand) {
    const sandbox = sandboxManager.getSandbox(this.sandboxId);
    if (!sandbox) {
      this.send("\x1B[31mError: Sandbox not found or has expired.\x1B[0m\r\n");
      this.sendPrompt();
      return;
    }
    const state = flociRuntime.getOrCreateSandboxState(this.sandboxId, this.provider);
    state.commandHistory.push(fullCommand);
    const parts = fullCommand.trim().split(/\s+/);
    const main = parts[0].toLowerCase();
    if (main === "clear") {
      this.send("\x1B[2J\x1B[H");
      this.sendPrompt();
      return;
    }
    if (main === "help") {
      this.send("\r\n\x1B[1mNeoCloud Sandbox Terminal Commands:\x1B[0m\r\n");
      this.send("  \x1B[36mfloci ...\x1B[0m    Unified Floci CLI (iam, db, status, sandbox, compute, storage)\r\n");
      this.send("  \x1B[36maws ...\x1B[0m      Run AWS CLI commands (ec2, vpc, s3, iam)\r\n");
      this.send("  \x1B[36maz ...\x1B[0m       Run Azure CLI commands (vm, network, storage)\r\n");
      this.send("  \x1B[36mgcloud ...\x1B[0m   Run Google Cloud SDK commands (compute, storage)\r\n");
      this.send("  \x1B[36moci ...\x1B[0m      Run Oracle Cloud Infrastructure CLI commands\r\n");
      this.send("  \x1B[32mls, cat, pwd, mkdir, echo, whoami, uname, curl, env, clear\x1B[0m\r\n\r\n");
      this.sendPrompt();
      return;
    }
    if (main === "floci") {
      const res = flociCli.execute(fullCommand, {
        sandboxId: this.sandboxId,
        provider: this.provider
      });
      this.send(res.output);
      this.sendPrompt();
      return;
    }
    if (["ls", "cat", "pwd", "mkdir", "echo", "whoami", "uname", "uptime", "env", "id", "date"].includes(main)) {
      this.handleLinuxCommand(main, parts, state);
      this.sendPrompt();
      return;
    }
    if (main === "aws") {
      this.handleAwsCli(parts.slice(1), state);
      this.sendPrompt();
      return;
    }
    if (main === "az") {
      this.handleAzureCli(parts.slice(1), state);
      this.sendPrompt();
      return;
    }
    if (main === "gcloud") {
      this.handleGcpCli(parts.slice(1), state);
      this.sendPrompt();
      return;
    }
    if (main === "oci") {
      this.handleOciCli(parts.slice(1), state);
      this.sendPrompt();
      return;
    }
    if (this.mode === "cloud_cli") {
      if (this.provider === "aws" && (parts[0] === "ec2" || parts[0] === "s3" || parts[0] === "iam")) {
        this.handleAwsCli(parts, state);
        this.sendPrompt();
        return;
      }
    }
    this.send(`\x1B[31mbash: ${main}: command not found. Type 'help' for available commands.\x1B[0m\r
`);
    this.sendPrompt();
  }
  handleLinuxCommand(main, parts, state) {
    switch (main) {
      case "pwd":
        this.send(`${this.currentDir}\r
`);
        break;
      case "whoami":
        this.send("student\r\n");
        break;
      case "id":
        this.send("uid=1001(student) gid=1001(student) groups=1001(student),27(sudo)\r\n");
        break;
      case "uname":
        this.send("Linux neocloud-sandbox-worker-02 6.6.12-neocloud-floci #1 SMP PREEMPT x86_64 GNU/Linux\r\n");
        break;
      case "uptime":
        this.send(" 14:22:01 up 3 hrs,  1 user,  load average: 0.12, 0.08, 0.05\r\n");
        break;
      case "date":
        this.send(`${(/* @__PURE__ */ new Date()).toUTCString()}\r
`);
        break;
      case "echo":
        const echoText = parts.slice(1).join(" ").replace(/^["']|["']$/g, "");
        this.send(`${echoText}\r
`);
        break;
      case "mkdir":
        if (!parts[1]) {
          this.send("mkdir: missing operand\r\n");
        } else {
          const dirPath = parts[1].startsWith("/") ? parts[1] : `${this.currentDir}/${parts[1]}`;
          state.filesystem[`${dirPath}/.keep`] = "";
          this.send("\x1B[32mDirectory created.\x1B[0m\r\n");
        }
        break;
      case "ls": {
        const files = Object.keys(state.filesystem).filter((k) => k.startsWith(this.currentDir));
        if (files.length === 0) {
          this.send("welcome.txt\r\n");
        } else {
          const names = files.map((f) => f.replace(`${this.currentDir}/`, "").split("/")[0]).filter(Boolean);
          const unique = Array.from(new Set(names.length > 0 ? names : ["welcome.txt", "config.json"]));
          this.send(`${unique.join("  ")}\r
`);
        }
        break;
      }
      case "cat": {
        const fileTarget = parts[1];
        if (!fileTarget) {
          this.send("cat: missing file operand\r\n");
        } else {
          const fullPath = fileTarget.startsWith("/") ? fileTarget : `${this.currentDir}/${fileTarget}`;
          const content = state.filesystem[fullPath] || state.filesystem[`/home/student/${fileTarget}`];
          if (content !== void 0) {
            this.send(`${content}\r
`);
          } else {
            this.send(`cat: ${fileTarget}: No such file or directory\r
`);
          }
        }
        break;
      }
      case "env":
        this.send(`USER=student\r
HOME=/home/student\r
SHELL=/bin/bash\r
NEOCLOUD_SANDBOX_ID=${this.sandboxId}\r
FLOCI_PROVIDER=${this.provider}\r
`);
        break;
    }
  }
  // AWS CLI Implementation
  handleAwsCli(args, state) {
    if (args.length === 0) {
      this.send("\x1B[33musage: aws [options] <command> <subcommand> [parameters]\x1B[0m\r\n");
      return;
    }
    const service = args[0];
    if (service === "ec2") {
      const sub = args[1];
      if (sub === "describe-instances") {
        const instances = Array.from(state.instances.values());
        const json = {
          Reservations: instances.map((i) => ({
            ReservationId: `r-${i.id.slice(2)}`,
            Instances: [{
              InstanceId: i.id,
              InstanceType: i.instanceType,
              State: { Name: i.status },
              PrivateIpAddress: i.privateIp,
              PublicIpAddress: i.publicIp,
              VpcId: i.vpcId,
              SubnetId: i.subnetId,
              LaunchTime: i.createdAt
            }]
          }))
        };
        this.send(`${JSON.stringify(json, null, 2)}\r
`);
      } else if (sub === "run-instances") {
        const typeIndex = args.indexOf("--instance-type");
        const instanceType = typeIndex >= 0 && args[typeIndex + 1] ? args[typeIndex + 1] : "t3.micro";
        const inst = flociRuntime.createInstance(this.sandboxId, {
          name: `ec2-cli-${Math.random().toString(36).substring(2, 6)}`,
          provider: "aws",
          instanceType
        });
        const out = {
          OwnerId: "123456789012",
          ReservationId: `r-${inst.id.slice(2)}`,
          Instances: [{
            InstanceId: inst.id,
            InstanceType: inst.instanceType,
            State: { Code: 16, Name: "running" },
            PrivateIpAddress: inst.privateIp,
            PublicIpAddress: inst.publicIp,
            VpcId: inst.vpcId
          }]
        };
        this.send(`\x1B[32m${JSON.stringify(out, null, 2)}\x1B[0m\r
`);
      } else if (sub === "describe-vpcs") {
        const vpcs = Array.from(state.vpcs.values());
        this.send(`${JSON.stringify({ Vpcs: vpcs.map((v) => ({ VpcId: v.id, CidrBlock: v.cidrBlock, State: v.status, IsDefault: v.isDefault })) }, null, 2)}\r
`);
      } else if (sub === "create-vpc") {
        const cidrIdx = args.indexOf("--cidr-block");
        const cidr = cidrIdx >= 0 && args[cidrIdx + 1] ? args[cidrIdx + 1] : "10.0.0.0/16";
        const vpc = flociRuntime.createVpc(this.sandboxId, {
          name: "cli-vpc",
          cidrBlock: cidr,
          provider: "aws"
        });
        this.send(`\x1B[32m${JSON.stringify({ Vpc: { VpcId: vpc.id, CidrBlock: vpc.cidrBlock, State: "available" } }, null, 2)}\x1B[0m\r
`);
      } else {
        this.send(`\x1B[33mSupported ec2 subcommands: describe-instances, run-instances, describe-vpcs, create-vpc\x1B[0m\r
`);
      }
      return;
    }
    if (service === "s3") {
      const sub = args[1];
      if (sub === "ls") {
        const target = args[2];
        if (!target) {
          const buckets = Array.from(state.buckets.values());
          if (buckets.length === 0) {
            this.send("\x1B[90m(No buckets found in sandbox)\x1B[0m\r\n");
          } else {
            buckets.forEach((b) => {
              this.send(`${b.createdAt.slice(0, 10)} ${b.createdAt.slice(11, 19)} ${b.name}\r
`);
            });
          }
        } else {
          const bucketName = target.replace("s3://", "").replace("/", "");
          const b = state.buckets.get(bucketName);
          if (!b) {
            this.send(`\x1B[31mAn error occurred (NoSuchBucket) when calling the ListObjectsV2 operation: The specified bucket does not exist\x1B[0m\r
`);
          } else if (b.objects.length === 0) {
            this.send("\x1B[90m(Bucket is currently empty)\x1B[0m\r\n");
          } else {
            b.objects.forEach((o) => {
              this.send(`${o.lastModified.slice(0, 10)} ${o.lastModified.slice(11, 19)}  ${String(o.sizeBytes).padStart(10)}  ${o.key}\r
`);
            });
          }
        }
      } else if (sub === "mb") {
        const target = args[2] || "";
        const bucketName = target.replace("s3://", "").replace(/\/$/, "");
        if (!bucketName) {
          this.send("make_bucket failed: s3://<bucket_name> required\r\n");
        } else {
          try {
            flociRuntime.createBucket(this.sandboxId, { name: bucketName, provider: "aws" });
            this.send(`\x1B[32mmake_bucket: s3://${bucketName}\x1B[0m\r
`);
          } catch (err) {
            this.send(`\x1B[31mmake_bucket failed: s3://${bucketName} An error occurred (${err.code || "BucketAlreadyExists"}): ${err.message}\x1B[0m\r
`);
          }
        }
      } else if (sub === "rb") {
        const target = args[2] || "";
        const bucketName = target.replace("s3://", "").replace(/\/$/, "");
        const force = args.includes("--force");
        if (!bucketName) {
          this.send("remove_bucket failed: s3://<bucket_name> required\r\n");
        } else {
          try {
            flociRuntime.deleteBucket(this.sandboxId, bucketName, force);
            this.send(`\x1B[32mremove_bucket: s3://${bucketName}\x1B[0m\r
`);
          } catch (err) {
            this.send(`\x1B[31mremove_bucket failed: s3://${bucketName} An error occurred (${err.code || "DeleteError"}): ${err.message}\x1B[0m\r
`);
          }
        }
      } else if (sub === "rm") {
        const target = args[2] || "";
        if (!target.startsWith("s3://")) {
          this.send("delete failed: target must be s3://<bucket>/<key>\r\n");
        } else {
          const raw = target.replace("s3://", "");
          const bName = raw.split("/")[0];
          const key = raw.slice(bName.length + 1);
          if (!key) {
            this.send("delete failed: key is required. e.g. s3://bucket/key\r\n");
          } else {
            const ok = flociRuntime.deleteObject(this.sandboxId, bName, key);
            if (ok) {
              this.send(`\x1B[32mdelete: s3://${bName}/${key}\x1B[0m\r
`);
            } else {
              this.send(`\x1B[31mdelete failed: key '${key}' not found in bucket '${bName}'\x1B[0m\r
`);
            }
          }
        }
      } else if (sub === "cp") {
        const src = args[2];
        const dest = args[3];
        if (!src || !dest) {
          this.send("usage: aws s3 cp <source> <destination>\r\n");
          return;
        }
        if (dest.startsWith("s3://")) {
          const rawDest = dest.replace("s3://", "");
          const bName = rawDest.split("/")[0];
          let key = rawDest.slice(bName.length + 1) || src.split("/").pop() || "file.txt";
          const resolvedPath = src.startsWith("/") ? src : `${this.currentDir}/${src}`;
          const fileContent = state.filesystem[resolvedPath] || state.filesystem[src] || `Local file data uploaded from ${src} on ${(/* @__PURE__ */ new Date()).toISOString()}`;
          const obj = flociRuntime.putObject(this.sandboxId, bName, {
            key,
            content: fileContent
          });
          if (obj) {
            this.send(`\x1B[32mupload: ${src} to s3://${bName}/${key} (${obj.sizeBytes} bytes)\x1B[0m\r
`);
          } else {
            this.send(`\x1B[31mupload failed: Bucket '${bName}' not found.\x1B[0m\r
`);
          }
        } else if (src.startsWith("s3://")) {
          const rawSrc = src.replace("s3://", "");
          const bName = rawSrc.split("/")[0];
          const key = rawSrc.slice(bName.length + 1);
          const found = flociRuntime.getObject(this.sandboxId, bName, key);
          if (!found) {
            this.send(`\x1B[31mdownload failed: Object '${key}' not found in s3://${bName}\x1B[0m\r
`);
          } else {
            const destPath = dest.startsWith("/") ? dest : `${this.currentDir}/${dest}`;
            state.filesystem[destPath] = found.content;
            this.send(`\x1B[32mdownload: s3://${bName}/${key} to ${dest} (${found.object.sizeBytes} bytes)\x1B[0m\r
`);
          }
        } else {
          this.send("usage: aws s3 cp <source> <destination> (one argument must be s3:// URI)\r\n");
        }
      } else {
        this.send("\x1B[33mSupported s3 subcommands: ls, mb, rb, rm, cp\x1B[0m\r\n");
      }
      return;
    }
    if (service === "s3api") {
      const sub = args[1];
      if (sub === "list-buckets") {
        const buckets = flociRuntime.listBuckets(this.sandboxId);
        const out = {
          Buckets: buckets.map((b) => ({
            Name: b.name,
            CreationDate: b.createdAt
          })),
          Owner: {
            DisplayName: "neocloud-floci-student",
            ID: "123456789012"
          }
        };
        this.send(`\x1B[32m${JSON.stringify(out, null, 2)}\x1B[0m\r
`);
      } else if (sub === "create-bucket") {
        const bIdx = args.indexOf("--bucket");
        const bucketName = bIdx >= 0 && args[bIdx + 1] ? args[bIdx + 1] : args[2];
        if (!bucketName) {
          this.send("usage: aws s3api create-bucket --bucket <name>\r\n");
        } else {
          try {
            const b = flociRuntime.createBucket(this.sandboxId, { name: bucketName, provider: "aws" });
            this.send(`\x1B[32m${JSON.stringify({ Location: `/${b.name}` }, null, 2)}\x1B[0m\r
`);
          } catch (err) {
            this.send(`\x1B[31mAn error occurred (${err.code || "BucketAlreadyExists"}): ${err.message}\x1B[0m\r
`);
          }
        }
      } else if (sub === "get-object") {
        const bIdx = args.indexOf("--bucket");
        const kIdx = args.indexOf("--key");
        const bucket = bIdx >= 0 ? args[bIdx + 1] : "";
        const key = kIdx >= 0 ? args[kIdx + 1] : "";
        const outfile = args[args.length - 1];
        if (!bucket || !key) {
          this.send("usage: aws s3api get-object --bucket <name> --key <key> <outfile>\r\n");
        } else {
          const item = flociRuntime.getObject(this.sandboxId, bucket, key);
          if (!item) {
            this.send(`\x1B[31mNoSuchKey: The specified key does not exist.\x1B[0m\r
`);
          } else {
            if (outfile && !outfile.startsWith("-")) {
              const destPath = outfile.startsWith("/") ? outfile : `${this.currentDir}/${outfile}`;
              state.filesystem[destPath] = item.content;
            }
            this.send(`\x1B[32m${JSON.stringify({
              AcceptRanges: "bytes",
              LastModified: item.object.lastModified,
              ContentLength: item.object.sizeBytes,
              ETag: item.object.eTag,
              ContentType: item.object.contentType
            }, null, 2)}\x1B[0m\r
`);
          }
        }
      } else if (sub === "delete-object") {
        const bIdx = args.indexOf("--bucket");
        const kIdx = args.indexOf("--key");
        const bucket = bIdx >= 0 ? args[bIdx + 1] : "";
        const key = kIdx >= 0 ? args[kIdx + 1] : "";
        if (!bucket || !key) {
          this.send("usage: aws s3api delete-object --bucket <name> --key <key>\r\n");
        } else {
          flociRuntime.deleteObject(this.sandboxId, bucket, key);
          this.send(`\x1B[32m{ "DeleteMarker": true }\x1B[0m\r
`);
        }
      } else {
        this.send("\x1B[33mSupported s3api commands: list-buckets, create-bucket, get-object, delete-object\x1B[0m\r\n");
      }
      return;
    }
    if (service === "iam") {
      const sub = args[1];
      if (sub === "list-users") {
        const users = db.listIamUsers(this.sandboxId, "aws");
        this.send(`${JSON.stringify({ Users: users.map((u) => ({ UserName: u.username, UserId: u.id, Arn: u.arn, CreateDate: u.createdAt })) }, null, 2)}\r
`);
      } else if (sub === "create-user") {
        const uIndex = args.indexOf("--user-name");
        const username = uIndex >= 0 && args[uIndex + 1] ? args[uIndex + 1] : `student-user-${Math.random().toString(36).slice(2, 6)}`;
        const user = db.createIamUser({
          username,
          provider: "aws",
          sandboxId: this.sandboxId,
          password: "AwsUser@2026",
          policies: ["ReadOnlyAccess"],
          generateKeys: true
        });
        flociRuntime.createIamUser(this.sandboxId, username, "aws");
        this.send(`\x1B[32m${JSON.stringify({ User: { Path: "/", UserName: user.username, UserId: user.id, Arn: user.arn, CreateDate: user.createdAt } }, null, 2)}\x1B[0m\r
`);
      } else if (sub === "get-user") {
        const uIndex = args.indexOf("--user-name");
        const username = uIndex >= 0 && args[uIndex + 1] ? args[uIndex + 1] : args[2];
        if (!username) {
          this.send("usage: aws iam get-user --user-name <name>\r\n");
        } else {
          const user = db.getIamUserByUsername(username, "aws", this.sandboxId);
          if (!user) {
            this.send(`\x1B[31mNoSuchEntity: The user with name ${username} cannot be found.\x1B[0m\r
`);
          } else {
            this.send(`${JSON.stringify({ User: { UserName: user.username, UserId: user.id, Arn: user.arn, CreateDate: user.createdAt, AttachedPolicies: user.attachedPolicies } }, null, 2)}\r
`);
          }
        }
      } else if (sub === "create-access-key") {
        const uIndex = args.indexOf("--user-name");
        const username = uIndex >= 0 && args[uIndex + 1] ? args[uIndex + 1] : args[2];
        const user = username ? db.getIamUserByUsername(username, "aws", this.sandboxId) : null;
        if (!user) {
          this.send("usage: aws iam create-access-key --user-name <name>\r\n");
        } else {
          const key = db.createAccessKey(user.id);
          this.send(`\x1B[32m${JSON.stringify({ AccessKey: { UserName: user.username, AccessKeyId: key?.accessKeyId, Status: "Active", SecretAccessKey: key?.secretAccessKey, CreateDate: (/* @__PURE__ */ new Date()).toISOString() } }, null, 2)}\x1B[0m\r
`);
        }
      } else {
        this.send("\x1B[33mSupported iam subcommands: list-users, create-user, get-user, create-access-key\x1B[0m\r\n");
      }
      return;
    }
    this.send(`\x1B[33maws: '${service}' is not currently loaded or unrecognized. Try 'aws ec2', 'aws s3', or 'aws iam'\x1B[0m\r
`);
  }
  // Azure CLI Implementation
  handleAzureCli(args, state) {
    if (args.length === 0) {
      this.send("\x1B[33musage: az [group] [subgroup] [command]\x1B[0m\r\n");
      return;
    }
    const group = args[0];
    if (group === "vm") {
      if (args[1] === "list") {
        const vms = Array.from(state.instances.values());
        this.send(`${JSON.stringify(vms.map((v) => ({ id: v.id, name: v.name, powerState: v.status, size: v.instanceType, location: "eastus" })), null, 2)}\r
`);
      } else if (args[1] === "create") {
        const inst = flociRuntime.createInstance(this.sandboxId, {
          name: `vm-${Math.random().toString(36).substring(2, 6)}`,
          provider: "azure",
          instanceType: "Standard_B1s"
        });
        this.send(`\x1B[32m${JSON.stringify({ id: inst.id, name: inst.name, privateIp: inst.privateIp, provisioningState: "Succeeded" }, null, 2)}\x1B[0m\r
`);
      }
      return;
    }
    if (group === "network" && args[1] === "vnet") {
      const vnets = Array.from(state.vpcs.values());
      this.send(`${JSON.stringify(vnets.map((v) => ({ id: v.id, name: v.name, addressPrefixes: [v.cidrBlock] })), null, 2)}\r
`);
      return;
    }
    if (group === "storage" && args[1] === "container") {
      const b = Array.from(state.buckets.values());
      this.send(`${JSON.stringify(b.map((x) => ({ name: x.name, lastModified: x.createdAt })), null, 2)}\r
`);
      return;
    }
    this.send(`\x1B[33mSupported az groups: 'vm', 'network vnet', 'storage container'\x1B[0m\r
`);
  }
  // GCP CLI Implementation
  handleGcpCli(args, state) {
    if (args.length === 0) {
      this.send("\x1B[33musage: gcloud [group] [command]\x1B[0m\r\n");
      return;
    }
    if (args[0] === "compute" && args[1] === "instances") {
      if (args[2] === "list") {
        const list = Array.from(state.instances.values());
        this.send("NAME          ZONE          MACHINE_TYPE  PREEMPTIBLE  INTERNAL_IP  EXTERNAL_IP    STATUS\r\n");
        list.forEach((i) => {
          this.send(`${i.name.padEnd(14)} us-central1-a  ${i.instanceType.padEnd(12)}              ${i.privateIp.padEnd(13)} ${i.publicIp || "-"}  ${i.status.toUpperCase()}\r
`);
        });
      } else if (args[2] === "create") {
        const inst = flociRuntime.createInstance(this.sandboxId, {
          name: args[3] || "gce-instance",
          provider: "gcp",
          instanceType: "e2-medium"
        });
        this.send(`\x1B[32mCreated [https://www.googleapis.com/compute/v1/projects/neocloud-sandbox/zones/us-central1-a/instances/${inst.name}].\x1B[0m\r
`);
      }
      return;
    }
    if (args[0] === "storage" && args[1] === "buckets") {
      const buckets = Array.from(state.buckets.values());
      buckets.forEach((b) => this.send(`gs://${b.name}\r
`));
      return;
    }
    this.send(`\x1B[33mSupported gcloud commands: 'compute instances list/create', 'storage buckets list'\x1B[0m\r
`);
  }
  // OCI CLI Implementation
  handleOciCli(args, state) {
    if (args.length === 0) {
      this.send("\x1B[33musage: oci [service] [resource] [action]\x1B[0m\r\n");
      return;
    }
    if (args[0] === "compute" && args[1] === "instance") {
      const list = Array.from(state.instances.values());
      this.send(`${JSON.stringify({ data: list.map((i) => ({ id: i.id, displayName: i.name, shape: i.instanceType, lifecycleState: i.status.toUpperCase() })) }, null, 2)}\r
`);
      return;
    }
    if (args[0] === "os" && args[1] === "bucket") {
      const list = Array.from(state.buckets.values());
      this.send(`${JSON.stringify({ data: list.map((b) => ({ name: b.name, compartmentId: "neocloud-sandbox", timeCreated: b.createdAt })) }, null, 2)}\r
`);
      return;
    }
    this.send(`\x1B[33mSupported oci commands: 'compute instance list', 'os bucket list'\x1B[0m\r
`);
  }
}
class TerminalGateway {
  constructor() {
    this.sessions = /* @__PURE__ */ new Map();
  }
  createSession(sandboxId, provider, mode = "cloud_cli") {
    const sessionId = `term-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const session = new TerminalSession(sessionId, sandboxId, provider, mode);
    this.sessions.set(sessionId, session);
    return session;
  }
  getSession(sessionId) {
    return this.sessions.get(sessionId);
  }
  removeSession(sessionId) {
    this.sessions.delete(sessionId);
  }
}
const terminalGateway = new TerminalGateway();
export {
  TerminalSession,
  terminalGateway
};
