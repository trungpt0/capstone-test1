import { MerkleTree } from "merkletreejs";
import keccak256 from "keccak256";
import fs from "fs";

const whitelist = [
    "0x50F3db97582354B3724Ebb64256975F2303B2Fec",
    "0x1b5641E16e198901AC53707dA307fD610bb5F923",
    "0xCCb5d94A494dF5EFfAA168c0B2B920720eA8AaFE",
];

const leaves = whitelist.map(addr => keccak256(addr.toLowerCase()));
const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });

const merkleRoot = tree.getHexRoot();
console.log("Merkle Root:", merkleRoot);

fs.writeFileSync("whitelist.json", JSON.stringify({
  whitelist,
  merkleRoot,
  proofs: whitelist.map(addr => ({
    address: addr,
    proof: tree.getHexProof(keccak256(addr.toLowerCase())),
  }))
}, null, 2));