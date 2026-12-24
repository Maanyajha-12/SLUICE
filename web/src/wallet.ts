import {StellarWalletsKit as kit,Networks} from '@creit.tech/stellar-wallets-kit'
import {FreighterModule} from '@creit.tech/stellar-wallets-kit/modules/freighter'
kit.init({network:Networks.TESTNET,modules:[new FreighterModule()]})
export async function toggle(wallet:string){
 if(wallet){await kit.disconnect();return ''}
 return (await kit.authModal()).address
}
