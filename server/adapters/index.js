import { awsAdapter } from "./AwsAdapter.js";
import { azureAdapter } from "./AzureAdapter.js";
import { gcpAdapter } from "./GcpAdapter.js";
import { ociAdapter } from "./OciAdapter.js";
import { IamAdapter, awsIamAdapter, azureIamAdapter, gcpIamAdapter, ociIamAdapter } from "./IamAdapter.js";
const adapters = {
  aws: awsAdapter,
  azure: azureAdapter,
  gcp: gcpAdapter,
  oci: ociAdapter
};
function getProviderAdapter(providerId) {
  const adapter = adapters[providerId];
  if (!adapter) {
    throw new Error(`Unsupported cloud provider: ${providerId}`);
  }
  return adapter;
}
export {
  IamAdapter,
  adapters,
  awsIamAdapter,
  azureIamAdapter,
  gcpIamAdapter,
  getProviderAdapter,
  ociIamAdapter
};
