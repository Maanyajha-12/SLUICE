# Stellar testnet, 2026-12-23

Single-app Groth16 instance using [the committed key](../circuits/primary/build/vk.json).

Contract CBEZNJK5YALLRJEER2ZEYFTJIPOKOELJA2ITEUSLUTWVFEZIQMKJVKA7

- [Upload](https://stellar.expert/explorer/testnet/tx/a4d41eb7917f37365f53de8a3bb753596b055c3bb3e917d513486bd0e5b7ebb1)
- [Deployment](https://stellar.expert/explorer/testnet/tx/04d02bc7349291389ca9dfb847f70fa1bd24d8816f2bca525fbcfa3579808817)
- [Initialization](https://stellar.expert/explorer/testnet/tx/9e28345f1961ea4822aacbcf2ec91552402ee08cd6916370f7bc8769ad704a11)

| Input | Result | CPU instruction budget | Charged stroops |
|---|---|---:|---:|
| [Valid](https://stellar.expert/explorer/testnet/tx/e1e6b1ff078474fcb7a5f4f5cc3d98f75374744d0133b651b3d0cae72eb99786) | true | 27994364 | 10667 |
| [Replaced C](https://stellar.expert/explorer/testnet/tx/dde369886695ff98d3276f9c3857a53deb178f5842cda95ebdd1b5af48d01e29) | false | 27994364 | 10667 |

CPU is the simulation-derived instructions field in each submitted transaction envelope, read via stellar tx fetch. It is a budget, not an exact executed instruction count. Fees are the final charged amounts from stellar contract invoke --cost.

## Batch instance

Contract CAAYAWZJLBAPDC4Z6IZB5CXCKQSFR6GGOYA3MN4EUDGTXJOZ4PMAJ7ZA

- [Upload](https://stellar.expert/explorer/testnet/tx/e22753cacc9acadda1a2795906ac00dbe8bbf3141873525ca6aa57ba7459045b)
- [Deployment](https://stellar.expert/explorer/testnet/tx/dd6bcc0fc54d625cb50c79c4f7972f1a0dfb8ece0497e2ba0caa78f8c5f1560e)
- [Initialization](https://stellar.expert/explorer/testnet/tx/ab2aeb13f3eb15876737d06c8d3ae2df260f7069824b2bb0af25a4e8f84a2a92)
- [Five valid proofs](https://stellar.expert/explorer/testnet/tx/772c185ea392b7954ae31c7640cdccdabafc2709fc90e53707c4f491fe8578ac) returned true, charged 43,885 stroops. Batch ID b9f82893d7eb2264f3c5c3a7f755c3ec2538f88d0e65601c86f25119010fbccd.
- [One tampered proof in five](https://stellar.expert/explorer/testnet/tx/775c938d0a5623d3a41a3d871468562db6dc7d07859dd138ff4ae468172dae16) returned false, charged 27,576 stroops. Batch ID 9fba76c945ee891263f0dc93e7f55fa0f38f9c8ad27caba4e4e7b58dbdf1eeca.

## HTTP run

[All 20 requests and transitions](../bench/e2e.json) reached valid in batches of [eight](https://stellar.expert/explorer/testnet/tx/02cd2d7b5e5a034688703d57d65215a7046370629b9ea1ab4fa5999953d1c81e), [eight](https://stellar.expert/explorer/testnet/tx/392c3ebb42cacc52eff73bf18e054d6199768ca652bddc31c8c4da4cba6a7524) and [four](https://stellar.expert/explorer/testnet/tx/c8188e4c3b446781bf29ff1939082822f99934f7e22036d64c91ffdee98d4f93). Used 16 different proofs then repeated four. CPU comes from simulation and fees from transaction results.

## Registry

Contract CCRIV5U7PDMGBYSVQQOE6YRFIIZZ4DN4PERMM6FDMDMOKZJ77QELUESW

[Deployment](https://stellar.expert/explorer/testnet/tx/1ef24f6221bafd68689a0f9dead8313119dbc5c66066d6212b0155b2d55267b6) and [initialization](https://stellar.expert/explorer/testnet/tx/6b0d2dcba90b16b15d49df9f1f8c09dcac64876a3e34b32189a5e932e93c42e1) preceded the [record_added event](https://stellar.expert/explorer/testnet/tx/de5e6184140b8f075b5f326178ee6cb07ef5daf8f70525c8bbe1e791657a400e) for the five-proof batch above. Read-only is_recorded returned true for digest 1c7c3c9bf3e285081739cf2be29350646e11621b02fcffb5566901f82259a65f.
The [console run](../bench/console.json) submitted eight valid proofs followed by eight containing one altered proof. The second batch isolated one rejection and seven valid siblings.

## Combined deployment on 2026-12-25

The default demo continues to use the original contracts. This independent testnet run used the published proof fixtures.

- Verifier id `CCSIBN6HZWPFDKHBBPNIIW5QB3DY7KEDOB7DUP7VTKGYFCN3FC3GAU4V`
- Registry id `CDGNEFISKKHIC6JSIGY5BLSJ3252BB2LFAYSQQCRMUEY2DUTST22XUFT`
- Batch id `a0428d2dd946f4ca07745575b20986ced204acb9b8e8f8de9ba568c301a9e80b`
- Record digest `7cc67fdf3c7fd7340d8d4cf6c5a210568a4e3ec510fe5e96af1fadc67f3fc3b9`

- [Verifier deployment · b245a4d50bf03f626dc99d777c040410a48d1c450e35a9ef90f6a38169e944e7](https://stellar.expert/explorer/testnet/tx/b245a4d50bf03f626dc99d777c040410a48d1c450e35a9ef90f6a38169e944e7)
- [Verifier initialization · e11756a7c983f89a6a5576cb8eb73f1811995822e7156bc3ba3ac074d67cb771](https://stellar.expert/explorer/testnet/tx/e11756a7c983f89a6a5576cb8eb73f1811995822e7156bc3ba3ac074d67cb771)
- [Valid proof · 633a8566372a9834f2685f37a75adc06d78bbed014014083dd6d67c5bc50a7ec](https://stellar.expert/explorer/testnet/tx/633a8566372a9834f2685f37a75adc06d78bbed014014083dd6d67c5bc50a7ec)
- [Tampered proof · a2576f39fd956971a27f74c058515ec4ef57da7077b005cbb8172291dc5af8d1](https://stellar.expert/explorer/testnet/tx/a2576f39fd956971a27f74c058515ec4ef57da7077b005cbb8172291dc5af8d1)
- [Verified batch · 04c990d97c027663199a612e5411160a35d09840d0b7f577ddef16f36e6dc32e](https://stellar.expert/explorer/testnet/tx/04c990d97c027663199a612e5411160a35d09840d0b7f577ddef16f36e6dc32e)
- [Rejected batch · 9fe12d609416c3a5869396c539ac2b442c1c470dff740aeee0f1126266151dc7](https://stellar.expert/explorer/testnet/tx/9fe12d609416c3a5869396c539ac2b442c1c470dff740aeee0f1126266151dc7)
- [Registry deployment · 726cf8f33ff750f8cd0735f9230fd4d61ea477b9426a07010f971441b06afa61](https://stellar.expert/explorer/testnet/tx/726cf8f33ff750f8cd0735f9230fd4d61ea477b9426a07010f971441b06afa61)
- [Registry initialization · 5adf92739357374d9918f5a6c74d24a33b94f22ef25ac3aeae6ebe66fd7803ea](https://stellar.expert/explorer/testnet/tx/5adf92739357374d9918f5a6c74d24a33b94f22ef25ac3aeae6ebe66fd7803ea)
- [Record call · 1cef5a7b1642bc7c1e115249d0423096e4cde5b7dda9fb752982739922571a0c](https://stellar.expert/explorer/testnet/tx/1cef5a7b1642bc7c1e115249d0423096e4cde5b7dda9fb752982739922571a0c)

## Phase 7 multiplication test circuit

2026-12-25 · SLUICE verified proofs from [JonathanOkz/soroban-groth16-verifier’s published circuit](https://github.com/JonathanOkz/soroban-groth16-verifier/tree/4405f23f7f8b91d03aaa12046345f2e51c8c03c4) on Stellar testnet. This is a **test circuit, not an external integration**. Sealstep links the multiplication demo as a feasibility check. Its proposed gold workflow and Shielded Protocol are outside this demonstration. No partnership is implied.

Separate verifier `CAGFFGFXW6U7BECOBFERNFWU5QIBHAEY3W4UV264LE2DNF7BBZCXK4TK`. The [receipts](../adapters/secondary/testnet.json) include the batch IDs and isolation tree. Both samples came from the pinned source. For the negative control we supplied the first public input to the second proof. A false contract return is a successful transaction with a rejected proof or batch.

- [Deployment · 6875e65812f67f6e6072a65a6339100c6e86f07c1d7d84f115bbb68556360ed5](https://stellar.expert/explorer/testnet/tx/6875e65812f67f6e6072a65a6339100c6e86f07c1d7d84f115bbb68556360ed5)
- [Initialization · 8d0416e0b566e0d64457d93a46e40143b529a94b08ebab8dc2477f520e7d261c](https://stellar.expert/explorer/testnet/tx/8d0416e0b566e0d64457d93a46e40143b529a94b08ebab8dc2477f520e7d261c)
- [Published pair accepted · 867b555ca133ca5ce6c2ab94b79586dbd704ff451a3fca605c0c911bfc36964a](https://stellar.expert/explorer/testnet/tx/867b555ca133ca5ce6c2ab94b79586dbd704ff451a3fca605c0c911bfc36964a)
- [Altered pair rejected · d9161896f4a90c16108905988806c12913379ba00c39fd15c63183a7ba35ecd2](https://stellar.expert/explorer/testnet/tx/d9161896f4a90c16108905988806c12913379ba00c39fd15c63183a7ba35ecd2)
- [Unchanged sibling accepted · 9752ab405adf7ffee5b8361dc47caab84cf89da36be7fbb67ca0a15ea0296a3e](https://stellar.expert/explorer/testnet/tx/9752ab405adf7ffee5b8361dc47caab84cf89da36be7fbb67ca0a15ea0296a3e)
- [Mismatched sibling rejected · 3fda102fe2fd273be7333890567f2ab0ac76be75e3dfd53d7bbc762d60e451a8](https://stellar.expert/explorer/testnet/tx/3fda102fe2fd273be7333890567f2ab0ac76be75e3dfd53d7bbc762d60e451a8)
