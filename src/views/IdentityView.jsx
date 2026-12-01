import { useState, useEffect } from "react";
import { api } from "../services/api.js";
import { checkActionPermission } from "../utils/policyGuard.js";
import { AwsActionMultiSelect } from "../components/AwsActionMultiSelect.jsx";
import { UserDetailView } from "../components/iam/UserDetailView.jsx";
import { CreateUserModal } from "../components/iam/CreateUserModal.jsx";
import { GroupsTab } from "../components/iam/GroupsTab.jsx";
import {
  Users,
  Key,
  Plus,
  ShieldCheck,
  RefreshCw,
  X,
  Lock,
  Terminal,
  Database,
  Copy,
  Check,
  Trash2,
  LogIn,
  ShieldAlert,
  Code,
  FileText,
  Briefcase,
  Play,
  Settings,
  AlertTriangle,
  Eye,
  Sliders,
  CheckCircle2,
  XCircle,
  Sparkles,
  Search,
  MinusCircle,
  ChevronDown
} from "lucide-react";
import {
  PageHeader,
  StatRow,
  StatCard,
  SubTabs,
  Button,
  LiveBadge,
  Toast
} from "../design-system/index.jsx";
const SERVICE_POLICY_ACTIONS = {
  ec2: [
    { action: "ec2:DescribeInstances", label: "Describe Instances", desc: "Query VM instances and execution states", category: "Read & Discovery" },
    { action: "ec2:DescribeImages", label: "Describe AMI Images", desc: "List OS images and machine templates", category: "Read & Discovery" },
    { action: "ec2:DescribeSecurityGroups", label: "Describe Security Groups", desc: "Inspect firewall port rules and groups", category: "Read & Discovery" },
    { action: "ec2:DescribeKeyPairs", label: "Describe Key Pairs", desc: "List SSH key authentication credentials", category: "Read & Discovery" },
    { action: "ec2:DescribeVpcs", label: "Describe VPCs", desc: "View Virtual Private Cloud network scopes", category: "Read & Discovery" },
    { action: "ec2:DescribeSubnets", label: "Describe Subnets", desc: "List VPC subnets and availability zones", category: "Read & Discovery" },
    { action: "ec2:RunInstances", label: "Run Instances", desc: "Launch and provision new virtual machines", category: "Compute Lifecycle" },
    { action: "ec2:StartInstances", label: "Start Instances", desc: "Power on stopped virtual machine instances", category: "Compute Lifecycle" },
    { action: "ec2:StopInstances", label: "Stop Instances", desc: "Gracefully power down running instances", category: "Compute Lifecycle" },
    { action: "ec2:RebootInstances", label: "Reboot Instances", desc: "Warm reboot running virtual machine instances", category: "Compute Lifecycle" },
    { action: "ec2:TerminateInstances", label: "Terminate Instances", desc: "Permanently destroy VM instances and storage", category: "Destructive Actions", dangerous: true },
    { action: "ec2:DeleteSecurityGroup", label: "Delete Security Group", desc: "Permanently remove firewall rule group", category: "Destructive Actions", dangerous: true }
  ],
  s3: [
    { action: "s3:GetObject", label: "Get Object", desc: "Download and read stored files and objects", category: "Read & Discovery" },
    { action: "s3:ListBucket", label: "List Bucket", desc: "Enumerate objects within a storage bucket", category: "Read & Discovery" },
    { action: "s3:ListAllMyBuckets", label: "List All My Buckets", desc: "Discover all buckets in the AWS account", category: "Read & Discovery" },
    { action: "s3:GetBucketLocation", label: "Get Bucket Location", desc: "Query geographical cloud region of bucket", category: "Read & Discovery" },
    { action: "s3:GetBucketPolicy", label: "Get Bucket Policy", desc: "Inspect resource-based access policy document", category: "Read & Discovery" },
    { action: "s3:PutObject", label: "Put Object", desc: "Upload, write, and replace stored objects", category: "Storage Management" },
    { action: "s3:CreateBucket", label: "Create Bucket", desc: "Provision a new globally unique storage bucket", category: "Storage Management" },
    { action: "s3:DeleteObject", label: "Delete Object", desc: "Permanently delete individual stored objects", category: "Destructive Actions", dangerous: true },
    { action: "s3:DeleteBucket", label: "Delete Bucket", desc: "Permanently destroy an entire storage bucket", category: "Destructive Actions", dangerous: true }
  ],
  vpc: [
    { action: "vpc:DescribeVpcs", label: "Describe VPCs", desc: "List and inspect Virtual Private Clouds", category: "Read & Discovery" },
    { action: "vpc:DescribeSubnets", label: "Describe Subnets", desc: "List network IP subnets and route tables", category: "Read & Discovery" },
    { action: "vpc:DescribeSecurityGroups", label: "Describe Security Groups", desc: "View security group firewall definitions", category: "Read & Discovery" },
    { action: "vpc:CreateVpc", label: "Create VPC", desc: "Provision an isolated private cloud network", category: "Network Management" },
    { action: "vpc:CreateSubnet", label: "Create Subnet", desc: "Allocate a new CIDR block subnet in VPC", category: "Network Management" },
    { action: "vpc:AuthorizeSecurityGroupIngress", label: "Authorize Ingress", desc: "Open incoming ports in firewall group", category: "Network Management" },
    { action: "vpc:DeleteVpc", label: "Delete VPC", desc: "Destroy an isolated private cloud network", category: "Destructive Actions", dangerous: true },
    { action: "vpc:DeleteSubnet", label: "Delete Subnet", desc: "Delete an allocated IP network subnet", category: "Destructive Actions", dangerous: true }
  ],
  iam: [
    { action: "iam:ListUsers", label: "List Users", desc: "Discover all IAM user identity accounts", category: "Read & Discovery" },
    { action: "iam:GetUser", label: "Get User", desc: "Inspect IAM user profile and attached policies", category: "Read & Discovery" },
    { action: "iam:ListRoles", label: "List Roles", desc: "View all IAM roles and trust relationships", category: "Read & Discovery" },
    { action: "iam:GetRole", label: "Get Role", desc: "Inspect role permissions and trust documents", category: "Read & Discovery" },
    { action: "iam:ListPolicies", label: "List Policies", desc: "Discover managed and custom IAM policies", category: "Read & Discovery" },
    { action: "iam:CreateUser", label: "Create User", desc: "Provision a new IAM identity user account", category: "Identity Management" },
    { action: "iam:CreateRole", label: "Create Role", desc: "Define a new IAM role with trust policy", category: "Identity Management" },
    { action: "iam:AttachUserPolicy", label: "Attach Policy to User", desc: "Bind a permissions policy to an IAM user", category: "Identity Management" },
    { action: "iam:PutUserPolicy", label: "Put Inline Policy", desc: "Attach an embedded JSON inline policy to user", category: "Identity Management" },
    { action: "iam:DeleteUser", label: "Delete User", desc: "Permanently remove an IAM user identity", category: "Destructive Actions", dangerous: true },
    { action: "iam:DeleteRole", label: "Delete Role", desc: "Permanently remove an IAM role identity", category: "Destructive Actions", dangerous: true }
  ]
};
const DEFAULT_SERVICE_ACTIONS = {
  ec2: ["ec2:DescribeInstances", "ec2:RunInstances", "ec2:StartInstances", "ec2:StopInstances"],
  s3: ["s3:GetObject", "s3:ListBucket", "s3:ListAllMyBuckets"],
  vpc: ["vpc:DescribeVpcs", "vpc:DescribeSubnets", "vpc:DescribeSecurityGroups"],
  iam: ["iam:ListUsers", "iam:GetUser", "iam:ListRoles"]
};
const COMMON_DENY_ACTIONS = {
  ec2: ["ec2:TerminateInstances", "ec2:StopInstances", "ec2:DeleteSecurityGroup"],
  s3: ["s3:DeleteBucket", "s3:DeleteObject"],
  vpc: ["vpc:DeleteVpc", "vpc:DeleteSubnet"],
  iam: ["iam:DeleteUser", "iam:DeleteRole"]
};
const IdentityView = ({
  provider,
  sandboxId,
  users,
  onRefresh,
  onLoginAsIamUser,
  activeIamUser,
  onAssumeRole,
  activeAssumedRole,
  onExitRole,
  initialTab
}) => {
  const [activeTab, setActiveTab] = useState(initialTab || "users");
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [policies, setPolicies] = useState([]);
  const [roles, setRoles] = useState([]);
  const [groups, setGroups] = useState([]);
  const [selectedUserDetail, setSelectedUserDetail] = useState(null);
  const [isLoadingPolicies, setIsLoadingPolicies] = useState(false);
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);
  useEffect(() => {
    if (selectedUserDetail) {
      const refreshed = users.find((u) => u.id === selectedUserDetail.id || u.username === selectedUserDetail.username);
      if (refreshed) {
        setSelectedUserDetail(refreshed);
      }
    }
  }, [users]);
  const [openActionDropdownUserId, setOpenActionDropdownUserId] = useState(null);
  useEffect(() => {
    const handleOutsideClick = () => setOpenActionDropdownUserId(null);
    if (openActionDropdownUserId) {
      window.addEventListener("click", handleOutsideClick);
      return () => window.removeEventListener("click", handleOutsideClick);
    }
  }, [openActionDropdownUserId]);
  const [quickAttachUser, setQuickAttachUser] = useState(null);
  const [quickSelectedPolicies, setQuickSelectedPolicies] = useState([]);
  const [isQuickAttaching, setIsQuickAttaching] = useState(false);
  const [quickAttachSearch, setQuickAttachSearch] = useState("");
  const [quickDetachUser, setQuickDetachUser] = useState(null);
  const [selectedDetachPolicy, setSelectedDetachPolicy] = useState("");
  const [isQuickDetaching, setIsQuickDetaching] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [inlinePolicyToDelete, setInlinePolicyToDelete] = useState(null);
  const [isDeletingInline, setIsDeletingInline] = useState(false);
  const [policyToDelete, setPolicyToDelete] = useState(null);
  const [isDeletingPolicy, setIsDeletingPolicy] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState(null);
  const [isDeletingRole, setIsDeletingRole] = useState(false);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [showCreatePolicyModal, setShowCreatePolicyModal] = useState(false);
  const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
  const [showManageUserModal, setShowManageUserModal] = useState(false);
  const [selectedUserToManage, setSelectedUserToManage] = useState(null);
  const [showManageRoleModal, setShowManageRoleModal] = useState(false);
  const [selectedRoleToManage, setSelectedRoleToManage] = useState(null);
  const [showViewPolicyModal, setShowViewPolicyModal] = useState(false);
  const [selectedPolicyToView, setSelectedPolicyToView] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdUserResult, setCreatedUserResult] = useState(null);
  const [policyFilter, setPolicyFilter] = useState("all");
  const [copiedKey, setCopiedKey] = useState(null);
  const [newUsername, setNewUsername] = useState("");
  const [enableConsole, setEnableConsole] = useState(true);
  const [newPassword, setNewPassword] = useState("NeoCloud@Pass2026");
  const [generateKeys, setGenerateKeys] = useState(true);
  const [userSelectedPolicies, setUserSelectedPolicies] = useState(["AdministratorAccess"]);
  const [userSelectedRoles, setUserSelectedRoles] = useState([]);
  const [isSubmittingUser, setIsSubmittingUser] = useState(false);
  const [policyName, setPolicyName] = useState("");
  const [policyDesc, setPolicyDesc] = useState("");
  const [policyEditorMode, setPolicyEditorMode] = useState("visual");
  const [policyDestination, setPolicyDestination] = useState("catalog");
  const [targetUserId, setTargetUserId] = useState("");
  const [targetRoleId, setTargetRoleId] = useState("");
  const [copiedPolicyJson, setCopiedPolicyJson] = useState(false);
  const [policySuccessMessage, setPolicySuccessMessage] = useState(null);
  const [iamToast, setIamToast] = useState(null);
  const showIamToast = (msg, tone = "bad") => {
    setIamToast({ msg, tone });
    setTimeout(() => setIamToast(null), 4000);
  };
  const [selectedPolicyActions, setSelectedPolicyActions] = useState([
    "ec2:DescribeInstances",
    "ec2:RunInstances",
    "ec2:StartInstances",
    "ec2:StopInstances"
  ]);
  const [policyResourceScope, setPolicyResourceScope] = useState("*");
  const [hasDenyRestriction, setHasDenyRestriction] = useState(true);
  const [selectedDenyActions, setSelectedDenyActions] = useState(["ec2:TerminateInstances"]);
  const [isSubmittingPolicy, setIsSubmittingPolicy] = useState(false);
  const [policyJsonError, setPolicyJsonError] = useState(null);
  const generatePolicyDocumentJson = (actions, resource = "*", hasDeny = false, denyActs = []) => {
    const allowActions = actions.length > 0 ? actions : ["*"];
    const allowStmts = {
      Sid: "AllowResourceManagement",
      Effect: "Allow",
      Action: allowActions,
      Resource: resource.trim() || "*"
    };
    const statements = [allowStmts];
    if (hasDeny && denyActs.length > 0) {
      statements.push({
        Sid: "ExplicitDenyRestriction",
        Effect: "Deny",
        Action: denyActs,
        Resource: resource.trim() || "*"
      });
    }
    return JSON.stringify({
      Version: "2012-10-17",
      Statement: statements
    }, null, 2);
  };
  const [jsonDocument, setJsonDocument] = useState(() => {
    return generatePolicyDocumentJson(
      ["ec2:DescribeInstances", "ec2:RunInstances", "ec2:StartInstances", "ec2:StopInstances"],
      "*",
      true,
      ["ec2:TerminateInstances"]
    );
  });
  const handlePolicyActionsChange = (newActions) => {
    setSelectedPolicyActions(newActions);
    setJsonDocument(generatePolicyDocumentJson(newActions, policyResourceScope, hasDenyRestriction, selectedDenyActions));
    setPolicyJsonError(null);
  };
  const handleDenyRestrictionToggle = (enabled) => {
    setHasDenyRestriction(enabled);
    setJsonDocument(generatePolicyDocumentJson(selectedPolicyActions, policyResourceScope, enabled, selectedDenyActions));
  };
  const handleDenyActionsChange = (newDenies) => {
    setSelectedDenyActions(newDenies);
    setJsonDocument(generatePolicyDocumentJson(selectedPolicyActions, policyResourceScope, hasDenyRestriction, newDenies));
  };
  const handleResourceScopeChange = (scope) => {
    setPolicyResourceScope(scope);
    setJsonDocument(generatePolicyDocumentJson(selectedPolicyActions, scope, hasDenyRestriction, selectedDenyActions));
  };
  const handleJsonDocumentChange = (newJson) => {
    setJsonDocument(newJson);
    const parsed = parseJsonPolicySafely(newJson);
    if (parsed.valid && parsed.doc) {
      setPolicyJsonError(null);
      const allowActions = [];
      const denyActs = [];
      let foundResource = "*";
      for (const stmt of parsed.doc.statement) {
        if (stmt.effect === "Allow") {
          allowActions.push(...stmt.actions);
          if (stmt.resources && stmt.resources[0]) foundResource = stmt.resources[0];
        } else if (stmt.effect === "Deny") {
          denyActs.push(...stmt.actions);
        }
      }
      if (allowActions.length > 0) {
        setSelectedPolicyActions(Array.from(new Set(allowActions)));
      }
      setPolicyResourceScope(foundResource);
      if (denyActs.length > 0) {
        setHasDenyRestriction(true);
        setSelectedDenyActions(Array.from(new Set(denyActs)));
      } else {
        setHasDenyRestriction(false);
      }
    } else {
      setPolicyJsonError(parsed.error || "Invalid JSON syntax");
    }
  };
  const parseJsonPolicySafely = (rawJson) => {
    try {
      const parsed = JSON.parse(rawJson);
      const rawStatements = parsed.Statement || parsed.statement;
      if (!rawStatements || !Array.isArray(rawStatements)) {
        return { valid: false, error: 'Policy document must contain a "Statement" array.' };
      }
      if (rawStatements.length === 0) {
        return { valid: false, error: "Statement array must contain at least one statement object." };
      }
      const statements = rawStatements.map((st, i) => {
        const effect = st.Effect || st.effect || "Allow";
        const rawAction = st.Action || st.action;
        if (!rawAction) {
          throw new Error(`Statement #${i + 1} is missing an "Action" field.`);
        }
        const actions = Array.isArray(rawAction) ? rawAction : [String(rawAction)];
        const rawResource = st.Resource || st.resource || "*";
        const resources = Array.isArray(rawResource) ? rawResource : [String(rawResource)];
        return {
          sid: st.Sid || st.sid || `Statement${i + 1}`,
          effect: effect === "Deny" ? "Deny" : "Allow",
          actions,
          resources,
          conditions: st.Condition || st.condition
        };
      });
      return {
        valid: true,
        doc: {
          version: parsed.Version || parsed.version || "2012-10-17",
          statement: statements
        }
      };
    } catch (err) {
      return { valid: false, error: err.message };
    }
  };
  const formatPolicyJson = () => {
    try {
      const parsed = JSON.parse(jsonDocument);
      setJsonDocument(JSON.stringify(parsed, null, 2));
      setPolicyJsonError(null);
    } catch (e) {
      setPolicyJsonError(`Invalid JSON: ${e.message}`);
    }
  };
  const handleCopyPolicyJson = () => {
    navigator.clipboard.writeText(jsonDocument);
    setCopiedPolicyJson(true);
    setTimeout(() => setCopiedPolicyJson(false), 2e3);
  };
  const insertActionIntoJson = (actionToAdd, effect = "Allow", resource = "*") => {
    try {
      let currentDoc;
      try {
        currentDoc = JSON.parse(jsonDocument);
      } catch {
        currentDoc = {
          Version: "2012-10-17",
          Statement: []
        };
      }
      if (!currentDoc.Statement || !Array.isArray(currentDoc.Statement)) {
        currentDoc.Statement = [];
      }
      const existing = currentDoc.Statement.find(
        (s) => (s.Effect || s.effect) === effect && (s.Resource === resource || Array.isArray(s.Resource) && s.Resource.includes(resource))
      );
      if (existing) {
        const rawAction = existing.Action || existing.action;
        const currentActions = Array.isArray(rawAction) ? rawAction : [String(rawAction)];
        if (!currentActions.includes(actionToAdd)) {
          existing.Action = [...currentActions, actionToAdd];
        }
      } else {
        const sidClean = `${effect}${actionToAdd.replace(/[^a-zA-Z0-9]/g, "")}`;
        currentDoc.Statement.push({
          Sid: sidClean,
          Effect: effect,
          Action: [actionToAdd],
          Resource: resource
        });
      }
      setJsonDocument(JSON.stringify(currentDoc, null, 2));
      setPolicyJsonError(null);
    } catch (e) {
      setPolicyJsonError(`Failed to insert action: ${e.message}`);
    }
  };
  const loadPolicyTemplate = (templateKey) => {
    let actions = [];
    let name = "";
    let desc = "";
    let denies = [];
    let hasDeny = false;
    let resource = "*";
    switch (templateKey) {
      case "ec2-describe":
        actions = ["ec2:DescribeInstances", "ec2:DescribeImages", "ec2:DescribeSecurityGroups", "ec2:DescribeKeyPairs"];
        name = "EC2DescribeInstancesOnly";
        desc = "Restricts identity to ec2:DescribeInstances read-only discovery queries";
        break;
      case "ec2-operator-guardrail":
        actions = ["ec2:DescribeInstances", "ec2:RunInstances", "ec2:StartInstances", "ec2:StopInstances", "ec2:RebootInstances"];
        denies = ["ec2:TerminateInstances"];
        hasDeny = true;
        name = "EC2OperatorNoTerminate";
        desc = "Permits EC2 lifecycle actions with strict termination limitation guardrail";
        break;
      case "s3-readonly-guardrail":
        actions = ["s3:GetObject", "s3:ListBucket", "s3:ListAllMyBuckets", "s3:GetBucketLocation"];
        denies = ["s3:DeleteBucket", "s3:DeleteObject"];
        hasDeny = true;
        name = "S3StorageReadOnlyGuardrail";
        desc = "Read and list S3 storage objects with explicit delete limitation";
        break;
      case "vpc-observer":
        actions = ["vpc:DescribeVpcs", "vpc:DescribeSubnets", "vpc:DescribeSecurityGroups"];
        name = "VpcTopologyObserver";
        desc = "Read-only network observation for VPCs, subnets, and security groups";
        break;
      case "admin":
        actions = ["*"];
        name = "FullAdministratorCustomPolicy";
        desc = "Unrestricted administrator access across all cloud sandbox services";
        break;
      default:
        actions = ["ec2:DescribeInstances"];
        name = "CustomPolicy";
        desc = "Custom policy";
        break;
    }
    setPolicyName(name);
    setPolicyDesc(desc);
    setSelectedPolicyActions(actions);
    setPolicyResourceScope(resource);
    setHasDenyRestriction(hasDeny);
    setSelectedDenyActions(denies);
    setJsonDocument(generatePolicyDocumentJson(actions, resource, hasDeny, denies));
    setPolicyJsonError(null);
  };
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [roleSelectedPolicies, setRoleSelectedPolicies] = useState(["AmazonEC2FullAccess"]);
  const [roleTrustedType, setRoleTrustedType] = useState("root");
  const [roleHasInlinePolicy, setRoleHasInlinePolicy] = useState(true);
  const [roleInlinePolicyName, setRoleInlinePolicyName] = useState("CustomerInlineGuardrail");
  const [roleInlineEffect, setRoleInlineEffect] = useState("Deny");
  const [roleInlineAction, setRoleInlineAction] = useState("ec2:TerminateInstances");
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);
  const [newInlineName, setNewInlineName] = useState("");
  const [newInlineEffect, setNewInlineEffect] = useState("Deny");
  const [newInlineActions, setNewInlineActions] = useState("s3:DeleteBucket");
  const [simTargetType, setSimTargetType] = useState("user");
  const [simSelectedUserId, setSimSelectedUserId] = useState("");
  const [simSelectedRoleName, setSimSelectedRoleName] = useState("");
  const [simAction, setSimAction] = useState("ec2:TerminateInstances");
  const [simResult, setSimResult] = useState(null);
  const loadGroups = async () => {
    setIsLoadingGroups(true);
    try {
      const gRes = await api.listIamGroups(provider, sandboxId);
      setGroups(gRes.groups || []);
    } catch (e) {
      console.warn("Error loading groups:", e);
    } finally {
      setIsLoadingGroups(false);
    }
  };
  const loadPoliciesAndRoles = async () => {
    setIsLoadingPolicies(true);
    setIsLoadingRoles(true);
    try {
      const [pRes, rRes, gRes] = await Promise.all([
        api.listPolicies(provider, sandboxId),
        api.listRoles(provider, sandboxId),
        api.listIamGroups(provider, sandboxId)
      ]);
      setPolicies(pRes.policies || []);
      setRoles(rRes.roles || []);
      setGroups(gRes.groups || []);
      if (!simSelectedUserId && users.length > 0) {
        setSimSelectedUserId(users[0].id);
      }
      if (!simSelectedRoleName && (rRes.roles || []).length > 0) {
        setSimSelectedRoleName(rRes.roles[0].roleName);
      }
    } catch (e) {
      console.warn("Error loading policies/roles/groups:", e);
    } finally {
      setIsLoadingPolicies(false);
      setIsLoadingRoles(false);
    }
  };
  useEffect(() => {
    loadPoliciesAndRoles();
  }, [provider, sandboxId]);
  useEffect(() => {
    if (selectedUserDetail) {
      const updated = users.find((u) => u.id === selectedUserDetail.id || u.username === selectedUserDetail.username);
      if (updated) setSelectedUserDetail(updated);
    }
  }, [users]);
  useEffect(() => {
    if (!simSelectedUserId && users.length > 0) {
      setSimSelectedUserId(users[0].id);
    }
  }, [users]);
  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2e3);
  };
  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUsername.trim()) return;
    setIsSubmittingUser(true);
    try {
      const res = await api.createIamUser(provider, {
        sandboxId,
        username: newUsername.trim(),
        password: enableConsole ? newPassword : void 0,
        policies: userSelectedPolicies,
        roles: userSelectedRoles,
        generateKeys
      });
      setCreatedUserResult({
        user: res.user,
        password: enableConsole ? newPassword : null
      });
      setShowCreateUserModal(false);
      setShowSuccessModal(true);
      setNewUsername("");
      onRefresh();
      loadPoliciesAndRoles();
    } catch (err) {
      showIamToast(`IAM Error: ${err.message}`, "bad");
    } finally {
      setIsSubmittingUser(false);
    }
  };
  const handleCreatePolicy = async (e) => {
    e.preventDefault();
    if (!policyName.trim()) {
      setPolicyJsonError("Policy Name is required.");
      return;
    }
    setIsSubmittingPolicy(true);
    setPolicyJsonError(null);
    let docToSubmit;
    const parsed = parseJsonPolicySafely(jsonDocument);
    if (!parsed.valid || !parsed.doc) {
      if (selectedPolicyActions.length === 0) {
        setPolicyJsonError("Please select at least one action option for the policy.");
        setIsSubmittingPolicy(false);
        return;
      }
      const stmts = [
        {
          sid: "AllowResourceManagement",
          effect: "Allow",
          actions: selectedPolicyActions,
          resources: [policyResourceScope.trim() || "*"]
        }
      ];
      if (hasDenyRestriction && selectedDenyActions.length > 0) {
        stmts.push({
          sid: "ExplicitDenyRestriction",
          effect: "Deny",
          actions: selectedDenyActions,
          resources: [policyResourceScope.trim() || "*"]
        });
      }
      docToSubmit = {
        version: "2012-10-17",
        statement: stmts
      };
    } else {
      docToSubmit = parsed.doc;
    }
    if (!docToSubmit.statement || docToSubmit.statement.length === 0 || docToSubmit.statement.every((s) => !s.actions || s.actions.length === 0)) {
      setPolicyJsonError("Please select at least one AWS action option for the policy statements.");
      setIsSubmittingPolicy(false);
      return;
    }
    try {
      const shouldSaveToCatalog = policyDestination === "catalog" || policyDestination === "both_user" || policyDestination === "both_role";
      if (shouldSaveToCatalog) {
        await api.createPolicy(provider, {
          sandboxId,
          name: policyName.trim(),
          description: policyDesc.trim() || `Custom inline/managed JSON policy for ${policyName.trim()}`,
          document: docToSubmit,
          policyType: "CUSTOM"
        });
      }
      const effectiveUserId = targetUserId || users[0]?.id;
      if ((policyDestination === "user_inline" || policyDestination === "both_user") && effectiveUserId) {
        await api.addUserInlinePolicy(provider, effectiveUserId, {
          policyName: policyName.trim(),
          document: docToSubmit
        });
      }
      const effectiveRoleId = targetRoleId || roles[0]?.id;
      if ((policyDestination === "role_inline" || policyDestination === "both_role") && effectiveRoleId) {
        await api.addRoleInlinePolicy(provider, effectiveRoleId, {
          policyName: policyName.trim(),
          document: docToSubmit
        });
      }
      setPolicySuccessMessage(`Custom Policy "${policyName.trim()}" successfully persisted to PostgreSQL database!`);
      setTimeout(() => setPolicySuccessMessage(null), 5e3);
      setShowCreatePolicyModal(false);
      setPolicyName("");
      setPolicyDesc("");
      onRefresh();
      await loadPoliciesAndRoles();
    } catch (err) {
      setPolicyJsonError(`Policy Creation Error: ${err.message}`);
    } finally {
      setIsSubmittingPolicy(false);
    }
  };
  const handleCreateRole = async (e) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    setIsSubmittingRole(true);
    const trustPolicy = {
      version: "2012-10-17",
      statement: [
        {
          effect: "Allow",
          principal: roleTrustedType === "service" ? { service: ["ec2.amazonaws.com"] } : { aws: ["arn:neocloud:iam::123456789012:root"] },
          action: ["sts:AssumeRole"]
        }
      ]
    };
    const inlinePolicies = [];
    if (roleHasInlinePolicy && roleInlinePolicyName.trim() && roleInlineAction.trim()) {
      inlinePolicies.push({
        policyName: roleInlinePolicyName.trim(),
        document: {
          version: "2012-10-17",
          statement: [
            {
              sid: "RoleInlineLimitation",
              effect: roleInlineEffect,
              actions: [roleInlineAction.trim()],
              resources: ["*"]
            }
          ]
        }
      });
    }
    try {
      await api.createRole(provider, {
        sandboxId,
        roleName: newRoleName.trim(),
        description: newRoleDesc.trim() || `IAM Role ${newRoleName.trim()} with attached policies`,
        trustPolicy,
        attachedPolicies: roleSelectedPolicies,
        inlinePolicies,
        maxSessionDuration: 3600
      });
      setShowCreateRoleModal(false);
      setNewRoleName("");
      setNewRoleDesc("");
      loadPoliciesAndRoles();
    } catch (err) {
      showIamToast(`Role Creation Error: ${err.message}`, "bad");
    } finally {
      setIsSubmittingRole(false);
    }
  };
  const runSimulator = () => {
    const action = simAction.trim();
    if (!action) return;
    if (simTargetType === "user") {
      const targetUser = users.find((u) => u.id === simSelectedUserId) || users[0];
      if (!targetUser) return;
      const check = checkActionPermission(
        action,
        null,
        targetUser,
        "123456789012",
        null,
        policies,
        roles
      );
      setSimResult({
        targetName: targetUser.username,
        targetArn: targetUser.arn,
        targetType: "IAM User",
        check
      });
    } else {
      const targetRole = roles.find((r) => r.roleName === simSelectedRoleName) || roles[0];
      if (!targetRole) return;
      const check = checkActionPermission(
        action,
        null,
        null,
        "123456789012",
        targetRole,
        policies,
        roles
      );
      setSimResult({
        targetName: targetRole.roleName,
        targetArn: targetRole.arn,
        targetType: "IAM Role",
        check
      });
    }
  };
  const handleTogglePolicyOnUser = async (user, policyName2) => {
    const current = user.attachedPolicies || [];
    const exists = current.includes(policyName2);
    const updated = exists ? current.filter((p) => p !== policyName2) : [...current, policyName2];
    try {
      await api.attachIamPolicy(provider, user.id, updated);
      onRefresh();
      if (selectedUserToManage?.id === user.id) {
        setSelectedUserToManage({ ...user, attachedPolicies: updated });
      }
    } catch (err) {
      setPolicySuccessMessage(`Error updating policies: ${err.message}`);
    }
  };
  const handleConfirmQuickAttach = async () => {
    if (!quickAttachUser || quickSelectedPolicies.length === 0) return;
    setIsQuickAttaching(true);
    try {
      const combined = Array.from(/* @__PURE__ */ new Set([...quickAttachUser.attachedPolicies, ...quickSelectedPolicies]));
      await api.attachIamPolicy(provider, quickAttachUser.id, combined);
      setPolicySuccessMessage(`Successfully attached ${quickSelectedPolicies.length} policies to ${quickAttachUser.username}`);
      setTimeout(() => setPolicySuccessMessage(null), 4e3);
      setQuickAttachUser(null);
      setQuickSelectedPolicies([]);
      onRefresh();
    } catch (err) {
      setPolicySuccessMessage(`Error attaching policies: ${err.message}`);
    } finally {
      setIsQuickAttaching(false);
    }
  };
  const handleConfirmQuickDetach = async () => {
    if (!quickDetachUser) return;
    setIsQuickDetaching(true);
    const { user } = quickDetachUser;
    const policyName2 = selectedDetachPolicy || quickDetachUser.policyName || user.attachedPolicies && user.attachedPolicies[0];
    if (!policyName2) {
      setIsQuickDetaching(false);
      return;
    }
    try {
      try {
        await api.detachPolicyFromUser(provider, user.id, policyName2);
      } catch {
        const remaining = user.attachedPolicies.filter((p) => p !== policyName2);
        await api.attachIamPolicy(provider, user.id, remaining);
      }
      setPolicySuccessMessage(`Successfully detached policy "${policyName2}" from ${user.username}`);
      setTimeout(() => setPolicySuccessMessage(null), 4e3);
      setQuickDetachUser(null);
      setSelectedDetachPolicy("");
      onRefresh();
    } catch (err) {
      setPolicySuccessMessage(`Error detaching policy: ${err.message}`);
    } finally {
      setIsQuickDetaching(false);
    }
  };
  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeletingUser(true);
    try {
      await api.deleteIamUser(provider, userToDelete.id, sandboxId);
      setPolicySuccessMessage(`IAM User "${userToDelete.username}" successfully deleted.`);
      setTimeout(() => setPolicySuccessMessage(null), 4e3);
      setUserToDelete(null);
      onRefresh();
    } catch (err) {
      setPolicySuccessMessage(`Error deleting user: ${err.message}`);
    } finally {
      setIsDeletingUser(false);
    }
  };
  const handleConfirmDeleteInlinePolicy = async () => {
    if (!inlinePolicyToDelete) return;
    setIsDeletingInline(true);
    try {
      await api.deleteUserInlinePolicy(provider, inlinePolicyToDelete.user.id, inlinePolicyToDelete.policyName);
      setPolicySuccessMessage(`Deleted inline policy "${inlinePolicyToDelete.policyName}" from ${inlinePolicyToDelete.user.username}`);
      setTimeout(() => setPolicySuccessMessage(null), 4e3);
      setInlinePolicyToDelete(null);
      onRefresh();
    } catch (err) {
      setPolicySuccessMessage(`Error deleting inline policy: ${err.message}`);
    } finally {
      setIsDeletingInline(false);
    }
  };
  const handleConfirmDeletePolicy = async () => {
    if (!policyToDelete) return;
    setIsDeletingPolicy(true);
    try {
      await api.deletePolicy(provider, policyToDelete.id);
      setPolicySuccessMessage(`Customer policy "${policyToDelete.name}" deleted from account catalog.`);
      setTimeout(() => setPolicySuccessMessage(null), 4e3);
      setPolicyToDelete(null);
      loadPoliciesAndRoles();
      onRefresh();
    } catch (err) {
      setPolicySuccessMessage(`Error deleting policy: ${err.message}`);
    } finally {
      setIsDeletingPolicy(false);
    }
  };
  const handleConfirmDeleteRole = async () => {
    if (!roleToDelete) return;
    setIsDeletingRole(true);
    try {
      await api.deleteRole(provider, roleToDelete.id);
      setPolicySuccessMessage(`IAM Role "${roleToDelete.roleName}" deleted.`);
      setTimeout(() => setPolicySuccessMessage(null), 4e3);
      setRoleToDelete(null);
      loadPoliciesAndRoles();
      onRefresh();
    } catch (err) {
      setPolicySuccessMessage(`Error deleting role: ${err.message}`);
    } finally {
      setIsDeletingRole(false);
    }
  };
  const handleToggleRoleOnUser = async (user, roleName) => {
    const current = user.attachedRoles || [];
    const exists = current.includes(roleName);
    try {
      if (exists) {
        await api.detachRoleFromUser(provider, user.id, roleName);
      } else {
        await api.attachRoleToUser(provider, user.id, roleName);
      }
      onRefresh();
      if (selectedUserToManage?.id === user.id) {
        const updatedRoles = exists ? current.filter((r) => r !== roleName) : [...current, roleName];
        setSelectedUserToManage({ ...user, attachedRoles: updatedRoles });
      }
    } catch (err) {
      setPolicySuccessMessage(`Error updating role attachment: ${err.message}`);
    }
  };
  const handleAddUserInlinePolicy = async (user) => {
    if (!newInlineName.trim() || !newInlineActions.trim()) return;
    try {
      const doc = {
        version: "2012-10-17",
        statement: [
          {
            sid: "CustomerInlineStmt",
            effect: newInlineEffect,
            actions: [newInlineActions.trim()],
            resources: ["*"]
          }
        ]
      };
      await api.addUserInlinePolicy(provider, user.id, {
        policyName: newInlineName.trim(),
        document: doc
      });
      setNewInlineName("");
      setPolicySuccessMessage(`Added inline policy "${newInlineName.trim()}" to ${user.username}.`);
      setTimeout(() => setPolicySuccessMessage(null), 4e3);
      onRefresh();
      if (selectedUserToManage?.id === user.id) {
        const existing = selectedUserToManage.inlinePolicies || [];
        setSelectedUserToManage({
          ...selectedUserToManage,
          inlinePolicies: [...existing, { policyName: newInlineName.trim(), document: doc }]
        });
      }
    } catch (err) {
      setPolicySuccessMessage(`Error adding inline policy: ${err.message}`);
    }
  };
  const handleDeleteUserInlinePolicy = async (user, policyName2) => {
    try {
      await api.deleteUserInlinePolicy(provider, user.id, policyName2);
      setPolicySuccessMessage(`Removed inline policy "${policyName2}" from ${user.username}.`);
      setTimeout(() => setPolicySuccessMessage(null), 4e3);
      onRefresh();
      if (selectedUserToManage?.id === user.id) {
        setSelectedUserToManage({
          ...selectedUserToManage,
          inlinePolicies: (selectedUserToManage.inlinePolicies || []).filter((p) => p.policyName !== policyName2)
        });
      }
    } catch (err) {
      setPolicySuccessMessage(`Error removing inline policy: ${err.message}`);
    }
  };
  const handleTogglePolicyOnRole = async (role, policyName2) => {
    const exists = role.attachedPolicies.includes(policyName2);
    try {
      if (exists) {
        await api.detachPolicyFromRole(provider, role.id, policyName2);
      } else {
        await api.attachPolicyToRole(provider, role.id, policyName2);
      }
      loadPoliciesAndRoles();
      if (selectedRoleToManage?.id === role.id) {
        const updated = exists ? role.attachedPolicies.filter((p) => p !== policyName2) : [...role.attachedPolicies, policyName2];
        setSelectedRoleToManage({ ...role, attachedPolicies: updated });
      }
    } catch (err) {
      setPolicySuccessMessage(`Error updating role policy: ${err.message}`);
    }
  };
  const handleAddRoleInlinePolicy = async (role) => {
    if (!newInlineName.trim() || !newInlineActions.trim()) return;
    try {
      const doc = {
        version: "2012-10-17",
        statement: [
          {
            sid: "RoleInlineStmt",
            effect: newInlineEffect,
            actions: [newInlineActions.trim()],
            resources: ["*"]
          }
        ]
      };
      await api.addRoleInlinePolicy(provider, role.id, {
        policyName: newInlineName.trim(),
        document: doc
      });
      setNewInlineName("");
      setPolicySuccessMessage(`Added inline policy "${newInlineName.trim()}" to role ${role.roleName}.`);
      setTimeout(() => setPolicySuccessMessage(null), 4e3);
      loadPoliciesAndRoles();
      if (selectedRoleToManage?.id === role.id) {
        setSelectedRoleToManage({
          ...selectedRoleToManage,
          inlinePolicies: [...selectedRoleToManage.inlinePolicies, { policyName: newInlineName.trim(), document: doc }]
        });
      }
    } catch (err) {
      setPolicySuccessMessage(`Error adding role inline policy: ${err.message}`);
    }
  };
  const handleDeleteRoleInlinePolicy = async (role, policyName2) => {
    try {
      await api.deleteRoleInlinePolicy(provider, role.id, policyName2);
      loadPoliciesAndRoles();
      if (selectedRoleToManage?.id === role.id) {
        setSelectedRoleToManage({
          ...selectedRoleToManage,
          inlinePolicies: selectedRoleToManage.inlinePolicies.filter((p) => p.policyName !== policyName2)
        });
      }
      setPolicySuccessMessage(`Removed inline policy "${policyName2}" from role "${role.roleName}".`);
      setTimeout(() => setPolicySuccessMessage(null), 4e3);
    } catch (err) {
      setPolicySuccessMessage(`Error removing role inline policy: ${err.message}`);
    }
  };
  const handleDeletePolicy = async (pol) => {
    if (pol.policyType === "MANAGED") {
      setPolicySuccessMessage("AWS Managed Policies cannot be deleted from the catalog.");
      setTimeout(() => setPolicySuccessMessage(null), 4e3);
      return;
    }
    setPolicyToDelete(pol);
  };
  const handleDeleteRole = async (role) => {
    setRoleToDelete(role);
  };
  const filteredPolicies = policies.filter((p) => {
    if (policyFilter === "managed") return p.policyType === "MANAGED";
    if (policyFilter === "custom") return p.policyType === "CUSTOM";
    return true;
  });
  if (selectedUserDetail) {
    return <div className="space-y-6">
        <UserDetailView
      user={selectedUserDetail}
      provider={provider}
      sandboxId={sandboxId}
      policies={policies}
      groups={groups}
      allUsers={users}
      onBack={() => setSelectedUserDetail(null)}
      onRefresh={() => {
        onRefresh();
        loadPoliciesAndRoles();
      }}
      onLoginAsUser={onLoginAsIamUser}
      isCurrentUser={activeIamUser?.id === selectedUserDetail.id || activeIamUser?.username === selectedUserDetail.username}
    />
      </div>;
  }
  return <div className="space-y-6">
      <PageHeader
        title="Identity & Access Management (IAM)"
        sub="Build custom policies with permission limitations, create roles, attach policies, and enforce permissions end-to-end."
        right={
          <>
            <LiveBadge label="IAM Engine Active" />
            {activeAssumedRole && onExitRole && (
              <Button variant="ghost" size="sm" onClick={onExitRole}>
                <Briefcase size={13} />
                Exit Role ({activeAssumedRole.roleName})
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onRefresh();
                loadPoliciesAndRoles();
              }}
              title="Refresh IAM Data"
            >
              <RefreshCw size={13} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowCreatePolicyModal(true);
                if (!targetUserId && users.length > 0) setTargetUserId(users[0].id);
                if (!targetRoleId && roles.length > 0) setTargetRoleId(roles[0].id);
              }}
            >
              <FileText size={13} />
              Create Custom Policy
            </Button>
            {activeTab === "users" && (
              <Button size="sm" variant="primary" onClick={() => setShowCreateUserModal(true)}>
                <Plus size={13} />
                Create IAM User
              </Button>
            )}
            {activeTab === "roles" && (
              <Button size="sm" variant="primary" onClick={() => setShowCreateRoleModal(true)}>
                <Plus size={13} />
                Create Role
              </Button>
            )}
          </>
        }
      />

      {policySuccessMessage && (
        <div
          className="flex items-center justify-between p-3.5 rounded-xl text-xs"
          style={{ background: "var(--ac-bg)", border: "1px solid var(--ac-brd)", color: "var(--tx)" }}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={15} style={{ color: "var(--ok)", flexShrink: 0 }} />
            <span className="font-semibold">{policySuccessMessage}</span>
          </div>
          <button
            onClick={() => setPolicySuccessMessage(null)}
            style={{ background: "none", border: "none", color: "var(--tx3)", cursor: "pointer", padding: 4 }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      <StatRow cols={4}>
        <StatCard
          icon={<Users size={14} />}
          label="IAM Users"
          value={users.length}
          sub={`${groups.length} user groups`}
        />
        <StatCard
          icon={<Briefcase size={14} />}
          label="IAM Roles"
          value={roles.length}
          sub="Assumable identities"
        />
        <StatCard
          icon={<FileText size={14} />}
          label="Policies"
          value={policies.length}
          sub={`${policies.filter((p) => p.policyType === "CUSTOM").length} custom JSON`}
        />
        <StatCard
          icon={<ShieldCheck size={14} />}
          label="Active Session"
          value={activeAssumedRole ? activeAssumedRole.roleName : activeIamUser ? activeIamUser.username : "Root Admin"}
          sub={`${users.filter((u) => u.accessKeyId).length} CLI/SDK access keys`}
        />
      </StatRow>

      <SubTabs
        value={activeTab}
        onChange={setActiveTab}
        items={[
          { id: "users", label: "Users", count: users.length },
          { id: "groups", label: "User Groups", count: groups.length },
          { id: "roles", label: "Roles", count: roles.length },
          { id: "policies", label: "Policies", count: policies.length },
          { id: "simulator", label: "Policy Simulator" },
          { id: "keys", label: "Access Keys" },
          { id: "cli", label: "CLI Commands" }
        ]}
      />

      {
    /* ============================================================== */
  }
      {
    /* TAB 1: USERS */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "users" && <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-400">
              Users have identity policies and attached roles that determine what features and actions they can execute.
            </span>
            <button
    onClick={() => setShowCreateUserModal(true)}
    className="px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg shadow-sm transition-all flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
  >
              <Plus className="w-4 h-4" />
              Create user
            </button>
          </div>

          <div className="bg-slate-900/50 rounded-xl border border-slate-800/80 shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4 rounded-tl-xl">User Name & ARN</th>
                  <th className="py-3 px-4">Attached Policies</th>
                  <th className="py-3 px-4">Attached Roles</th>
                  <th className="py-3 px-4">Inline Policies</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {users.map((u) => {
    const isCurrent = activeIamUser?.id === u.id || activeIamUser?.username === u.username;
    const attachedRoles = u.attachedRoles || [];
    const inlinePolicies = u.inlinePolicies || [];
    return <tr key={u.id} className={`hover:bg-slate-800/40 transition-colors ${isCurrent ? "bg-indigo-950/20" : ""}`}>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400 shrink-0">
                            <Users className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                              <button
      onClick={() => setSelectedUserDetail(u)}
      className="text-white hover:text-cyan-400 hover:underline font-bold transition-colors text-left cursor-pointer"
      title="Open user summary & credentials"
    >
                                {u.username}
                              </button>
                              {isCurrent && <span className="px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[9px] font-mono">
                                  LOGGED IN
                                </span>}
                            </div>
                            <div className="font-mono text-[10px] text-slate-500 truncate max-w-xs">{u.arn}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1 max-w-xs">
                          {u.attachedPolicies.map((p, idx) => <span
      key={idx}
      className={`font-mono text-[10px] pl-2 pr-1 py-0.5 rounded border inline-flex items-center gap-1 group/pill ${p.includes("Admin") ? "bg-rose-950/40 text-rose-300 border-rose-800/40" : p.startsWith("Custom") ? "bg-emerald-950/40 text-emerald-300 border-emerald-800/40" : "bg-slate-800 text-cyan-300 border-slate-700"}`}
    >
                              <span>{p}</span>
                              <button
      onClick={(e) => {
        e.stopPropagation();
        setQuickDetachUser({ user: u, policyName: p });
      }}
      className="text-slate-500 hover:text-rose-300 hover:bg-rose-900/50 rounded p-0.5 transition-colors cursor-pointer"
      title={`Detach ${p} from ${u.username}`}
    >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>)}
                          <button
      onClick={(e) => {
        e.stopPropagation();
        setQuickAttachUser(u);
        setQuickSelectedPolicies([]);
        setQuickAttachSearch("");
      }}
      className="px-1.5 py-0.5 rounded border border-dashed border-cyan-500/50 hover:border-cyan-400 text-cyan-400 hover:text-cyan-300 bg-cyan-950/20 hover:bg-cyan-950/40 text-[10px] font-semibold flex items-center gap-0.5 cursor-pointer transition-colors"
      title={`Attach policy to ${u.username}`}
    >
                            <Plus className="w-2.5 h-2.5" />
                            Attach
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {attachedRoles.length > 0 ? <div className="flex flex-wrap gap-1 max-w-xs">
                            {attachedRoles.map((r, idx) => <span
      key={idx}
      className="font-mono text-[10px] px-2 py-0.5 rounded bg-indigo-950/50 text-indigo-300 border border-indigo-800/50 flex items-center gap-1"
    >
                                <Briefcase className="w-2.5 h-2.5" />
                                {r}
                              </span>)}
                          </div> : <span className="text-[11px] text-slate-500 italic">No roles attached</span>}
                      </td>

                      <td className="py-3 px-4">
                        {inlinePolicies.length > 0 ? <div className="flex flex-wrap gap-1 max-w-xs">
                            {inlinePolicies.map((ip, idx) => <span
      key={idx}
      className="font-mono text-[10px] pl-2 pr-1 py-0.5 rounded bg-amber-950/40 text-amber-300 border border-amber-800/40 inline-flex items-center gap-1 group/pill"
    >
                                <Lock className="w-2.5 h-2.5" />
                                <span>{ip.policyName}</span>
                                <button
      onClick={(e) => {
        e.stopPropagation();
        setInlinePolicyToDelete({ user: u, policyName: ip.policyName });
      }}
      className="text-amber-500 hover:text-rose-300 hover:bg-rose-900/50 rounded p-0.5 transition-colors cursor-pointer"
      title={`Delete inline policy "${ip.policyName}" from ${u.username}`}
    >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </span>)}
                          </div> : <span className="text-[11px] text-slate-500 italic">None</span>}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="relative inline-flex items-center justify-end gap-2">
                          {
      /* Actions Dropdown */
    }
                          <div className="relative">
                            <button
      onClick={(e) => {
        e.stopPropagation();
        setOpenActionDropdownUserId((prev) => prev === u.id ? null : u.id);
      }}
      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all shadow-sm ${openActionDropdownUserId === u.id ? "bg-cyan-500/20 text-cyan-200 border-cyan-400" : "bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border-slate-700"}`}
      title={`Actions for ${u.username}`}
    >
                              <span>Actions</span>
                              <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${openActionDropdownUserId === u.id ? "rotate-180 text-cyan-400" : "text-slate-400"}`} />
                            </button>

                            {openActionDropdownUserId === u.id && <div
      onClick={(e) => e.stopPropagation()}
      className="absolute right-0 top-full mt-1.5 w-48 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-1 z-50 backdrop-blur-md text-left divide-y divide-slate-800/60 animate-in fade-in zoom-in-95 duration-100"
    >
                                <div className="py-1">
                                  <button
      onClick={() => {
        setOpenActionDropdownUserId(null);
        setSelectedUserDetail(u);
      }}
      className="w-full px-3 py-1.5 text-xs text-slate-200 hover:text-cyan-300 hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer text-left"
    >
                                    <Eye className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                    <span>Open user details</span>
                                  </button>

                                  <button
      onClick={() => {
        setOpenActionDropdownUserId(null);
        setQuickAttachUser(u);
        setQuickSelectedPolicies([]);
        setQuickAttachSearch("");
      }}
      className="w-full px-3 py-1.5 text-xs text-slate-200 hover:text-indigo-300 hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer text-left"
    >
                                    <Plus className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                    <span>Attach policy</span>
                                  </button>

                                  {u.attachedPolicies && u.attachedPolicies.length > 0 && <button
      onClick={() => {
        setOpenActionDropdownUserId(null);
        setQuickDetachUser({ user: u, policyName: u.attachedPolicies[0] });
        setSelectedDetachPolicy(u.attachedPolicies[0]);
      }}
      className="w-full px-3 py-1.5 text-xs text-slate-200 hover:text-rose-300 hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer text-left"
    >
                                      <MinusCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                      <span>Detach policy</span>
                                    </button>}

                                  <button
      onClick={() => {
        setOpenActionDropdownUserId(null);
        setSelectedUserToManage(u);
        setShowManageUserModal(true);
      }}
      className="w-full px-3 py-1.5 text-xs text-slate-200 hover:text-cyan-300 hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer text-left"
    >
                                    <Sliders className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                    <span>Manage permissions</span>
                                  </button>
                                </div>

                                {onLoginAsIamUser && <div className="py-1">
                                    <button
      onClick={() => {
        setOpenActionDropdownUserId(null);
        onLoginAsIamUser(u);
      }}
      className="w-full px-3 py-1.5 text-xs text-slate-200 hover:text-indigo-300 hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer text-left"
    >
                                      <LogIn className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                      <span>Sign In as user</span>
                                    </button>
                                  </div>}
                              </div>}
                          </div>

                          {
      /* Delete Button (only once, outside Actions) */
    }
                          <button
      onClick={() => setUserToDelete(u)}
      title={`Delete ${u.username}`}
      className="px-2.5 py-1.5 text-rose-300 hover:text-white bg-rose-950/40 hover:bg-rose-900/70 border border-rose-800/60 hover:border-rose-700 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
    >
                            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>;
  })}
              </tbody>
            </table>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* TAB 1B: USER GROUPS */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "groups" && <GroupsTab
    groups={groups}
    users={users}
    policies={policies}
    provider={provider}
    sandboxId={sandboxId}
    onRefresh={() => {
      onRefresh();
      loadGroups();
    }}
  />}

      {
    /* ============================================================== */
  }
      {
    /* TAB 2: ROLES */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "roles" && <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">
              IAM Roles define sets of permissions that can be attached to users or assumed for delegated access.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {roles.map((r) => {
    const isAssumed = activeAssumedRole?.id === r.id || activeAssumedRole?.roleName === r.roleName;
    return <div
      key={r.id}
      className={`bg-slate-900/60 rounded-xl border p-4.5 space-y-3.5 transition-all relative ${isAssumed ? "border-indigo-500/80 shadow-[0_0_16px_rgba(99,102,241,0.15)] bg-indigo-950/20" : "border-slate-800 hover:border-slate-700"}`}
    >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                        <Briefcase className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                          <span>{r.roleName}</span>
                          {isAssumed && <span className="px-1.5 py-0.2 rounded bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 text-[9px] font-mono">
                              ACTIVE ROLE
                            </span>}
                        </h4>
                        <div className="text-[10px] font-mono text-slate-500 truncate max-w-[200px]">{r.arn}</div>
                      </div>
                    </div>

                    <button
      onClick={() => handleDeleteRole(r)}
      title="Delete Role"
      className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-300 line-clamp-2 min-h-[32px]">{r.description || "No description provided."}</p>

                  <div className="space-y-1.5 text-xs">
                    <div className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                      <span>Attached Policies ({r.attachedPolicies.length})</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {r.attachedPolicies.map((p, idx) => <span key={idx} className="font-mono text-[9px] px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                          {p}
                        </span>)}
                    </div>
                  </div>

                  {r.inlinePolicies && r.inlinePolicies.length > 0 && <div className="space-y-1 text-xs">
                      <div className="text-[10px] font-semibold text-amber-400 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Customer Inline Policies ({r.inlinePolicies.length}):
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {r.inlinePolicies.map((ip, idx) => <span key={idx} className="font-mono text-[9px] px-2 py-0.5 rounded bg-amber-950/40 text-amber-300 border border-amber-800/40">
                            {ip.policyName}
                          </span>)}
                      </div>
                    </div>}

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                    <button
      onClick={() => {
        setSelectedRoleToManage(r);
        setShowManageRoleModal(true);
      }}
      className="px-2.5 py-1 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
    >
                      <Settings className="w-3 h-3" />
                      Configure
                    </button>

                    {onAssumeRole && <button
      onClick={() => onAssumeRole(r)}
      className={`px-3 py-1 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${isAssumed ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm"}`}
    >
                        <LogIn className="w-3 h-3" />
                        {isAssumed ? "Assumed" : "Assume Role"}
                      </button>}
                  </div>
                </div>;
  })}
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* TAB 3: POLICIES */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "policies" && <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
              <button
    onClick={() => setPolicyFilter("all")}
    className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${policyFilter === "all" ? "bg-slate-800 text-white font-semibold" : "text-slate-400 hover:text-slate-200"}`}
  >
                All ({policies.length})
              </button>
              <button
    onClick={() => setPolicyFilter("custom")}
    className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${policyFilter === "custom" ? "bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 font-semibold" : "text-slate-400 hover:text-slate-200"}`}
  >
                Customer Managed ({policies.filter((p) => p.policyType === "CUSTOM").length})
              </button>
              <button
    onClick={() => setPolicyFilter("managed")}
    className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${policyFilter === "managed" ? "bg-slate-800 text-white font-semibold" : "text-slate-400 hover:text-slate-200"}`}
  >
                AWS Managed ({policies.filter((p) => p.policyType === "MANAGED").length})
              </button>
            </div>

            <button
    onClick={() => {
      setShowCreatePolicyModal(true);
      if (!targetUserId && users.length > 0) setTargetUserId(users[0].id);
      if (!targetRoleId && roles.length > 0) setTargetRoleId(roles[0].id);
    }}
    className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
  >
              <Plus className="w-3.5 h-3.5" />
              Create Custom Policy
            </button>
          </div>

          <div className="bg-slate-900/50 rounded-xl border border-slate-800/80 overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Policy Name & ARN</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Statements</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredPolicies.map((p) => {
    const stmts = p.document?.statement || [];
    const allowCount = stmts.filter((s) => s.effect === "Allow").length;
    const denyCount = stmts.filter((s) => s.effect === "Deny").length;
    return <tr key={p.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${p.policyType === "CUSTOM" ? "bg-emerald-950/40 border-emerald-800/50 text-emerald-400" : "bg-slate-800 border-slate-700 text-cyan-400"}`}>
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-200">{p.name}</div>
                            <div className="font-mono text-[10px] text-slate-500 truncate max-w-xs">{p.arn}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${p.policyType === "CUSTOM" ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30" : "bg-slate-800 text-slate-300 border border-slate-700"}`}>
                          {p.policyType === "CUSTOM" ? "Customer Managed" : "AWS Managed"}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-300 max-w-xs truncate">
                        {p.description}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-mono text-[10px]">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-800/40">
                            {allowCount} Allow
                          </span>
                          {denyCount > 0 && <span className="px-1.5 py-0.5 rounded bg-rose-950/60 text-rose-300 border border-rose-800/40 flex items-center gap-0.5">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              {denyCount} Deny Limitation
                            </span>}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
      onClick={() => {
        setSelectedPolicyToView(p);
        setShowViewPolicyModal(true);
      }}
      className="px-2.5 py-1 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
    >
                            <Eye className="w-3 h-3" />
                            View JSON
                          </button>

                          {p.policyType === "CUSTOM" && <button
      onClick={() => handleDeletePolicy(p)}
      title="Delete Customer Policy"
      className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
    >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>}
                        </div>
                      </td>
                    </tr>;
  })}
              </tbody>
            </table>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* TAB 4: SIMULATOR */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "simulator" && <div className="bg-slate-900/50 rounded-xl border border-slate-800/80 p-5 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Play className="w-4 h-4 text-amber-400" />
              AWS IAM Policy Simulator & Evaluator
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Test end-to-end authorization decisions against any IAM user or role. Verify how permission boundaries and explicit deny limitations take precedence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
            {
    /* Identity Target */
  }
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                1. Select Identity Target
              </label>
              <div className="flex items-center gap-2 mb-2">
                <button
    type="button"
    onClick={() => setSimTargetType("user")}
    className={`flex-1 py-1 text-xs font-semibold rounded border cursor-pointer ${simTargetType === "user" ? "bg-cyan-950/60 text-cyan-300 border-cyan-800" : "bg-slate-900 text-slate-400 border-slate-800"}`}
  >
                  IAM User
                </button>
                <button
    type="button"
    onClick={() => setSimTargetType("role")}
    className={`flex-1 py-1 text-xs font-semibold rounded border cursor-pointer ${simTargetType === "role" ? "bg-indigo-950/60 text-indigo-300 border-indigo-800" : "bg-slate-900 text-slate-400 border-slate-800"}`}
  >
                  IAM Role
                </button>
              </div>

              {simTargetType === "user" ? <select
    value={simSelectedUserId}
    onChange={(e) => setSimSelectedUserId(e.target.value)}
    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-white"
  >
                  {users.map((u) => <option key={u.id} value={u.id}>{u.username} ({u.attachedPolicies.length} policies, {u.attachedRoles?.length || 0} roles)</option>)}
                </select> : <select
    value={simSelectedRoleName}
    onChange={(e) => setSimSelectedRoleName(e.target.value)}
    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-white"
  >
                  {roles.map((r) => <option key={r.id} value={r.roleName}>{r.roleName}</option>)}
                </select>}
            </div>

            {
    /* Action to Test */
  }
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                2. Action to Evaluate
              </label>
              <input
    type="text"
    value={simAction}
    onChange={(e) => setSimAction(e.target.value)}
    placeholder="e.g. ec2:TerminateInstances"
    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-white font-mono"
  />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {["ec2:TerminateInstances", "ec2:RunInstances", "s3:DeleteBucket", "s3:PutObject", "vpc:CreateVpc"].map((act) => <button
    key={act}
    type="button"
    onClick={() => setSimAction(act)}
    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 hover:text-cyan-300 border border-slate-800 cursor-pointer"
  >
                    {act}
                  </button>)}
              </div>
            </div>

            {
    /* Run Button */
  }
            <div className="flex items-end">
              <button
    type="button"
    onClick={runSimulator}
    className="w-full py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
  >
                <Play className="w-3.5 h-3.5 fill-current" />
                Simulate Decision
              </button>
            </div>
          </div>

          {
    /* Simulator Result Output */
  }
          {simResult && <div className={`p-4 rounded-xl border animate-in fade-in duration-150 ${simResult.check.allowed ? "bg-emerald-950/20 border-emerald-500/40 text-emerald-200" : "bg-rose-950/20 border-rose-500/40 text-rose-200"}`}>
              <div className="flex items-start gap-3">
                {simResult.check.allowed ? <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" /> : <XCircle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />}

                <div className="space-y-1.5 flex-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-white">
                      Decision: {simResult.check.allowed ? "ALLOWED (Permitted)" : "DENIED (Access Denied)"}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/40 border border-white/10">
                      {simResult.check.action}
                    </span>
                  </div>

                  <div className="text-slate-300">
                    <span className="text-slate-400">Caller Identity:</span> <code className="font-mono text-cyan-300">{simResult.check.userArn}</code>
                  </div>

                  {simResult.check.deniedBy && <div className="p-2 bg-rose-950/40 border border-rose-800/50 rounded text-rose-300 font-mono text-[11px]">
                      <span className="font-bold">Explicit Deny Rule Triggered:</span> {simResult.check.deniedBy}
                    </div>}

                  {simResult.check.allowedBy && <div className="p-2 bg-emerald-950/40 border border-emerald-800/50 rounded text-emerald-300 font-mono text-[11px]">
                      <span className="font-bold">Granted by Policy Statement:</span> {simResult.check.allowedBy}
                    </div>}

                  {simResult.check.reason && <p className="text-slate-300/90 text-xs italic">
                      {simResult.check.reason}
                    </p>}
                </div>
              </div>
            </div>}
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* TAB 5: ACCESS KEYS */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "keys" && <div className="bg-slate-900/50 rounded-xl border border-slate-800/80 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Key className="w-4 h-4 text-amber-400" />
              Programmatic API Access Keys
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Active access key pairs for SDK and CLI interactions with the NeoCloud multi-cloud runtime.
            </p>
          </div>

          <div className="space-y-2">
            {users.filter((u) => u.accessKeyId).map((u) => <div key={u.id} className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-white flex items-center gap-2">
                    <span>{u.username}</span>
                    <span className="font-mono text-cyan-400">{u.accessKeyId}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                    ARN: <span className="text-slate-400">{u.arn}</span>
                  </div>
                </div>

                <button
    onClick={() => copyToClipboard(u.accessKeyId, u.id)}
    className="px-2.5 py-1 text-xs rounded bg-slate-800 text-slate-300 hover:text-white border border-slate-700 flex items-center gap-1"
  >
                  {copiedKey === u.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  Copy Key
                </button>
              </div>)}
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* TAB 6: CLI COMMANDS */
  }
      {
    /* ============================================================== */
  }
      {activeTab === "cli" && <div className="bg-slate-900/50 rounded-xl border border-slate-800/80 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-400" />
              Floci IAM & AWS CLI Equivalent Reference
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              You can execute these IAM commands in the interactive terminal to configure custom policies and attach roles.
            </p>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1"># 1. Create a customer policy with permission limitations</div>
              <div className="text-cyan-300 flex items-center justify-between">
                <span>aws iam create-policy --policy-name CustomEC2NoTerminate --policy-document file://policy.json</span>
                <button
    onClick={() => copyToClipboard("aws iam create-policy --policy-name CustomEC2NoTerminate --policy-document file://policy.json", "c1")}
    className="text-slate-500 hover:text-white"
  >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1"># 2. Create IAM Role with trust policy</div>
              <div className="text-cyan-300 flex items-center justify-between">
                <span>aws iam create-role --role-name DevOpsEngineerRole --assume-role-policy-document file://trust.json</span>
                <button
    onClick={() => copyToClipboard("aws iam create-role --role-name DevOpsEngineerRole --assume-role-policy-document file://trust.json", "c2")}
    className="text-slate-500 hover:text-white"
  >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1"># 3. Attach customer policy to role</div>
              <div className="text-cyan-300 flex items-center justify-between">
                <span>aws iam attach-role-policy --role-name DevOpsEngineerRole --policy-arn arn:aws:iam::123456789012:policy/CustomEC2NoTerminate</span>
                <button
    onClick={() => copyToClipboard("aws iam attach-role-policy --role-name DevOpsEngineerRole --policy-arn arn:aws:iam::123456789012:policy/CustomEC2NoTerminate", "c3")}
    className="text-slate-500 hover:text-white"
  >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-[11px] text-slate-400 mb-1"># 4. Assume role to receive temporary limited credentials</div>
              <div className="text-cyan-300 flex items-center justify-between">
                <span>aws sts assume-role --role-arn arn:aws:iam::123456789012:role/DevOpsEngineerRole --role-session-name test-session</span>
                <button
    onClick={() => copyToClipboard("aws sts assume-role --role-arn arn:aws:iam::123456789012:role/DevOpsEngineerRole --role-session-name test-session", "c4")}
    className="text-slate-500 hover:text-white"
  >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: CREATE IAM USER (3-STEP WIZARD) */
  }
      {
    /* ============================================================== */
  }
      {showCreateUserModal && <CreateUserModal
    provider={provider}
    sandboxId={sandboxId}
    policies={policies}
    groups={groups}
    existingUsers={users}
    onClose={() => setShowCreateUserModal(false)}
    onSuccess={(newUser) => {
      setShowCreateUserModal(false);
      onRefresh();
      loadPoliciesAndRoles();
    }}
    onOpenUserDetail={(newUser) => {
      setSelectedUserDetail(newUser);
    }}
  />}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: CREATE CUSTOM POLICY */
  }
      {
    /* ============================================================== */
  }
      {showCreatePolicyModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl p-6 overflow-hidden max-h-[92vh] flex flex-col my-auto">
            {
    /* Modal Header */
  }
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-950/60 border border-emerald-800/60 flex items-center justify-center text-emerald-400 shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">Create Custom Policy</h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                      <Database className="w-2.5 h-2.5" />
                      PostgreSQL Persisted
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Define inline JSON policies with specific resource actions (e.g., <code className="text-cyan-300 font-mono">Allow: ec2:DescribeInstances</code>) and fine-grained permission limitations.
                  </p>
                </div>
              </div>
              <button
    onClick={() => setShowCreatePolicyModal(false)}
    className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
  >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePolicy} className="mt-4 space-y-4 overflow-y-auto pr-1 flex-1">
              {
    /* Policy Metadata */
  }
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Policy Name <span className="text-rose-400">*</span>
                  </label>
                  <input
    type="text"
    value={policyName}
    onChange={(e) => setPolicyName(e.target.value.replace(/[^a-zA-Z0-9+=,.@_-]/g, ""))}
    placeholder="e.g. EC2DescribeInstancesOnly"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
    required
  />
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Unique identifier in database and AWS ARN format
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Description
                  </label>
                  <input
    type="text"
    value={policyDesc}
    onChange={(e) => setPolicyDesc(e.target.value)}
    placeholder="e.g. Allows ec2:DescribeInstances read-only queries with strict limitations"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
  />
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Clear description of permitted actions and scope
                  </div>
                </div>
              </div>

              {
    /* Policy Scope & Destination */
  }
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    Policy Scope & Database Attachment Target
                  </label>
                  <span className="text-[10px] text-slate-400">Where this policy will be persisted</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all flex flex-col justify-between ${policyDestination === "catalog" ? "bg-emerald-950/40 border-emerald-500 text-white" : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700"}`}>
                    <div className="flex items-center gap-2">
                      <input
    type="radio"
    name="policyDestination"
    value="catalog"
    checked={policyDestination === "catalog"}
    onChange={() => setPolicyDestination("catalog")}
    className="text-emerald-500"
  />
                      <span className="font-semibold text-[11px]">Policy Catalog</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1">
                      Customer Managed Policy in <code className="text-emerald-400">iam_policies</code> table
                    </span>
                  </label>

                  <label className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all flex flex-col justify-between ${policyDestination === "user_inline" || policyDestination === "both_user" ? "bg-cyan-950/40 border-cyan-500 text-white" : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700"}`}>
                    <div className="flex items-center gap-2">
                      <input
    type="radio"
    name="policyDestination"
    value="user_inline"
    checked={policyDestination === "user_inline" || policyDestination === "both_user"}
    onChange={() => {
      setPolicyDestination("user_inline");
      if (!targetUserId && users.length > 0) setTargetUserId(users[0].id);
    }}
    className="text-cyan-500"
  />
                      <span className="font-semibold text-[11px]">Attach to IAM User</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1">
                      Persisted as inline policy on selected IAM User
                    </span>
                  </label>

                  <label className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all flex flex-col justify-between ${policyDestination === "role_inline" || policyDestination === "both_role" ? "bg-indigo-950/40 border-indigo-500 text-white" : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700"}`}>
                    <div className="flex items-center gap-2">
                      <input
    type="radio"
    name="policyDestination"
    value="role_inline"
    checked={policyDestination === "role_inline" || policyDestination === "both_role"}
    onChange={() => {
      setPolicyDestination("role_inline");
      if (!targetRoleId && roles.length > 0) setTargetRoleId(roles[0].id);
    }}
    className="text-indigo-500"
  />
                      <span className="font-semibold text-[11px]">Attach to IAM Role</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1">
                      Persisted as inline policy on selected IAM Role
                    </span>
                  </label>
                </div>

                {
    /* Sub-selectors for User or Role destination */
  }
                {(policyDestination === "user_inline" || policyDestination === "both_user") && <div className="pt-2 border-t border-slate-800/80 flex items-center gap-3">
                    <label className="text-xs text-cyan-300 shrink-0 font-medium">Select Target IAM User:</label>
                    <select
    value={targetUserId}
    onChange={(e) => setTargetUserId(e.target.value)}
    className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-white flex-1"
  >
                      <option value="">-- Choose User --</option>
                      {users.map((u) => <option key={u.id} value={u.id}>
                          {u.username} ({u.arn})
                        </option>)}
                    </select>
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
                      <input
    type="checkbox"
    checked={policyDestination === "both_user"}
    onChange={(e) => setPolicyDestination(e.target.checked ? "both_user" : "user_inline")}
    className="rounded text-cyan-500"
  />
                      <span>Also save to Catalog</span>
                    </label>
                  </div>}

                {(policyDestination === "role_inline" || policyDestination === "both_role") && <div className="pt-2 border-t border-slate-800/80 flex items-center gap-3">
                    <label className="text-xs text-indigo-300 shrink-0 font-medium">Select Target IAM Role:</label>
                    <select
    value={targetRoleId}
    onChange={(e) => setTargetRoleId(e.target.value)}
    className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-white flex-1"
  >
                      <option value="">-- Choose Role --</option>
                      {roles.map((r) => <option key={r.id} value={r.id}>
                          {r.roleName} ({r.arn})
                        </option>)}
                    </select>
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
                      <input
    type="checkbox"
    checked={policyDestination === "both_role"}
    onChange={(e) => setPolicyDestination(e.target.checked ? "both_role" : "role_inline")}
    className="rounded text-indigo-500"
  />
                      <span>Also save to Catalog</span>
                    </label>
                  </div>}
              </div>

              {
    /* Mode Toggle: Visual Multi-Select Builder vs Inline JSON Editor */
  }
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <Code className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-white">Policy Definition Mode</span>
                  <span className="text-[10px] text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-full flex items-center gap-1 font-mono">
                    <RefreshCw className="w-2.5 h-2.5 text-emerald-400" /> State Synced
                  </span>
                </div>
                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
                  <button
    type="button"
    onClick={() => setPolicyEditorMode("visual")}
    className={`px-3 py-1 rounded cursor-pointer font-medium transition-colors ${policyEditorMode === "visual" ? "bg-slate-800 text-cyan-300 font-semibold shadow-sm" : "text-slate-400 hover:text-white"}`}
  >
                    Visual Multi-Select Builder
                  </button>
                  <button
    type="button"
    onClick={() => setPolicyEditorMode("json")}
    className={`px-3 py-1 rounded cursor-pointer font-medium transition-colors ${policyEditorMode === "json" ? "bg-slate-800 text-emerald-300 font-semibold shadow-sm" : "text-slate-400 hover:text-white"}`}
  >
                    Inline JSON Policy Editor
                  </button>
                </div>
              </div>

              {
    /* VISUAL BUILDER MODE */
  }
              {policyEditorMode === "visual" ? <div className="space-y-4 bg-slate-950 p-4 rounded-xl border border-slate-800">
                  {
    /* Allowed Actions Section with AwsActionMultiSelect */
  }
                  <div>
                    <AwsActionMultiSelect
    selectedActions={selectedPolicyActions}
    onChange={handlePolicyActionsChange}
    effect="Allow"
    label="Select Allowed AWS Resource Actions"
    placeholder="Search AWS actions (e.g. DescribeInstances, RunInstances, s3:GetObject)..."
  />
                  </div>

                  {
    /* Resource ARN Scope Input */
  }
                  <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Resource Scope ARN</span>
                      </label>
                      <span className="text-[10px] text-slate-500 font-mono">Default: * (All Resources)</span>
                    </div>
                    <input
    type="text"
    value={policyResourceScope}
    onChange={(e) => handleResourceScopeChange(e.target.value)}
    placeholder="*"
    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-cyan-300 font-mono focus:outline-none focus:border-cyan-500"
  />
                    <div className="text-[10px] text-slate-500 flex items-center justify-between">
                      <span>Specify resource ARN (e.g. <code className="text-slate-400">*</code>, <code className="text-slate-400">arn:aws:s3:::my-bucket/*</code>, or <code className="text-slate-400">arn:aws:ec2:us-east-1:*:instance/*</code>)</span>
                      <button
    type="button"
    onClick={() => handleResourceScopeChange("*")}
    className="text-[10px] text-cyan-400 hover:underline cursor-pointer"
  >
                        Reset to *
                      </button>
                    </div>
                  </div>

                  {
    /* Explicit Deny Restriction Section */
  }
                  <div className="p-3.5 bg-rose-950/20 border border-rose-800/40 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs font-semibold text-rose-300 cursor-pointer select-none">
                        <input
    type="checkbox"
    checked={hasDenyRestriction}
    onChange={(e) => handleDenyRestrictionToggle(e.target.checked)}
    className="rounded text-rose-500 cursor-pointer"
  />
                        <span>Add Explicit Deny Guardrail Statement (Blocks specific high-risk actions)</span>
                      </label>
                      <span className="text-[10px] text-rose-400 font-mono">
                        {hasDenyRestriction ? `${selectedDenyActions.length} Denied` : "Disabled"}
                      </span>
                    </div>

                    {hasDenyRestriction && <div className="pt-2 border-t border-rose-900/40">
                        <AwsActionMultiSelect
    selectedActions={selectedDenyActions}
    onChange={handleDenyActionsChange}
    effect="Deny"
    label="Select Restricted AWS Actions (Explicit Deny Overrides)"
    placeholder="Search actions to deny (e.g. TerminateInstances, DeleteBucket)..."
  />
                        <p className="text-[10px] text-slate-400 mt-2">
                          In AWS IAM evaluation logic, any action in an explicit Deny statement is immediately blocked regardless of any Allow permissions.
                        </p>
                      </div>}
                  </div>

                  {
    /* Real-time Synced Summary & Switch to JSON button */
  }
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-800">
                    <div className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-slate-300">Generated Synced Policy:</span>
                      <span className="text-emerald-400 font-mono text-[11px]">
                        Allow: {selectedPolicyActions.length > 0 ? `${selectedPolicyActions.length} action(s)` : "*"}
                      </span>
                      {hasDenyRestriction && selectedDenyActions.length > 0 && <>
                          <span className="text-slate-600">|</span>
                          <span className="text-rose-400 font-mono text-[11px]">
                            Deny: {selectedDenyActions.length} action(s)
                          </span>
                        </>}
                      <span className="text-slate-600">|</span>
                      <span className="text-cyan-400 font-mono text-[11px]">
                        Scope: {policyResourceScope}
                      </span>
                    </div>

                    <button
    type="button"
    onClick={() => setPolicyEditorMode("json")}
    className="px-3 py-1.5 text-xs text-cyan-300 hover:text-cyan-200 bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-800 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
  >
                      <Code className="w-3.5 h-3.5" />
                      <span>Inspect Raw JSON Document ({parseJsonPolicySafely(jsonDocument).doc?.statement.length || 1} stmts)</span>
                    </button>
                  </div>
                </div> : (
    /* INLINE JSON POLICY EDITOR MODE */
    <div className="space-y-3.5">
                  {
      /* Quick Preset Templates */
    }
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                    <div className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        Quick Policy Templates:
                      </span>
                      <span className="text-[10px] text-slate-500">Loads template and automatically syncs all form controls</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
      type="button"
      onClick={() => loadPolicyTemplate("ec2-describe")}
      className="px-2.5 py-1 text-xs rounded-lg bg-slate-900 hover:bg-slate-800 border border-cyan-800/60 text-cyan-300 hover:text-cyan-200 transition-colors flex items-center gap-1.5 cursor-pointer font-mono"
    >
                        <span className="w-2 h-2 rounded-full bg-cyan-400" />
                        EC2 Read-Only Discovery
                      </button>

                      <button
      type="button"
      onClick={() => loadPolicyTemplate("ec2-operator-guardrail")}
      className="px-2.5 py-1 text-xs rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
    >
                        <ShieldAlert className="w-3 h-3 text-rose-400" />
                        EC2 Operator + Deny Terminate
                      </button>

                      <button
      type="button"
      onClick={() => loadPolicyTemplate("s3-readonly-guardrail")}
      className="px-2.5 py-1 text-xs rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
    >
                        <Database className="w-3 h-3 text-amber-400" />
                        S3 Storage Reader (s3:GetObject)
                      </button>

                      <button
      type="button"
      onClick={() => loadPolicyTemplate("vpc-observer")}
      className="px-2.5 py-1 text-xs rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
    >
                        <Terminal className="w-3 h-3 text-indigo-400" />
                        VPC Network Observer (vpc:DescribeVpcs)
                      </button>

                      <button
      type="button"
      onClick={() => loadPolicyTemplate("admin")}
      className="px-2.5 py-1 text-xs rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
    >
                        Full Admin (*:*)
                      </button>
                    </div>
                  </div>

                  {
      /* Quick Action Selector Form Control Dropdown & Chips */
    }
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                        <Key className="w-3 h-3 text-emerald-400" />
                        Quick Add Action Option into JSON & State:
                      </span>
                      <span className="text-[10px] text-slate-500">Directly syncs into the JSON statement and visual state</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">Select Action Option (Dropdown)</label>
                        <select
      defaultValue=""
      onChange={(e) => {
        const val = e.target.value;
        if (val && !selectedPolicyActions.includes(val)) {
          handlePolicyActionsChange([...selectedPolicyActions, val]);
        }
        e.target.value = "";
      }}
      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer font-mono"
    >
                          <option value="" disabled>-- Select AWS Action to Add --</option>
                          <optgroup label="Wildcards & Admin">
                            <option value="*">* (Full Admin)</option>
                            <option value="ec2:*">ec2:* (All EC2)</option>
                            <option value="s3:*">s3:* (All S3)</option>
                            <option value="vpc:*">vpc:* (All VPC)</option>
                            <option value="iam:*">iam:* (All IAM)</option>
                          </optgroup>
                          <optgroup label="Amazon EC2 Compute">
                            <option value="ec2:DescribeInstances">ec2:DescribeInstances</option>
                            <option value="ec2:RunInstances">ec2:RunInstances</option>
                            <option value="ec2:StartInstances">ec2:StartInstances</option>
                            <option value="ec2:StopInstances">ec2:StopInstances</option>
                            <option value="ec2:RebootInstances">ec2:RebootInstances</option>
                            <option value="ec2:TerminateInstances">ec2:TerminateInstances</option>
                            <option value="ec2:DescribeSecurityGroups">ec2:DescribeSecurityGroups</option>
                            <option value="ec2:DescribeKeyPairs">ec2:DescribeKeyPairs</option>
                          </optgroup>
                          <optgroup label="Amazon S3 Storage">
                            <option value="s3:GetObject">s3:GetObject</option>
                            <option value="s3:PutObject">s3:PutObject</option>
                            <option value="s3:ListBucket">s3:ListBucket</option>
                            <option value="s3:ListAllMyBuckets">s3:ListAllMyBuckets</option>
                            <option value="s3:CreateBucket">s3:CreateBucket</option>
                            <option value="s3:DeleteObject">s3:DeleteObject</option>
                            <option value="s3:DeleteBucket">s3:DeleteBucket</option>
                          </optgroup>
                          <optgroup label="Amazon VPC Networking">
                            <option value="vpc:DescribeVpcs">vpc:DescribeVpcs</option>
                            <option value="vpc:DescribeSubnets">vpc:DescribeSubnets</option>
                            <option value="vpc:DescribeSecurityGroups">vpc:DescribeSecurityGroups</option>
                            <option value="vpc:CreateVpc">vpc:CreateVpc</option>
                            <option value="vpc:CreateSubnet">vpc:CreateSubnet</option>
                            <option value="vpc:DeleteVpc">vpc:DeleteVpc</option>
                          </optgroup>
                          <optgroup label="AWS IAM Identity">
                            <option value="iam:ListUsers">iam:ListUsers</option>
                            <option value="iam:GetUser">iam:GetUser</option>
                            <option value="iam:CreateUser">iam:CreateUser</option>
                            <option value="iam:DeleteUser">iam:DeleteUser</option>
                            <option value="iam:ListRoles">iam:ListRoles</option>
                            <option value="iam:GetRole">iam:GetRole</option>
                          </optgroup>
                        </select>
                      </div>

                      <div className="flex flex-col justify-end">
                        <button
      type="button"
      onClick={() => setPolicyEditorMode("visual")}
      className="w-full py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-cyan-300 hover:text-white rounded-lg border border-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
    >
                          <Sliders className="w-3.5 h-3.5" />
                          <span>Open Multi-Select Matrix ({selectedPolicyActions.length} selected)</span>
                        </button>
                      </div>
                    </div>

                    {
      /* Selected Action Chips with quick remove */
    }
                    {selectedPolicyActions.length > 0 && <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
                        <span className="text-[10px] text-slate-400 font-semibold mr-1">Active Actions:</span>
                        {selectedPolicyActions.map((act) => <span
      key={act}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-950/60 text-emerald-300 border border-emerald-800/70"
    >
                            <span>{act}</span>
                            <button
      type="button"
      onClick={() => handlePolicyActionsChange(selectedPolicyActions.filter((a) => a !== act))}
      className="text-emerald-400 hover:text-white p-0.5 rounded cursor-pointer"
      title={`Remove ${act}`}
    >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </span>)}
                      </div>}
                  </div>

                  {
      /* JSON Document Editor Header & Controls */
    }
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-300 font-semibold">AWS Inline JSON Policy Document:</span>
                        {(() => {
      const testParse = parseJsonPolicySafely(jsonDocument);
      if (testParse.valid && testParse.doc) {
        const count = testParse.doc.statement.length;
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                Valid JSON ({count} statement{count !== 1 ? "s" : ""})
                              </span>;
      } else {
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-rose-500/10 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                Syntax Error
                              </span>;
      }
    })()}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
      type="button"
      onClick={formatPolicyJson}
      className="px-2 py-1 text-[11px] text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors cursor-pointer"
    >
                          Format JSON
                        </button>

                        <button
      type="button"
      onClick={handleCopyPolicyJson}
      className="px-2 py-1 text-[11px] text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
    >
                          {copiedPolicyJson ? <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </> : <>
                              <Copy className="w-3 h-3" />
                              <span>Copy JSON</span>
                            </>}
                        </button>
                      </div>
                    </div>

                    <div className="relative">
                      <textarea
      value={jsonDocument}
      onChange={(e) => handleJsonDocumentChange(e.target.value)}
      rows={11}
      className="w-full p-3.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-cyan-300 focus:outline-none focus:border-emerald-500 leading-relaxed shadow-inner"
      spellCheck={false}
    />
                    </div>

                    {policyJsonError && <div className="p-2.5 bg-rose-950/60 border border-rose-800/80 rounded-lg text-rose-300 text-xs flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                        <span>{policyJsonError}</span>
                      </div>}
                  </div>

                  {
      /* Live Statement Inspector */
    }
                  {(() => {
      const parsed = parseJsonPolicySafely(jsonDocument);
      if (parsed.valid && parsed.doc && parsed.doc.statement.length > 0) {
        return <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-2">
                          <div className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                            <span>Live Statement Inspector (Parsed from JSON)</span>
                            <span className="text-[10px] text-slate-500 font-mono">AWS Version: {parsed.doc.version}</span>
                          </div>

                          <div className="space-y-1.5 max-h-36 overflow-y-auto">
                            {parsed.doc.statement.map((st, idx) => <div
          key={idx}
          className="p-2 rounded bg-slate-900 border border-slate-800/80 flex items-start justify-between text-xs gap-2"
        >
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${st.effect === "Allow" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" : "bg-rose-500/10 text-rose-400 border border-rose-500/30"}`}>
                                      {st.effect.toUpperCase()}
                                    </span>
                                    <span className="font-semibold text-slate-300 text-[11px] font-mono">
                                      {st.sid || `Statement #${idx + 1}`}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1">
                                    {st.actions.map((act, aIdx) => <code key={aIdx} className="px-1.5 py-0.5 rounded bg-slate-950 text-cyan-300 border border-slate-800 text-[10px] font-mono">
                                        {act}
                                      </code>)}
                                  </div>
                                </div>

                                <div className="text-right shrink-0">
                                  <span className="text-[10px] text-slate-500 font-mono">
                                    Resource: {(st.resources || ["*"]).join(", ")}
                                  </span>
                                </div>
                              </div>)}
                          </div>
                        </div>;
      }
      return null;
    })()}
                </div>
  )}

              {
    /* Modal Actions Footer */
  }
              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Saves to PostgreSQL database & enforces in IAM engine</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
    type="button"
    onClick={() => setShowCreatePolicyModal(false)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
  >
                    Cancel
                  </button>
                  <button
    type="submit"
    disabled={isSubmittingPolicy || !policyName.trim()}
    className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
  >
                    {isSubmittingPolicy ? <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Persisting to DB...</span>
                      </> : <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create & Persist Policy</span>
                      </>}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: CREATE ROLE */
  }
      {
    /* ============================================================== */
  }
      {showCreateRoleModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-indigo-400" />
                <h3 className="text-sm font-bold text-white">Create IAM Role</h3>
              </div>
              <button onClick={() => setShowCreateRoleModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="mt-4 space-y-4 overflow-y-auto pr-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Role Name <span className="text-rose-400">*</span>
                </label>
                <input
    type="text"
    value={newRoleName}
    onChange={(e) => setNewRoleName(e.target.value.replace(/[^a-zA-Z0-9+=,.@_-]/g, ""))}
    placeholder="e.g. StorageAuditorRole"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
    required
  />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Description
                </label>
                <input
    type="text"
    value={newRoleDesc}
    onChange={(e) => setNewRoleDesc(e.target.value)}
    placeholder="e.g. Role for storage inspection and maintenance"
    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
  />
              </div>

              {
    /* Trusted Entity */
  }
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Trusted Principal (AssumeRole Trust Policy)
                </label>
                <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-lg border border-slate-800 text-xs">
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
    type="radio"
    name="trustType"
    checked={roleTrustedType === "root"}
    onChange={() => setRoleTrustedType("root")}
    className="text-indigo-500"
  />
                    <span>Account Root & IAM Users</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer ml-3">
                    <input
    type="radio"
    name="trustType"
    checked={roleTrustedType === "service"}
    onChange={() => setRoleTrustedType("service")}
    className="text-indigo-500"
  />
                    <span>AWS Service (ec2.amazonaws.com)</span>
                  </label>
                </div>
              </div>

              {
    /* Attach Policies */
  }
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Attach Permissions Policies
                </label>
                <div className="space-y-1.5 max-h-36 overflow-y-auto p-1 bg-slate-950 rounded-lg border border-slate-800">
                  {policies.map((p) => {
    const isSelected = roleSelectedPolicies.includes(p.name);
    return <div
      key={p.id}
      onClick={() => {
        if (isSelected) {
          setRoleSelectedPolicies(roleSelectedPolicies.filter((x) => x !== p.name));
        } else {
          setRoleSelectedPolicies([...roleSelectedPolicies, p.name]);
        }
      }}
      className={`p-2 rounded border text-xs cursor-pointer transition-all ${isSelected ? "bg-indigo-950/40 border-indigo-800/60 text-indigo-200" : "bg-slate-900/60 border-slate-800/80 text-slate-400 hover:text-slate-200"}`}
    >
                        <div className="font-semibold flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <input
      type="checkbox"
      checked={isSelected}
      readOnly
      className="rounded text-indigo-500 pointer-events-none"
    />
                            {p.name}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 truncate">{p.description}</div>
                      </div>;
  })}
                </div>
              </div>

              {
    /* Add Customer Inline Policy with Limitation */
  }
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-amber-300 cursor-pointer">
                  <input
    type="checkbox"
    checked={roleHasInlinePolicy}
    onChange={(e) => setRoleHasInlinePolicy(e.target.checked)}
    className="rounded text-amber-500"
  />
                  <span>Attach Customer Inline Policy with Limitation</span>
                </label>

                {roleHasInlinePolicy && <div className="space-y-2 pt-1">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-0.5">Inline Policy Name</label>
                      <input
    type="text"
    value={roleInlinePolicyName}
    onChange={(e) => setRoleInlinePolicyName(e.target.value)}
    className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-white"
  />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">Effect</label>
                        <select
    value={roleInlineEffect}
    onChange={(e) => setRoleInlineEffect(e.target.value)}
    className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-white"
  >
                          <option value="Deny">Deny (Limitation)</option>
                          <option value="Allow">Allow</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">Action</label>
                        <input
    type="text"
    value={roleInlineAction}
    onChange={(e) => setRoleInlineAction(e.target.value)}
    className="w-full px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-white font-mono"
  />
                      </div>
                    </div>
                  </div>}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
    type="button"
    onClick={() => setShowCreateRoleModal(false)}
    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
  >
                  Cancel
                </button>
                <button
    type="submit"
    disabled={isSubmittingRole || !newRoleName.trim()}
    className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors cursor-pointer"
  >
                  {isSubmittingRole ? "Creating Role..." : "Create Role"}
                </button>
              </div>
            </form>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: MANAGE USER PERMISSIONS, ROLES & INLINE POLICIES */
  }
      {
    /* ============================================================== */
  }
      {showManageUserModal && selectedUserToManage && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">
                  Manage Permissions & Roles: <code className="text-cyan-300 font-mono">{selectedUserToManage.username}</code>
                </h3>
              </div>
              <button onClick={() => setShowManageUserModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 overflow-y-auto pr-1">
              {
    /* Attached Roles Section */
  }
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-indigo-400" />
                    Attach / Detach Roles
                  </h4>
                  <span className="text-[10px] text-slate-500">Combines all role permissions</span>
                </div>

                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {roles.map((r) => {
    const isAttached = (selectedUserToManage.attachedRoles || []).includes(r.roleName);
    return <div
      key={r.id}
      onClick={() => handleToggleRoleOnUser(selectedUserToManage, r.roleName)}
      className={`p-2 rounded border text-xs cursor-pointer flex items-center justify-between transition-colors ${isAttached ? "bg-indigo-950/40 border-indigo-700/60 text-indigo-200" : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white"}`}
    >
                        <div>
                          <div className="font-semibold">{r.roleName}</div>
                          <div className="text-[10px] text-slate-500">{r.attachedPolicies.join(", ")}</div>
                        </div>
                        {isAttached ? <Check className="w-4 h-4 text-indigo-400" /> : <Plus className="w-4 h-4 text-slate-500" />}
                      </div>;
  })}
                </div>
              </div>

              {
    /* Direct Attached Policies */
  }
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-cyan-400" />
                  Attach / Detach Managed Policies
                </h4>
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {policies.map((p) => {
    const isAttached = selectedUserToManage.attachedPolicies.includes(p.name);
    return <div
      key={p.id}
      onClick={() => handleTogglePolicyOnUser(selectedUserToManage, p.name)}
      className={`p-1.5 rounded border text-xs cursor-pointer flex items-center justify-between transition-colors ${isAttached ? "bg-cyan-950/40 border-cyan-700/60 text-cyan-200" : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white"}`}
    >
                        <span className="font-semibold font-mono text-[11px]">{p.name}</span>
                        {isAttached ? <Check className="w-3.5 h-3.5 text-cyan-400" /> : <Plus className="w-3.5 h-3.5 text-slate-500" />}
                      </div>;
  })}
                </div>
              </div>

              {
    /* Customer Inline Policies on User */
  }
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Customer Inline Policies on this User
                </h4>

                {
    /* Existing Inline Policies */
  }
                <div className="space-y-1">
                  {(selectedUserToManage.inlinePolicies || []).map((ip) => <div key={ip.policyName} className="p-2 bg-slate-900 border border-slate-800 rounded flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-white">{ip.policyName}</span>
                        <div className="text-[10px] font-mono text-slate-400">
                          {ip.document.statement.map((s) => `${s.effect}: ${s.actions.join(", ")}`).join(" | ")}
                        </div>
                      </div>
                      <button
    onClick={() => handleDeleteUserInlinePolicy(selectedUserToManage, ip.policyName)}
    className="text-slate-500 hover:text-rose-400 p-1"
  >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>)}
                </div>

                {
    /* Add New Inline Policy */
  }
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <span className="text-[11px] font-semibold text-slate-300 block">Add New Inline Policy:</span>
                  <div className="grid grid-cols-3 gap-2">
                    <input
    type="text"
    value={newInlineName}
    onChange={(e) => setNewInlineName(e.target.value)}
    placeholder="Policy Name"
    className="px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-white"
  />
                    <select
    value={newInlineEffect}
    onChange={(e) => setNewInlineEffect(e.target.value)}
    className="px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-white"
  >
                      <option value="Deny">Deny (Limitation)</option>
                      <option value="Allow">Allow</option>
                    </select>
                    <input
    type="text"
    value={newInlineActions}
    onChange={(e) => setNewInlineActions(e.target.value)}
    placeholder="Action (e.g. s3:DeleteBucket)"
    className="px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-white font-mono"
  />
                  </div>
                  <button
    type="button"
    onClick={() => handleAddUserInlinePolicy(selectedUserToManage)}
    className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded text-xs cursor-pointer"
  >
                    + Add Inline Policy to User
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
    onClick={() => setShowManageUserModal(false)}
    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
  >
                Done
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: MANAGE ROLE (POLICIES & INLINE) */
  }
      {
    /* ============================================================== */
  }
      {showManageRoleModal && selectedRoleToManage && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-indigo-400" />
                <h3 className="text-sm font-bold text-white">
                  Configure Role: <code className="text-indigo-300 font-mono">{selectedRoleToManage.roleName}</code>
                </h3>
              </div>
              <button onClick={() => setShowManageRoleModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 overflow-y-auto pr-1">
              {
    /* Attach / Detach Policies */
  }
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-cyan-400" />
                  Attached Policies
                </h4>
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {policies.map((p) => {
    const isAttached = selectedRoleToManage.attachedPolicies.includes(p.name);
    return <div
      key={p.id}
      onClick={() => handleTogglePolicyOnRole(selectedRoleToManage, p.name)}
      className={`p-1.5 rounded border text-xs cursor-pointer flex items-center justify-between transition-colors ${isAttached ? "bg-indigo-950/40 border-indigo-700/60 text-indigo-200" : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white"}`}
    >
                        <span className="font-semibold font-mono text-[11px]">{p.name}</span>
                        {isAttached ? <Check className="w-3.5 h-3.5 text-indigo-400" /> : <Plus className="w-3.5 h-3.5 text-slate-500" />}
                      </div>;
  })}
                </div>
              </div>

              {
    /* Inline Policies on Role */
  }
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Customer Inline Policies on this Role
                </h4>

                <div className="space-y-1">
                  {selectedRoleToManage.inlinePolicies.map((ip) => <div key={ip.policyName} className="p-2 bg-slate-900 border border-slate-800 rounded flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-white">{ip.policyName}</span>
                        <div className="text-[10px] font-mono text-slate-400">
                          {ip.document.statement.map((s) => `${s.effect}: ${s.actions.join(", ")}`).join(" | ")}
                        </div>
                      </div>
                      <button
    onClick={() => handleDeleteRoleInlinePolicy(selectedRoleToManage, ip.policyName)}
    className="text-slate-500 hover:text-rose-400 p-1"
  >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>)}
                </div>

                {
    /* Add New Inline Policy */
  }
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <span className="text-[11px] font-semibold text-slate-300 block">Add Inline Policy to Role:</span>
                  <div className="grid grid-cols-3 gap-2">
                    <input
    type="text"
    value={newInlineName}
    onChange={(e) => setNewInlineName(e.target.value)}
    placeholder="Policy Name"
    className="px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-white"
  />
                    <select
    value={newInlineEffect}
    onChange={(e) => setNewInlineEffect(e.target.value)}
    className="px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-white"
  >
                      <option value="Deny">Deny (Limitation)</option>
                      <option value="Allow">Allow</option>
                    </select>
                    <input
    type="text"
    value={newInlineActions}
    onChange={(e) => setNewInlineActions(e.target.value)}
    placeholder="Action (e.g. ec2:TerminateInstances)"
    className="px-2.5 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-white font-mono"
  />
                  </div>
                  <button
    type="button"
    onClick={() => handleAddRoleInlinePolicy(selectedRoleToManage)}
    className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded text-xs cursor-pointer"
  >
                    + Add Inline Policy to Role
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
    onClick={() => setShowManageRoleModal(false)}
    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-indigo-500 text-white hover:bg-indigo-400 cursor-pointer"
  >
                Done
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: VIEW POLICY DOCUMENT JSON */
  }
      {
    /* ============================================================== */
  }
      {showViewPolicyModal && selectedPolicyToView && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl p-6 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  {selectedPolicyToView.name}
                </h3>
                <div className="text-[10px] font-mono text-slate-500 mt-0.5">{selectedPolicyToView.arn}</div>
              </div>
              <button onClick={() => setShowViewPolicyModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 overflow-x-auto">
                <pre className="text-xs font-mono text-cyan-300 whitespace-pre">
                  {JSON.stringify(selectedPolicyToView.document, null, 2)}
                </pre>
              </div>

              <div className="flex items-center justify-between">
                <button
    onClick={() => {
      navigator.clipboard.writeText(JSON.stringify(selectedPolicyToView.document, null, 2));
      setPolicySuccessMessage("Policy JSON copied to clipboard!");
      setTimeout(() => setPolicySuccessMessage(null), 3e3);
    }}
    className="px-3 py-1.5 text-xs rounded bg-slate-800 text-slate-300 hover:text-white border border-slate-700 flex items-center gap-1.5 cursor-pointer"
  >
                  <Copy className="w-3.5 h-3.5" />
                  Copy JSON
                </button>

                <button
    onClick={() => setShowViewPolicyModal(false)}
    className="px-4 py-1.5 text-xs font-semibold rounded bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
  >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: SUCCESS CREDENTIALS */
  }
      {
    /* ============================================================== */
  }
      {showSuccessModal && createdUserResult && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-emerald-400">
                <Check className="w-5 h-5" />
                <h3 className="text-sm font-bold text-white">IAM User Created</h3>
              </div>
              <button onClick={() => setShowSuccessModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div className="p-3 bg-emerald-950/20 border border-emerald-800/40 rounded-xl text-xs text-emerald-300">
                Identity stored in SQLite table <code className="text-white">iam_users</code>. Save these credentials now.
              </div>

              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                  <span className="text-slate-400">User Name:</span>
                  <span className="font-bold text-white font-mono">{createdUserResult.user.username}</span>
                </div>

                {createdUserResult.password && <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                    <span className="text-slate-400">Console Password:</span>
                    <span className="font-bold text-cyan-300 font-mono">{createdUserResult.password}</span>
                  </div>}

                {createdUserResult.user.accessKeyId && <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                    <span className="text-slate-400">Access Key ID:</span>
                    <span className="font-mono text-indigo-300">{createdUserResult.user.accessKeyId}</span>
                  </div>}

                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-400">ARN:</span>
                  <span className="font-mono text-[10px] text-slate-300 truncate max-w-xs">{createdUserResult.user.arn}</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
    type="button"
    onClick={() => {
      const text = `User: ${createdUserResult.user.username}
Password: ${createdUserResult.password}
AccessKeyId: ${createdUserResult.user.accessKeyId}
ARN: ${createdUserResult.user.arn}`;
      navigator.clipboard.writeText(text);
      setPolicySuccessMessage("Credentials copied to clipboard!");
      setTimeout(() => setPolicySuccessMessage(null), 3e3);
    }}
    className="px-3 py-2 text-xs rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 cursor-pointer"
  >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>

                <div className="flex items-center gap-2">
                  {onLoginAsIamUser && <button
    type="button"
    onClick={() => {
      onLoginAsIamUser(createdUserResult.user);
      setShowSuccessModal(false);
    }}
    className="px-3.5 py-2 text-xs font-bold rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white flex items-center gap-1.5 cursor-pointer shadow-sm"
  >
                      <LogIn className="w-3.5 h-3.5" />
                      Sign In Now
                    </button>}
                  <button
    type="button"
    onClick={() => setShowSuccessModal(false)}
    className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 cursor-pointer"
  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>}
      {
    /* ============================================================== */
  }
      {
    /* MODAL: QUICK DETACH POLICY CONFIRMATION */
  }
      {
    /* ============================================================== */
  }
      {quickDetachUser && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <MinusCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Detach Policy from User</h3>
                <p className="text-xs text-slate-400">Revoke policy permissions from {quickDetachUser.user.username}</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-3">
              {quickDetachUser.user.attachedPolicies && quickDetachUser.user.attachedPolicies.length > 1 ? <div>
                  <label className="block text-slate-400 font-semibold mb-1.5">
                    Select Policy to Detach:
                  </label>
                  <select
    value={selectedDetachPolicy || quickDetachUser.policyName || quickDetachUser.user.attachedPolicies[0]}
    onChange={(e) => setSelectedDetachPolicy(e.target.value)}
    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs font-mono text-cyan-300 focus:outline-none focus:border-rose-500 cursor-pointer"
  >
                    {quickDetachUser.user.attachedPolicies.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div> : <p>
                  Are you sure you want to detach policy{" "}
                  <strong className="text-rose-300 font-mono">
                    {quickDetachUser.policyName || quickDetachUser.user.attachedPolicies && quickDetachUser.user.attachedPolicies[0]}
                  </strong>{" "}
                  from user <strong className="text-cyan-300 font-mono">{quickDetachUser.user.username}</strong>?
                </p>}

              <p className="text-[11px] text-slate-400 border-t border-slate-900 pt-2">
                The user will immediately lose all direct access permissions granted by this policy. Inherited group policies remain intact.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
    type="button"
    onClick={() => {
      setQuickDetachUser(null);
      setSelectedDetachPolicy("");
    }}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                Cancel
              </button>
              <button
    type="button"
    disabled={isQuickDetaching}
    onClick={handleConfirmQuickDetach}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
  >
                {isQuickDetaching ? <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Detaching...</span>
                  </> : <span>Detach Policy</span>}
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: QUICK ATTACH POLICIES TO USER */
  }
      {
    /* ============================================================== */
  }
      {quickAttachUser && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl p-6 flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Attach Policies to <span className="text-cyan-300 font-mono">{quickAttachUser.username}</span>
                  </h3>
                  <p className="text-xs text-slate-400">Select AWS managed or customer policies to grant access</p>
                </div>
              </div>
              <button onClick={() => setQuickAttachUser(null)} className="text-slate-400 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 overflow-y-auto pr-1 flex-1">
              {
    /* Search Bar */
  }
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
    type="text"
    placeholder="Search policies by name or keyword..."
    value={quickAttachSearch}
    onChange={(e) => setQuickAttachSearch(e.target.value)}
    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
  />
              </div>

              {
    /* Selection summary */
  }
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  {quickSelectedPolicies.length} policy{quickSelectedPolicies.length !== 1 ? "ies" : ""} selected to attach
                </span>
                {quickSelectedPolicies.length > 0 && <button
    type="button"
    onClick={() => setQuickSelectedPolicies([])}
    className="text-cyan-400 hover:underline text-[11px] cursor-pointer"
  >
                    Clear selection
                  </button>}
              </div>

              {
    /* Policies List */
  }
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {policies.filter((p) => !quickAttachSearch || p.name.toLowerCase().includes(quickAttachSearch.toLowerCase()) || p.description?.toLowerCase().includes(quickAttachSearch.toLowerCase())).map((pol) => {
    const alreadyAttached = (quickAttachUser.attachedPolicies || []).includes(pol.name);
    const isChecked = quickSelectedPolicies.includes(pol.name);
    const isManaged = pol.policyType === "MANAGED" || pol.name.startsWith("AWS") || pol.name.startsWith("Amazon") || pol.name === "AdministratorAccess" || pol.name === "ReadOnlyAccess";
    return <div
      key={pol.id}
      onClick={() => {
        if (alreadyAttached) return;
        if (isChecked) {
          setQuickSelectedPolicies(quickSelectedPolicies.filter((x) => x !== pol.name));
        } else {
          setQuickSelectedPolicies([...quickSelectedPolicies, pol.name]);
        }
      }}
      className={`p-2.5 rounded-xl border text-xs flex items-center justify-between transition-colors ${alreadyAttached ? "bg-slate-950/40 border-slate-800/40 text-slate-500 cursor-not-allowed opacity-60" : isChecked ? "bg-indigo-950/50 border-indigo-700/70 text-indigo-200 cursor-pointer shadow-sm" : "bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800/50 hover:text-white cursor-pointer"}`}
    >
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <input
      type="checkbox"
      checked={isChecked || alreadyAttached}
      disabled={alreadyAttached}
      onChange={() => {
      }}
      className="rounded border-slate-700 text-cyan-500 focus:ring-0 shrink-0 cursor-pointer"
    />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold font-mono text-white truncate">{pol.name}</span>
                              <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${isManaged ? "bg-cyan-950 text-cyan-300 border border-cyan-800/40" : "bg-purple-950 text-purple-300 border border-purple-800/40"}`}>
                                {isManaged ? "AWS managed" : "Customer managed"}
                              </span>
                              {alreadyAttached && <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                                  Already attached
                                </span>}
                            </div>
                            {pol.description && <p className="text-[10px] text-slate-400 mt-0.5 truncate">{pol.description}</p>}
                          </div>
                        </div>

                        <div className="shrink-0">
                          {alreadyAttached ? <Check className="w-4 h-4 text-slate-500" /> : isChecked ? <Check className="w-4 h-4 text-cyan-400" /> : <Plus className="w-4 h-4 text-slate-500" />}
                        </div>
                      </div>;
  })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800 mt-3">
              <span className="text-[11px] text-slate-400">
                Will be attached to <strong className="text-white font-mono">{quickAttachUser.username}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
    type="button"
    onClick={() => setQuickAttachUser(null)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                  Cancel
                </button>
                <button
    type="button"
    disabled={isQuickAttaching || quickSelectedPolicies.length === 0}
    onClick={handleConfirmQuickAttach}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
  >
                  {isQuickAttaching ? <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Attaching...</span>
                    </> : <span>Attach {quickSelectedPolicies.length > 0 ? `(${quickSelectedPolicies.length})` : ""}</span>}
                </button>
              </div>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: CONFIRM DELETE USER */
  }
      {
    /* ============================================================== */
  }
      {userToDelete && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Delete IAM User</h3>
                <p className="text-xs text-slate-400">Permanent identity removal</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
              <p>
                Are you sure you want to permanently delete IAM user <strong className="text-cyan-300 font-mono">{userToDelete.username}</strong>?
              </p>
              <p className="text-[11px] text-rose-300">
                This user will be permanently removed from PostgreSQL database <code className="text-white">iam_users</code>. All associated credentials, console logins, and access keys will be deleted.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
    type="button"
    onClick={() => setUserToDelete(null)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                Cancel
              </button>
              <button
    type="button"
    disabled={isDeletingUser}
    onClick={handleConfirmDeleteUser}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
  >
                {isDeletingUser ? <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </> : <span>Delete User</span>}
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: CONFIRM DELETE INLINE POLICY */
  }
      {
    /* ============================================================== */
  }
      {inlinePolicyToDelete && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Delete Inline Policy</h3>
                <p className="text-xs text-slate-400">Remove embedded inline permissions</p>
              </div>
            </div>

            <p className="text-xs text-slate-300">
              Are you sure you want to delete embedded inline policy <strong className="text-amber-300 font-mono">{inlinePolicyToDelete.policyName}</strong> from user <strong className="text-cyan-300 font-mono">{inlinePolicyToDelete.user.username}</strong>?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
    type="button"
    onClick={() => setInlinePolicyToDelete(null)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                Cancel
              </button>
              <button
    type="button"
    disabled={isDeletingInline}
    onClick={handleConfirmDeleteInlinePolicy}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
  >
                {isDeletingInline ? <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </> : <span>Delete Inline Policy</span>}
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: CONFIRM DELETE CUSTOM POLICY FROM CATALOG */
  }
      {
    /* ============================================================== */
  }
      {policyToDelete && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Delete Customer Policy</h3>
                <p className="text-xs text-slate-400">Remove custom policy from catalog</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
              <p>
                Are you sure you want to permanently delete custom policy <strong className="text-rose-300 font-mono">{policyToDelete.name}</strong>?
              </p>
              <p className="text-[11px] text-slate-400">
                This policy will be removed from the account catalog and detached from all users and roles.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
    type="button"
    onClick={() => setPolicyToDelete(null)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                Cancel
              </button>
              <button
    type="button"
    disabled={isDeletingPolicy}
    onClick={handleConfirmDeletePolicy}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
  >
                {isDeletingPolicy ? <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </> : <span>Delete Policy</span>}
              </button>
            </div>
          </div>
        </div>}

      {
    /* ============================================================== */
  }
      {
    /* MODAL: CONFIRM DELETE IAM ROLE */
  }
      {
    /* ============================================================== */
  }
      {roleToDelete && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Delete IAM Role</h3>
                <p className="text-xs text-slate-400">Remove role definition</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
              <p>
                Are you sure you want to delete IAM role <strong className="text-indigo-300 font-mono">{roleToDelete.roleName}</strong>?
              </p>
              <p className="text-[11px] text-slate-400">
                Any users or services currently assuming or assigned this role will no longer have access.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
    type="button"
    onClick={() => setRoleToDelete(null)}
    className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
  >
                Cancel
              </button>
              <button
    type="button"
    disabled={isDeletingRole}
    onClick={handleConfirmDeleteRole}
    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
  >
                {isDeletingRole ? <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </> : <span>Delete Role</span>}
              </button>
            </div>
          </div>
        </div>}
      {iamToast && <Toast tone={iamToast.tone} message={iamToast.msg} onClose={() => setIamToast(null)} />}
    </div>;
};
export {
  COMMON_DENY_ACTIONS,
  DEFAULT_SERVICE_ACTIONS,
  IdentityView,
  SERVICE_POLICY_ACTIONS
};
