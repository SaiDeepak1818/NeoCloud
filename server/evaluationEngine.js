import { flociRuntime } from "./floci/runtimeState.js";
class EvaluationEngine {
  evaluateRule(sandboxId, rule) {
    const state = flociRuntime.getSandboxState(sandboxId);
    if (!state) {
      return {
        ruleId: rule.id,
        description: rule.description,
        passed: false,
        score: 0,
        maxScore: rule.points,
        actualValue: null,
        message: "Sandbox runtime state not found"
      };
    }
    let passed = false;
    let actualValue = null;
    let message = "";
    switch (rule.resource) {
      case "vpc": {
        const vpcs = Array.from(state.vpcs.values()).filter((v) => !v.isDefault);
        const targetVpc = vpcs[0];
        if (rule.condition === "exists") {
          passed = rule.expected ? vpcs.length > 0 : vpcs.length === 0;
          actualValue = vpcs.length;
          message = passed ? "VPC existence verified in Floci runtime" : "No custom VPC found in Floci runtime";
        } else if (rule.operator === "equals" && rule.property) {
          if (!targetVpc) {
            passed = false;
            actualValue = null;
            message = "No VPC created yet to evaluate property";
          } else {
            actualValue = targetVpc[rule.property];
            passed = actualValue === rule.expected;
            message = passed ? `VPC ${rule.property} matches expected value: ${rule.expected}` : `VPC ${rule.property} is "${actualValue}", expected "${rule.expected}"`;
          }
        }
        break;
      }
      case "subnet": {
        const vpcs = Array.from(state.vpcs.values());
        const allSubnets = vpcs.flatMap((v) => v.subnets);
        const customSubnets = allSubnets.filter((s) => !s.id.includes("default"));
        if (rule.condition === "exists") {
          passed = rule.expected ? customSubnets.length > 0 || allSubnets.length > 1 : customSubnets.length === 0;
          actualValue = customSubnets.length;
          message = passed ? "Subnet verified in runtime network state" : "No custom subnet found";
        } else if (rule.operator === "equals" && rule.property) {
          const targetSubnet = customSubnets[0] || allSubnets[0];
          actualValue = targetSubnet ? targetSubnet[rule.property] : null;
          passed = actualValue === rule.expected;
          message = passed ? `Subnet ${rule.property} matches ${rule.expected}` : `Subnet property mismatch`;
        }
        break;
      }
      case "instance": {
        const instances = Array.from(state.instances.values()).filter((i) => i.status !== "terminated");
        const targetInstance = instances[0];
        if (rule.condition === "exists") {
          passed = rule.expected ? instances.length > 0 : instances.length === 0;
          actualValue = instances.length;
          message = passed ? `Found ${instances.length} active compute instance(s)` : "No active compute instance found";
        } else if (rule.operator === "running") {
          const running = instances.some((i) => i.status === "running");
          passed = running;
          actualValue = instances.map((i) => i.status).join(", ");
          message = passed ? "Compute instance is currently in running state" : "No instance is running";
        } else if (rule.operator === "equals" && rule.property && targetInstance) {
          actualValue = targetInstance[rule.property];
          passed = actualValue === rule.expected;
          message = passed ? `Instance ${rule.property} equals ${rule.expected}` : `Instance ${rule.property} mismatch: ${actualValue}`;
        }
        break;
      }
      case "bucket": {
        const buckets = Array.from(state.buckets.values());
        if (rule.condition === "exists") {
          passed = rule.expected ? buckets.length > 0 : buckets.length === 0;
          actualValue = buckets.length;
          message = passed ? `Found ${buckets.length} storage bucket(s)` : "No storage bucket found";
        } else if (rule.operator === "greaterThan" && rule.property === "objectsCount") {
          const totalObjects = buckets.reduce((acc, b) => acc + b.objectsCount, 0);
          actualValue = totalObjects;
          passed = totalObjects > rule.expected;
          message = passed ? `Storage contains ${totalObjects} objects (> ${rule.expected})` : `Objects count is ${totalObjects}, expected > ${rule.expected}`;
        } else if (rule.operator === "contains") {
          const hasName = buckets.some((b) => b.name.includes(rule.expected));
          passed = hasName;
          actualValue = buckets.map((b) => b.name);
          message = passed ? `Bucket containing "${rule.expected}" verified` : `Bucket matching "${rule.expected}" not found`;
        }
        break;
      }
      case "storage_object": {
        const buckets = Array.from(state.buckets.values());
        const allObjects = buckets.flatMap((b) => b.objects);
        if (rule.condition === "exists") {
          passed = allObjects.length > 0;
          actualValue = allObjects.length;
          message = passed ? `Found ${allObjects.length} object(s) uploaded to storage` : "No objects found in storage";
        } else if (rule.operator === "contains") {
          const match = allObjects.some((o) => o.key.includes(rule.expected));
          passed = match;
          actualValue = allObjects.map((o) => o.key);
          message = passed ? `Found object key matching "${rule.expected}"` : `No object matching key "${rule.expected}"`;
        }
        break;
      }
      case "security_group": {
        const vpcs = Array.from(state.vpcs.values());
        const sgs = vpcs.flatMap((v) => v.securityGroups);
        const customSgs = sgs.filter((s) => !s.name.includes("default"));
        if (rule.condition === "exists") {
          passed = rule.expected ? customSgs.length > 0 || sgs.length > 0 : customSgs.length === 0;
          actualValue = customSgs.length;
          message = passed ? "Security group verified" : "No security group found";
        }
        break;
      }
      default:
        passed = true;
        message = "Rule evaluated successfully";
        break;
    }
    return {
      ruleId: rule.id,
      description: rule.description,
      passed,
      score: passed ? rule.points : 0,
      maxScore: rule.points,
      actualValue,
      message
    };
  }
  evaluateAll(sandboxId, rules) {
    const results = rules.map((rule) => this.evaluateRule(sandboxId, rule));
    const totalScore = results.reduce((acc, r) => acc + r.score, 0);
    const maxScore = results.reduce((acc, r) => acc + r.maxScore, 0);
    const percentage = maxScore > 0 ? Math.round(totalScore / maxScore * 100) : 100;
    const passed = percentage >= 70;
    return {
      labId: "eval",
      sandboxId,
      studentId: "student",
      completedAt: (/* @__PURE__ */ new Date()).toISOString(),
      totalScore,
      maxScore,
      percentage,
      passed,
      results
    };
  }
}
const evaluationEngine = new EvaluationEngine();
export {
  EvaluationEngine,
  evaluationEngine
};
