import { useState, useMemo } from "react";
import { Search, Plus, X, ChevronDown, SlidersHorizontal } from "lucide-react";
const AWS_ACTION_CATALOG = [
  // Wildcards & Admin
  { action: "*", label: "Administrator Full Access", desc: "Grants unrestricted administrative access to all cloud services", service: "iam", category: "Wildcards & Admin", dangerous: true },
  { action: "ec2:*", label: "All EC2 Actions", desc: "Wildcard access to all Amazon EC2 compute operations", service: "ec2", category: "Wildcards & Admin" },
  { action: "s3:*", label: "All S3 Actions", desc: "Wildcard access to all Amazon S3 storage operations", service: "s3", category: "Wildcards & Admin" },
  { action: "vpc:*", label: "All VPC Actions", desc: "Wildcard access to all Amazon VPC networking operations", service: "vpc", category: "Wildcards & Admin" },
  { action: "iam:*", label: "All IAM Actions", desc: "Wildcard access to all AWS IAM identity operations", service: "iam", category: "Wildcards & Admin", dangerous: true },
  // EC2
  { action: "ec2:DescribeInstances", label: "Describe Instances", desc: "Query VM instances and execution states", service: "ec2", category: "Read & Discovery" },
  { action: "ec2:DescribeImages", label: "Describe AMI Images", desc: "List OS images and machine templates", service: "ec2", category: "Read & Discovery" },
  { action: "ec2:DescribeSecurityGroups", label: "Describe Security Groups", desc: "Inspect firewall port rules and groups", service: "ec2", category: "Read & Discovery" },
  { action: "ec2:DescribeKeyPairs", label: "Describe Key Pairs", desc: "List SSH key authentication credentials", service: "ec2", category: "Read & Discovery" },
  { action: "ec2:DescribeVpcs", label: "Describe VPCs", desc: "View Virtual Private Cloud network scopes", service: "ec2", category: "Read & Discovery" },
  { action: "ec2:DescribeSubnets", label: "Describe Subnets", desc: "List VPC subnets and availability zones", service: "ec2", category: "Read & Discovery" },
  { action: "ec2:RunInstances", label: "Run Instances", desc: "Launch and provision new virtual machines", service: "ec2", category: "Compute Lifecycle" },
  { action: "ec2:StartInstances", label: "Start Instances", desc: "Power on stopped virtual machine instances", service: "ec2", category: "Compute Lifecycle" },
  { action: "ec2:StopInstances", label: "Stop Instances", desc: "Gracefully power down running instances", service: "ec2", category: "Compute Lifecycle" },
  { action: "ec2:RebootInstances", label: "Reboot Instances", desc: "Warm reboot running virtual machine instances", service: "ec2", category: "Compute Lifecycle" },
  { action: "ec2:TerminateInstances", label: "Terminate Instances", desc: "Permanently destroy VM instances and storage", service: "ec2", category: "Destructive Actions", dangerous: true },
  { action: "ec2:DeleteSecurityGroup", label: "Delete Security Group", desc: "Permanently remove firewall rule group", service: "ec2", category: "Destructive Actions", dangerous: true },
  // S3
  { action: "s3:GetObject", label: "Get Object", desc: "Download and read stored files and objects", service: "s3", category: "Read & Discovery" },
  { action: "s3:ListBucket", label: "List Bucket", desc: "Enumerate objects within a storage bucket", service: "s3", category: "Read & Discovery" },
  { action: "s3:ListAllMyBuckets", label: "List All My Buckets", desc: "Discover all buckets in the AWS account", service: "s3", category: "Read & Discovery" },
  { action: "s3:GetBucketLocation", label: "Get Bucket Location", desc: "Query geographical cloud region of bucket", service: "s3", category: "Read & Discovery" },
  { action: "s3:GetBucketPolicy", label: "Get Bucket Policy", desc: "Inspect resource-based access policy document", service: "s3", category: "Read & Discovery" },
  { action: "s3:PutObject", label: "Put Object", desc: "Upload, write, and replace stored objects", service: "s3", category: "Storage Management" },
  { action: "s3:CreateBucket", label: "Create Bucket", desc: "Provision a new globally unique storage bucket", service: "s3", category: "Storage Management" },
  { action: "s3:DeleteObject", label: "Delete Object", desc: "Permanently delete individual stored objects", service: "s3", category: "Destructive Actions", dangerous: true },
  { action: "s3:DeleteBucket", label: "Delete Bucket", desc: "Permanently destroy an entire storage bucket", service: "s3", category: "Destructive Actions", dangerous: true },
  // VPC
  { action: "vpc:DescribeVpcs", label: "Describe VPCs", desc: "List and inspect Virtual Private Clouds", service: "vpc", category: "Read & Discovery" },
  { action: "vpc:DescribeSubnets", label: "Describe Subnets", desc: "List network IP subnets and route tables", service: "vpc", category: "Read & Discovery" },
  { action: "vpc:DescribeSecurityGroups", label: "Describe Security Groups", desc: "View security group firewall definitions", service: "vpc", category: "Read & Discovery" },
  { action: "vpc:CreateVpc", label: "Create VPC", desc: "Provision an isolated private cloud network", service: "vpc", category: "Network Management" },
  { action: "vpc:CreateSubnet", label: "Create Subnet", desc: "Allocate a new CIDR block subnet in VPC", service: "vpc", category: "Network Management" },
  { action: "vpc:AuthorizeSecurityGroupIngress", label: "Authorize Ingress", desc: "Open incoming ports in firewall group", service: "vpc", category: "Network Management" },
  { action: "vpc:DeleteVpc", label: "Delete VPC", desc: "Destroy an isolated private cloud network", service: "vpc", category: "Destructive Actions", dangerous: true },
  { action: "vpc:DeleteSubnet", label: "Delete Subnet", desc: "Delete an allocated IP network subnet", service: "vpc", category: "Destructive Actions", dangerous: true },
  // IAM
  { action: "iam:ListUsers", label: "List Users", desc: "Discover all IAM user identity accounts", service: "iam", category: "Read & Discovery" },
  { action: "iam:GetUser", label: "Get User", desc: "Inspect IAM user profile and attached policies", service: "iam", category: "Read & Discovery" },
  { action: "iam:ListRoles", label: "List Roles", desc: "View all IAM roles and trust relationships", service: "iam", category: "Read & Discovery" },
  { action: "iam:GetRole", label: "Get Role", desc: "Inspect role permissions and trust documents", service: "iam", category: "Read & Discovery" },
  { action: "iam:ListPolicies", label: "List Policies", desc: "Discover managed and custom IAM policies", service: "iam", category: "Read & Discovery" },
  { action: "iam:CreateUser", label: "Create User", desc: "Provision a new IAM identity user account", service: "iam", category: "Identity Management" },
  { action: "iam:CreateRole", label: "Create Role", desc: "Define a new IAM role with trust policy", service: "iam", category: "Identity Management" },
  { action: "iam:AttachUserPolicy", label: "Attach Policy to User", desc: "Bind a permissions policy to an IAM user", service: "iam", category: "Identity Management" },
  { action: "iam:PutUserPolicy", label: "Put Inline Policy", desc: "Attach an embedded JSON inline policy to user", service: "iam", category: "Identity Management" },
  { action: "iam:DeleteUser", label: "Delete User", desc: "Permanently remove an IAM user identity", service: "iam", category: "Destructive Actions", dangerous: true },
  { action: "iam:DeleteRole", label: "Delete Role", desc: "Permanently remove an IAM role identity", service: "iam", category: "Destructive Actions", dangerous: true }
];
const AwsActionMultiSelect = ({
  selectedActions,
  onChange,
  effect = "Allow",
  label = "Select AWS Resource Actions",
  placeholder = "Search actions (e.g. DescribeInstances, s3:GetObject)..."
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [customActionInput, setCustomActionInput] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(true);
  const filteredCatalog = useMemo(() => {
    return AWS_ACTION_CATALOG.filter((item) => {
      const matchesService = serviceFilter === "all" || item.service === serviceFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch = !q || item.action.toLowerCase().includes(q) || item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q);
      return matchesService && matchesSearch;
    });
  }, [searchTerm, serviceFilter]);
  const groupedActions = useMemo(() => {
    const groups = {};
    for (const item of filteredCatalog) {
      const groupKey = serviceFilter === "all" ? item.service.toUpperCase() + " Service" : item.category;
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(item);
    }
    return groups;
  }, [filteredCatalog, serviceFilter]);
  const toggleAction = (actionStr) => {
    if (selectedActions.includes(actionStr)) {
      onChange(selectedActions.filter((a) => a !== actionStr));
    } else {
      onChange([...selectedActions, actionStr]);
    }
  };
  const removeAction = (actionStr, e) => {
    e.stopPropagation();
    onChange(selectedActions.filter((a) => a !== actionStr));
  };
  const handleSelectAllVisible = () => {
    const visibleActions = filteredCatalog.map((a) => a.action);
    const merged = Array.from(/* @__PURE__ */ new Set([...selectedActions, ...visibleActions]));
    onChange(merged);
  };
  const handleDeselectAllVisible = () => {
    const visibleActions = new Set(filteredCatalog.map((a) => a.action));
    onChange(selectedActions.filter((a) => !visibleActions.has(a)));
  };
  const handleSelectReadOnly = () => {
    const readOnlyActions = filteredCatalog.filter((a) => a.category.includes("Read")).map((a) => a.action);
    const merged = Array.from(/* @__PURE__ */ new Set([...selectedActions, ...readOnlyActions]));
    onChange(merged);
  };
  const handleAddCustomAction = () => {
    const trimmed = customActionInput.trim();
    if (!trimmed) return;
    if (!selectedActions.includes(trimmed)) {
      onChange([...selectedActions, trimmed]);
    }
    setCustomActionInput("");
  };
  const isAllow = effect === "Allow";
  return <div className="space-y-3">
      {
    /* Label and selected count header */
  }
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
          <SlidersHorizontal className={`w-3.5 h-3.5 ${isAllow ? "text-emerald-400" : "text-rose-400"}`} />
          <span>{label}</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${isAllow ? "bg-emerald-950 text-emerald-300 border border-emerald-800" : "bg-rose-950 text-rose-300 border border-rose-800"}`}>
            {selectedActions.length} selected
          </span>
        </label>

        <button
    type="button"
    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
    className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
  >
          <span>{isDropdownOpen ? "Collapse Selector" : "Expand Selector"}</span>
          <ChevronDown className={`w-3 h-3 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} />
        </button>
      </div>

      {
    /* Selected Action Chips Box */
  }
      {selectedActions.length > 0 ? <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
          {selectedActions.map((act) => <span
    key={act}
    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border transition-all ${isAllow ? "bg-emerald-950/50 text-emerald-300 border-emerald-800/70 hover:border-emerald-600" : "bg-rose-950/50 text-rose-300 border-rose-800/70 hover:border-rose-600"}`}
  >
              <span>{act}</span>
              <button
    type="button"
    onClick={(e) => removeAction(act, e)}
    className="text-slate-400 hover:text-white p-0.5 rounded hover:bg-black/40 cursor-pointer"
    title={`Remove ${act}`}
  >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>)}
        </div> : <div className="p-2.5 bg-slate-950/60 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
          No actions selected yet. Choose from the action catalog below or add a custom action.
        </div>}

      {
    /* Interactive Multi-Select Dropdown Container */
  }
      {isDropdownOpen && <div className="bg-slate-950 rounded-xl border border-slate-800 p-3 space-y-3 shadow-inner">
          {
    /* Service Filters and Search Bar */
  }
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1">
              {["all", "ec2", "s3", "vpc", "iam"].map((srv) => <button
    key={srv}
    type="button"
    onClick={() => setServiceFilter(srv)}
    className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${serviceFilter === srv ? "bg-slate-800 text-cyan-300 border-cyan-800 shadow-sm" : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"}`}
  >
                  {srv === "all" ? "All Services" : srv.toUpperCase()}
                </button>)}

              <div className="ml-auto flex items-center gap-1">
                <button
    type="button"
    onClick={handleSelectAllVisible}
    className="px-2 py-0.5 text-[10px] font-medium rounded bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 cursor-pointer"
  >
                  Select Visible
                </button>
                <button
    type="button"
    onClick={handleSelectReadOnly}
    className="px-2 py-0.5 text-[10px] font-medium rounded bg-slate-900 hover:bg-slate-800 text-cyan-300 hover:text-cyan-200 border border-slate-800 cursor-pointer"
  >
                  Read-Only
                </button>
                <button
    type="button"
    onClick={handleDeselectAllVisible}
    className="px-2 py-0.5 text-[10px] font-medium rounded bg-slate-900 hover:bg-slate-800 text-rose-300 hover:text-rose-200 border border-slate-800 cursor-pointer"
  >
                  Deselect Visible
                </button>
                <button
    type="button"
    onClick={() => onChange([])}
    className="px-2 py-0.5 text-[10px] font-medium rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
  >
                  Clear All
                </button>
              </div>
            </div>

            {
    /* Quick Action Selector Dropdown & Search Input */
  }
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
    type="text"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    placeholder={placeholder}
    className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
  />
              </div>

              <div>
                <select
    defaultValue=""
    onChange={(e) => {
      const val = e.target.value;
      if (val && !selectedActions.includes(val)) {
        onChange([...selectedActions, val]);
      }
      e.target.value = "";
    }}
    className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer font-mono"
  >
                  <option value="" disabled>-- Quick Add Action (Dropdown) --</option>
                  <optgroup label="Wildcard & Admin">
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
                    <option value="iam:AttachUserPolicy">iam:AttachUserPolicy</option>
                    <option value="iam:PutUserPolicy">iam:PutUserPolicy</option>
                  </optgroup>
                </select>
              </div>
            </div>
          </div>

          {
    /* Action List with Checkboxes */
  }
          <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
            {Object.keys(groupedActions).length === 0 ? <div className="p-4 text-center text-xs text-slate-500">
                No standard actions match "{searchTerm}". You can enter a custom action below.
              </div> : Object.entries(groupedActions).map(([groupTitle, items]) => <div key={groupTitle} className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
                    {groupTitle}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                    {items.map((item) => {
    const isSelected = selectedActions.includes(item.action);
    return <div
      key={item.action}
      onClick={() => toggleAction(item.action)}
      className={`p-2 rounded-lg border text-xs cursor-pointer select-none transition-all flex items-start gap-2.5 ${isSelected ? isAllow ? "bg-emerald-950/40 border-emerald-600/70 text-emerald-200" : "bg-rose-950/40 border-rose-600/70 text-rose-200" : "bg-slate-900/60 border-slate-800/80 text-slate-400 hover:border-slate-700 hover:text-slate-300"}`}
    >
                          <input
      type="checkbox"
      checked={isSelected}
      onChange={() => {
      }}
      className={`mt-0.5 rounded cursor-pointer pointer-events-none ${isAllow ? "text-emerald-500" : "text-rose-500"}`}
    />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <code className={`font-mono text-[11px] font-semibold truncate ${isSelected ? isAllow ? "text-emerald-300" : "text-rose-300" : "text-slate-300"}`}>
                                {item.action}
                              </code>
                              {item.dangerous && <span className="text-[9px] px-1 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-800 font-semibold shrink-0">
                                  Destructive
                                </span>}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate mt-0.5">
                              {item.label} — {item.desc}
                            </div>
                          </div>
                        </div>;
  })}
                  </div>
                </div>)}
          </div>

          {
    /* Custom Action Inserter */
  }
          <div className="pt-2 border-t border-slate-800/80 flex items-center gap-2">
            <input
    type="text"
    value={customActionInput}
    onChange={(e) => setCustomActionInput(e.target.value)}
    placeholder="Add custom action (e.g. lambda:InvokeFunction, dynamodb:GetItem)..."
    className="flex-1 px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded text-xs text-white font-mono placeholder-slate-500"
    onKeyDown={(e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleAddCustomAction();
      }
    }}
  />
            <button
    type="button"
    onClick={handleAddCustomAction}
    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded text-xs font-semibold border border-slate-700 cursor-pointer flex items-center gap-1 shrink-0 transition-colors"
  >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom</span>
            </button>
          </div>
        </div>}
    </div>;
};
export {
  AWS_ACTION_CATALOG,
  AwsActionMultiSelect
};
