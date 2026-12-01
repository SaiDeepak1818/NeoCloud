import { useState, useMemo } from "react";
import { api } from "../services/api.js";
import { malpracticeDetector } from "../utils/malpracticeDetector.js";
import {
  PageHeader,
  StatRow,
  StatCard,
  Card,
  Button,
  XsButton,
  RowActions,
  ActionMenu,
  StatusBadge,
  Badge,
  Empty,
  Modal,
  Field,
  FieldGrid,
  Input,
  Select,
  Note,
  Toast,
  Icon,
  Cell
} from "../design-system/index.jsx";

const ComputeView = ({
  provider,
  region = "us-east-1",
  sandboxId,
  instances,
  vpcs,
  onRefresh,
  onOpenTerminalWithCommand
}) => {
  const [showLaunchModal, setShowLaunchModal] = useState(false);
  const [selectedInstance, setSelectedInstance] = useState(null);
  const [terminateTarget, setTerminateTarget] = useState(null);
  const [loadingAction, setLoadingAction] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState(null);

  const [name, setName] = useState("");
  const [instanceType, setInstanceType] = useState(
    provider === "aws"
      ? "t3.micro"
      : provider === "azure"
        ? "Standard_B1s"
        : provider === "gcp"
          ? "e2-micro"
          : "VM.Standard.E4.Flex"
  );
  const [selectedVpcId, setSelectedVpcId] = useState(vpcs[0]?.id || "");
  const [selectedSubnetId, setSelectedSubnetId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showToast = (message, tone = "ok") => {
    setToast({ message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const providerLabels = {
    aws: {
      service: "Amazon EC2",
      unit: "Instance",
      types: ["t3.nano", "t3.micro", "t3.small", "m5.large", "c5.large"]
    },
    azure: {
      service: "Azure Virtual Machines",
      unit: "VM",
      types: ["Standard_B1s", "Standard_B2s", "Standard_D2s_v3", "Standard_F2s_v2"]
    },
    gcp: {
      service: "Google Compute Engine",
      unit: "Instance",
      types: ["e2-micro", "e2-small", "e2-medium", "n2-standard-2"]
    },
    oci: {
      service: "OCI Compute Instances",
      unit: "Instance",
      types: ["VM.Standard.E4.Flex", "VM.Standard.A1.Flex", "VM.Standard3.Flex"]
    }
  };

  const meta = providerLabels[provider] || providerLabels.aws;

  const runningCount = instances.filter((i) => i.status === "running").length;
  const stoppedCount = instances.filter((i) => i.status === "stopped").length;
  const terminatedCount = instances.filter((i) => i.status === "terminated").length;

  const filteredInstances = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return instances;
    return instances.filter(
      (i) =>
        (i.name || "").toLowerCase().includes(q) ||
        (i.id || "").toLowerCase().includes(q) ||
        (i.instanceType || "").toLowerCase().includes(q) ||
        (i.privateIp || "").toLowerCase().includes(q) ||
        (i.vpcId || "").toLowerCase().includes(q)
    );
  }, [instances, searchQuery]);

  const handleLaunch = async (e) => {
    if (!malpracticeDetector.verifyHumanInteraction("Launch Compute Instance", e)) return;
    if (!name.trim()) {
      showToast("Enter an instance name before launching.", "danger");
      return;
    }
    setIsSubmitting(true);
    try {
      await api.createInstance(provider, {
        sandboxId,
        name: name.trim(),
        instanceType,
        vpcId: selectedVpcId || vpcs[0]?.id || "",
        subnetId: selectedSubnetId
      });
      setShowLaunchModal(false);
      setName("");
      showToast(`Provisioned ${meta.unit.toLowerCase()} "${name.trim()}".`);
      onRefresh();
    } catch (err) {
      showToast(`Launch error: ${err.message}`, "danger");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStart = async (instanceId) => {
    if (!malpracticeDetector.verifyHumanInteraction(`Start Instance ${instanceId}`)) return;
    setLoadingAction(instanceId);
    try {
      await api.startInstance(provider, instanceId, sandboxId);
      showToast(`Started ${instanceId}.`);
      onRefresh();
    } catch (err) {
      showToast(`Start failed: ${err.message}`, "danger");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleStop = async (instanceId) => {
    if (!malpracticeDetector.verifyHumanInteraction(`Stop Instance ${instanceId}`)) return;
    setLoadingAction(instanceId);
    try {
      await api.stopInstance(provider, instanceId, sandboxId);
      showToast(`Stopped ${instanceId}.`);
      onRefresh();
    } catch (err) {
      showToast(`Stop failed: ${err.message}`, "danger");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleConfirmTerminate = async (e) => {
    if (!terminateTarget) return;
    if (!malpracticeDetector.verifyHumanInteraction(`Terminate Instance ${terminateTarget.id}`, e)) return;
    setLoadingAction(terminateTarget.id);
    try {
      await api.terminateInstance(provider, terminateTarget.id, sandboxId);
      showToast(`Terminated ${terminateTarget.name || terminateTarget.id}.`);
      setTerminateTarget(null);
      onRefresh();
    } catch (err) {
      showToast(`Terminate failed: ${err.message}`, "danger");
    } finally {
      setLoadingAction(null);
    }
  };

  const vpcOptions = vpcs.map((v) => ({
    value: v.id,
    label: `${v.name} (${v.cidrBlock})`
  }));

  return (
    <>
      <PageHeader
        title={meta.service}
        sub={`${instances.length} provisioned · ${runningCount} running · ${region}`}
        why="Virtual compute instances execute inside your isolated Floci sandbox with real lifecycle state transitions and VPC attachment."
      >
        <Button variant="ghost" size="sm" icon="sync" onClick={onRefresh}>
          Refresh
        </Button>
        <Button
          size="sm"
          icon="plus"
          onClick={() => {
            if (!selectedVpcId && vpcs[0]?.id) setSelectedVpcId(vpcs[0].id);
            setShowLaunchModal(true);
          }}
        >
          Launch {meta.unit}
        </Button>
      </PageHeader>

      <StatRow n={4}>
        <StatCard
          label="Total instances"
          icon="server"
          value={instances.length}
          sub={`${provider.toUpperCase()} sandbox`}
        />
        <StatCard
          label="Running"
          icon="play"
          value={runningCount}
          tone={runningCount > 0 ? "ac" : undefined}
          sub={runningCount > 0 ? "Active workloads" : "None active"}
        />
        <StatCard
          label="Stopped"
          icon="pause"
          value={stoppedCount}
          tone={stoppedCount > 0 ? "warn" : undefined}
          sub={terminatedCount > 0 ? `${terminatedCount} terminated` : "Halted instances"}
        />
        <StatCard
          label="Attached VPCs"
          icon="network"
          value={vpcs.length}
          sub={`Region ${region}`}
        />
      </StatRow>

      <Card
        title={`${meta.unit} Inventory`}
        sub="Use Actions for lifecycle and inspection; Delete removes the instance once"
        aside={
          <div className="n-search" style={{ minWidth: 220 }}>
            <Icon name="search" size={14} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter instances, IDs, IPs..."
            />
          </div>
        }
      >
        {instances.length === 0 ? (
          <Empty
            icon="server"
            title="No compute instances provisioned"
            hint="Launch an instance here or run provisioning commands in the integrated Cloud Shell."
            action={
              <Button size="sm" icon="plus" onClick={() => setShowLaunchModal(true)}>
                Launch first {meta.unit}
              </Button>
            }
          />
        ) : filteredInstances.length === 0 ? (
          <Empty
            icon="search"
            title="No matching instances"
            hint={`No instances match "${searchQuery}".`}
          />
        ) : (
          <div className="n-tw">
            <table className="n-tbl">
              <thead>
                <tr>
                  <th>Name / ID</th>
                  <th>Status</th>
                  <th>Type / Shape</th>
                  <th>Private IP</th>
                  <th>Public IP</th>
                  <th>VPC Network</th>
                  <th className="n-ta-r">Controls</th>
                </tr>
              </thead>
              <tbody>
                {filteredInstances.map((inst) => {
                  const isBusy = loadingAction === inst.id;
                  const menuItems = [
                    inst.status === "stopped" && {
                      label: "Start instance",
                      hint: "Boot virtual machine into running state",
                      icon: "play",
                      tone: "go",
                      disabled: isBusy,
                      onRun: () => handleStart(inst.id)
                    },
                    inst.status === "running" && {
                      label: "Stop instance",
                      hint: "Gracefully halt running workload",
                      icon: "stop",
                      tone: "hold",
                      disabled: isBusy,
                      onRun: () => handleStop(inst.id)
                    },
                    {
                      label: "Inspect specification",
                      hint: "View raw JSON instance metadata",
                      icon: "code",
                      onRun: () => setSelectedInstance(inst)
                    },
                    onOpenTerminalWithCommand && {
                      label: "Connect via Cloud Shell",
                      hint: "Open integrated CLI terminal",
                      icon: "terminal",
                      onRun: () => onOpenTerminalWithCommand(`ssh ec2-user@${inst.privateIp}`)
                    }
                  ].filter(Boolean);

                  return (
                    <tr key={inst.id}>
                      <td>
                        <Cell main={inst.name} sub={inst.id} />
                      </td>
                      <td>
                        <StatusBadge
                          status={
                            inst.status === "running"
                              ? "Running"
                              : inst.status === "stopped"
                                ? "Stopped"
                                : "Terminated"
                          }
                        />
                      </td>
                      <td>
                        <Badge tone="b-m">{inst.instanceType}</Badge>
                      </td>
                      <td className="mono">{inst.privateIp || "—"}</td>
                      <td className="mono" style={{ color: "var(--tx2)" }}>
                        {inst.publicIp || "—"}
                      </td>
                      <td className="mono" style={{ color: "var(--tx2)" }}>
                        {inst.vpcId || "—"}
                      </td>
                      <td className="n-ta-r">
                        <RowActions>
                          <ActionMenu label="Actions" items={menuItems} />
                          {inst.status !== "terminated" && (
                            <XsButton
                              tone="danger"
                              icon="trash"
                              label="Delete instance"
                              disabled={isBusy}
                              onClick={() => setTerminateTarget(inst)}
                            >
                              Delete
                            </XsButton>
                          )}
                        </RowActions>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {showLaunchModal && (
        <Modal
          eyebrow={`${provider.toUpperCase()} Compute`}
          title={`Launch new ${meta.unit.toLowerCase()}`}
          sub="Provision a virtual compute instance inside your isolated Floci sandbox."
          size="md"
          saving={isSubmitting}
          confirmLabel={`Launch ${meta.unit}`}
          onClose={() => setShowLaunchModal(false)}
          onConfirm={handleLaunch}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <FieldGrid cols={2}>
              <Field label="Instance name" span="all">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="web-server-production"
                  autoFocus
                />
              </Field>
              <Field label="Instance type / shape">
                <Select
                  value={instanceType}
                  onChange={setInstanceType}
                  options={meta.types}
                  searchable={false}
                />
              </Field>
              <Field label="VPC / Virtual network">
                <Select
                  value={selectedVpcId || vpcs[0]?.id || ""}
                  onChange={(val) => {
                    setSelectedVpcId(val);
                    const v = vpcs.find((x) => x.id === val);
                    setSelectedSubnetId(v?.subnets?.[0]?.id || "");
                  }}
                  options={vpcOptions}
                  placeholder="Select VPC..."
                  searchable={false}
                />
              </Field>
            </FieldGrid>

            <Note>
              <b>Floci emulator isolation:</b> Memory, private IP allocation, and security group boundaries remain strictly scoped to sandbox{" "}
              <code className="mono">{sandboxId.slice(0, 12)}</code>.
            </Note>
          </div>
        </Modal>
      )}

      {selectedInstance && (
        <Modal
          eyebrow="Resource specification"
          title={selectedInstance.name || selectedInstance.id}
          sub={selectedInstance.id}
          size="lg"
          cancelLabel="Close"
          onClose={() => setSelectedInstance(null)}
        >
          <pre
            className="mono"
            style={{
              background: "var(--bg3)",
              border: "1px solid var(--brd)",
              borderRadius: "var(--r-nav)",
              padding: 16,
              fontSize: 12,
              color: "var(--ac)",
              overflowX: "auto",
              maxHeight: 380,
              margin: 0
            }}
          >
            {JSON.stringify(selectedInstance, null, 2)}
          </pre>
        </Modal>
      )}

      {terminateTarget && (
        <Modal
          eyebrow="Destructive action"
          title={`Delete ${terminateTarget.name || terminateTarget.id}?`}
          sub="This instance will be terminated and its ephemeral IP address released."
          size="sm"
          danger
          saving={loadingAction === terminateTarget.id}
          confirmLabel="Delete instance"
          onClose={() => setTerminateTarget(null)}
          onConfirm={handleConfirmTerminate}
        />
      )}

      {toast && (
        <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />
      )}
    </>
  );
};

export { ComputeView };
