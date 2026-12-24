pragma circom 2.2.3;
include "../node_modules/circomlib/circuits/poseidon.circom";

template Check(n) {
    signal input inputs[n];
    signal input expected;
    component h = Poseidon(n);
    for (var i = 0; i < n; i++) h.inputs[i] <== inputs[i];
    h.out === expected;
}
