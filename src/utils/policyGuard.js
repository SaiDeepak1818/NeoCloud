const SERVICE_POLICY_MAP = {
  compute: {
    name: "EC2 Compute / Virtual Machines",
    prefix: "ec2",
    policies: [
      "AdministratorAccess",
      "AmazonEC2FullAccess",
      "ComputeAdmin",
      "VirtualMachineAdministrator",
      "roles/compute.admin",
      "Compute.Admin"
    ],
    readOnlyPolicies: ["AmazonEC2ReadOnlyAccess", "ReadOnlyAccess", "roles/viewer"]
  },
  network: {
    name: "VPC Networking / Virtual Networks",
    prefix: "vpc",
    policies: [
      "AdministratorAccess",
      "AmazonVPCFullAccess",
      "NetworkAdmin",
      "VirtualNetworkAdministrator",
      "roles/compute.networkAdmin"
    ],
    readOnlyPolicies: ["AmazonVPCReadOnlyAccess", "ReadOnlyAccess", "roles/viewer"]
  },
  storage: {
    name: "S3 Storage / Object Buckets",
    prefix: "s3",
    policies: [
      "AdministratorAccess",
      "AmazonS3FullAccess",
      "StorageAdmin",
      "StorageBlobDataContributor",
      "roles/storage.admin"
    ],
    readOnlyPolicies: ["AmazonS3ReadOnlyAccess", "ReadOnlyAccess", "roles/viewer"]
  },
  iam: {
    name: "IAM Identity & Access Management",
    prefix: "iam",
    policies: [
      "AdministratorAccess",
      "IAMFullAccess",
      "SecurityAdmin",
      "UserAccessAdministrator"
    ],
    readOnlyPolicies: ["IAMReadOnlyAccess", "ReadOnlyAccess", "roles/viewer"]
  },
  admin: {
    name: "Platform Administration & Monitoring",
    prefix: "admin",
    policies: ["AdministratorAccess"],
    readOnlyPolicies: []
  },
  terminal: {
    name: "Floci Cloud CLI & Interactive Terminal",
    prefix: "terminal",
    policies: ["AdministratorAccess", "CLIConsoleAccess"],
    readOnlyPolicies: ["ReadOnlyAccess"]
  },
  labs: {
    name: "Hands-on Learning Labs",
    prefix: "labs",
    policies: ["AdministratorAccess", "StudentLearningPolicy", "LabsAccess"],
    readOnlyPolicies: ["ReadOnlyAccess"]
  },
  exams: {
    name: "Multi-Cloud Certification Exams",
    prefix: "exams",
    policies: ["AdministratorAccess", "StudentLearningPolicy", "ExamAccess"],
    readOnlyPolicies: ["ReadOnlyAccess"]
  }
};
function actionMatchesPattern(action, pattern) {
  if (pattern === "*" || pattern === "*:*") return true;
  const lowerAction = action.toLowerCase();
  const lowerPattern = pattern.toLowerCase();
  if (lowerAction === lowerPattern) return true;
  if (lowerPattern.endsWith("*")) {
    const prefix = lowerPattern.slice(0, -1);
    return lowerAction.startsWith(prefix);
  }
  return false;
}
function extractDocumentStatements(document) {
  if (!document) return [];
  const rawList = document.statement || document.Statement || [];
  if (!Array.isArray(rawList)) return [];
  return rawList.map((st, idx) => {
    const rawAction = st.actions || st.action || st.Action || [];
    const actions = Array.isArray(rawAction) ? rawAction.map(String) : [String(rawAction)];
    const rawResource = st.resources || st.resource || st.Resource || ["*"];
    const resources = Array.isArray(rawResource) ? rawResource.map(String) : [String(rawResource)];
    const effectRaw = st.effect || st.Effect || "Allow";
    return {
      sid: st.sid || st.Sid || `Statement${idx + 1}`,
      effect: String(effectRaw).toLowerCase() === "deny" ? "Deny" : "Allow",
      actions,
      resources,
      conditions: st.conditions || st.Condition || st.condition
    };
  });
}
function collectActiveStatements(user, iamUser, assumedRole, customPoliciesRegistry = [], rolesRegistry = []) {
  const result = [];
  const effectivePolicyNames = /* @__PURE__ */ new Set();
  const accountId = "123456789012";
  if ((user?.loginType === "ROOT" || user?.role === "ROOT" || user?.role === "SUPER_ADMIN") && !iamUser && !assumedRole) {
    return {
      statements: [
        {
          statement: {
            sid: "RootFullAccess",
            effect: "Allow",
            actions: ["*"],
            resources: ["*"]
          },
          origin: "AdministratorAccess (Root)"
        }
      ],
      effectivePolicyNames: ["AdministratorAccess"],
      callerArn: `arn:neocloud:iam::${accountId}:root`
    };
  }
  if (assumedRole) {
    const callerArn = assumedRole.arn || `arn:neocloud:iam::${accountId}:role/${assumedRole.roleName}`;
    for (const polName of assumedRole.attachedPolicies || []) {
      effectivePolicyNames.add(polName);
      const customPol = customPoliciesRegistry.find((p) => p.name === polName || p.id === polName);
      const extractedStmts = extractDocumentStatements(customPol?.document);
      if (extractedStmts.length > 0) {
        for (const stmt of extractedStmts) {
          result.push({ statement: stmt, origin: `Role Policy: ${polName}` });
        }
      } else {
        const builtInStmts = synthesizeBuiltInStatements(polName);
        for (const stmt of builtInStmts) {
          result.push({ statement: stmt, origin: `Role Policy: ${polName}` });
        }
      }
    }
    for (const inline of assumedRole.inlinePolicies || []) {
      effectivePolicyNames.add(`inline:${inline.policyName}`);
      const extractedStmts = extractDocumentStatements(inline?.document);
      for (const stmt of extractedStmts) {
        result.push({ statement: stmt, origin: `Role Inline Policy: ${inline.policyName}` });
      }
    }
    return {
      statements: result,
      effectivePolicyNames: Array.from(effectivePolicyNames),
      callerArn
    };
  }
  if (iamUser) {
    const callerArn = iamUser.arn || `arn:neocloud:iam::${accountId}:user/${iamUser.username}`;
    for (const polName of iamUser.attachedPolicies || []) {
      effectivePolicyNames.add(polName);
      const customPol = customPoliciesRegistry.find((p) => p.name === polName || p.id === polName);
      const extractedStmts = extractDocumentStatements(customPol?.document);
      if (extractedStmts.length > 0) {
        for (const stmt of extractedStmts) {
          result.push({ statement: stmt, origin: `User Policy: ${polName}` });
        }
      } else {
        const builtInStmts = synthesizeBuiltInStatements(polName);
        for (const stmt of builtInStmts) {
          result.push({ statement: stmt, origin: `User Policy: ${polName}` });
        }
      }
    }
    for (const inline of iamUser.inlinePolicies || []) {
      effectivePolicyNames.add(`inline:${inline.policyName}`);
      const extractedStmts = extractDocumentStatements(inline?.document);
      for (const stmt of extractedStmts) {
        result.push({ statement: stmt, origin: `User Inline: ${inline.policyName}` });
      }
    }
    for (const roleRef of iamUser.attachedRoles || []) {
      const foundRole = rolesRegistry.find((r) => r.roleName === roleRef || r.id === roleRef);
      if (foundRole) {
        effectivePolicyNames.add(`role:${foundRole.roleName}`);
        for (const polName of foundRole.attachedPolicies || []) {
          effectivePolicyNames.add(polName);
          const customPol = customPoliciesRegistry.find((p) => p.name === polName || p.id === polName);
          const extractedStmts = extractDocumentStatements(customPol?.document);
          if (extractedStmts.length > 0) {
            for (const stmt of extractedStmts) {
              result.push({ statement: stmt, origin: `Role [${foundRole.roleName}] Policy: ${polName}` });
            }
          } else {
            const builtInStmts = synthesizeBuiltInStatements(polName);
            for (const stmt of builtInStmts) {
              result.push({ statement: stmt, origin: `Role [${foundRole.roleName}] Policy: ${polName}` });
            }
          }
        }
        for (const inline of foundRole.inlinePolicies || []) {
          effectivePolicyNames.add(`role:${foundRole.roleName}:inline:${inline.policyName}`);
          const extractedStmts = extractDocumentStatements(inline?.document);
          for (const stmt of extractedStmts) {
            result.push({ statement: stmt, origin: `Role [${foundRole.roleName}] Inline: ${inline.policyName}` });
          }
        }
      }
    }
    return {
      statements: result,
      effectivePolicyNames: Array.from(effectivePolicyNames),
      callerArn
    };
  }
  return {
    statements: [
      {
        statement: {
          sid: "StudentLearningAccess",
          effect: "Allow",
          actions: ["*"],
          resources: ["*"]
        },
        origin: "StudentLearningPolicy"
      }
    ],
    effectivePolicyNames: ["StudentLearningPolicy"],
    callerArn: `arn:neocloud:iam::${accountId}:user/student`
  };
}
function synthesizeBuiltInStatements(policyName) {
  switch (policyName) {
    case "AdministratorAccess":
      return [
        {
          sid: "AdminFullAccess",
          effect: "Allow",
          actions: ["*"],
          resources: ["*"]
        }
      ];
    case "AmazonEC2FullAccess":
      return [
        {
          sid: "EC2FullAccess",
          effect: "Allow",
          actions: ["ec2:*", "vpc:Describe*"],
          resources: ["*"]
        }
      ];
    case "AmazonEC2ReadOnlyAccess":
      return [
        {
          sid: "EC2ReadOnly",
          effect: "Allow",
          actions: ["ec2:Describe*", "ec2:Get*"],
          resources: ["*"]
        }
      ];
    case "AmazonS3FullAccess":
      return [
        {
          sid: "S3FullAccess",
          effect: "Allow",
          actions: ["s3:*"],
          resources: ["*"]
        }
      ];
    case "AmazonS3ReadOnlyAccess":
      return [
        {
          sid: "S3ReadOnly",
          effect: "Allow",
          actions: ["s3:Get*", "s3:List*"],
          resources: ["*"]
        }
      ];
    case "AmazonVPCFullAccess":
      return [
        {
          sid: "VPCFullAccess",
          effect: "Allow",
          actions: ["vpc:*", "ec2:*Vpc*", "ec2:*Subnet*", "ec2:*SecurityGroup*"],
          resources: ["*"]
        }
      ];
    case "AmazonVPCReadOnlyAccess":
      return [
        {
          sid: "VPCReadOnly",
          effect: "Allow",
          actions: ["vpc:Describe*", "ec2:Describe*Vpc*", "ec2:Describe*Subnet*", "ec2:Describe*SecurityGroup*"],
          resources: ["*"]
        }
      ];
    case "IAMFullAccess":
      return [
        {
          sid: "IAMFullAccess",
          effect: "Allow",
          actions: ["iam:*"],
          resources: ["*"]
        }
      ];
    case "IAMReadOnlyAccess":
      return [
        {
          sid: "IAMReadOnly",
          effect: "Allow",
          actions: ["iam:Get*", "iam:List*"],
          resources: ["*"]
        }
      ];
    case "ReadOnlyAccess":
      return [
        {
          sid: "GlobalReadOnly",
          effect: "Allow",
          actions: ["*:Describe*", "*:Get*", "*:List*"],
          resources: ["*"]
        }
      ];
    default:
      return [];
  }
}
function checkActionPermission(action, user, iamUser, accountId = "123456789012", assumedRole, customPoliciesRegistry = [], rolesRegistry = []) {
  const servicePrefix = action.split(":")[0] || "service";
  if ((user?.loginType === "ROOT" || user?.role === "ROOT" || user?.role === "SUPER_ADMIN") && !iamUser && !assumedRole) {
    return {
      allowed: true,
      action,
      service: servicePrefix,
      userArn: `arn:neocloud:iam::${accountId}:root`,
      allowedBy: "AdministratorAccess (Root)"
    };
  }
  const { statements, callerArn } = collectActiveStatements(
    user,
    iamUser,
    assumedRole,
    customPoliciesRegistry,
    rolesRegistry
  );
  for (const { statement, origin } of statements) {
    if (statement.effect === "Deny") {
      for (const pattern of statement.actions) {
        if (actionMatchesPattern(action, pattern)) {
          return {
            allowed: false,
            action,
            service: servicePrefix,
            userArn: callerArn,
            deniedBy: `${origin}${statement.sid ? ` (Sid: ${statement.sid})` : ""}`,
            reason: `Action '${action}' is explicitly DENIED by policy '${origin}'${statement.sid ? ` [Sid: ${statement.sid}]` : ""}.`
          };
        }
      }
    }
  }
  for (const { statement, origin } of statements) {
    if (statement.effect === "Allow") {
      for (const pattern of statement.actions) {
        if (actionMatchesPattern(action, pattern)) {
          return {
            allowed: true,
            action,
            service: servicePrefix,
            userArn: callerArn,
            allowedBy: `${origin}${statement.sid ? ` (Sid: ${statement.sid})` : ""}`
          };
        }
      }
    }
  }
  return {
    allowed: false,
    action,
    service: servicePrefix,
    userArn: callerArn,
    reason: `User is not authorized to perform: ${action}. No identity-based policy allows this action.`
  };
}
function checkServicePermission(service, user, iamUser, accountId = "123456789012", assumedRole, customPoliciesRegistry = [], rolesRegistry = []) {
  const serviceDef = SERVICE_POLICY_MAP[service] || {
    name: service.toUpperCase(),
    prefix: service,
    policies: ["AdministratorAccess"],
    readOnlyPolicies: ["ReadOnlyAccess"]
  };
  const primaryRequiredPolicy = serviceDef.policies[1] || serviceDef.policies[0];
  if ((user?.loginType === "ROOT" || user?.role === "ROOT" || user?.role === "SUPER_ADMIN") && !iamUser && !assumedRole) {
    return {
      allowed: true,
      serviceName: serviceDef.name,
      requiredPolicy: primaryRequiredPolicy,
      userArn: `arn:neocloud:iam::${accountId}:root`,
      currentPolicies: ["AdministratorAccess (Root Owner)"]
    };
  }
  if (!iamUser && !assumedRole) {
    return {
      allowed: true,
      serviceName: serviceDef.name,
      requiredPolicy: primaryRequiredPolicy,
      userArn: `arn:neocloud:iam::${accountId}:user/${user?.name || "student"}`,
      currentPolicies: ["StudentLearningPolicy"]
    };
  }
  const { statements, effectivePolicyNames, callerArn } = collectActiveStatements(
    user,
    iamUser,
    assumedRole,
    customPoliciesRegistry,
    rolesRegistry
  );
  if (effectivePolicyNames.includes("AdministratorAccess")) {
    return {
      allowed: true,
      serviceName: serviceDef.name,
      requiredPolicy: primaryRequiredPolicy,
      userArn: callerArn,
      currentPolicies: effectivePolicyNames
    };
  }
  const sampleReadAction = `${serviceDef.prefix}:DescribeResources`;
  const sampleFullAction = `${serviceDef.prefix}:ManageResources`;
  for (const { statement, origin } of statements) {
    if (statement.effect === "Deny") {
      for (const pattern of statement.actions) {
        if (pattern === "*" || pattern === "*:*" || pattern === `${serviceDef.prefix}:*`) {
          return {
            allowed: false,
            serviceName: serviceDef.name,
            requiredPolicy: primaryRequiredPolicy,
            userArn: callerArn,
            currentPolicies: effectivePolicyNames,
            reason: `Service '${serviceDef.name}' is explicitly DENIED by policy '${origin}'.`
          };
        }
      }
    }
  }
  let hasServiceAllow = false;
  let isReadOnly = false;
  for (const { statement } of statements) {
    if (statement.effect === "Allow") {
      for (const pattern of statement.actions) {
        if (pattern === "*" || pattern === "*:*" || pattern === `${serviceDef.prefix}:*` || pattern.startsWith(`${serviceDef.prefix}:`) || service === "network" && (pattern.includes("vpc") || pattern.includes("Vpc") || pattern.includes("Subnet") || pattern.includes("SecurityGroup")) || service === "compute" && pattern.includes("ec2") || service === "storage" && pattern.includes("s3") || service === "iam" && pattern.includes("iam")) {
          hasServiceAllow = true;
          if (pattern.includes("Describe") || pattern.includes("Get") || pattern.includes("List") || pattern.includes("ReadOnly")) {
            isReadOnly = true;
          }
        }
      }
    }
  }
  const hasFullAccessPolicy = serviceDef.policies.some((p) => effectivePolicyNames.includes(p));
  const hasReadOnlyPolicy = serviceDef.readOnlyPolicies.some((p) => effectivePolicyNames.includes(p));
  if (hasFullAccessPolicy || hasServiceAllow) {
    return {
      allowed: true,
      serviceName: serviceDef.name,
      requiredPolicy: primaryRequiredPolicy,
      userArn: callerArn,
      currentPolicies: effectivePolicyNames,
      isReadOnly: !hasFullAccessPolicy && isReadOnly
    };
  }
  if (hasReadOnlyPolicy) {
    return {
      allowed: true,
      serviceName: serviceDef.name,
      requiredPolicy: primaryRequiredPolicy,
      userArn: callerArn,
      currentPolicies: effectivePolicyNames,
      isReadOnly: true
    };
  }
  return {
    allowed: false,
    serviceName: serviceDef.name,
    requiredPolicy: primaryRequiredPolicy,
    userArn: callerArn,
    currentPolicies: effectivePolicyNames,
    reason: `User is not authorized to perform actions on service '${serviceDef.name}'. Missing policy: '${primaryRequiredPolicy}'.`
  };
}
export {
  actionMatchesPattern,
  checkActionPermission,
  checkServicePermission,
  collectActiveStatements,
  extractDocumentStatements
};
