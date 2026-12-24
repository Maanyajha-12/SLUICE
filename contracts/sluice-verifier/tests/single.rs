use soroban_sdk::{xdr::ToXdr, testutils::Events as _};
use serde_json::Value;
use sluice_verifier::{Proof, Verifier, VerifierClient, VerifyingKey};
use soroban_sdk::{testutils::Address as _, vec, Address, BytesN, Env};

fn decode<const N: usize>(e: &Env, v: &Value) -> BytesN<N> {
    BytesN::from_array(e, &hex::decode(v.as_str().unwrap()).unwrap().try_into().unwrap())
}

#[test]
fn verifies_snarkjs_and_rejects_bad_inputs() {
    let e = Env::default();
    // MOCK admin authorization in this native test only.
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let id = e.register(Verifier, (&admin,));
    let client = VerifierClient::new(&e, &id);
    // SIMULATED records, real Groth16 proof.
    let data: Value = serde_json::from_str(include_str!("simulated.json")).unwrap();
    let k = &data["key"];
    let vk = VerifyingKey {
        alpha: decode(&e, &k["alpha"]),
        beta: decode(&e, &k["beta"]),
        gamma: decode(&e, &k["gamma"]),
        delta: decode(&e, &k["delta"]),
        ic: vec![&e, decode(&e, &k["ic"][0]), decode(&e, &k["ic"][1])],
    };
    client.initialize(&admin, &vk);
    assert!(client.try_initialize(&admin, &vk).is_err());
    let p = &data["proof"];
    let mut proof = Proof {
        a: decode(&e, &p["a"]), b: decode(&e, &p["b"]), c: decode(&e, &p["c"]),
    };
    let inputs = vec![&e, decode(&e, &data["inputs"][0])];
    assert!(client.verify_one(&proof, &inputs));
    assert!(!client.verify_one(&proof, &vec![&e]));
    assert!(!client.verify_one(&proof, &vec![&e, BytesN::from_array(&e, &[255;32])]));
    proof.c = decode(&e, &data["bad"]["c"]);
    assert!(!client.verify_one(&proof, &inputs));
    proof.c = decode(&e, &p["c"]);
    proof.a = BytesN::from_array(&e, &[0;64]);
    assert!(!client.verify_one(&proof, &inputs));
    // Both limbs encode one, within the field, but (1,1) is off the G1 curve.
    let mut off_curve = [0u8; 64];
    off_curve[31] = 1;
    off_curve[63] = 1;
    proof.a = BytesN::from_array(&e, &off_curve);
    assert!(!client.verify_one(&proof, &inputs));
    proof.a = decode(&e, &p["a"]);
    proof.b = BytesN::from_array(&e, &[1;128]);
    assert!(!client.verify_one(&proof, &inputs));
}

#[test]
fn batch_matches_individual_verification() {
    let e = Env::default();
    // MOCK admin authorization. SIMULATED records with real proofs.
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let id = e.register(Verifier, (&admin,));
    let client = VerifierClient::new(&e, &id);
    let data: Value = serde_json::from_str(include_str!("simulated.json")).unwrap();
    let k = &data["key"];
    let mut vk = VerifyingKey {
        alpha: decode(&e, &k["alpha"]), beta: decode(&e, &k["beta"]),
        gamma: decode(&e, &k["gamma"]), delta: decode(&e, &k["delta"]),
        ic: vec![&e, decode(&e, &k["ic"][0]), decode(&e, &k["ic"][1])],
    };
    client.initialize(&admin, &vk);
    let rows: Value = serde_json::from_str(include_str!("batch.json")).unwrap();
    let mut proofs = vec![&e];
    let mut inputs = vec![&e];
    let key = |i| BytesN::from_array(&e, &[i;32]);
    assert!(!client.verify_batch(&proofs, &inputs, &key(0)));
    for i in 0..16 {
        let p = &rows["proofs"][i];
        let proof = Proof {
            a: decode(&e, &p["a"]), b: decode(&e, &p["b"]), c: decode(&e, &p["c"]),
        };
        let xs = vec![&e, decode(&e, &rows["inputs"][i][0])];
        assert!(client.verify_one(&proof, &xs));
        proofs.push_back(proof);
        inputs.push_back(xs);
        if [2,5,16].contains(&(i+1)) {
            let batch = key(i as u8+1);
            assert!(client.verify_batch(&proofs, &inputs, &batch));
            assert_eq!(e.events().all().events().len(), 1);
            assert!(client.is_verified(&batch));
        }
        if i == 4 {
            let mut changed = proofs.clone();
            let mut bad = proofs.get(0).unwrap();
            bad.c = proofs.get(1).unwrap().c;
            changed.set(0, bad.clone());
            assert!(!client.verify_batch(&changed, &inputs, &key(0)));
            bad.a = BytesN::from_array(&e, &[0;64]);
            changed.set(0, bad);
            assert!(!client.verify_batch(&changed, &inputs, &key(0)));
            changed.set(0, proofs.get(1).unwrap());
            assert!(client.verify_batch(&changed, &inputs, &key(7)));
            let mut altered = inputs.clone();
            altered.set(0, vec![&e, key(1)]);
            assert!(!client.verify_batch(&proofs, &altered, &key(0)));
            altered.pop_back();
            assert!(!client.verify_batch(&proofs, &altered, &key(0)));
            let other = e.register(Verifier, (&admin,));
            let wrong = VerifierClient::new(&e, &other);
            let digest = |key: &VerifyingKey| e.crypto().sha256(&key.clone().to_xdr(&e)).to_bytes();
            let expected = digest(&vk);
            vk.alpha = vk.ic.get(1).unwrap();
            assert_ne!(digest(&vk), expected);
            wrong.initialize(&admin, &vk);
            assert!(!wrong.verify_batch(&proofs, &inputs, &key(0)));
            assert!(e.events().all().events().is_empty());
            assert!(!wrong.is_verified(&key(0)));
        }
    }
    for _ in 16..33 {
        proofs.push_back(proofs.get(0).unwrap());
        inputs.push_back(inputs.get(0).unwrap());
    }
    assert!(!client.verify_batch(&proofs, &inputs, &key(0)));
    assert!(!client.is_verified(&key(0)));
}
