use serde_json::Value;
use sluice_verifier::{Proof, Verifier, VerifierClient, VerifyingKey};
use soroban_sdk::{testutils::Address as _, vec, Address, BytesN, Env};

fn decode<const N: usize>(e: &Env, v: &Value) -> BytesN<N> {
    BytesN::from_array(e, &hex::decode(v.as_str().unwrap()).unwrap().try_into().unwrap())
}

#[test]
fn published_multiplier_samples() {
    let e = Env::default();
    e.mock_all_auths(); // MOCK initialization authorization only
    let admin = Address::generate(&e);
    let id = e.register(Verifier, (&admin,));
    let client = VerifierClient::new(&e, &id);
    let data: Value = serde_json::from_str(include_str!("../../../adapters/secondary/samples.json")).unwrap();
    let k = &data["key"];
    let vk = VerifyingKey {
        alpha: decode(&e, &k["alpha"]), beta: decode(&e, &k["beta"]),
        gamma: decode(&e, &k["gamma"]), delta: decode(&e, &k["delta"]),
        ic: vec![&e, decode(&e, &k["ic"][0]), decode(&e, &k["ic"][1])],
    };
    client.initialize(&admin, &vk);
    let mut proofs = vec![&e];
    let mut inputs = vec![&e];
    for row in data["samples"].as_array().unwrap() {
        let p = &row["proof"];
        let proof = Proof { a: decode(&e,&p["a"]), b: decode(&e,&p["b"]), c: decode(&e,&p["c"]) };
        let xs = vec![&e, decode(&e,&row["public_inputs"][0])];
        assert!(client.verify_one(&proof, &xs));
        proofs.push_back(proof);
        inputs.push_back(xs);
    }
    assert_eq!(proofs.len(), 2);
    assert!(client.verify_batch(&proofs,&inputs,&BytesN::from_array(&e,&[1;32])));
    inputs.set(1, inputs.get(0).unwrap());
    assert!(!client.verify_batch(&proofs,&inputs,&BytesN::from_array(&e,&[2;32])));
}
