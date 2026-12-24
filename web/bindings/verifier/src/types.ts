

    /**
 * Error Enum: Error
 */
export const Error = {
  1 : { message: "Initialized" },
  2 : { message: "InvalidKey" },
  3 : { message: "WrongAdmin" }
}

/**
 * Struct: Proof
 */
export interface Proof {
  a: Uint8Array;
  b: Uint8Array;
  c: Uint8Array;
}

/**
 * Struct: VerifyingKey
 */
export interface VerifyingKey {
  alpha: Uint8Array;
  beta: Uint8Array;
  delta: Uint8Array;
  gamma: Uint8Array;
  ic: Array<Uint8Array>;
}

/**
 * Event: BatchVerified
 */
export interface BatchVerifiedEvent {
  name: "BatchVerified";
  data: {
    batch_id: Uint8Array;
    count?: number;
  };
}
    export type ContractEvent = BatchVerifiedEvent;
    