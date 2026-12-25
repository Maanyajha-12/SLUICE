import { StellarWalletsKit as kit, Networks } from '@creit.tech/stellar-wallets-kit'
import { FreighterModule } from '@creit.tech/stellar-wallets-kit/modules/freighter'
import { LobstrModule } from '@creit.tech/stellar-wallets-kit/modules/lobstr'
import { RabetModule } from '@creit.tech/stellar-wallets-kit/modules/rabet'
import { xBullModule } from '@creit.tech/stellar-wallets-kit/modules/xbull'

kit.init({
  network: Networks.TESTNET,
  modules: [new FreighterModule(), new xBullModule(), new LobstrModule(), new RabetModule()],
})

export async function toggle(wallet: string) {
  if (wallet) {
    await kit.disconnect()
    return ''
  }
  return (await kit.authModal()).address
}
