// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, externalEuint32, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title DigitalPet - A privacy-preserving on-chain pet using Zama FHEVM
/// @notice Stores pet attributes encrypted and performs updates in ciphertext.
contract DigitalPet is ERC721, Ownable, SepoliaConfig {
    struct PetPublicInfo {
        string species; // public
        string appearance; // public
        uint256 createdAt; // public
    }

    // --- token id counter (starts at 1) ---
    uint256 private _nextTokenId = 1;

    // --- public metadata ---
    mapping(uint256 => PetPublicInfo) private _petPublicInfo;

    // --- encrypted attributes ---
    mapping(uint256 => euint32) private _level;   // starts at 1
    mapping(uint256 => euint32) private _hunger;  // 0..100, starts at 50 (lower is better)
    mapping(uint256 => euint32) private _exp;     // experience, starts at 0

    // --- action hashes for on-chain proof of evolution without leaking details ---
    mapping(uint256 => bytes32[]) private _actionHashes;

    event PetMinted(uint256 indexed tokenId, address indexed owner);
    event PetAction(uint256 indexed tokenId, bytes32 indexed action, bytes32 actionHash);

    error NotOwner();
    error InvalidTokenId();
    error AlreadyMinted();

    constructor() ERC721("DigitalPet", "DPET") Ownable(msg.sender) {}

    // --- internal helpers ---
    function _existsToken(uint256 tokenId) internal view returns (bool) {
        return tokenId > 0 && tokenId < _nextTokenId;
    }

    function _onlyOwnerOf(uint256 tokenId) internal view {
        if (!_existsToken(tokenId)) revert InvalidTokenId();
        if (ownerOf(tokenId) != msg.sender) revert NotOwner();
    }

    function _recordAction(uint256 tokenId, bytes32 action) internal {
        bytes32 h = keccak256(abi.encodePacked(action, tokenId, msg.sender, block.timestamp));
        _actionHashes[tokenId].push(h);
        emit PetAction(tokenId, action, h);
    }

    // --- mint ---
    function mintPet(string calldata species, string calldata appearance) external returns (uint256 tokenId) {
        tokenId = _nextTokenId++;
        _safeMint(msg.sender, tokenId);

        _petPublicInfo[tokenId] = PetPublicInfo({
            species: species,
            appearance: appearance,
            createdAt: block.timestamp
        });

        // Initialize encrypted attributes
        _level[tokenId] = FHE.asEuint32(1);
        _hunger[tokenId] = FHE.asEuint32(50);
        _exp[tokenId] = FHE.asEuint32(0);

        // Allow re-use and user decrypt
        FHE.allowThis(_level[tokenId]);
        FHE.allowThis(_hunger[tokenId]);
        FHE.allowThis(_exp[tokenId]);
        FHE.allow(_level[tokenId], msg.sender);
        FHE.allow(_hunger[tokenId], msg.sender);
        FHE.allow(_exp[tokenId], msg.sender);

        emit PetMinted(tokenId, msg.sender);
    }

    // --- public getters ---
    function getPublicInfo(uint256 tokenId) external view returns (PetPublicInfo memory) {
        if (!_existsToken(tokenId)) revert InvalidTokenId();
        return _petPublicInfo[tokenId];
    }

    function getAttributes(uint256 tokenId) external view returns (euint32 level, euint32 hunger, euint32 exp) {
        if (!_existsToken(tokenId)) revert InvalidTokenId();
        return (_level[tokenId], _hunger[tokenId], _exp[tokenId]);
    }

    function getLevel(uint256 tokenId) external view returns (euint32) {
        if (!_existsToken(tokenId)) revert InvalidTokenId();
        return _level[tokenId];
    }

    function getHunger(uint256 tokenId) external view returns (euint32) {
        if (!_existsToken(tokenId)) revert InvalidTokenId();
        return _hunger[tokenId];
    }

    function getExp(uint256 tokenId) external view returns (euint32) {
        if (!_existsToken(tokenId)) revert InvalidTokenId();
        return _exp[tokenId];
    }

    function getActionHashesLength(uint256 tokenId) external view returns (uint256) {
        if (!_existsToken(tokenId)) revert InvalidTokenId();
        return _actionHashes[tokenId].length;
    }

    function getActionHashAt(uint256 tokenId, uint256 index) external view returns (bytes32) {
        if (!_existsToken(tokenId)) revert InvalidTokenId();
        return _actionHashes[tokenId][index];
    }

    // --- encrypted updates ---
    /// @notice Feed your pet: decreases hunger by an encrypted amount, saturating at 0.
    function feed(uint256 tokenId, externalEuint32 amount, bytes calldata proof) external {
        _onlyOwnerOf(tokenId);

        euint32 enc = FHE.fromExternal(amount, proof);

        // candidate = hunger - enc
        euint32 candidate = FHE.sub(_hunger[tokenId], enc);
        // ge = hunger >= enc
        ebool ge = FHE.ge(_hunger[tokenId], enc);
        // newHunger = ge ? candidate : 0
        euint32 newHunger = FHE.select(ge, candidate, FHE.asEuint32(0));
        _hunger[tokenId] = newHunger;

        FHE.allowThis(_hunger[tokenId]);
        FHE.allow(_hunger[tokenId], msg.sender);

        _recordAction(tokenId, bytes32("FEED"));
    }

    /// @notice Train your pet: increases exp by an encrypted amount and performs a single-step level up if threshold reached.
    function train(uint256 tokenId, externalEuint32 amount, bytes calldata proof) external {
        _onlyOwnerOf(tokenId);

        euint32 enc = FHE.fromExternal(amount, proof);
        euint32 newExp = FHE.add(_exp[tokenId], enc);
        euint32 threshold = FHE.asEuint32(100);

        // shouldLevelUp = newExp >= 100
        ebool shouldLevelUp = FHE.ge(newExp, threshold);

        // expAfter = shouldLevelUp ? newExp - 100 : newExp
        euint32 expAfter = FHE.select(shouldLevelUp, FHE.sub(newExp, threshold), newExp);
        _exp[tokenId] = expAfter;

        // levelAfter = shouldLevelUp ? level + 1 : level
        euint32 levelAfter = FHE.select(shouldLevelUp, FHE.add(_level[tokenId], FHE.asEuint32(1)), _level[tokenId]);
        _level[tokenId] = levelAfter;

        FHE.allowThis(_exp[tokenId]);
        FHE.allowThis(_level[tokenId]);
        FHE.allow(_exp[tokenId], msg.sender);
        FHE.allow(_level[tokenId], msg.sender);

        _recordAction(tokenId, bytes32("TRAIN"));
    }

    /// @notice Wash your pet: decreases hunger by an encrypted amount (like feed), preserving privacy.
    function wash(uint256 tokenId, externalEuint32 amount, bytes calldata proof) external {
        _onlyOwnerOf(tokenId);

        euint32 enc = FHE.fromExternal(amount, proof);
        euint32 candidate = FHE.sub(_hunger[tokenId], enc);
        ebool ge = FHE.ge(_hunger[tokenId], enc);
        euint32 newHunger = FHE.select(ge, candidate, FHE.asEuint32(0));
        _hunger[tokenId] = newHunger;

        FHE.allowThis(_hunger[tokenId]);
        FHE.allow(_hunger[tokenId], msg.sender);

        _recordAction(tokenId, bytes32("WASH"));
    }
}


