"use client";

import { useFhevm } from "../fhevm/useFhevm";
import { useInMemoryStorage } from "../hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "../hooks/metamask/useMetaMaskEthersSigner";
import { useDigitalPet } from "@/hooks/useDigitalPet";
import { errorNotDeployed } from "./ErrorNotDeployed";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

export const PetInfoView = () => {
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
    error: fhevmError,
  } = useFhevm({ provider, chainId, initialMockChains, enabled: true });

  const pet = useDigitalPet({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const searchParams = useSearchParams();
  const initialTokenId = useMemo(() => {
    const sp = searchParams?.get("tokenId");
    const n = sp ? Number(sp) : undefined;
    return Number.isFinite(n as number) && (n as number) > 0 ? (n as number) : undefined;
  }, [searchParams]);

  useEffect(() => {
    if (initialTokenId) pet.loadPetByTokenId(initialTokenId);
  }, [initialTokenId]);

  const [searchId, setSearchId] = useState<string>(initialTokenId ? String(initialTokenId) : "");

  const cardClass = "rounded-xl bg-white shadow-lg border border-gray-200 hover:shadow-xl transition-shadow duration-300 fade-in";
  const buttonClassBlue =
    "inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 px-5 py-2.5 font-semibold text-white shadow-md " +
    "transition-all duration-200 hover:from-blue-600 hover:to-blue-700 hover:shadow-lg active:scale-95 " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const buttonClassPink =
    "inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-pink-500 to-pink-600 px-5 py-2.5 font-semibold text-white shadow-md " +
    "transition-all duration-200 hover:from-pink-600 hover:to-pink-700 hover:shadow-lg active:scale-95 " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const inputClass = "border-2 border-gray-300 rounded-lg px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 transition-all";

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center fade-in">
          <p className="text-gray-600 text-lg mb-6">Connect your wallet to view pet details</p>
          <button 
            className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 px-10 py-5 font-bold text-white text-xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300"
            disabled={isConnected} 
            onClick={connect}
          >
            🦊 Connect to MetaMask
          </button>
        </div>
      </div>
    );
  }

  if (chainId !== undefined && pet.isDeployed === false) {
    return errorNotDeployed(chainId);
  }

  const onSearch = () => {
    const id = Number(searchId);
    if (!Number.isFinite(id) || id <= 0) return;
    pet.loadPetByTokenId(id);
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className={`${cardClass} p-6`}>
        <h2 className="font-bold text-gray-800 text-xl mb-4">🔎 Find Your Pet</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px]">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Token ID</label>
            <input className={`${inputClass} w-48`} placeholder="e.g., 1" value={searchId} onChange={(e) => setSearchId(e.target.value)} />
          </div>
          <button className={buttonClassBlue} onClick={onSearch}>Search</button>
        </div>
      </div>

      <div className={`${cardClass} p-6`}>
        <h2 className="font-bold text-gray-800 text-xl mb-4">📘 Pet Public Info</h2>
        {pet.tokenId ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-gray-600 mb-1">Token ID</div>
              <div className="text-2xl font-bold text-blue-600">#{pet.tokenId}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600 mb-1">Species</div>
              <div className="text-xl font-semibold text-gray-800">{pet.publicInfo.species ?? "-"}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600 mb-1">Appearance</div>
              <div className="text-xl font-semibold text-gray-800">{pet.publicInfo.appearance ?? "-"}</div>
            </div>
          </div>
        ) : (
          <p className="text-gray-600">Enter a token ID to load pet info.</p>
        )}
      </div>

      <div className={`${cardClass} p-6`}>
        <h2 className="font-bold text-gray-800 text-xl mb-4">🔒 Encrypted Attributes</h2>
        <div className="space-y-2 mb-4">
          <p className="text-gray-700">Level Handle: <span className="font-mono">{pet.handles.level ?? "-"}</span></p>
          <p className="text-gray-700">Hunger Handle: <span className="font-mono">{pet.handles.hunger ?? "-"}</span></p>
          <p className="text-gray-700">Experience Handle: <span className="font-mono">{pet.handles.exp ?? "-"}</span></p>
        </div>
        <div className="flex gap-3">
          <button className={buttonClassBlue} disabled={!pet.canReadAttributes} onClick={pet.refreshAttributes}>🔄 Refresh Handles</button>
          <button className={buttonClassPink} disabled={!pet.canDecrypt} onClick={pet.decryptAttributes}>🔓 Decrypt Values</button>
        </div>
      </div>

      <div className={`${cardClass} p-6 bg-gradient-to-br from-blue-50 to-pink-50`}>
        <h2 className="font-bold text-gray-800 text-xl mb-4">📈 Decrypted Values</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg p-4 shadow">
            <div className="text-sm font-semibold text-gray-600 mb-1">Level</div>
            <div className="text-3xl font-bold text-blue-600">{pet.clears.level ? String(pet.clears.level.clear) : "🔒 Encrypted"}</div>
          </div>
          <div className="bg-white rounded-lg p-4 shadow">
            <div className="text-sm font-semibold text-gray-600 mb-1">Hunger</div>
            <div className="text-3xl font-bold text-pink-600">{pet.clears.hunger ? String(pet.clears.hunger.clear) : "🔒 Encrypted"}</div>
          </div>
          <div className="bg-white rounded-lg p-4 shadow">
            <div className="text-sm font-semibold text-gray-600 mb-1">Experience</div>
            <div className="text-3xl font-bold text-purple-600">{pet.clears.exp ? String(pet.clears.exp.clear) : "🔒 Encrypted"}</div>
          </div>
        </div>
      </div>

      <div className={`${cardClass} p-6`}>
        <h2 className="font-bold text-gray-800 text-xl mb-4">🎮 Operations</h2>
        <OperateControls canOperate={!!pet.canOperate} operate={pet.operate} />
      </div>

      {pet.message && (
        <div className={`${cardClass} p-6 bg-gradient-to-r from-blue-50 to-pink-50 border-l-4 border-blue-500`}>
          <h2 className="font-semibold text-gray-800 text-lg mb-2">📢 System Message</h2>
          <p className="text-gray-700 font-medium">{pet.message}</p>
        </div>
      )}
    </div>
  );
};

function OperateControls({ canOperate, operate }: { canOperate: boolean | undefined; operate: (op: "feed" | "train" | "wash", value: number) => void; }) {
  const [amount, setAmount] = useState<number>(10);
  const buttonClassBlue =
    "inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 px-5 py-2.5 font-semibold text-white shadow-md transition-all duration-200 hover:from-blue-600 hover:to-blue-700 hover:shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed";
  const buttonClassPink =
    "inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-pink-500 to-pink-600 px-5 py-2.5 font-semibold text-white shadow-md transition-all duration-200 hover:from-pink-600 hover:to-pink-700 hover:shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed";
  const inputClass = "border-2 border-gray-300 rounded-lg px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 transition-all";

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Amount</label>
        <input className={`${inputClass} w-32`} type="number" min="1" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
      </div>
      <div className="flex gap-3 flex-wrap">
        <button className={buttonClassBlue} disabled={!canOperate} onClick={() => operate("feed", amount)} title="Decrease hunger level">🍖 Feed</button>
        <button className={buttonClassPink} disabled={!canOperate} onClick={() => operate("wash", amount)} title="Keep your pet clean">🛁 Wash</button>
        <button className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-purple-500 to-purple-600 px-5 py-2.5 font-semibold text-white shadow-md transition-all duration-200 hover:from-purple-600 hover:to-purple-700 hover:shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed" disabled={!canOperate} onClick={() => operate("train", amount)} title="Increase experience and level">💪 Train</button>
      </div>
    </div>
  );
}


