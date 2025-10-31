"use client";

import { useFhevm } from "../fhevm/useFhevm";
import { useInMemoryStorage } from "../hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "../hooks/metamask/useMetaMaskEthersSigner";
import { useDigitalPet } from "@/hooks/useDigitalPet";
import { errorNotDeployed } from "./ErrorNotDeployed";
import { useState } from "react";
import Link from "next/link";

export const MintPetView = () => {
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

  const [species, setSpecies] = useState("Cat");
  const [appearance, setAppearance] = useState("Gray");

  const buttonClassBlue =
    "inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-3 font-semibold text-white shadow-md " +
    "transition-all duration-200 hover:from-blue-600 hover:to-blue-700 hover:shadow-lg active:scale-95 " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 " +
    "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-md";

  const inputClass = "border-2 border-gray-300 rounded-lg px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 transition-all";
  const cardClass = "rounded-xl bg-white shadow-lg border border-gray-200 hover:shadow-xl transition-shadow duration-300 fade-in";

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center fade-in">
          <p className="text-gray-600 text-lg mb-6">Connect your wallet to mint a new pet</p>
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

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <div className={`${cardClass} p-6`}>
        <h2 className="font-bold text-gray-800 text-xl mb-4">✨ Create Your Digital Pet</h2>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Species</label>
            <input className={inputClass} placeholder="e.g., Cat, Dog, Dragon" value={species} onChange={(e) => setSpecies(e.target.value)} />
          </div>
          <div className="flex-1 min-w-[220px]">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Appearance</label>
            <input className={inputClass} placeholder="e.g., Gray, Fluffy, Striped" value={appearance} onChange={(e) => setAppearance(e.target.value)} />
          </div>
          <button className={buttonClassBlue} disabled={!pet.canMint} onClick={() => pet.mint(species, appearance)}>
            🎨 Mint Pet
          </button>
        </div>
      </div>

      {pet.tokenId && (
        <div className={`${cardClass} p-6 bg-gradient-to-r from-blue-50 to-pink-50`}>
          <p className="text-gray-800 font-medium">Minted token ID: <span className="font-bold text-blue-600">#{pet.tokenId}</span></p>
          <div className="mt-3">
            <Link href={`/pet?tokenId=${pet.tokenId}`} className="text-blue-600 font-semibold hover:underline">View pet details →</Link>
          </div>
        </div>
      )}

      <div className={`${cardClass} p-6`}>
        <h3 className="font-semibold text-gray-800 mb-2">🔐 FHEVM Status</h3>
        <p className="text-gray-700">Instance: {fhevmInstance ? "Ready" : "Loading..."}</p>
        <p className="text-gray-700">State: {fhevmStatus}</p>
        <p className="text-gray-700">Error: {fhevmError ? (typeof fhevmError === "string" ? fhevmError : fhevmError.message) : "None"}</p>
      </div>
    </div>
  );
};


