export interface Info {
  name: 'pq-lite';
  version: string;
  kem: string[];
  sig: string[];
  defaultKem: string;
  defaultSig: string;
}

export interface KeyPairBytes {
  publicKey: Buffer;
  privateKey: Buffer;
}

export interface Encapsulated {
  sharedSecret: Buffer;
  ciphertext: Buffer;
}

export type KemAlgorithm = 'ML-KEM-768' | 'ML-KEM-1024';
export type SigAlgorithm = 'ML-DSA-44' | 'ML-DSA-65' | 'ML-DSA-87';

export declare function info(): Info;

export declare const kem: {
  keygen(alg?: KemAlgorithm): KeyPairBytes;
  encapsulate(publicKey: Uint8Array): Encapsulated;
  decapsulate(privateKey: Uint8Array, ciphertext: Uint8Array): Buffer;
};

export declare const sig: {
  keygen(alg?: SigAlgorithm): KeyPairBytes;
  sign(privateKey: Uint8Array, message: Uint8Array, context?: Uint8Array): Buffer;
  verify(
    publicKey: Uint8Array,
    message: Uint8Array,
    signature: Uint8Array,
    context?: Uint8Array
  ): boolean;
};

export declare const VERSION: string;
