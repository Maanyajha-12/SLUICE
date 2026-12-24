#![no_std]
use soroban_sdk::{contract,contractclient,contractevent,contractimpl,symbol_short,Address,BytesN,Env};

#[contractclient(name="VerifierClient")]
pub trait Verify {
    fn is_verified(env: Env, batch_id: BytesN<32>) -> bool;
}

#[contractevent(topics=["record_added"])]
pub struct RecordAdded {
    #[topic]
    pub record_digest: BytesN<32>,
    pub batch_id: BytesN<32>,
}

#[contract]
pub struct Registry;

#[contractimpl]
impl Registry {
    pub fn __constructor(env: Env, admin: Address) {
        env.storage().instance().set(&symbol_short!("admin"), &admin);
    }

    pub fn initialize(env: Env, admin: Address, verifier_id: Address) {
        let s = env.storage().instance();
        assert_eq!(s.get(&symbol_short!("admin")), Some(admin.clone()));
        admin.require_auth();
        assert!(!s.has(&symbol_short!("verifier")));
        s.set(&symbol_short!("verifier"), &verifier_id);
    }

    pub fn record(env: Env, batch_id: BytesN<32>, record_digest: BytesN<32>) {
        let s = env.storage().instance();
        let admin: Address = s.get(&symbol_short!("admin")).unwrap();
        admin.require_auth();
        let verifier: Address = s.get(&symbol_short!("verifier")).unwrap();
        assert!(VerifierClient::new(&env, &verifier).is_verified(&batch_id));
        env.storage().persistent().set(&record_digest, &batch_id);
        RecordAdded { record_digest, batch_id }.publish(&env);
    }

    pub fn is_recorded(env: Env, record_digest: BytesN<32>) -> bool {
        env.storage().persistent().has(&record_digest)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::testutils::Address as _;

    // MOCK verifier accepts only the fixed test ID. Test auth is mocked for setup.
    #[contract]
    struct MockVerifier;
    #[contractimpl]
    impl MockVerifier {
        pub fn is_verified(env: Env, batch_id: BytesN<32>) -> bool {
            batch_id == BytesN::from_array(&env, &[1;32])
        }
    }

    #[test]
    fn requires_verified_batch_and_admin() {
        let e = Env::default();
        let admin = Address::generate(&e);
        let id = e.register(Registry, (&admin,));
        let c = RegistryClient::new(&e, &id);
        let verifier = e.register(MockVerifier, ());
        c.mock_all_auths().initialize(&admin,&verifier);
        let good = BytesN::from_array(&e,&[1;32]);
        let digest = BytesN::from_array(&e,&[2;32]);
        assert!(!c.is_recorded(&digest));
        e.set_auths(&[]);
        assert!(c.try_record(&good,&digest).is_err());
        assert!(c.mock_all_auths().try_record(&digest,&digest).is_err());
        assert!(!c.is_recorded(&digest));
        c.mock_all_auths().record(&good,&digest);
        assert!(c.is_recorded(&digest));
    }
}
