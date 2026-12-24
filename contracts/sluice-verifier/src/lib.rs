#![no_std]
use ark_bn254::{Fq, Fq2, G2Affine};
use ark_ff::PrimeField;
use soroban_sdk::{contract, contracterror, contractimpl, contracttype, symbol_short, vec,
    Address, BytesN, Env, Vec, crypto::bn254::{Bn254Fr, Bn254G1Affine as G1, Bn254G2Affine as G2}};

#[contracttype]
#[derive(Clone)]
pub struct Proof {
    pub a: BytesN<64>,
    pub b: BytesN<128>,
    pub c: BytesN<64>,
}

#[contracttype]
#[derive(Clone)]
pub struct VerifyingKey {
    pub alpha: BytesN<64>,
    pub beta: BytesN<128>,
    pub gamma: BytesN<128>,
    pub delta: BytesN<128>,
    pub ic: Vec<BytesN<64>>,
}

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    Initialized = 1,
    InvalidKey = 2,
    WrongAdmin = 3,
}

const BN254_FP_MODULUS_BE: [u8; 32] = [
    0x30, 0x64, 0x4e, 0x72, 0xe1, 0x31, 0xa0, 0x29, 0xb8, 0x50, 0x45, 0xb6, 0x81, 0x81, 0x58, 0x5d,
    0x97, 0x81, 0x6a, 0x91, 0x68, 0x71, 0xca, 0x8d, 0x3c, 0x20, 0x8c, 0x16, 0xd8, 0x7c, 0xfd, 0x47,
];
const BN254_FR_MODULUS_BE: [u8; 32] = [
    0x30, 0x64, 0x4e, 0x72, 0xe1, 0x31, 0xa0, 0x29, 0xb8, 0x50, 0x45, 0xb6, 0x81, 0x81, 0x58, 0x5d,
    0x28, 0x33, 0xe8, 0x48, 0x79, 0xb9, 0x70, 0x91, 0x43, 0xe1, 0xf5, 0x93, 0xf0, 0x00, 0x00, 0x01,
];

fn canonical(point: &[u8]) -> bool {
    point.iter().any(|b| *b != 0)
        && point.chunks_exact(32).all(|limb| limb < &BN254_FP_MODULUS_BE[..])
}

fn valid_g1(env: &Env, p: &BytesN<64>) -> bool {
    canonical(&p.to_array()) && env.crypto().bn254().g1_is_on_curve(&G1::from_bytes(p.clone()))
}

// The SDK exposes an on-curve predicate only for G1. The host pairing
// operation additionally enforces subgroup membership.
fn valid_g2(p: &BytesN<128>) -> bool {
    let b = p.to_array();
    if !canonical(&b) { return false; }
    let limb = |i: usize| Fq::from_be_bytes_mod_order(&b[i..i+32]);
    G2Affine::new_unchecked(Fq2::new(limb(32), limb(0)), Fq2::new(limb(96), limb(64))).is_on_curve()
}

#[contract]
pub struct Verifier;

#[contractimpl]
impl Verifier {
    pub fn __constructor(env: Env, admin: Address) {
        env.storage().instance().set(&symbol_short!("admin"), &admin);
    }

    pub fn initialize(env: Env, admin: Address, vk: VerifyingKey) -> Result<(), Error> {
        let store = env.storage().instance();
        if store.has(&symbol_short!("vk")) { return Err(Error::Initialized); }
        if store.get(&symbol_short!("admin")) != Some(admin.clone()) {
            return Err(Error::WrongAdmin);
        }
        admin.require_auth();
        if vk.ic.len() < 2 || !valid_g1(&env, &vk.alpha)
            || !vk.ic.iter().all(|p| valid_g1(&env, &p))
            || !valid_g2(&vk.beta) || !valid_g2(&vk.gamma) || !valid_g2(&vk.delta) {
            return Err(Error::InvalidKey);
        }
        store.set(&symbol_short!("vk"), &vk);
        Ok(())
    }

    pub fn verify_one(env: Env, proof: Proof, public_inputs: Vec<BytesN<32>>) -> bool {
        let Some(vk): Option<VerifyingKey> = env.storage().instance().get(&symbol_short!("vk"))
            else { return false; };
        if public_inputs.len() + 1 != vk.ic.len()
            || public_inputs.iter().any(|x| x.to_array() >= BN254_FR_MODULUS_BE)
            || !valid_g1(&env, &proof.a) || !valid_g1(&env, &proof.c) || !valid_g2(&proof.b) {
            return false;
        }
        let group = env.crypto().bn254();
        let mut ic = G1::from_bytes(vk.ic.get(0).unwrap());
        for (i, x) in public_inputs.iter().enumerate() {
            let base = G1::from_bytes(vk.ic.get(i as u32 + 1).unwrap());
            ic = group.g1_add(&ic, &group.g1_mul(&base, &Bn254Fr::from_bytes(x)));
        }
        group.pairing_check(
            vec![&env, -G1::from_bytes(proof.a), G1::from_bytes(vk.alpha), ic, G1::from_bytes(proof.c)],
            vec![&env, G2::from_bytes(proof.b), G2::from_bytes(vk.beta), G2::from_bytes(vk.gamma), G2::from_bytes(vk.delta)],
        )
    }
}

use soroban_sdk::{contractevent, xdr::ToXdr, Bytes, U256};
const MAX_BATCH: u32 = 32;

#[contractevent(topics = ["batch_verified"])]
pub struct BatchVerified {
    #[topic]
    pub batch_id: BytesN<32>,
    pub count: u32,
}

#[contractimpl]
impl Verifier {
    pub fn is_verified(env: Env, batch_id: BytesN<32>) -> bool {
        env.storage().persistent().has(&batch_id)
    }

    pub fn verify_batch(env: Env, proofs: Vec<Proof>, public_inputs: Vec<Vec<BytesN<32>>>,
                        batch_id: BytesN<32>) -> bool {
        let n = proofs.len();
        if n == 0 || n > MAX_BATCH || public_inputs.len() != n { return false; }
        let Some(vk): Option<VerifyingKey> = env.storage().instance().get(&symbol_short!("vk"))
            else { return false; };
        let group = env.crypto().bn254();
        // The deployed v1 domain is protocol data. Keep these bytes stable across renames.
        const V1_DOMAIN: &[u8] = &[0x46, 0x6f, 0x6c, 0x64, 0x67, 0x61, 0x74, 0x65, 0x2f, 0x47, 0x72, 0x6f, 0x74, 0x68, 0x31, 0x36, 0x2f, 0x42, 0x4e, 0x32, 0x35, 0x34, 0x2f, 0x76, 0x31];
        let mut transcript = Bytes::from_slice(&env, V1_DOMAIN);
        transcript.append(&env.crypto().sha256(&vk.clone().to_xdr(&env)).to_bytes().to_bytes());
        transcript.append(&proofs.clone().to_xdr(&env));
        transcript.append(&public_inputs.clone().to_xdr(&env));
        let modulus = U256::from_be_bytes(&env, &Bytes::from_slice(&env, &BN254_FR_MODULUS_BE));
        let mut sum = Bn254Fr::from_u256(U256::from_u32(&env, 0));
        let mut weights = Vec::new(&env);
        let mut left = Vec::new(&env);
        let mut right = Vec::new(&env);
        let mut commitments = Vec::new(&env);
        let mut cs = Vec::new(&env);
        for i in 0..n {
            let p = proofs.get(i).unwrap();
            let xs = public_inputs.get(i).unwrap();
            if xs.len()+1 != vk.ic.len() || xs.iter().any(|x| x.to_array() >= BN254_FR_MODULUS_BE)
                || !valid_g1(&env, &p.a) || !valid_g1(&env, &p.c) || !valid_g2(&p.b) {
                return false;
            }
            let mut message = transcript.clone();
            message.extend_from_slice(&i.to_be_bytes());
            let digest = env.crypto().sha256(&message).to_bytes();
            let scalar = U256::from_be_bytes(&env, &digest.to_bytes()).rem_euclid(&modulus);
            if scalar == U256::from_u32(&env, 0) { return false; }
            let weight = Bn254Fr::from_u256(scalar);
            sum = group.fr_add(&sum, &weight);
            left.push_back(group.g1_mul(&G1::from_bytes(p.a), &weight));
            right.push_back(G2::from_bytes(p.b));
            weights.push_back(weight);
            cs.push_back(G1::from_bytes(p.c));
            let mut ic = G1::from_bytes(vk.ic.get(0).unwrap());
            for (j, x) in xs.iter().enumerate() {
                let base = G1::from_bytes(vk.ic.get(j as u32+1).unwrap());
                ic = group.g1_add(&ic, &group.g1_mul(&base, &Bn254Fr::from_bytes(x)));
            }
            commitments.push_back(ic);
        }
        left.push_back(-group.g1_mul(&G1::from_bytes(vk.alpha), &sum));
        left.push_back(-group.g1_msm(commitments, weights.clone()));
        left.push_back(-group.g1_msm(cs, weights));
        right.push_back(G2::from_bytes(vk.beta));
        right.push_back(G2::from_bytes(vk.gamma));
        right.push_back(G2::from_bytes(vk.delta));
        if !group.pairing_check(left, right) { return false; }
        env.storage().persistent().set(&batch_id, &true);
        BatchVerified { batch_id, count: n }.publish(&env);
        true
    }
}
