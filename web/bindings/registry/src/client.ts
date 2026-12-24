import {Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address} from '@stellar/stellar-sdk';

export interface Client {
  record(args: { batch_id: Uint8Array; record_digest: Uint8Array }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  initialize(args: { admin: string | Address; verifier_id: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  is_recorded(args: { record_digest: Uint8Array }, options?: MethodOptions): Promise<AssembledTransaction<boolean>>;
}

export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAAAAAAAAAAAAAGcmVjb3JkAAAAAAACAAAAAAAAAAhiYXRjaF9pZAAAA+4AAAAgAAAAAAAAAA1yZWNvcmRfZGlnZXN0AAAAAAAD7gAAACAAAAAA", "AAAAAAAAAAAAAAAKaW5pdGlhbGl6ZQAAAAAAAgAAAAAAAAAFYWRtaW4AAAAAAAATAAAAAAAAAAt2ZXJpZmllcl9pZAAAAAATAAAAAA==", "AAAAAAAAAAAAAAALaXNfcmVjb3JkZWQAAAAAAQAAAAAAAAANcmVjb3JkX2RpZ2VzdAAAAAAAA+4AAAAgAAAAAQAAAAE=", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAEAAAAAAAAABWFkbWluAAAAAAAAEwAAAAA="]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    record : this.txFromJson<void>,  initialize : this.txFromJson<void>,  is_recorded : this.txFromJson<boolean>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

}