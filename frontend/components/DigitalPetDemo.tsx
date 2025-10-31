"use client";

import { useFhevm } from "../fhevm/useFhevm";
import { useInMemoryStorage } from "../hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "../hooks/metamask/useMetaMaskEthersSigner";
import { useDigitalPet } from "@/hooks/useDigitalPet";
import { errorNotDeployed } from "./ErrorNotDeployed";
import { useState } from "react";

export const DigitalPetDemo = () => {
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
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
  const [amount, setAmount] = useState(10);

  const buttonClassBlue =
    "inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-3 font-semibold text-white shadow-md " +
    "transition-all duration-200 hover:from-blue-600 hover:to-blue-700 hover:shadow-lg active:scale-95 " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 " +
    "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-md";
  
  const buttonClassPink =
    "inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-pink-500 to-pink-600 px-6 py-3 font-semibold text-white shadow-md " +
    "transition-all duration-200 hover:from-pink-600 hover:to-pink-700 hover:shadow-lg active:scale-95 " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2 " +
    "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-md";
  
  const buttonClassOutlineBlue =
    "inline-flex items-center justify-center rounded-lg border-2 border-blue-500 bg-white px-6 py-3 font-semibold text-blue-600 shadow-sm " +
    "transition-all duration-200 hover:bg-blue-50 hover:shadow-md active:scale-95 " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 " +
    "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white";
  
  const titleClass = "font-bold text-gray-800 text-xl mb-4 pb-2 border-b-2 border-gradient-to-r from-blue-500 to-pink-500";
  const cardClass = "rounded-xl bg-white shadow-lg border border-gray-200 hover:shadow-xl transition-shadow duration-300 fade-in";
  const inputClass = "border-2 border-gray-300 rounded-lg px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 transition-all";

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center fade-in">
          <div className="mb-8">
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-pink-600 bg-clip-text text-transparent mb-4">
              🐾 Digital Pet FHEVM
            </h1>
            <p className="text-gray-600 text-lg">Connect your wallet to start playing with your digital pet</p>
          </div>
          <button 
            className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 px-10 py-5 font-bold text-white text-2xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300"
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
    <div className="w-full max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className={`${cardClass} bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 p-8 text-white`}>
        <h1 className="font-bold text-4xl mb-2">
          🐾 Digital Pet FHEVM Demo
        </h1>
        <p className="text-blue-100 text-lg font-mono">Secure & Private Pet Simulation on Blockchain</p>
      </div>

      {/* Connection Info */}
      <div className={`${cardClass} p-6`}>
        <h2 className={titleClass}>🔗 Connection Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            {printProperty("Chain ID", chainId)}
            {printProperty(
              "Connected Account",
              accounts && accounts.length > 0 ? `${accounts[0].slice(0, 6)}...${accounts[0].slice(-4)}` : "No account"
            )}
          </div>
          <div>
            {printProperty("Signer Address", ethersSigner ? `${ethersSigner.address.slice(0, 6)}...${ethersSigner.address.slice(-4)}` : "No signer")}
            {printProperty("Contract Address", pet.contractAddress ? `${pet.contractAddress.slice(0, 6)}...${pet.contractAddress.slice(-4)}` : "N/A")}
          </div>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className={`${cardClass} p-6`}>
          <h2 className={titleClass}>🔐 FHEVM Status</h2>
          {printProperty("Instance Status", fhevmInstance ? "✅ Ready" : "⏳ Loading...")}
          {printProperty("Connection State", fhevmStatus)}
          {printProperty("Error", fhevmError ?? "✅ No errors")}
        </div>
        <div className={`${cardClass} p-6`}>
          <h2 className={titleClass}>📊 Pet Status</h2>
          {printProperty("System Busy", pet.busy)}
          {printProperty("Pet Token ID", pet.tokenId ?? "Not minted yet")}
          {printProperty("Is Deployed", pet.isDeployed)}
        </div>
      </div>

      {/* Mint Pet Section */}
      <div className={`${cardClass} p-6`}>
        <h2 className={titleClass}>✨ Create Your Digital Pet</h2>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Species</label>
            <input 
              className={inputClass}
              placeholder="e.g., Cat, Dog, Dragon"
              value={species} 
              onChange={(e) => setSpecies(e.target.value)} 
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Appearance</label>
            <input 
              className={inputClass}
              placeholder="e.g., Gray, Fluffy, Striped"
              value={appearance} 
              onChange={(e) => setAppearance(e.target.value)} 
            />
          </div>
          <button 
            className={buttonClassBlue} 
            disabled={!pet.canMint} 
            onClick={() => pet.mint(species, appearance)}
          >
            🎨 Mint Pet
          </button>
        </div>
      </div>

      {/* Encrypted Attributes */}
      <div className={`${cardClass} p-6`}>
        <h2 className={titleClass}>🔒 Encrypted Attributes (Handles)</h2>
        <div className="space-y-2 mb-4">
          {printProperty("Level Handle", pet.handles.level ?? "Not available")}
          {printProperty("Hunger Handle", pet.handles.hunger ?? "Not available")}
          {printProperty("Experience Handle", pet.handles.exp ?? "Not available")}
        </div>
        <div className="flex gap-3">
          <button 
            className={buttonClassOutlineBlue} 
            disabled={!pet.canReadAttributes} 
            onClick={pet.refreshAttributes}
          >
            🔄 Refresh Handles
          </button>
          <button 
            className={buttonClassPink} 
            disabled={!pet.canDecrypt} 
            onClick={pet.decryptAttributes}
          >
            🔓 Decrypt Values
          </button>
        </div>
      </div>

      {/* Decrypted Values */}
      <div className={`${cardClass} p-6 bg-gradient-to-br from-blue-50 to-pink-50`}>
        <h2 className={titleClass}>📈 Decrypted Attribute Values</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg p-4 shadow">
            <div className="text-sm font-semibold text-gray-600 mb-1">Level</div>
            <div className="text-3xl font-bold text-blue-600">
              {pet.clears.level ? String(pet.clears.level.clear) : "🔒 Encrypted"}
            </div>
          </div>
          <div className="bg-white rounded-lg p-4 shadow">
            <div className="text-sm font-semibold text-gray-600 mb-1">Hunger</div>
            <div className="text-3xl font-bold text-pink-600">
              {pet.clears.hunger ? String(pet.clears.hunger.clear) : "🔒 Encrypted"}
            </div>
          </div>
          <div className="bg-white rounded-lg p-4 shadow">
            <div className="text-sm font-semibold text-gray-600 mb-1">Experience</div>
            <div className="text-3xl font-bold text-purple-600">
              {pet.clears.exp ? String(pet.clears.exp.clear) : "🔒 Encrypted"}
            </div>
          </div>
        </div>
      </div>

      {/* Operations */}
      <div className={`${cardClass} p-6`}>
        <h2 className={titleClass}>🎮 Pet Operations</h2>
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Amount</label>
            <input 
              className={`${inputClass} w-32`}
              type="number" 
              min="1"
              value={amount} 
              onChange={(e) => setAmount(Number(e.target.value))} 
            />
          </div>
          <div className="flex gap-3 flex-wrap">
            <button 
              className={buttonClassBlue} 
              disabled={!pet.canOperate} 
              onClick={() => pet.operate("feed", amount)}
              title="Decrease hunger level"
            >
              🍖 Feed
            </button>
            <button 
              className={buttonClassPink} 
              disabled={!pet.canOperate} 
              onClick={() => pet.operate("wash", amount)}
              title="Keep your pet clean"
            >
              🛁 Wash
            </button>
            <button 
              className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-purple-500 to-purple-600 px-6 py-3 font-semibold text-white shadow-md transition-all duration-200 hover:from-purple-600 hover:to-purple-700 hover:shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed" 
              disabled={!pet.canOperate} 
              onClick={() => pet.operate("train", amount)}
              title="Increase experience and level"
            >
              💪 Train
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      {pet.message && (
        <div className={`${cardClass} p-6 bg-gradient-to-r from-blue-50 to-pink-50 border-l-4 border-blue-500`}>
          <h2 className="font-semibold text-gray-800 text-lg mb-2">📢 System Message</h2>
          <p className="text-gray-700 font-medium">{pet.message}</p>
        </div>
      )}
    </div>
  );
};

function printProperty(name: string, value: unknown) {
  let displayValue: string;
  if (typeof value === "boolean") {
    return printBooleanProperty(name, value);
  } else if (typeof value === "string" || typeof value === "number") {
    displayValue = String(value);
  } else if (typeof value === "bigint") {
    displayValue = String(value);
  } else if (value === null) {
    displayValue = "null";
  } else if (value === undefined) {
    displayValue = "undefined";
  } else if (value instanceof Error) {
    displayValue = value.message;
  } else {
    displayValue = JSON.stringify(value);
  }
  return (
    <p className="text-black">
      {name}: <span className="font-mono font-semibold text-black">{displayValue}</span>
    </p>
  );
}

function printBooleanProperty(name: string, value: boolean) {
  if (value) {
    return (
      <p className="text-black">
        {name}: <span className="font-mono font-semibold text-green-500">true</span>
      </p>
    );
  }
  return (
    <p className="text-black">
      {name}: <span className="font-mono font-semibold text-red-500">false</span>
    </p>
  );
}


