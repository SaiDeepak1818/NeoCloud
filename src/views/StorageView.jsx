import { useState, useEffect, useRef } from "react";
import { api } from "../services/api.js";
import { scanFileForMalware } from "../utils/malwareScanner.js";
import { malpracticeDetector } from "../utils/malpracticeDetector.js";
import {
  Database,
  Plus,
  Trash2,
  Upload,
  FileText,
  RefreshCw,
  X,
  ArrowLeft,
  Download,
  Eye,
  Copy,
  AlertTriangle,
  Shield,
  Settings,
  Terminal,
  Globe,
  Lock,
  FileCode,
  FileImage,
  FileArchive,
  CheckCircle2,
  XCircle,
  Search,
  Monitor,
  Tablet,
  Smartphone,
  ExternalLink,
  RotateCw,
  Sparkles,
  Layers
} from "lucide-react";
import {
  PageHeader,
  StatRow,
  StatCard,
  SubTabs,
  Button,
  LiveBadge,
  Icon
} from "../design-system/index.jsx";
const StorageView = ({
  provider,
  sandboxId,
  buckets,
  onRefresh
}) => {
  const [selectedBucketName, setSelectedBucketName] = useState(null);
  const [activeTab, setActiveTab] = useState("objects");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState(null);
  const [toast, setToast] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => prev?.message === message ? null : prev);
    }, 4500);
  };
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewObject, setPreviewObject] = useState(null);
  const [showEmptyConfirmModal, setShowEmptyConfirmModal] = useState(false);
  const [newBucketName, setNewBucketName] = useState("");
  const [newRegion, setNewRegion] = useState(
    provider === "aws" ? "us-east-1" : provider === "azure" ? "eastus" : provider === "gcp" ? "us-central1" : "us-ashburn-1"
  );
  const [newVersioning, setNewVersioning] = useState("Suspended");
  const [newBlockPublic, setNewBlockPublic] = useState(true);
  const [nameValidation, setNameValidation] = useState({ valid: false, checking: false });
  const [uploadMode, setUploadMode] = useState("local-files");
  const [selectedLocalFiles, setSelectedLocalFiles] = useState([]);
  const [folderPrefix, setFolderPrefix] = useState("");
  const [storageClass, setStorageClass] = useState("STANDARD");
  const [manualKey, setManualKey] = useState("index.html");
  const [manualContent, setManualContent] = useState('<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <title>Floci S3 Hosted App</title>\n</head>\n<body style="font-family: Nunito, sans-serif; background: #0B0D12; color: #EEF0F8; padding: 2rem;">\n  <h1>Hosted on Floci S3 Emulation Engine</h1>\n  <p>Ultra-low latency, globally unique namespace S3 bucket.</p>\n</body>\n</html>');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [selectedObjectKeys, setSelectedObjectKeys] = useState(/* @__PURE__ */ new Set());
  const [bucketPolicyText, setBucketPolicyText] = useState("");
  const [policyMessage, setPolicyMessage] = useState(null);
  const fileInputRef = useRef(null);
  const browserFileInputRef = useRef(null);
  const [isBrowserMode, setIsBrowserMode] = useState(false);
  const [browserSubPath, setBrowserSubPath] = useState("");
  const [browserInputUrl, setBrowserInputUrl] = useState("");
  const [browserDevice, setBrowserDevice] = useState("desktop");
  const [browserKey, setBrowserKey] = useState(Date.now());
  const [isReloadingBrowser, setIsReloadingBrowser] = useState(false);
  const [showBrowserFilesDrawer, setShowBrowserFilesDrawer] = useState(false);
  const [websiteIndexDoc, setWebsiteIndexDoc] = useState("index.html");
  const [websiteErrorDoc, setWebsiteErrorDoc] = useState("error.html");
  const [isSavingWebsiteConfig, setIsSavingWebsiteConfig] = useState(false);
  const activeBucket = buckets.find((b) => b.name === selectedBucketName) || null;
  const providerStorageName = provider === "aws" ? "Amazon S3" : provider === "azure" ? "Azure Blob Storage" : provider === "gcp" ? "Cloud Storage" : "OCI Object Storage";
  const unitName = provider === "azure" ? "Container" : "Bucket";
  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2e3);
  };
  useEffect(() => {
    if (!showCreateModal) return;
    if (!newBucketName.trim()) {
      setNameValidation({ valid: false, checking: false });
      return;
    }
    setNameValidation((prev) => ({ ...prev, checking: true }));
    const timer = setTimeout(async () => {
      try {
        const res = await api.checkBucketName(provider, newBucketName.trim(), sandboxId);
        setNameValidation({
          valid: res.valid,
          checking: false,
          error: res.error,
          errorCode: res.errorCode
        });
      } catch (err) {
        setNameValidation({
          valid: false,
          checking: false,
          error: err.message
        });
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [newBucketName, provider, sandboxId, showCreateModal]);
  useEffect(() => {
    if (activeBucket && activeTab === "permissions") {
      api.getBucketPolicy(provider, activeBucket.name, sandboxId).then((res) => {
        if (res.policy) {
          try {
            setBucketPolicyText(JSON.stringify(JSON.parse(res.policy), null, 2));
          } catch {
            setBucketPolicyText(res.policy);
          }
        } else {
          setBucketPolicyText("");
        }
      }).catch(() => setBucketPolicyText(""));
    }
  }, [activeBucket?.name, activeTab, provider, sandboxId]);
  const handleCreateBucket = async (e) => {
    e.preventDefault();
    if (!nameValidation.valid) return;
    setIsSubmitting(true);
    try {
      const res = await api.createBucket(provider, {
        sandboxId,
        name: newBucketName.trim(),
        region: newRegion,
        versioning: newVersioning,
        blockPublicAccess: {
          blockPublicAcls: newBlockPublic,
          ignorePublicAcls: newBlockPublic,
          blockPublicPolicy: newBlockPublic,
          restrictPublicBuckets: newBlockPublic
        }
      });
      setShowCreateModal(false);
      setNewBucketName("");
      showToast("success", `Created S3 bucket: s3://${res.bucket.name}`);
      onRefresh();
      setSelectedBucketName(res.bucket.name);
    } catch (err) {
      showToast("error", `Bucket Creation Failed (${err.code || "Error"}): ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleDeleteBucket = async (name, e) => {
    if (e) e.stopPropagation();
    const target = buckets.find((b) => b.name === name);
    if (target && target.objects.length > 0) {
      setConfirmModal({
        title: `Force delete non-empty bucket "${name}"?`,
        message: `Bucket "${name}" contains ${target.objects.length} object(s). In Amazon S3, buckets must be empty before deletion. Would you like to force-empty all objects and delete the bucket?`,
        confirmText: "Force Empty & Delete",
        destructive: true,
        onConfirm: async () => {
          try {
            await api.deleteBucket(provider, name, sandboxId, true);
            if (selectedBucketName === name) setSelectedBucketName(null);
            showToast("success", `Bucket "${name}" and all objects detached and deleted.`);
            onRefresh();
          } catch (err) {
            showToast("error", `Deletion Failed: ${err.message}`);
          }
        }
      });
      return;
    }
    setConfirmModal({
      title: `Delete S3 bucket "${name}"?`,
      message: `Are you sure you want to permanently delete S3 bucket "${name}"? This operation cannot be undone.`,
      confirmText: "Delete Bucket",
      destructive: true,
      onConfirm: async () => {
        try {
          await api.deleteBucket(provider, name, sandboxId);
          if (selectedBucketName === name) setSelectedBucketName(null);
          showToast("success", `Bucket "${name}" deleted.`);
          onRefresh();
        } catch (err) {
          showToast("error", `Deletion Failed: ${err.message}`);
        }
      }
    });
  };
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!activeBucket) return;
    if (!malpracticeDetector.verifyHumanInteraction("Upload S3 Object", e)) return;
    setIsSubmitting(true);
    try {
      if (uploadMode === "local-files") {
        if (selectedLocalFiles.length === 0) {
          showToast("error", "Please select at least one file from your local computer.");
          setIsSubmitting(false);
          return;
        }
        let uploadedCount = 0;
        let blockedCount = 0;
        for (let i = 0; i < selectedLocalFiles.length; i++) {
          const file = selectedLocalFiles[i];
          if (file.size > 50 * 1024 * 1024) {
            showToast("error", `Skipped "${file.name}": File size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the 50MB limit for browser sandbox upload.`);
            continue;
          }
          setUploadProgress(`Scanning ${i + 1}/${selectedLocalFiles.length} for malware: ${file.name}...`);
          const isText = file.type.startsWith("text/") || file.type === "application/json" || file.type === "application/javascript" || file.type === "application/xml" || /\.(txt|json|js|ts|tsx|jsx|html|css|md|csv|xml|yml|yaml|env|sh|py|sql|bat|cmd|ps1|vbs|php)$/i.test(file.name);
          let content;
          if (isText) {
            content = await file.text();
          } else {
            content = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.onerror = reject;
              reader.readAsDataURL(file);
            });
          }
          const scanResult = scanFileForMalware(file.name, content, file.type || "application/octet-stream");
          if (!scanResult.clean) {
            blockedCount++;
            const topThreat = scanResult.threats[0];
            showToast("error", `Malware Blocked (${topThreat.rule}): "${file.name}" — ${topThreat.description}`);
            api.recordTelemetryAuditBatch([
              {
                id: `aud-mal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
                timestamp: new Date().toISOString(),
                actorId: "s3-malware-guard",
                action: `MALWARE_DETECTED:${topThreat.rule}`,
                target: `s3://${activeBucket.name}/${file.name}`,
                status: "CRITICAL_SECURITY_ALERT",
                details: { fileName: file.name, bucket: activeBucket.name, threats: scanResult.threats }
              }
            ]).catch(() => {});
            continue;
          }
          setUploadProgress(`Uploading ${i + 1}/${selectedLocalFiles.length}: ${file.name}...`);
          const prefix = folderPrefix ? folderPrefix.replace(/^\/+|\/+$/g, "") + "/" : "";
          const objectKey = prefix + file.name;
          await api.putObject(provider, activeBucket.name, {
            sandboxId,
            key: objectKey,
            content,
            contentType: file.type || "application/octet-stream",
            sizeBytes: file.size,
            storageClass
          });
          uploadedCount++;
        }
        if (uploadedCount > 0) {
          showToast(
            "success",
            `Malware scan passed: attached ${uploadedCount} clean file(s) into s3://${activeBucket.name}${blockedCount > 0 ? ` (${blockedCount} threat blocked)` : ""}`
          );
        } else if (blockedCount > 0) {
          setIsSubmitting(false);
          setUploadProgress(null);
          return;
        }
      } else {
        setUploadProgress(`Scanning ${manualKey} for malware...`);
        const scanResult = scanFileForMalware(manualKey, manualContent, "text/plain");
        if (!scanResult.clean) {
          const topThreat = scanResult.threats[0];
          showToast("error", `Malware Blocked (${topThreat.rule}): ${topThreat.description}`);
          api.recordTelemetryAuditBatch([
            {
              id: `aud-mal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
              timestamp: new Date().toISOString(),
              actorId: "s3-malware-guard",
              action: `MALWARE_DETECTED:${topThreat.rule}`,
              target: `s3://${activeBucket.name}/${manualKey}`,
              status: "CRITICAL_SECURITY_ALERT",
              details: { fileName: manualKey, bucket: activeBucket.name, threats: scanResult.threats }
            }
          ]).catch(() => {});
          setIsSubmitting(false);
          setUploadProgress(null);
          return;
        }
        setUploadProgress(`Storing object ${manualKey}...`);
        await api.putObject(provider, activeBucket.name, {
          sandboxId,
          key: manualKey,
          content: manualContent,
          contentType: manualKey.endsWith(".html") ? "text/html" : manualKey.endsWith(".json") ? "application/json" : "text/plain",
          storageClass
        });
        showToast("success", `Malware scan passed: attached "${manualKey}" into s3://${activeBucket.name}`);
      }
      setShowUploadModal(false);
      setSelectedLocalFiles([]);
      setFolderPrefix("");
      setUploadProgress(null);
      onRefresh();
    } catch (err) {
      showToast("error", `Upload Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };
  const handleDownloadObject = async (obj) => {
    try {
      let content = obj.content;
      if (!content && activeBucket) {
        const fetched = await api.getObject(provider, activeBucket.name, obj.key, sandboxId);
        content = fetched.content;
      }
      if (!content) {
        showToast("error", "File content payload is empty.");
        return;
      }
      let url;
      let needRevoke = false;
      if (content.startsWith("data:")) {
        url = content;
      } else {
        const blob = new Blob([content], { type: obj.contentType || "text/plain" });
        url = URL.createObjectURL(blob);
        needRevoke = true;
      }
      const a = document.createElement("a");
      a.href = url;
      a.download = obj.key.split("/").pop() || "download";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (needRevoke) {
        setTimeout(() => URL.revokeObjectURL(url), 1e3);
      }
      showToast("success", `Detached and downloaded "${obj.key}" to local disk.`);
    } catch (err) {
      showToast("error", `Failed to download object: ${err.message}`);
    }
  };
  const handlePreviewObject = async (obj) => {
    try {
      if (!activeBucket) return;
      const res = await api.getObject(provider, activeBucket.name, obj.key, sandboxId);
      setPreviewObject(res);
      setShowPreviewModal(true);
    } catch (err) {
      showToast("error", `Could not load object details: ${err.message}`);
    }
  };
  const handleDeleteObject = async (key) => {
    if (!activeBucket) return;
    setConfirmModal({
      title: "Detach & Delete Object?",
      message: `Are you sure you want to detach and delete object "${key}" from bucket "${activeBucket.name}"?`,
      confirmText: "Detach Object",
      destructive: true,
      onConfirm: async () => {
        try {
          await api.deleteObject(provider, activeBucket.name, key, sandboxId);
          setSelectedObjectKeys((prev) => {
            const next = new Set(prev);
            next.delete(key);
            return next;
          });
          showToast("success", `Object "${key}" detached and deleted.`);
          onRefresh();
        } catch (err) {
          showToast("error", `Deletion Failed: ${err.message}`);
        }
      }
    });
  };
  const handleDeleteSelectedObjects = async () => {
    if (!activeBucket || selectedObjectKeys.size === 0) return;
    setConfirmModal({
      title: `Detach ${selectedObjectKeys.size} Objects?`,
      message: `Delete ${selectedObjectKeys.size} selected object(s) from "${activeBucket.name}"?`,
      confirmText: `Delete ${selectedObjectKeys.size} Objects`,
      destructive: true,
      onConfirm: async () => {
        for (const key of Array.from(selectedObjectKeys)) {
          try {
            await api.deleteObject(provider, activeBucket.name, key, sandboxId);
          } catch (err) {
            console.error("Failed to delete", key, err);
          }
        }
        setSelectedObjectKeys(/* @__PURE__ */ new Set());
        showToast("success", `Selected objects detached and removed.`);
        onRefresh();
      }
    });
  };
  const handleEmptyBucket = async () => {
    if (!activeBucket) return;
    try {
      await api.emptyBucket(provider, activeBucket.name, sandboxId);
      setShowEmptyConfirmModal(false);
      setSelectedObjectKeys(/* @__PURE__ */ new Set());
      showToast("success", `Bucket "${activeBucket.name}" emptied successfully.`);
      onRefresh();
    } catch (err) {
      showToast("error", `Failed to empty bucket: ${err.message}`);
    }
  };
  const handleToggleVersioning = async () => {
    if (!activeBucket) return;
    const nextState = activeBucket.versioning === "Enabled" ? "Suspended" : "Enabled";
    try {
      await api.updateBucketProperties(provider, activeBucket.name, {
        sandboxId,
        versioning: nextState
      });
      showToast("success", `Bucket versioning updated to: ${nextState}`);
      onRefresh();
    } catch (err) {
      showToast("error", `Failed to update versioning: ${err.message}`);
    }
  };
  const handleSavePolicy = async () => {
    if (!activeBucket) return;
    try {
      await api.setBucketPolicy(provider, activeBucket.name, sandboxId, bucketPolicyText);
      setPolicyMessage("Bucket policy attached successfully!");
      showToast("success", "Bucket policy attached successfully!");
      setTimeout(() => setPolicyMessage(null), 3e3);
      onRefresh();
    } catch (err) {
      showToast("error", `Failed to attach policy: ${err.message}`);
    }
  };
  const handleDetachPolicy = async () => {
    if (!activeBucket) return;
    setConfirmModal({
      title: "Detach Bucket Policy?",
      message: `Are you sure you want to detach and delete the bucket policy for "${activeBucket.name}"?`,
      confirmText: "Detach Policy",
      destructive: true,
      onConfirm: async () => {
        try {
          await api.deleteBucketPolicy(provider, activeBucket.name, sandboxId);
          setBucketPolicyText("");
          setPolicyMessage("Bucket policy detached.");
          showToast("success", "Bucket policy detached.");
          setTimeout(() => setPolicyMessage(null), 3e3);
          onRefresh();
        } catch (err) {
          showToast("error", `Failed to detach policy: ${err.message}`);
        }
      }
    });
  };
  const applyPolicyTemplate = (type) => {
    if (!activeBucket) return;
    if (type === "public-read") {
      setBucketPolicyText(JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "PublicReadGetObject",
            Effect: "Allow",
            Principal: "*",
            Action: "s3:GetObject",
            Resource: `arn:aws:s3:::${activeBucket.name}/*`
          }
        ]
      }, null, 2));
    } else if (type === "enforce-https") {
      setBucketPolicyText(JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "EnforceTLSRequestsOnly",
            Effect: "Deny",
            Principal: "*",
            Action: "s3:*",
            Resource: [
              `arn:aws:s3:::${activeBucket.name}`,
              `arn:aws:s3:::${activeBucket.name}/*`
            ],
            Condition: {
              Bool: {
                "aws:SecureTransport": "false"
              }
            }
          }
        ]
      }, null, 2));
    } else if (type === "ip-restrict") {
      setBucketPolicyText(JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "IPAllowList",
            Effect: "Deny",
            Principal: "*",
            Action: "s3:*",
            Resource: `arn:aws:s3:::${activeBucket.name}/*`,
            Condition: {
              NotIpAddress: {
                "aws:SourceIp": ["192.0.2.0/24", "198.51.100.0/24"]
              }
            }
          }
        ]
      }, null, 2));
    }
  };
  useEffect(() => {
    if (activeBucket?.websiteConfig) {
      setWebsiteIndexDoc(activeBucket.websiteConfig.indexDocument || "index.html");
      setWebsiteErrorDoc(activeBucket.websiteConfig.errorDocument || "error.html");
    } else {
      setWebsiteIndexDoc("index.html");
      setWebsiteErrorDoc("error.html");
    }
  }, [activeBucket?.name, activeBucket?.websiteConfig]);
  const handleSaveWebsiteHosting = async (enabled, customIndex, customError) => {
    if (!activeBucket) return;
    setIsSavingWebsiteConfig(true);
    try {
      const idx = customIndex ?? websiteIndexDoc;
      const err = customError ?? websiteErrorDoc;
      const res = await api.setBucketWebsiteConfig(provider, activeBucket.name, {
        sandboxId,
        enabled,
        indexDocument: idx,
        errorDocument: err
      });
      showToast(
        "success",
        enabled ? `Static website hosting enabled. Endpoint: ${res.website.endpoint}` : "Static website hosting has been disabled."
      );
      setBrowserKey(Date.now());
      onRefresh();
    } catch (err) {
      showToast("error", `Failed to update website hosting: ${err.message}`);
    } finally {
      setIsSavingWebsiteConfig(false);
    }
  };
  const handleNavigateBrowser = (targetPath) => {
    const cleaned = targetPath.trim().replace(/^\/+/, "");
    setBrowserSubPath(cleaned);
    setBrowserInputUrl(cleaned);
    setBrowserKey(Date.now());
  };
  const handleReloadBrowser = () => {
    setIsReloadingBrowser(true);
    setBrowserKey(Date.now());
    setTimeout(() => setIsReloadingBrowser(false), 350);
  };
  const handleBrowserFilesSelected = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !activeBucket) return;
    setIsSubmitting(true);
    let uploadedCount = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.size > 50 * 1024 * 1024) {
          showToast("error", `File "${file.name}" exceeds the 50MB limit.`);
          continue;
        }
        const isText = file.type.startsWith("text/") || file.type === "application/json" || file.type === "application/javascript" || file.type === "application/xml" || /\.(txt|json|js|ts|tsx|jsx|html|css|md|csv|xml|yml|yaml|env|sh|py|sql)$/i.test(file.name);
        let content;
        if (isText) {
          content = await file.text();
        } else {
          content = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
        }
        await api.putObject(provider, activeBucket.name, {
          sandboxId,
          key: file.name,
          content,
          contentType: file.type || "application/octet-stream",
          sizeBytes: file.size,
          storageClass: "STANDARD"
        });
        uploadedCount++;
      }
      showToast("success", `Attached ${uploadedCount} file(s) from local machine into s3://${activeBucket.name}`);
      setBrowserKey(Date.now());
      onRefresh();
    } catch (err) {
      showToast("error", `Local file upload failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
      if (browserFileInputRef.current) {
        browserFileInputRef.current.value = "";
      }
    }
  };
  const handleCreateStarterWebsite = async () => {
    if (!activeBucket) return;
    setIsSubmitting(true);
    try {
      await api.setBucketWebsiteConfig(provider, activeBucket.name, {
        sandboxId,
        enabled: true,
        indexDocument: "index.html",
        errorDocument: "error.html"
      });
      await api.putObject(provider, activeBucket.name, {
        sandboxId,
        key: "index.html",
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Floci S3 Hosted Site</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="container">
    <header class="header">
      <div class="badge">Amazon S3 &bull; Floci Emulation</div>
      <h1>Static Website Hosting</h1>
      <p class="subtitle">Running live within the cloud sandbox console with zero external redirects.</p>
    </header>

    <div class="grid">
      <div class="card">
        <div class="tag">01 · RUNTIME</div>
        <h3>In-Console Hosting</h3>
        <p>Instant static file resolution with byte-accurate MIME types, UTF-8 headers, and full sandboxing.</p>
      </div>
      <div class="card">
        <div class="tag">02 · LOCAL UPLOAD</div>
        <h3>Local File Attachments</h3>
        <p>Upload real HTML, CSS, JavaScript, and binary images from your local system directly into S3.</p>
      </div>
      <div class="card">
        <div class="tag">03 · ROUTING</div>
        <h3>S3 Error Routing</h3>
        <p>Test real S3 static website routing with custom index and 404 error documents.</p>
      </div>
    </div>

    <div class="action-box">
      <p>Test your custom error document routing right now:</p>
      <a href="missing-page.html" class="button">Test Custom 404 Error Page &rarr;</a>
    </div>

    <footer>
      <p>Served from NeoCloud / Floci S3 Engine &bull; Bucket: <code>${activeBucket.name}</code></p>
    </footer>
  </div>
</body>
</html>`,
        contentType: "text/html; charset=utf-8",
        storageClass: "STANDARD"
      });
      await api.putObject(provider, activeBucket.name, {
        sandboxId,
        key: "style.css",
        content: `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  background: radial-gradient(circle at top right, #1e1b4b, #090d16 65%);
  color: #f1f5f9;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 2rem 1rem;
}
.container { max-width: 860px; width: 100%; margin: 0 auto; }
.header { text-align: center; margin-bottom: 2.5rem; }
.badge {
  display: inline-block;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.35rem 0.85rem;
  background: rgba(99, 102, 241, 0.15);
  border: 1px solid rgba(129, 140, 248, 0.3);
  color: #818cf8;
  border-radius: 9999px;
  margin-bottom: 1rem;
}
h1 { font-size: 2.25rem; font-weight: 800; letter-spacing: -0.03em; color: #ffffff; margin-bottom: 0.75rem; }
.subtitle { color: #94a3b8; font-size: 1.05rem; max-width: 540px; margin: 0 auto; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem; margin-bottom: 2.5rem; }
.card {
  background: rgba(15, 23, 42, 0.75);
  border: 1px solid rgba(51, 65, 85, 0.6);
  border-radius: 12px;
  padding: 1.5rem;
  backdrop-filter: blur(10px);
  transition: transform 0.2s, border-color 0.2s;
}
.card:hover { transform: translateY(-2px); border-color: rgba(99, 102, 241, 0.5); }
.tag { font-family: monospace; font-size: 0.72rem; font-weight: 700; color: #22D3A5; letter-spacing: 0.08em; margin-bottom: 0.65rem; }
.card h3 { font-size: 1.1rem; font-weight: 600; color: #e2e8f0; margin-bottom: 0.5rem; }
.card p { font-size: 0.875rem; color: #94a3b8; line-height: 1.5; }
.action-box {
  background: rgba(30, 41, 59, 0.5);
  border: 1px dashed rgba(71, 85, 105, 0.8);
  border-radius: 12px;
  padding: 1.5rem;
  text-align: center;
  margin-bottom: 2rem;
}
.action-box p { color: #cbd5e1; font-size: 0.9rem; margin-bottom: 1rem; }
.button {
  display: inline-block;
  background: #4f46e5;
  color: white;
  text-decoration: none;
  font-weight: 600;
  font-size: 0.875rem;
  padding: 0.65rem 1.4rem;
  border-radius: 8px;
  transition: background 0.2s;
}
.button:hover { background: #4338ca; }
footer { text-align: center; color: #64748b; font-size: 0.8rem; }
code { color: #38bdf8; font-family: monospace; background: rgba(15,23,42,0.8); padding: 0.15rem 0.4rem; border-radius: 4px; }`,
        contentType: "text/css; charset=utf-8",
        storageClass: "STANDARD"
      });
      await api.putObject(provider, activeBucket.name, {
        sandboxId,
        key: "error.html",
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>404 - Page Not Found</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="container" style="text-align: center;">
    <div style="font-family: monospace; font-size: 2.5rem; font-weight: 800; color: #22D3A5; margin-bottom: 0.75rem;">404</div>
    <h1 style="color: #f43f5e; margin-bottom: 0.5rem;">Page Not Found</h1>
    <p class="subtitle" style="margin-bottom: 2rem;">
      The requested object was not found on this S3 website distribution.
    </p>
    <a href="index.html" class="button">&larr; Return to Homepage</a>
  </div>
</body>
</html>`,
        contentType: "text/html; charset=utf-8",
        storageClass: "STANDARD"
      });
      showToast("success", "Generated responsive starter website (index.html, style.css, error.html)");
      setBrowserKey(Date.now());
      onRefresh();
    } catch (err) {
      showToast("error", `Failed to generate starter website: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };
  const formatBytes = (bytes) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };
  const getFileIcon = (key, contentType) => {
    if (contentType.startsWith("image/")) return <FileImage className="w-4 h-4 text-emerald-400" />;
    if (contentType.includes("json") || contentType.includes("javascript") || contentType.includes("html") || contentType.includes("css")) {
      return <FileCode className="w-4 h-4 text-cyan-400" />;
    }
    if (contentType.includes("zip") || contentType.includes("tar") || contentType.includes("archive")) {
      return <FileArchive className="w-4 h-4 text-amber-400" />;
    }
    return <FileText className="w-4 h-4 text-slate-400" />;
  };
  const filteredObjects = activeBucket?.objects.filter(
    (obj) => obj.key.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];
  const totalObjectsCount = buckets.reduce((sum, b) => sum + (b.objectsCount || 0), 0);
  const totalStorageBytes = buckets.reduce((sum, b) => sum + (b.totalSizeBytes || 0), 0);
  const hostedSitesCount = buckets.filter((b) => b.websiteConfig?.enabled).length;

  return <div className="space-y-5">
      <PageHeader
        title={`${providerStorageName} · Floci Engine`}
        sub={`${buckets.length} buckets · ${totalObjectsCount} objects · ${formatBytes(totalStorageBytes)} · port 4566`}
        why="Global namespace collision protection, real local disk file uploads, resource policies, CLI interoperability, and in-console static website hosting."
      >
        <LiveBadge state="live" label="Floci S3" synced="0ms" />
        <Button variant="ghost" size="sm" icon="sync" onClick={onRefresh}>
          Refresh
        </Button>
        <Button
          size="sm"
          icon="plus"
          onClick={() => {
            setNewBucketName("");
            setShowCreateModal(true);
          }}
        >
          Create {unitName}
        </Button>
      </PageHeader>

      {!activeBucket && (
        <StatRow n={4}>
          <StatCard
            label={`${unitName}s`}
            icon="database"
            value={buckets.length}
            sub="Global shared namespace"
          />
          <StatCard
            label="Stored objects"
            icon="doc"
            value={totalObjectsCount}
            sub="Local & CLI attachments"
          />
          <StatCard
            label="Total footprint"
            icon="grid"
            value={formatBytes(totalStorageBytes)}
            tone="ac"
            sub="SSE-S3 AES256"
          />
          <StatCard
            label="Static websites"
            icon="globe"
            value={hostedSitesCount}
            tone={hostedSitesCount > 0 ? "ac" : undefined}
            sub="In-console preview ready"
          />
        </StatRow>
      )}

      {
    /* View Switcher: Buckets List vs Bucket Drill-down */
  }
      {!activeBucket ? (
    /* Buckets List View */
    <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>{providerStorageName} Buckets</span>
                <span className="text-xs font-normal text-slate-400">({buckets.length} total)</span>
              </h2>
              <p className="text-xs text-slate-400">
                Buckets are containers for data stored in Amazon S3. Bucket names are globally unique across all accounts.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
      type="text"
      placeholder="Search buckets..."
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      className="pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 w-48 sm:w-64 focus:outline-none focus:border-cyan-500"
    />
              </div>
            </div>
          </div>

          {buckets.length === 0 ? <div className="text-center py-16 bg-slate-900/40 rounded-xl border border-slate-800/80 p-8">
              <Database className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-white">No S3 buckets provisioned</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 mb-5">
                Create a globally unique S3 bucket to store files, or run <code className="text-cyan-300 font-mono">aws s3 mb s3://my-bucket</code> in the integrated terminal.
              </p>
              <button
      onClick={() => setShowCreateModal(true)}
      className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg shadow-sm transition-colors"
    >
                + Create First S3 Bucket
              </button>
            </div> : <div className="bg-slate-900/60 rounded-xl border border-slate-800/80 overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Bucket Name</th>
                    <th className="py-3 px-4">AWS Region</th>
                    <th className="py-3 px-4">Objects</th>
                    <th className="py-3 px-4">Total Size</th>
                    <th className="py-3 px-4">Versioning</th>
                    <th className="py-3 px-4">Public Access</th>
                    <th className="py-3 px-4">Created Date</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {buckets.filter((b) => b.name.toLowerCase().includes(searchQuery.toLowerCase())).map((b) => <tr
      key={b.name}
      onClick={() => setSelectedBucketName(b.name)}
      className="hover:bg-slate-800/50 transition-colors cursor-pointer group"
    >
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-cyan-300 group-hover:underline flex items-center gap-2">
                            <Database className="w-4 h-4 text-slate-400 shrink-0" />
                            <span>{b.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-300">{b.region}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-200 tabular-nums font-semibold">
                          {b.objectsCount}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-300 tabular-nums">
                          {formatBytes(b.totalSizeBytes)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${b.versioning === "Enabled" ? "bg-emerald-950/60 text-emerald-300 border border-emerald-800/40" : "bg-slate-800 text-slate-400"}`}>
                            {b.versioning || "Suspended"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="flex items-center gap-1 text-[11px] text-slate-300">
                            <Lock className="w-3 h-3 text-emerald-400" />
                            Block all public access
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-400 tabular-nums">
                          {b.createdAt.slice(0, 10)}
                        </td>
                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
      onClick={() => setSelectedBucketName(b.name)}
      className="px-2.5 py-1 text-xs text-cyan-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded transition-colors"
    >
                              Open
                            </button>
                            <button
      onClick={(e) => handleDeleteBucket(b.name, e)}
      className="p-1.5 text-slate-400 hover:text-rose-400 bg-slate-800/80 hover:bg-slate-700 rounded transition-colors"
      title="Delete Bucket"
    >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>)}
                </tbody>
              </table>
            </div>}
        </div>
  ) : isBrowserMode && activeBucket ? (
    /* In-Console Web Browser View */
    <div className="flex flex-col bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl h-[calc(100vh-160px)] min-h-[680px]">
          {
      /* Hidden File Input for Browser Direct Uploads from local machine */
    }
          <input
      type="file"
      ref={browserFileInputRef}
      multiple
      onChange={handleBrowserFilesSelected}
      className="hidden"
    />

          {
      /* Browser Top Navigation Bar */
    }
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-900 border-b border-slate-800">
            {
      /* Left: Move Back to Console + History Controls */
    }
            <div className="flex items-center gap-2">
              <button
      onClick={() => setIsBrowserMode(false)}
      className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 rounded-lg transition-colors shadow-sm"
      title="Return to S3 Bucket Console"
    >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                Move back to Console
              </button>

              <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block" />

              <div className="flex items-center gap-1">
                <button
      onClick={() => handleNavigateBrowser("")}
      className="p-1.5 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded transition-colors"
      title="Homepage (Index Document)"
    >
                  <Globe className="w-3.5 h-3.5" />
                </button>
                <button
      onClick={handleReloadBrowser}
      className="p-1.5 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded transition-colors"
      title="Reload website"
    >
                  <RotateCw className={`w-3.5 h-3.5 ${isReloadingBrowser ? "animate-spin text-cyan-400" : ""}`} />
                </button>
              </div>
            </div>

            {
      /* Middle: Simulated Address Bar */
    }
            <div className="flex-1 min-w-[280px] max-w-2xl mx-auto">
              <form
      onSubmit={(e) => {
        e.preventDefault();
        handleNavigateBrowser(browserInputUrl);
      }}
      className="flex items-center bg-slate-950 border border-slate-700/80 hover:border-slate-600 rounded-lg px-2.5 py-1 text-xs transition-colors"
    >
                <div className="flex items-center gap-1 text-emerald-400 mr-2 flex-shrink-0" title="Floci S3 Sandbox Local Endpoint">
                  <Lock className="w-3 h-3" />
                  <span className="text-[10px] uppercase font-mono tracking-wider font-semibold text-slate-400">s3-website</span>
                </div>
                <div className="text-slate-500 font-mono select-none flex-shrink-0">
                  http://{activeBucket.name}.s3-website.{activeBucket.region}.floci.local/
                </div>
                <input
      type="text"
      value={browserInputUrl}
      onChange={(e) => setBrowserInputUrl(e.target.value)}
      placeholder="index.html"
      className="flex-1 bg-transparent border-none text-white font-mono text-xs focus:outline-none px-1"
    />
                <button
      type="button"
      onClick={() => handleCopy(`http://${activeBucket.name}.s3-website.${activeBucket.region}.floci.local/${browserSubPath}`, "browser-url")}
      className="text-slate-400 hover:text-cyan-300 ml-1 p-1 transition-colors"
      title="Copy S3 Website URL"
    >
                  <Copy className="w-3 h-3" />
                </button>
              </form>
            </div>

            {
      /* Right: Viewport Device Switcher & Quick Actions */
    }
            <div className="flex items-center gap-2">
              {
      /* Responsive Device Switcher */
    }
              <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs">
                <button
      onClick={() => setBrowserDevice("desktop")}
      className={`p-1.5 rounded transition-colors ${browserDevice === "desktop" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-400 hover:text-slate-200"}`}
      title="Desktop View (100%)"
    >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
      onClick={() => setBrowserDevice("tablet")}
      className={`p-1.5 rounded transition-colors ${browserDevice === "tablet" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-400 hover:text-slate-200"}`}
      title="Tablet View (768px)"
    >
                  <Tablet className="w-3.5 h-3.5" />
                </button>
                <button
      onClick={() => setBrowserDevice("mobile")}
      className={`p-1.5 rounded transition-colors ${browserDevice === "mobile" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-400 hover:text-slate-200"}`}
      title="Mobile View (375px)"
    >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>

              {
      /* Upload Local Files shortcut */
    }
              <button
      onClick={() => browserFileInputRef.current?.click()}
      className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors shadow-sm"
      title="Upload HTML, CSS, JS or image files from local system"
    >
                <Upload className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Upload Local Files</span>
              </button>

              {
      /* Inspect Bucket Files Drawer Toggle */
    }
              <button
      onClick={() => setShowBrowserFilesDrawer((prev) => !prev)}
      className={`p-1.5 rounded-lg border transition-colors ${showBrowserFilesDrawer ? "bg-slate-700 text-white border-slate-600" : "bg-slate-800 text-slate-300 border-slate-700 hover:text-white"}`}
      title="Inspect bucket files"
    >
                <Layers className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {
      /* Browser Canvas Area */
    }
          <div className="flex-1 relative flex bg-slate-950/80 overflow-hidden">
            {
      /* Viewport Render Container */
    }
            <div className="flex-1 flex flex-col justify-center items-center p-3 overflow-auto">
              {!activeBucket.websiteConfig?.enabled ? (
      /* Website Hosting Disabled State */
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-6 text-center shadow-xl">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto mb-4 text-amber-400">
                    <Globe className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-white">Static Website Hosting Disabled</h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    Bucket <code className="text-cyan-300">{activeBucket.name}</code> currently does not have static website hosting enabled. Enable it now to serve HTML, CSS, JavaScript, and images right inside this console.
                  </p>
                  <div className="mt-5 flex flex-col gap-2">
                    <button
        onClick={() => handleSaveWebsiteHosting(true, "index.html", "error.html")}
        disabled={isSavingWebsiteConfig}
        className="w-full py-2 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors shadow-sm"
      >
                      {isSavingWebsiteConfig ? "Enabling Website Hosting..." : "Enable Static Website Hosting"}
                    </button>
                    <button
        onClick={() => setIsBrowserMode(false)}
        className="w-full py-2 px-4 text-xs text-slate-400 hover:text-white bg-slate-800 rounded-lg transition-colors"
      >
                      Move back to Console
                    </button>
                  </div>
                </div>
    ) : activeBucket.objects.length === 0 ? (
      /* Empty Bucket State */
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-6 text-center shadow-xl">
                  <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto mb-4 text-cyan-400">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-white">No Website Files in Bucket</h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    To display your website, upload your local HTML/CSS/JS files, or generate our responsive starter website template with 1 click.
                  </p>
                  <div className="mt-5 flex flex-col sm:flex-row gap-2 justify-center">
                    <button
        onClick={() => browserFileInputRef.current?.click()}
        className="py-2 px-4 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors shadow-sm flex items-center justify-center gap-1.5"
      >
                      <Upload className="w-3.5 h-3.5" />
                      Upload Local Files
                    </button>
                    <button
        onClick={handleCreateStarterWebsite}
        disabled={isSubmitting}
        className="py-2 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors shadow-sm flex items-center justify-center gap-1.5"
      >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isSubmitting ? "Creating..." : "Create Starter Site"}
                    </button>
                  </div>
                </div>
    ) : (
      /* Live Embedded Website Iframe */
      <div
        className={`transition-all duration-300 flex flex-col ${browserDevice === "desktop" ? "w-full h-full rounded-lg overflow-hidden border border-slate-800 shadow-md" : browserDevice === "tablet" ? "w-[768px] h-[92%] rounded-xl overflow-hidden border-2 border-slate-700 shadow-2xl bg-white" : "w-[375px] h-[667px] rounded-[36px] overflow-hidden border-4 border-slate-700 shadow-2xl p-1 bg-slate-900"}`}
      >
                  {browserDevice === "mobile" && <div className="w-full h-4 flex items-center justify-center">
                      <div className="w-16 h-1 bg-slate-700 rounded-full" />
                    </div>}
                  <iframe
        key={browserKey}
        src={`/api/s3-website/${sandboxId}/${provider}/${activeBucket.name}/${browserSubPath}`}
        title="S3 Hosted Website"
        className="w-full h-full bg-white border-none rounded-sm"
        sandbox="allow-scripts allow-forms allow-same-origin allow-modals"
      />
                </div>
    )}
            </div>

            {
      /* Slide-over Bucket Files Inspector Drawer */
    }
            {showBrowserFilesDrawer && <div className="w-72 bg-slate-900 border-l border-slate-800 flex flex-col h-full shadow-2xl animate-in slide-in-from-right duration-200">
                <div className="p-3 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-bold text-white">Bucket Files ({activeBucket.objects.length})</span>
                  </div>
                  <button
      onClick={() => setShowBrowserFilesDrawer(false)}
      className="text-slate-400 hover:text-white"
    >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-2 border-b border-slate-800 flex items-center gap-2">
                  <button
      onClick={() => browserFileInputRef.current?.click()}
      className="flex-1 py-1.5 px-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors flex items-center justify-center gap-1"
    >
                    <Upload className="w-3 h-3" />
                    Upload from Local
                  </button>
                  <button
      onClick={handleCreateStarterWebsite}
      className="p-1.5 text-xs text-indigo-300 hover:text-white bg-indigo-950/60 hover:bg-indigo-900 border border-indigo-800/60 rounded"
      title="Generate Starter HTML/CSS/404"
    >
                    <Sparkles className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-1 divide-y divide-slate-800/40">
                  {activeBucket.objects.map((obj) => <div
      key={obj.key}
      onClick={() => handleNavigateBrowser(obj.key)}
      className="p-2 hover:bg-slate-800/60 rounded-lg cursor-pointer transition-colors flex items-center justify-between group"
    >
                      <div className="min-w-0 flex items-center gap-2">
                        {getFileIcon(obj.key, obj.contentType)}
                        <div className="truncate">
                          <div className={`text-xs truncate ${browserSubPath === obj.key ? "text-cyan-300 font-bold" : "text-slate-300"}`}>
                            {obj.key}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {formatBytes(obj.sizeBytes)}
                          </div>
                        </div>
                      </div>
                      <button
      onClick={(e) => {
        e.stopPropagation();
        handleDeleteObject(obj.key);
      }}
      className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 transition-opacity"
      title="Delete object"
    >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>)}
                </div>
              </div>}
          </div>
        </div>
  ) : (
    /* Bucket Drill-down / Detailed View */
    <div className="space-y-4">
          {
      /* Breadcrumb & Navigation */
    }
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <button
      onClick={() => setSelectedBucketName(null)}
      className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
      title="Back to all buckets"
    >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Amazon S3 &gt; Buckets &gt;</span>
                  <span className="text-sm font-bold text-white flex items-center gap-2">
                    <Database className="w-4 h-4 text-cyan-400" />
                    {activeBucket.name}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 bg-cyan-950 text-cyan-300 border border-cyan-800/50 rounded">
                    {activeBucket.region}
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-3">
                  <span>S3 URI: <code className="text-slate-200">s3://{activeBucket.name}</code></span>
                  <button
      onClick={() => handleCopy(`s3://${activeBucket.name}`, "uri")}
      className="hover:text-cyan-300 transition-colors text-[10px] flex items-center gap-1"
    >
                    <Copy className="w-3 h-3" />
                    {copiedKey === "uri" ? "Copied!" : "Copy URI"}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
      onClick={() => {
        setIsBrowserMode(true);
        setBrowserSubPath("");
        setBrowserInputUrl("");
      }}
      className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors shadow-sm"
      title="Run and preview static website inside console browser"
    >
                <Globe className="w-4 h-4 text-indigo-200" />
                Move to Browser
              </button>
              <button
      onClick={() => setShowUploadModal(true)}
      className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors shadow-sm"
    >
                <Upload className="w-4 h-4" />
                Upload from Local
              </button>
              <button
      onClick={() => setShowEmptyConfirmModal(true)}
      disabled={activeBucket.objects.length === 0}
      className="px-3 py-2 text-xs text-slate-300 hover:text-amber-300 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 disabled:opacity-40 transition-colors"
    >
                Empty Bucket
              </button>
              <button
      onClick={() => handleDeleteBucket(activeBucket.name)}
      className="p-2 text-slate-400 hover:text-rose-400 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors"
      title="Delete Bucket"
    >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {
      /* Bucket Summary Cards */
    }
          <StatRow n={4}>
            <StatCard
              label="Total objects"
              icon="doc"
              value={activeBucket.objects.length}
              sub={`s3://${activeBucket.name}`}
            />
            <StatCard
              label="Total size"
              icon="database"
              value={formatBytes(activeBucket.totalSizeBytes)}
              tone="ac"
              sub={`Region ${activeBucket.region}`}
            />
            <StatCard
              label="Versioning"
              icon="sync"
              value={activeBucket.versioning || "Suspended"}
              sub="Object history state"
            />
            <StatCard
              label="Static website"
              icon="globe"
              value={activeBucket.websiteConfig?.enabled ? "Active" : "Disabled"}
              tone={activeBucket.websiteConfig?.enabled ? "ac" : undefined}
              sub="SSE-S3 AES256"
            />
          </StatRow>

          <SubTabs
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: "objects", label: `Objects (${activeBucket.objects.length})`, icon: <Icon name="doc" size={14} /> },
              { value: "properties", label: "Properties", icon: <Icon name="gear" size={14} /> },
              { value: "permissions", label: "Permissions & Policy", icon: <Icon name="shield" size={14} /> },
              {
                value: "website",
                label: activeBucket.websiteConfig?.enabled ? "Static Website Hosting · Live" : "Static Website Hosting",
                icon: <Icon name="globe" size={14} />
              },
              { value: "floci-cli", label: "Floci CLI & AWS Sync", icon: <Icon name="terminal" size={14} /> }
            ]}
          />

          {
      /* TAB 1: Objects (File list, download to local, preview, delete) */
    }
          {activeTab === "objects" && <div className="space-y-4">
              {
      /* Objects Toolbar */
    }
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-900/40 rounded-xl border border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
      type="text"
      placeholder="Find object by prefix/key..."
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 w-48 sm:w-64 focus:outline-none focus:border-cyan-500"
    />
                  </div>

                  {selectedObjectKeys.size > 0 && <button
      onClick={handleDeleteSelectedObjects}
      className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-rose-300 bg-rose-950/60 hover:bg-rose-900 border border-rose-800/60 rounded-lg transition-colors"
    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Detach Selected ({selectedObjectKeys.size})
                    </button>}
                </div>

                <div className="flex items-center gap-2">
                  <button
      onClick={() => {
        setUploadMode("local-files");
        setShowUploadModal(true);
      }}
      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors"
    >
                    <Upload className="w-3.5 h-3.5" />
                    Attach Local Files
                  </button>
                  <button
      onClick={() => {
        setUploadMode("manual-text");
        setShowUploadModal(true);
      }}
      className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors"
    >
                    <Plus className="w-3.5 h-3.5" />
                    Create Text Object
                  </button>
                </div>
              </div>

              {activeBucket.objects.length === 0 ? <div className="text-center py-16 bg-slate-900/30 rounded-xl border border-slate-800/50 p-6">
                  <FileText className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                  <h4 className="text-sm font-semibold text-white">This bucket is currently empty</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                    Upload documents, images, or assets from your local computer, or transfer files using <code className="text-cyan-300 font-mono">aws s3 cp</code>.
                  </p>
                  <button
      onClick={() => {
        setUploadMode("local-files");
        setShowUploadModal(true);
      }}
      className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg shadow-sm"
    >
                    Upload Files Now
                  </button>
                </div> : <div className="bg-slate-900/60 rounded-xl border border-slate-800/80 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="py-3 px-3 w-8">
                          <input
      type="checkbox"
      checked={selectedObjectKeys.size === activeBucket.objects.length && activeBucket.objects.length > 0}
      onChange={(e) => {
        if (e.target.checked) {
          setSelectedObjectKeys(new Set(activeBucket.objects.map((o) => o.key)));
        } else {
          setSelectedObjectKeys(/* @__PURE__ */ new Set());
        }
      }}
      className="rounded bg-slate-950 border-slate-700"
    />
                        </th>
                        <th className="py-3 px-4">Key / File Name</th>
                        <th className="py-3 px-4">Storage Class</th>
                        <th className="py-3 px-4">Size</th>
                        <th className="py-3 px-4">Content Type</th>
                        <th className="py-3 px-4">Last Modified</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredObjects.map((obj) => <tr key={obj.key} className="hover:bg-slate-800/40 transition-colors group">
                          <td className="py-3.5 px-3">
                            <input
      type="checkbox"
      checked={selectedObjectKeys.has(obj.key)}
      onChange={(e) => {
        const next = new Set(selectedObjectKeys);
        if (e.target.checked) next.add(obj.key);
        else next.delete(obj.key);
        setSelectedObjectKeys(next);
      }}
      className="rounded bg-slate-950 border-slate-700"
    />
                          </td>
                          <td className="py-3.5 px-4 font-mono font-medium text-slate-200">
                            <div className="flex items-center gap-2">
                              {getFileIcon(obj.key, obj.contentType)}
                              <button
      onClick={() => handlePreviewObject(obj)}
      className="text-cyan-300 hover:underline text-left"
    >
                                {obj.key}
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                              {obj.storageClass || "STANDARD"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-300 tabular-nums">
                            {formatBytes(obj.sizeBytes)}
                          </td>
                          <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                            {obj.contentType}
                          </td>
                          <td className="py-3.5 px-4 text-slate-400 tabular-nums">
                            {new Date(obj.lastModified).toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
      onClick={() => handleDownloadObject(obj)}
      className="p-1.5 text-slate-400 hover:text-cyan-300 bg-slate-800 hover:bg-slate-700 rounded transition-colors"
      title="Download to Local Disk (Detach file)"
    >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
      onClick={() => handlePreviewObject(obj)}
      className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded transition-colors"
      title="Preview Object"
    >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
      onClick={() => handleCopy(`s3://${activeBucket.name}/${obj.key}`, obj.key)}
      className="p-1.5 text-slate-400 hover:text-cyan-300 bg-slate-800 hover:bg-slate-700 rounded transition-colors"
      title="Copy S3 URI"
    >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
      onClick={() => handleDeleteObject(obj.key)}
      className="p-1.5 text-slate-400 hover:text-rose-400 bg-slate-800 hover:bg-slate-700 rounded transition-colors"
      title="Detach and Delete Object"
    >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>)}
                    </tbody>
                  </table>
                </div>}
            </div>}

          {
      /* TAB 2: Properties (Versioning, Encryption, Tags) */
    }
          {activeTab === "properties" && <div className="space-y-4">
              {
      /* Versioning Card */
    }
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                    Bucket Versioning
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${activeBucket.versioning === "Enabled" ? "bg-emerald-950 text-emerald-300 border border-emerald-800" : "bg-slate-800 text-slate-400"}`}>
                      {activeBucket.versioning || "Suspended"}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-xl">
                    Versioning is a means of keeping multiple variants of an object in the same bucket. You can use versioning to preserve, retrieve, and restore every version of every object stored in your bucket.
                  </p>
                </div>
                <button
      onClick={handleToggleVersioning}
      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${activeBucket.versioning === "Enabled" ? "bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/40" : "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/40"}`}
    >
                  {activeBucket.versioning === "Enabled" ? "Suspend Versioning" : "Enable Versioning"}
                </button>
              </div>

              {
      /* Default Encryption Card */
    }
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                <h4 className="text-sm font-semibold text-white">Default Encryption</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Server-side encryption is automatically applied to new objects stored in this bucket.
                </p>
                <div className="mt-3 flex items-center gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">Encryption type: </span>
                    <strong className="text-slate-200">Server-side encryption with Amazon S3 managed keys (SSE-S3)</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Algorithm: </span>
                    <strong className="text-cyan-300 font-mono">AES256</strong>
                  </div>
                </div>
              </div>

              {
      /* Static Website Hosting Card in Properties */
    }
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                      <Globe className="w-4 h-4 text-indigo-400" />
                      Static Website Hosting
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${activeBucket.websiteConfig?.enabled ? "bg-emerald-950 text-emerald-300 border border-emerald-800" : "bg-slate-800 text-slate-400"}`}>
                        {activeBucket.websiteConfig?.enabled ? "Enabled" : "Disabled"}
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400 mt-1 max-w-xl">
                      Host static HTML pages, CSS stylesheets, JavaScript apps, and images directly from this bucket with instant in-console preview.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
      onClick={() => setActiveTab("website")}
      className="px-3 py-1.5 text-xs font-semibold text-indigo-300 bg-indigo-950/60 hover:bg-indigo-900 border border-indigo-800/80 rounded-lg transition-colors"
    >
                      Configure
                    </button>
                    <button
      onClick={() => {
        setIsBrowserMode(true);
        setBrowserSubPath("");
        setBrowserInputUrl("");
      }}
      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
    >
                      <Globe className="w-3.5 h-3.5" />
                      Move to Browser
                    </button>
                  </div>
                </div>

                {activeBucket.websiteConfig?.enabled && <div className="mt-3 pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500">Website Endpoint:</span>
                      <div className="text-cyan-300 font-mono flex items-center gap-2 mt-0.5">
                        <code className="truncate">{activeBucket.websiteConfig.endpoint || `http://${activeBucket.name}.s3-website.${activeBucket.region}.floci.local`}</code>
                        <button
      onClick={() => handleCopy(activeBucket.websiteConfig?.endpoint || `http://${activeBucket.name}.s3-website.${activeBucket.region}.floci.local`, "prop-endpoint")}
      className="hover:text-white"
      title="Copy Endpoint"
    >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Configured Documents:</span>
                      <div className="text-slate-300 font-mono mt-0.5">
                        Index: <strong className="text-emerald-300">{activeBucket.websiteConfig.indexDocument || "index.html"}</strong> | Error: <strong className="text-rose-300">{activeBucket.websiteConfig.errorDocument || "error.html"}</strong>
                      </div>
                    </div>
                  </div>}
              </div>
            </div>}

          {
      /* TAB 3: Permissions (Block Public Access, Bucket Policy) */
    }
          {activeTab === "permissions" && <div className="space-y-4">
              {
      /* Block Public Access Status */
    }
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-sm font-semibold text-white">Block Public Access (Bucket Settings)</h4>
                  <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-800 rounded">
                    ON
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Block public access settings are applied to this bucket to prevent public exposure of confidential cloud objects.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    BlockPublicAcls: true
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    IgnorePublicAcls: true
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    BlockPublicPolicy: true
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    RestrictPublicBuckets: true
                  </div>
                </div>
              </div>

              {
      /* Bucket Policy (JSON Editor) */
    }
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                      <Shield className="w-4 h-4 text-cyan-400" />
                      Bucket Policy (JSON Document)
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Attach resource-based IAM policies to define fine-grained access rules to the bucket and its objects.
                    </p>
                  </div>

                  {
      /* Template Picker */
    }
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">Templates:</span>
                    <button
      onClick={() => applyPolicyTemplate("public-read")}
      className="px-2 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700"
    >
                      Public Read
                    </button>
                    <button
      onClick={() => applyPolicyTemplate("enforce-https")}
      className="px-2 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700"
    >
                      Enforce HTTPS
                    </button>
                    <button
      onClick={() => applyPolicyTemplate("ip-restrict")}
      className="px-2 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700"
    >
                      IP Allowlist
                    </button>
                  </div>
                </div>

                {policyMessage && <div className="p-2.5 bg-emerald-950/60 border border-emerald-800/80 rounded-lg text-xs text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    {policyMessage}
                  </div>}

                <textarea
      value={bucketPolicyText}
      onChange={(e) => setBucketPolicyText(e.target.value)}
      placeholder={`{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::${activeBucket.name}/*"
    }
  ]
}`}
      rows={8}
      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
    />

                <div className="flex items-center justify-between pt-2">
                  <button
      onClick={handleDetachPolicy}
      disabled={!activeBucket.policy}
      className="px-3 py-1.5 text-xs text-rose-400 hover:text-rose-300 bg-rose-950/40 hover:bg-rose-950/80 rounded-lg border border-rose-800/40 disabled:opacity-30"
    >
                    Detach Policy
                  </button>
                  <button
      onClick={handleSavePolicy}
      className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg shadow-sm"
    >
                    Attach / Update Bucket Policy
                  </button>
                </div>
              </div>
            </div>}

          {
      /* TAB 4: Static Website Hosting Configuration & Live Management */
    }
          {activeTab === "website" && <div className="space-y-4">
              {
      /* Hosting Status Hero Card */
    }
              <div className="p-5 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 rounded-xl border border-indigo-900/50 shadow-lg">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Globe className="w-5 h-5 text-indigo-400" />
                      <h3 className="text-base font-bold text-white">S3 Static Website Hosting</h3>
                      <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded font-semibold ${activeBucket.websiteConfig?.enabled ? "bg-emerald-950 text-emerald-300 border border-emerald-800" : "bg-slate-800 text-slate-400 border border-slate-700"}`}>
                        {activeBucket.websiteConfig?.enabled ? "HOSTING ACTIVE" : "HOSTING DISABLED"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
                      Deploy and run static web applications (HTML, CSS, JavaScript, SVGs, and images) directly from this bucket. Everything renders inside your console with zero external redirects.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
      onClick={() => {
        setIsBrowserMode(true);
        setBrowserSubPath("");
        setBrowserInputUrl("");
      }}
      className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
    >
                      <Globe className="w-4 h-4 text-indigo-200" />
                      Move to Browser
                    </button>
                    <button
      onClick={() => handleSaveWebsiteHosting(!activeBucket.websiteConfig?.enabled)}
      disabled={isSavingWebsiteConfig}
      className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${activeBucket.websiteConfig?.enabled ? "bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/40" : "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/40"}`}
    >
                      {activeBucket.websiteConfig?.enabled ? "Disable Hosting" : "Enable Hosting"}
                    </button>
                  </div>
                </div>

                {
      /* Endpoint Banner */
    }
                {activeBucket.websiteConfig?.enabled && <div className="mt-4 pt-4 border-t border-indigo-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950/70 p-3 rounded-lg border border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-semibold text-slate-400">Endpoint:</span>
                      <code className="text-xs text-cyan-300 font-mono truncate">
                        {activeBucket.websiteConfig.endpoint || `http://${activeBucket.name}.s3-website.${activeBucket.region}.floci.local`}
                      </code>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
      onClick={() => handleCopy(activeBucket.websiteConfig?.endpoint || `http://${activeBucket.name}.s3-website.${activeBucket.region}.floci.local`, "web-endpoint")}
      className="px-2.5 py-1 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded transition-colors flex items-center gap-1"
    >
                        <Copy className="w-3 h-3" />
                        {copiedKey === "web-endpoint" ? "Copied" : "Copy URL"}
                      </button>
                      <button
      onClick={() => {
        setIsBrowserMode(true);
        setBrowserSubPath("");
        setBrowserInputUrl("");
      }}
      className="px-2.5 py-1 text-xs font-semibold text-indigo-300 hover:text-white bg-indigo-950 hover:bg-indigo-900 border border-indigo-800 rounded transition-colors flex items-center gap-1"
    >
                        <ExternalLink className="w-3 h-3" />
                        Launch In-Console
                      </button>
                    </div>
                  </div>}
              </div>

              {
      /* Website Configuration Form */
    }
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Document Settings</h4>
                  <span className="text-[11px] text-slate-500">AWS S3 Website Specification</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Index document <span className="text-rose-400">*</span>
                    </label>
                    <input
      type="text"
      value={websiteIndexDoc}
      onChange={(e) => setWebsiteIndexDoc(e.target.value)}
      placeholder="index.html"
      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-cyan-300 focus:outline-none focus:border-indigo-500"
    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      The default landing page served when requests arrive at the root URL (e.g. <code>index.html</code>).
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Error document (optional)
                    </label>
                    <input
      type="text"
      value={websiteErrorDoc}
      onChange={(e) => setWebsiteErrorDoc(e.target.value)}
      placeholder="error.html or 404.html"
      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-cyan-300 focus:outline-none focus:border-indigo-500"
    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Custom 404 error page served when an asset or key is not found (e.g. <code>error.html</code>).
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
      onClick={() => handleSaveWebsiteHosting(true, websiteIndexDoc, websiteErrorDoc)}
      disabled={isSavingWebsiteConfig}
      className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 rounded-lg transition-colors shadow-sm"
    >
                    {isSavingWebsiteConfig ? "Saving..." : "Save Website Changes"}
                  </button>
                </div>
              </div>

              {
      /* Quick Start & Website Assets Health */
    }
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Website Assets in Bucket</h4>
                  <div className="flex items-center gap-2">
                    <button
      onClick={() => setShowUploadModal(true)}
      className="px-2.5 py-1 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded transition-colors flex items-center gap-1"
    >
                      <Upload className="w-3 h-3" />
                      Upload Local Files
                    </button>
                    <button
      onClick={handleCreateStarterWebsite}
      disabled={isSubmitting}
      className="px-2.5 py-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded transition-colors flex items-center gap-1"
    >
                      <Sparkles className="w-3 h-3" />
                      Generate Starter Website
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {
      /* index.html check */
    }
                  {(() => {
      const hasIndex = activeBucket.objects.some((o) => o.key === (activeBucket.websiteConfig?.indexDocument || "index.html"));
      return <div className={`p-3 rounded-lg border ${hasIndex ? "bg-emerald-950/20 border-emerald-800/60 text-emerald-300" : "bg-rose-950/20 border-rose-800/60 text-rose-300"}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold">{activeBucket.websiteConfig?.indexDocument || "index.html"}</span>
                          {hasIndex ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {hasIndex ? "Index document uploaded and active." : "Index document missing!"}
                        </div>
                      </div>;
    })()}

                  {
      /* error.html check */
    }
                  {(() => {
      const errKey = activeBucket.websiteConfig?.errorDocument || "error.html";
      const hasError = activeBucket.objects.some((o) => o.key === errKey);
      return <div className={`p-3 rounded-lg border ${hasError ? "bg-emerald-950/20 border-emerald-800/60 text-emerald-300" : "bg-slate-950/40 border-slate-800 text-slate-400"}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold">{errKey}</span>
                          {hasError ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-amber-400" />}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {hasError ? "Custom 404 page active." : "Optional custom 404 page."}
                        </div>
                      </div>;
    })()}

                  {
      /* CSS / Assets count */
    }
                  {(() => {
      const assetCount = activeBucket.objects.filter((o) => !["index.html", "error.html"].includes(o.key)).length;
      return <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800 text-slate-300">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold">Assets &amp; Media</span>
                          <span className="text-xs font-mono text-cyan-300 font-bold">{assetCount} files</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          Stylesheets, scripts, images &amp; fonts.
                        </div>
                      </div>;
    })()}
                </div>
              </div>
            </div>}

          {
      /* TAB 5: Floci CLI & Interoperability Guide */
    }
          {activeTab === "floci-cli" && <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-cyan-400" />
                  Interactive Floci Storage CLI &amp; AWS Commands
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  Test and execute real storage commands directly in your NeoCloud sandbox terminal:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                {
      /* AWS S3 Commands */
    }
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-amber-400 font-sans flex items-center justify-between">
                    <span>AWS CLI S3 Commands</span>
                    <span className="text-[10px] text-slate-500 font-mono">Standard AWS CLI</span>
                  </div>
                  <div className="space-y-1.5 text-slate-300">
                    <div className="flex items-center justify-between bg-slate-900/80 p-2 rounded">
                      <code>aws s3 ls s3://{activeBucket.name}</code>
                      <button onClick={() => handleCopy(`aws s3 ls s3://${activeBucket.name}`, "c1")} className="text-slate-400 hover:text-white">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between bg-slate-900/80 p-2 rounded">
                      <code>aws s3 cp welcome.txt s3://{activeBucket.name}/hello.txt</code>
                      <button onClick={() => handleCopy(`aws s3 cp welcome.txt s3://${activeBucket.name}/hello.txt`, "c2")} className="text-slate-400 hover:text-white">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between bg-slate-900/80 p-2 rounded">
                      <code>aws s3 cp s3://{activeBucket.name}/index.html downloaded.html</code>
                      <button onClick={() => handleCopy(`aws s3 cp s3://${activeBucket.name}/index.html downloaded.html`, "c3")} className="text-slate-400 hover:text-white">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {
      /* Floci Storage Commands */
    }
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-cyan-400 font-sans flex items-center justify-between">
                    <span>Floci Unified Cloud Storage</span>
                    <span className="text-[10px] text-slate-500 font-mono">Floci CLI</span>
                  </div>
                  <div className="space-y-1.5 text-slate-300">
                    <div className="flex items-center justify-between bg-slate-900/80 p-2 rounded">
                      <code>floci storage list</code>
                      <button onClick={() => handleCopy(`floci storage list`, "c4")} className="text-slate-400 hover:text-white">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between bg-slate-900/80 p-2 rounded">
                      <code>floci storage check-name --name {activeBucket.name}</code>
                      <button onClick={() => handleCopy(`floci storage check-name --name ${activeBucket.name}`, "c5")} className="text-slate-400 hover:text-white">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between bg-slate-900/80 p-2 rounded">
                      <code>floci storage put-object --bucket {activeBucket.name} --key data.json --content '&#123;"status":"ok"&#125;'</code>
                      <button onClick={() => handleCopy(`floci storage put-object --bucket ${activeBucket.name} --key data.json --content '{"status":"ok"}'`, "c6")} className="text-slate-400 hover:text-white">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>}
        </div>
  )}

      {
    /* MODAL 1: Create S3 Bucket (With Global Name Uniqueness Check) */
  }
      {showCreateModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-lg shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">Create S3 Bucket</h3>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBucket} className="mt-4 space-y-4">
              {
    /* Bucket Name input with live global check */
  }
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Bucket Name <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <input
    type="text"
    value={newBucketName}
    onChange={(e) => setNewBucketName(e.target.value.toLowerCase())}
    placeholder="e.g. my-app-assets-production-2026"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white lowercase focus:outline-none focus:border-cyan-500"
    required
  />
                  {nameValidation.checking && <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                    </div>}
                </div>

                {
    /* Live validation feedback */
  }
                {newBucketName.trim().length > 0 && !nameValidation.checking && <div className="mt-1.5">
                    {nameValidation.valid ? <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Globally available in Amazon S3 namespace.</span>
                      </div> : <div className="p-2 rounded bg-rose-950/60 border border-rose-800/80 text-[11px] text-rose-300 flex items-start gap-1.5">
                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <div>
                          <strong>{nameValidation.errorCode || "Collision"}:</strong> {nameValidation.error}
                        </div>
                      </div>}
                  </div>}

                {
    /* S3 Naming Rules */
  }
                <div className="mt-2 text-[10px] text-slate-400 space-y-0.5 bg-slate-950/60 p-2.5 rounded border border-slate-800/80">
                  <div className="font-semibold text-slate-300">S3 Global Naming Rules:</div>
                  <div>• 3-63 characters, lowercase letters, numbers, dots, and hyphens.</div>
                  <div>• Must begin and end with a letter or number.</div>
                  <div>• Globally unique across all cloud accounts worldwide.</div>
                </div>
              </div>

              {
    /* AWS Region */
  }
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">AWS Region</label>
                <select
    value={newRegion}
    onChange={(e) => setNewRegion(e.target.value)}
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
  >
                  <option value="us-east-1">us-east-1 (US East, N. Virginia)</option>
                  <option value="us-west-2">us-west-2 (US West, Oregon)</option>
                  <option value="eu-west-1">eu-west-1 (Europe, Ireland)</option>
                  <option value="ap-south-1">ap-south-1 (Asia Pacific, Mumbai)</option>
                  <option value="ap-southeast-1">ap-southeast-1 (Asia Pacific, Singapore)</option>
                </select>
              </div>

              {
    /* Versioning Option */
  }
              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">Bucket Versioning</div>
                  <div className="text-[10px] text-slate-400">Keep multiple variants of an object in the same bucket.</div>
                </div>
                <button
    type="button"
    onClick={() => setNewVersioning((v) => v === "Enabled" ? "Suspended" : "Enabled")}
    className={`px-2.5 py-1 text-[11px] font-semibold rounded ${newVersioning === "Enabled" ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300"}`}
  >
                  {newVersioning}
                </button>
              </div>

              {
    /* Block Public Access Option */
  }
              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">Block all public access</div>
                  <div className="text-[10px] text-slate-400">Recommended for private assets and sensitive storage.</div>
                </div>
                <input
    type="checkbox"
    checked={newBlockPublic}
    onChange={(e) => setNewBlockPublic(e.target.checked)}
    className="rounded bg-slate-900 border-slate-700 text-cyan-500"
  />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
    type="button"
    onClick={() => setShowCreateModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                  Cancel
                </button>
                <button
    type="submit"
    disabled={isSubmitting || !nameValidation.valid}
    className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 rounded-lg transition-colors"
  >
                  {isSubmitting ? "Creating..." : "Create Bucket"}
                </button>
              </div>
            </form>
          </div>
        </div>}

      {
    /* MODAL 2: Upload Data from Local Computer (Real Files or Manual) */
  }
      {showUploadModal && activeBucket && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-xl shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">
                  Add Data to s3://{activeBucket.name}
                </h3>
              </div>
              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {
    /* Mode Tabs: Local Files vs Manual Text */
  }
            <div className="flex items-center gap-2 mt-4 p-1 bg-slate-950 rounded-lg border border-slate-800 text-xs">
              <button
    type="button"
    onClick={() => setUploadMode("local-files")}
    className={`flex-1 py-1.5 font-medium rounded-md transition-colors ${uploadMode === "local-files" ? "bg-cyan-400 text-slate-950 font-bold" : "text-slate-400 hover:text-white"}`}
  >
                Upload from Local Disk (Files / Images / Docs)
              </button>
              <button
    type="button"
    onClick={() => setUploadMode("manual-text")}
    className={`flex-1 py-1.5 font-medium rounded-md transition-colors ${uploadMode === "manual-text" ? "bg-cyan-400 text-slate-950 font-bold" : "text-slate-400 hover:text-white"}`}
  >
                Manual Text / Code Object
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
              {uploadMode === "local-files" ? <>
                  {
    /* File Dropzone */
  }
                  <div
    onClick={() => fileInputRef.current?.click()}
    onDragOver={(e) => e.preventDefault()}
    onDrop={(e) => {
      e.preventDefault();
      if (e.dataTransfer.files) {
        setSelectedLocalFiles(Array.from(e.dataTransfer.files));
      }
    }}
    className="border-2 border-dashed border-slate-700 hover:border-cyan-400/70 bg-slate-950/60 rounded-xl p-6 text-center cursor-pointer transition-colors"
  >
                    <Upload className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
                    <div className="text-xs font-semibold text-white">
                      Click to choose files or drag and drop
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Upload any local files: PNG, JPG, PDF, TXT, JSON, CSV, JS, ZIP, etc.
                    </div>
                    <input
    ref={fileInputRef}
    type="file"
    multiple
    className="hidden"
    onChange={(e) => {
      if (e.target.files) {
        setSelectedLocalFiles(Array.from(e.target.files));
      }
    }}
  />
                  </div>

                  {
    /* Selected Local Files Preview */
  }
                  {selectedLocalFiles.length > 0 && <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-300">
                        Selected Files ({selectedLocalFiles.length}):
                      </div>
                      <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                        {selectedLocalFiles.map((f, idx) => <div key={idx} className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800 text-xs">
                            <div className="flex items-center gap-2 truncate">
                              <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <span className="truncate text-white font-mono">{f.name}</span>
                            </div>
                            <span className="text-slate-400 font-mono text-[11px] shrink-0">
                              {formatBytes(f.size)}
                            </span>
                          </div>)}
                      </div>
                    </div>}

                  {
    /* Folder Prefix */
  }
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Destination Prefix / Folder (Optional)
                    </label>
                    <input
    type="text"
    value={folderPrefix}
    onChange={(e) => setFolderPrefix(e.target.value)}
    placeholder="e.g. assets/ or images/public/"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white placeholder-slate-500"
  />
                  </div>
                </> : <>
                  {
    /* Manual Key & Content */
  }
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Object Key (Filename / Path)</label>
                    <input
    type="text"
    value={manualKey}
    onChange={(e) => setManualKey(e.target.value)}
    placeholder="index.html or config/app.json"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white"
    required
  />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Object Payload Content</label>
                    <textarea
    value={manualContent}
    onChange={(e) => setManualContent(e.target.value)}
    rows={6}
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-cyan-300"
    required
  />
                  </div>
                </>}

              {
    /* Storage Class */
  }
              <div className="flex items-center justify-between p-3 bg-slate-950 rounded-lg border border-slate-800">
                <div>
                  <div className="text-xs font-semibold text-white">Storage Class</div>
                  <div className="text-[10px] text-slate-400">Choose storage redundancy and access tier</div>
                </div>
                <select
    value={storageClass}
    onChange={(e) => setStorageClass(e.target.value)}
    className="px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-cyan-300 font-mono"
  >
                  <option value="STANDARD">STANDARD</option>
                  <option value="INTELLIGENT_TIERING">INTELLIGENT_TIERING</option>
                  <option value="STANDARD_IA">STANDARD_IA</option>
                  <option value="GLACIER">GLACIER</option>
                </select>
              </div>

              {uploadProgress && <div className="text-xs text-cyan-300 bg-cyan-950/60 p-2.5 rounded border border-cyan-800/60 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  {uploadProgress}
                </div>}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
    type="button"
    onClick={() => setShowUploadModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                  Cancel
                </button>
                <button
    type="submit"
    disabled={isSubmitting || uploadMode === "local-files" && selectedLocalFiles.length === 0}
    className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 rounded-lg transition-colors"
  >
                  {isSubmitting ? "Uploading..." : "Attach & Store Object(s)"}
                </button>
              </div>
            </form>
          </div>
        </div>}

      {
    /* MODAL 3: Object Preview & Details */
  }
      {showPreviewModal && previewObject && activeBucket && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 truncate">
                {getFileIcon(previewObject.object.key, previewObject.object.contentType)}
                <h3 className="text-sm font-bold text-white truncate font-mono">
                  {previewObject.object.key}
                </h3>
              </div>
              <button onClick={() => setShowPreviewModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {
    /* Object Metadata Grid */
  }
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-4 text-[11px] bg-slate-950 p-3 rounded-lg border border-slate-800">
              <div>
                <span className="text-slate-500 block">Size:</span>
                <strong className="text-slate-200 font-mono">{formatBytes(previewObject.object.sizeBytes)}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Content-Type:</span>
                <strong className="text-slate-200 font-mono">{previewObject.object.contentType}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Storage Class:</span>
                <strong className="text-cyan-300 font-mono">{previewObject.object.storageClass || "STANDARD"}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">ETag:</span>
                <strong className="text-slate-200 font-mono text-[10px] truncate block" title={previewObject.object.eTag}>
                  {previewObject.object.eTag || "N/A"}
                </strong>
              </div>
            </div>

            {
    /* Preview Content Area */
  }
            <div className="flex-1 overflow-y-auto bg-slate-950 border border-slate-800/80 rounded-lg p-3">
              {previewObject.object.contentType.startsWith("image/") ? <div className="flex flex-col items-center justify-center p-4">
                  <img
    src={previewObject.content}
    alt={previewObject.object.key}
    className="max-h-72 object-contain rounded border border-slate-800 shadow"
  />
                  <span className="text-[10px] text-slate-500 mt-2 font-mono">Rendered from binary payload</span>
                </div> : <pre className="text-xs font-mono text-cyan-300 whitespace-pre-wrap break-all leading-relaxed">
                  {previewObject.content.length > 3e3 ? previewObject.content.slice(0, 3e3) + "\n\n... (preview truncated)" : previewObject.content}
                </pre>}
            </div>

            {
    /* Modal Actions */
  }
            <div className="flex items-center justify-between pt-4 mt-2 border-t border-slate-800">
              <div className="text-[11px] text-slate-400 font-mono">
                s3://{activeBucket.name}/{previewObject.object.key}
              </div>
              <div className="flex items-center gap-2">
                <button
    onClick={() => handleDownloadObject(previewObject.object)}
    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors"
  >
                  <Download className="w-3.5 h-3.5" />
                  Download to Local Disk
                </button>
                <button
    onClick={() => setShowPreviewModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>}

      {
    /* MODAL 4: Empty Bucket Confirmation ("Detach All Objects") */
  }
      {showEmptyConfirmModal && activeBucket && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center gap-3 text-amber-400 mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-sm font-bold text-white">Empty bucket "{activeBucket.name}"?</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Emptying the bucket will permanently detach and delete all <strong className="text-white">{activeBucket.objects.length} object(s)</strong> stored in this S3 bucket.
            </p>
            <p className="text-[11px] text-slate-500 mt-2">
              The bucket itself will remain intact and ready for new file uploads.
            </p>
            <div className="flex justify-end gap-2 mt-5 pt-3 border-t border-slate-800">
              <button
    onClick={() => setShowEmptyConfirmModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                Cancel
              </button>
              <button
    onClick={handleEmptyBucket}
    className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg"
  >
                Confirm Empty Bucket
              </button>
            </div>
          </div>
        </div>}

      {
    /* CONFIRMATION MODAL (Replaces window.confirm) */
  }
      {confirmModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center gap-3 text-amber-400 mb-3">
              <AlertTriangle className={`w-5 h-5 shrink-0 ${confirmModal.destructive ? "text-rose-400" : "text-amber-400"}`} />
              <h3 className="text-sm font-bold text-white">{confirmModal.title}</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
              {confirmModal.message}
            </p>
            <div className="flex justify-end gap-2 mt-5 pt-3 border-t border-slate-800">
              <button
    onClick={() => setConfirmModal(null)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
  >
                Cancel
              </button>
              <button
    onClick={() => {
      const action = confirmModal.onConfirm;
      setConfirmModal(null);
      action();
    }}
    className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${confirmModal.destructive ? "text-white bg-rose-600 hover:bg-rose-500 shadow-sm" : "text-slate-950 bg-cyan-400 hover:bg-cyan-300 shadow-sm"}`}
  >
                {confirmModal.confirmText || "Confirm"}
              </button>
            </div>
          </div>
        </div>}

      {
    /* TOAST NOTIFICATION BANNER (Replaces window.alert) */
  }
      {toast && <div className="fixed bottom-5 right-5 z-50 max-w-md shadow-2xl animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className={`p-3.5 rounded-xl border flex items-start gap-3 text-xs ${toast.type === "error" ? "bg-rose-950/95 border-rose-800 text-rose-200" : toast.type === "success" ? "bg-emerald-950/95 border-emerald-800 text-emerald-200" : "bg-slate-900/95 border-cyan-800 text-cyan-200"}`}>
            {toast.type === "error" ? <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" /> : toast.type === "success" ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> : <Database className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />}
            <div className="flex-1 leading-relaxed whitespace-pre-line font-medium">
              {toast.message}
            </div>
            <button
    onClick={() => setToast(null)}
    className="text-slate-400 hover:text-white shrink-0 p-0.5"
  >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>}
    </div>;
};
export {
  StorageView
};
