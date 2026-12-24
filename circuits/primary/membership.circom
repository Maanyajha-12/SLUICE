pragma circom 2.2.3;
include "../../node_modules/circomlib/circuits/poseidon.circom";
include "../../node_modules/circomlib/circuits/bitify.circom";

// Public root: BN254 scalar committing to the complete tree.
// Private leafKey: BN254 scalar identifying the holder.
// Private balance: unsigned 64-bit amount.
// Private pathElements: depth sibling scalars, bottom first.
// Private pathIndices: depth bits, 1 when the current node is on the right.
template Membership(depth) {
    signal input root;
    signal input leafKey;
    signal input balance;
    signal input pathElements[depth];
    signal input pathIndices[depth];

    component range = Num2Bits(64);
    range.in <== balance;
    component leaf = Poseidon(2);
    leaf.inputs[0] <== leafKey;
    leaf.inputs[1] <== balance;
    signal node[depth+1];
    signal swap[depth];
    component parent[depth];
    node[0] <== leaf.out;
    for (var i = 0; i < depth; i++) {
        pathIndices[i] * (1-pathIndices[i]) === 0;
        swap[i] <== pathIndices[i] * (pathElements[i]-node[i]);
        parent[i] = Poseidon(2);
        parent[i].inputs[0] <== node[i]+swap[i];
        parent[i].inputs[1] <== pathElements[i]-swap[i];
        node[i+1] <== parent[i].out;
    }
    node[depth] === root;
}
component main {public [root]} = Membership(8);
