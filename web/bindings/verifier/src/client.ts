import {VerifyingKey, Error, Proof, ContractEvent} from './types.js';
import {Result, Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address, xdr} from '@stellar/stellar-sdk';

export interface Client {
  initialize(args: { admin: string | Address; vk: VerifyingKey }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  verify_one(args: { proof: Proof; public_inputs: Array<Uint8Array> }, options?: MethodOptions): Promise<AssembledTransaction<boolean>>;
  is_verified(args: { batch_id: Uint8Array }, options?: MethodOptions): Promise<AssembledTransaction<boolean>>;
  verify_batch(args: { proofs: Array<Proof>; public_inputs: Array<Array<Uint8Array>>; batch_id: Uint8Array }, options?: MethodOptions): Promise<AssembledTransaction<boolean>>;
}

export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAAAwAAAAAAAAALSW5pdGlhbGl6ZWQAAAAAAQAAAAAAAAAKSW52YWxpZEtleQAAAAAAAgAAAAAAAAAKV3JvbmdBZG1pbgAAAAAAAw==", "AAAAAQAAAAAAAAAAAAAABVByb29mAAAAAAAAAwAAAAAAAAABYQAAAAAAA+4AAABAAAAAAAAAAAFiAAAAAAAD7gAAAIAAAAAAAAAAAWMAAAAAAAPuAAAAQA==", "AAAAAQAAAAAAAAAAAAAADFZlcmlmeWluZ0tleQAAAAUAAAAAAAAABWFscGhhAAAAAAAD7gAAAEAAAAAAAAAABGJldGEAAAPuAAAAgAAAAAAAAAAFZGVsdGEAAAAAAAPuAAAAgAAAAAAAAAAFZ2FtbWEAAAAAAAPuAAAAgAAAAAAAAAACaWMAAAAAA+oAAAPuAAAAQA==", "AAAABQAAAAAAAAAAAAAADUJhdGNoVmVyaWZpZWQAAAAAAAABAAAADmJhdGNoX3ZlcmlmaWVkAAAAAAACAAAAAAAAAAhiYXRjaF9pZAAAA+4AAAAgAAAAAQAAAAAAAAAFY291bnQAAAAAAAAEAAAAAAAAAAI=", "AAAAAAAAAAAAAAAKaW5pdGlhbGl6ZQAAAAAAAgAAAAAAAAAFYWRtaW4AAAAAAAATAAAAAAAAAAJ2awAAAAAH0AAAAAxWZXJpZnlpbmdLZXkAAAABAAAD6QAAAAIAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAAAAAAAKdmVyaWZ5X29uZQAAAAAAAgAAAAAAAAAFcHJvb2YAAAAAAAfQAAAABVByb29mAAAAAAAAAAAAAA1wdWJsaWNfaW5wdXRzAAAAAAAD6gAAA+4AAAAgAAAAAQAAAAE=", "AAAAAAAAAAAAAAALaXNfdmVyaWZpZWQAAAAAAQAAAAAAAAAIYmF0Y2hfaWQAAAPuAAAAIAAAAAEAAAAB", "AAAAAAAAAAAAAAAMdmVyaWZ5X2JhdGNoAAAAAwAAAAAAAAAGcHJvb2ZzAAAAAAPqAAAH0AAAAAVQcm9vZgAAAAAAAAAAAAANcHVibGljX2lucHV0cwAAAAAAA+oAAAPqAAAD7gAAACAAAAAAAAAACGJhdGNoX2lkAAAD7gAAACAAAAABAAAAAQ==", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAEAAAAAAAAABWFkbWluAAAAAAAAEwAAAAA="]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    initialize : this.txFromJson<Result<null, Error>>,  verify_one : this.txFromJson<boolean>,  is_verified : this.txFromJson<boolean>,  verify_batch : this.txFromJson<boolean>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

  /**
   * Parse a raw contract event (topics + data) into a typed {@link ContractEvent}.
   */
  parseEvent(topics: xdr.ScVal[] | string[], data: xdr.ScVal | string): ContractEvent | undefined {
    return this.spec.parseEvent(topics, data) as ContractEvent | undefined;
  }
  /**
   * Build a topics filter row for the "BatchVerified" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  batchVerifiedEventFilter(topicValues?: { batch_id?: Uint8Array }): string[] {
    return this.spec.eventTopicFilter("BatchVerified", topicValues);
  }
}