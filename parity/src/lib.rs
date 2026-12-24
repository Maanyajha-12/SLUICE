#[cfg(test)]
mod tests {
    use serde_json::Value;
    use soroban_sdk::{Bytes, Env, Symbol, U256, Vec};

    fn scalar(env: &Env, value: &Value) -> U256 {
        let data = hex::decode(value.as_str().unwrap().strip_prefix("0x").unwrap()).unwrap();
        U256::from_be_bytes(env, &Bytes::from_slice(env, &data))
    }

    fn row(env: &Env, values: &[Value]) -> Vec<U256> {
        let mut result = Vec::new(env);
        for value in values {
            result.push_back(scalar(env, value));
        }
        result
    }

    fn matches(vector: &Value, params: &Value) -> bool {
        let env = Env::default();
        let inputs = vector["inputs"].as_array().unwrap();
        let t = inputs.len() + 1;
        let mut state = soroban_sdk::vec![&env, U256::from_u32(&env, 0)];
        for x in inputs {
            state.push_back(scalar(&env, x));
        }
        let mut mds = Vec::new(&env);
        for r in params["M"][t-2].as_array().unwrap() {
            mds.push_back(row(&env, r.as_array().unwrap()));
        }
        let mut constants = Vec::new(&env);
        for r in params["C"][t-2].as_array().unwrap().chunks(t) {
            constants.push_back(row(&env, r));
        }
        let out = env.crypto_hazmat().poseidon_permutation(
            &state, Symbol::new(&env, "BN254"), t as u32, 5, 8,
            if t == 3 { 57 } else { 56 }, &mds, &constants,
        );
        out.get(0).unwrap() == scalar(&env, &vector["expected"])
    }

    #[test]
    fn twenty_vectors_and_corruption() {
        let params: Value = serde_json::from_str(include_str!(
            "../../node_modules/circomlibjs/src/poseidon_constants.json"
        )).unwrap();
        let vectors: std::vec::Vec<Value> = serde_json::from_str(include_str!(
            "../../docs/vectors/poseidon.json"
        )).unwrap();
        assert_eq!(vectors.len(), 20);
        for n in [2, 3] {
            let rows: std::vec::Vec<_> = vectors.iter()
                .filter(|v| v["inputs"].as_array().unwrap().len() == n).collect();
            assert_eq!(rows.len(), 10);
            for v in &rows {
                assert!(matches(v, &params));
            }
            let mut corrupt = rows[0].clone();
            corrupt["expected"] = Value::String(format!("0x{:064x}", 0));
            assert!(!matches(&corrupt, &params));
        }
    }
}
