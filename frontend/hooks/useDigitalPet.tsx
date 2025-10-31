"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";
import { DigitalPetAddresses } from "@/abi/DigitalPetAddresses";
import { DigitalPetABI } from "@/abi/DigitalPetABI";

export type ClearTriplet = {
  level: { handle: string; clear: bigint } | undefined;
  hunger: { handle: string; clear: bigint } | undefined;
  exp: { handle: string; clear: bigint } | undefined;
};

export type PetPublicInfo = {
  species?: string;
  appearance?: string;
  createdAt?: number;
};

type DigitalPetInfoType = {
  abi: typeof DigitalPetABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getDigitalPetByChainId(chainId: number | undefined): DigitalPetInfoType {
  if (!chainId) {
    return { abi: DigitalPetABI.abi };
  }
  const entry = DigitalPetAddresses[chainId.toString() as keyof typeof DigitalPetAddresses];
  if (!("address" in entry) || entry.address === ethers.ZeroAddress) {
    return { abi: DigitalPetABI.abi, chainId };
  }
  return {
    address: entry?.address as `0x${string}` | undefined,
    chainId: entry?.chainId ?? chainId,
    chainName: entry?.chainName,
    abi: DigitalPetABI.abi,
  };
}

export const useDigitalPet = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  const [tokenId, setTokenId] = useState<number | undefined>(undefined);
  const [handles, setHandles] = useState<{ level?: string; hunger?: string; exp?: string }>({});
  const [clears, setClears] = useState<ClearTriplet>({ level: undefined, hunger: undefined, exp: undefined });
  const [message, setMessage] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);
  const [publicInfo, setPublicInfo] = useState<PetPublicInfo>({});

  const digitalPetRef = useRef<DigitalPetInfoType | undefined>(undefined);
  const busyRef = useRef<boolean>(busy);

  const digitalPet = useMemo(() => {
    const c = getDigitalPetByChainId(chainId);
    digitalPetRef.current = c;
    if (typeof chainId === "number" && (!c.address || c.address === ethers.ZeroAddress)) {
      setMessage(`DigitalPet deployment not found for chainId=${chainId}.`);
    } else {
      setMessage("");
    }
    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!digitalPet) return undefined;
    return Boolean(digitalPet.address) && digitalPet.address !== ethers.ZeroAddress;
  }, [digitalPet]);

  const canReadAttributes = useMemo(() => {
    return !!digitalPet.address && !!ethersReadonlyProvider && !!tokenId && !busy;
  }, [digitalPet.address, ethersReadonlyProvider, tokenId, busy]);

  const refreshAttributes = useCallback(() => {
    if (busyRef.current) return;
    if (!digitalPetRef.current?.chainId || !digitalPetRef.current?.address || !ethersReadonlyProvider || !tokenId) {
      setHandles({});
      setClears({ level: undefined, hunger: undefined, exp: undefined });
      return;
    }
    busyRef.current = true; setBusy(true);
    const thisChainId = digitalPetRef.current.chainId;
    const thisAddress = digitalPetRef.current.address;
    const contract = new ethers.Contract(thisAddress, digitalPetRef.current.abi, ethersReadonlyProvider);
    Promise.all([
      contract.getLevel(tokenId),
      contract.getHunger(tokenId),
      contract.getExp(tokenId),
    ])
      .then(([levelH, hungerH, expH]: [string, string, string]) => {
        if (sameChain.current(thisChainId) && thisAddress === digitalPetRef.current?.address) {
          setHandles({ level: levelH, hunger: hungerH, exp: expH });
        }
      })
      .finally(() => { busyRef.current = false; setBusy(false); });
  }, [ethersReadonlyProvider, sameChain, tokenId]);

  useEffect(() => { refreshAttributes(); }, [refreshAttributes]);

  const refreshPublicInfo = useCallback(() => {
    if (!digitalPetRef.current?.chainId || !digitalPetRef.current?.address || !ethersReadonlyProvider || !tokenId) {
      setPublicInfo({});
      return;
    }
    const thisChainId = digitalPetRef.current.chainId;
    const thisAddress = digitalPetRef.current.address;
    const contract = new ethers.Contract(thisAddress, digitalPetRef.current.abi, ethersReadonlyProvider);
    contract.getPublicInfo(tokenId)
      .then((info: any) => {
        // info may be struct with named fields or array-like
        const species = (info && (info.species ?? info[0])) as string | undefined;
        const appearance = (info && (info.appearance ?? info[1])) as string | undefined;
        const createdAt = Number(info && (info.createdAt ?? info[2] ?? 0));
        // stale guard
        if (sameChain.current(thisChainId) && thisAddress === digitalPetRef.current?.address && tokenId) {
          setPublicInfo({ species, appearance, createdAt });
        }
      })
      .catch(() => setPublicInfo({}));
  }, [ethersReadonlyProvider, sameChain, tokenId]);

  useEffect(() => { refreshPublicInfo(); }, [refreshPublicInfo]);

  const canDecrypt = useMemo(() => {
    const hasAnyHandle = Boolean(handles.level || handles.hunger || handles.exp);
    return digitalPet.address && instance && ethersSigner && hasAnyHandle && !busy;
  }, [digitalPet.address, instance, ethersSigner, handles, busy]);

  const decryptAttributes = useCallback(() => {
    if (busyRef.current) return;
    if (!digitalPet.address || !instance || !ethersSigner) return;
    const thisChainId = chainId; const thisAddress = digitalPet.address; const thisEthersSigner = ethersSigner;
    const toDecrypt: { handle: string; contractAddress: `0x${string}` }[] = [];
    if (handles.level && handles.level !== ethers.ZeroHash) toDecrypt.push({ handle: handles.level, contractAddress: thisAddress });
    if (handles.hunger && handles.hunger !== ethers.ZeroHash) toDecrypt.push({ handle: handles.hunger, contractAddress: thisAddress });
    if (handles.exp && handles.exp !== ethers.ZeroHash) toDecrypt.push({ handle: handles.exp, contractAddress: thisAddress });

    if (toDecrypt.length === 0) {
      setClears({
        level: handles.level ? { handle: handles.level, clear: BigInt(0) } : undefined,
        hunger: handles.hunger ? { handle: handles.hunger, clear: BigInt(0) } : undefined,
        exp: handles.exp ? { handle: handles.exp, clear: BigInt(0) } : undefined,
      });
      return;
    }

    busyRef.current = true; setBusy(true); setMessage("🔓 Initializing decryption process...");
    const run = async () => {
      const isStale = () => thisAddress !== digitalPetRef.current?.address || !sameChain.current(thisChainId) || !sameSigner.current(thisEthersSigner);
      try {
        const sig: FhevmDecryptionSignature | null = await FhevmDecryptionSignature.loadOrSign(
          instance,
          [digitalPet.address as `0x${string}`],
          ethersSigner,
          fhevmDecryptionSignatureStorage
        );
        if (!sig) { setMessage("❌ Unable to create decryption signature. Please try again."); return; }
        if (isStale()) { setMessage("⚠️ Request cancelled - connection changed"); return; }
        setMessage("🔐 Decrypting your pet's attributes...");
        const res = await instance.userDecrypt(
          toDecrypt,
          sig.privateKey,
          sig.publicKey,
          sig.signature,
          sig.contractAddresses,
          sig.userAddress,
          sig.startTimestamp,
          sig.durationDays
        );
        setMessage("✅ Decryption completed successfully!");
        if (isStale()) { setMessage("⚠️ Request cancelled - connection changed"); return; }
        const toBig = (v: unknown): bigint => {
          if (typeof v === "bigint") return v;
          if (typeof v === "boolean") return v ? 1n : 0n;
          if (typeof v === "string" || typeof v === "number") return BigInt(v as string);
          return BigInt(0);
        };
        setClears({
          level: handles.level ? { handle: handles.level, clear: toBig(res[handles.level]) } : undefined,
          hunger: handles.hunger ? { handle: handles.hunger, clear: toBig(res[handles.hunger]) } : undefined,
          exp: handles.exp ? { handle: handles.exp, clear: toBig(res[handles.exp]) } : undefined,
        });
      } finally { busyRef.current = false; setBusy(false); }
    };
    run();
  }, [fhevmDecryptionSignatureStorage, ethersSigner, digitalPet.address, instance, handles, chainId, sameChain, sameSigner]);

  const canOperate = useMemo(() => {
    return digitalPet.address && instance && ethersSigner && tokenId && !busy;
  }, [digitalPet.address, instance, ethersSigner, tokenId, busy]);

  const operate = useCallback((op: "feed" | "train" | "wash", value: number) => {
    if (busyRef.current) return;
    if (!digitalPet.address || !instance || !ethersSigner || !tokenId || value === 0) return;
    const thisChainId = chainId; const thisAddress = digitalPet.address; const thisEthersSigner = ethersSigner;
    const contract = new ethers.Contract(thisAddress, digitalPet.abi, thisEthersSigner);
    const valueAbs = value > 0 ? value : -value;
    const opEmoji = op === "feed" ? "🍖" : op === "train" ? "💪" : "🛁";
    const opName = op.charAt(0).toUpperCase() + op.slice(1);
    busyRef.current = true; setBusy(true); setMessage(`${opEmoji} Preparing to ${op} your pet...`);
    const run = async () => {
      await new Promise((r) => setTimeout(r, 100));
      const isStale = () => thisAddress !== digitalPetRef.current?.address || !sameChain.current(thisChainId) || !sameSigner.current(thisEthersSigner);
      try {
        const input = instance.createEncryptedInput(thisAddress, thisEthersSigner.address);
        input.add32(valueAbs);
        const enc = await input.encrypt();
        if (isStale()) { setMessage(`⚠️ ${opName} cancelled - connection changed`); return; }
        setMessage(`${opEmoji} ${opName}ing pet (amount: ${valueAbs})...`);
        const tx: ethers.TransactionResponse =
          op === "feed" ? await contract.feed(tokenId, enc.handles[0], enc.inputProof)
          : op === "train" ? await contract.train(tokenId, enc.handles[0], enc.inputProof)
          : await contract.wash(tokenId, enc.handles[0], enc.inputProof);
        setMessage(`⏳ Transaction submitted, waiting for confirmation...`);
        const receipt = await tx.wait();
        setMessage(`✅ ${opName} completed successfully! Your pet is happy!`);
        if (isStale()) { setMessage(`⚠️ ${opName} cancelled - connection changed`); return; }
        refreshAttributes();
      } catch { setMessage(`❌ ${opName} failed! Please try again.`); }
      finally { busyRef.current = false; setBusy(false); }
    };
    run();
  }, [ethersSigner, digitalPet.address, digitalPet.abi, instance, tokenId, chainId, refreshAttributes, sameChain, sameSigner]);

  const canMint = useMemo(() => {
    return digitalPet.address && instance && ethersSigner && !busy;
  }, [digitalPet.address, instance, ethersSigner, busy]);

  const mint = useCallback((species: string, appearance: string) => {
    if (busyRef.current) return;
    if (!digitalPet.address || !instance || !ethersSigner) return;
    const thisAddress = digitalPet.address;
    const contract = new ethers.Contract(thisAddress, digitalPet.abi, ethersSigner);
    busyRef.current = true; setBusy(true); setMessage("🎨 Please confirm the transaction in your wallet...");
    const run = async () => {
      try {
        // Preflight gas estimation to surface reverts early without opening wallet
        try {
          // ethers v6: use function-bound estimateGas
          await contract.mintPet.estimateGas(species, appearance);
        } catch (e) {
          setMessage(`❌ Validation failed: ${(e as any)?.reason || (e as any)?.message || String(e)}`);
          return;
        }
        setMessage("🐾 Creating your digital pet on the blockchain...");
        const tx: ethers.TransactionResponse = await contract.mintPet(species, appearance);
        setMessage(`⏳ Transaction submitted, waiting for confirmation...`);
        const receipt: ethers.TransactionReceipt | null = await tx.wait();
        if (!receipt) { setMessage("✅ Pet created, but couldn't retrieve details"); return; }
        const transferTopic = ethers.id("Transfer(address,address,uint256)");
        const log = receipt.logs?.find((l) => l.topics?.[0] === transferTopic);
        if (log && log.topics?.[3]) {
          const mintedId = Number(BigInt(log.topics[3]));
          setTokenId(mintedId);
          setMessage(`🎉 Congratulations! Your pet has been minted with ID #${mintedId}`);
        } else {
          setMessage("✅ Pet created successfully!");
        }
      } catch (e) {
        setMessage(`❌ Failed to create pet: ${(e as any)?.reason || (e as any)?.message || String(e)}`);
      } finally {
        busyRef.current = false; setBusy(false);
      }
    };
    run();
  }, [digitalPet.address, digitalPet.abi, ethersSigner, instance]);

  return {
    contractAddress: digitalPet.address,
    tokenId, setTokenId,
    loadPetByTokenId: (id: number) => { setTokenId(id); },
    canMint, mint,
    canReadAttributes, refreshAttributes,
    canDecrypt, decryptAttributes,
    canOperate, operate,
    message,
    handles,
    clears,
    publicInfo,
    isDeployed,
    busy
  };
};


