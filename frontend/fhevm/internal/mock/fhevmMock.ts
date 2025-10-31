import type { FhevmInstance } from "../../fhevmTypes";

export async function fhevmMockCreateInstance(parameters: {
  rpcUrl: string;
  chainId: number;
  metadata: {
    ACLAddress: `0x${string}`;
    InputVerifierAddress: `0x${string}`;
    KMSVerifierAddress: `0x${string}`;
  };
}): Promise<FhevmInstance> {
  // Use dynamic import to avoid build-time named export checks and support multiple versions
  const mod: any = await import("@fhevm/mock-utils");
  // Try multiple locations to maximize compatibility with various CJS/ESM bundlings
  const candidates: any[] = [
    mod?.createFhevmMockInstance,
    mod?.createMockFhevmInstance,
    mod?.createInstance,
    mod?.default,
  ];
  if (mod?.default && typeof mod.default === "object") {
    candidates.push(
      mod.default.createFhevmMockInstance,
      mod.default.createMockFhevmInstance,
      mod.default.createInstance
    );
  }
  const factory = candidates.find((f) => typeof f === "function");
  if (factory) {
    const instanceFromFactory = await factory({
      rpcUrl: parameters.rpcUrl,
      chainId: parameters.chainId,
      ACLAddress: parameters.metadata.ACLAddress,
      InputVerifierAddress: parameters.metadata.InputVerifierAddress,
      KMSVerifierAddress: parameters.metadata.KMSVerifierAddress,
    });
    return instanceFromFactory as unknown as FhevmInstance;
  }

  // Fallback path: construct MockFhevmInstance directly using minimal ABIs
  const MockFhevmInstance = mod?.MockFhevmInstance ?? mod?.default?.MockFhevmInstance;
  if (!MockFhevmInstance) {
    throw new Error("@fhevm/mock-utils export not found: MockFhevmInstance class is missing");
  }

  const ethersMod: any = await import("ethers");
  const rpcUrl = parameters.rpcUrl;
  const readonlyProvider = new ethersMod.JsonRpcProvider(rpcUrl);
  const relayerProvider = new ethersMod.JsonRpcProvider(rpcUrl);

  // Minimal ABI to fetch EIP712 domain from contracts
  const DOMAIN_ABI = [
    // matches @fhevm/mock-utils interfaces: bytes1 fields, string name, string version, uint256 chainId,
    // address verifyingContract, bytes32 salt, uint256[] extensions
    "function eip712Domain() view returns (bytes1,string,string,uint256,address,bytes32,uint256[])",
  ];

  const kmsVerifier = new ethersMod.Contract(
    parameters.metadata.KMSVerifierAddress,
    DOMAIN_ABI,
    readonlyProvider
  );
  const inputVerifier = new ethersMod.Contract(
    parameters.metadata.InputVerifierAddress,
    DOMAIN_ABI,
    readonlyProvider
  );

  const kmsDomain = await kmsVerifier.eip712Domain();
  const inputDomain = await inputVerifier.eip712Domain();

  // According to mock-utils wrappers, fields are
  // [fields, name, version, chainId, verifyingContract, salt, extensions]
  const gatewayChainId = Number(ethersMod.toNumber(kmsDomain[3]));
  const verifyingContractAddressDecryption = kmsDomain[4] as string;
  const verifyingContractAddressInputVerification = inputDomain[4] as string;

  const config = {
    chainId: parameters.chainId,
    gatewayChainId,
    verifyingContractAddressDecryption,
    verifyingContractAddressInputVerification,
    aclContractAddress: parameters.metadata.ACLAddress,
    kmsContractAddress: parameters.metadata.KMSVerifierAddress,
    inputVerifierContractAddress: parameters.metadata.InputVerifierAddress,
    network: rpcUrl,
    relayerUrl: rpcUrl,
  } as const;

  const instance = await MockFhevmInstance.create(
    relayerProvider,
    readonlyProvider,
    config
  );
  return instance as FhevmInstance;
}


