'use strict';

/**
 * pq-lite — thin FIPS 203/204 façade over node:crypto (OpenSSL 3.5).
 *
 * Formats (see SPEC.md):
 *   publicKey   X.509 SubjectPublicKeyInfo, DER
 *   privateKey  PKCS#8 PrivateKeyInfo, DER
 *   ciphertext / signature / sharedSecret   raw FIPS bytes
 */

const crypto = require('node:crypto');

const VERSION = '0.1.0';
const DEFAULT_KEM = 'ML-KEM-768';
const DEFAULT_SIG = 'ML-DSA-65';

// Portable set only (ML-KEM-512 is not exposed by pyca/cryptography).
const KEM_ALGS = Object.freeze(['ML-KEM-768', 'ML-KEM-1024']);
const SIG_ALGS = Object.freeze(['ML-DSA-44', 'ML-DSA-65', 'ML-DSA-87']);

// Context strings are limited to 255 bytes by FIPS 204.
const MAX_CONTEXT = 255;

function asBytes(value, name) {
  if (value instanceof Uint8Array) {
    return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  }
  if (ArrayBuffer.isView(value)) {
    return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  }
  if (value instanceof ArrayBuffer) return Buffer.from(value);
  throw new TypeError(`${name} must be a Uint8Array/Buffer`);
}

function normalize(alg, allowed, fallback) {
  if (alg === undefined || alg === null) return fallback;
  if (typeof alg !== 'string') throw new TypeError('algorithm must be a string');
  const key = alg.trim().toUpperCase();
  if (!allowed.includes(key)) {
    throw new RangeError(
      `unsupported algorithm ${JSON.stringify(alg)}; expected one of ${allowed.join(', ')}`
    );
  }
  return key;
}

function checkContext(context) {
  const ctx = context === undefined || context === null ? Buffer.alloc(0) : asBytes(context, 'context');
  if (ctx.length > MAX_CONTEXT) {
    throw new RangeError(`context must be at most ${MAX_CONTEXT} bytes`);
  }
  return ctx;
}

function info() {
  return {
    name: 'pq-lite',
    version: VERSION,
    kem: [...KEM_ALGS],
    sig: [...SIG_ALGS],
    defaultKem: DEFAULT_KEM,
    defaultSig: DEFAULT_SIG,
  };
}

const kem = {
  keygen(alg = DEFAULT_KEM) {
    const name = normalize(alg, KEM_ALGS, DEFAULT_KEM);
    const { publicKey, privateKey } = crypto.generateKeyPairSync(name.toLowerCase());
    return {
      publicKey: publicKey.export({ format: 'der', type: 'spki' }),
      privateKey: privateKey.export({ format: 'der', type: 'pkcs8' }),
    };
  },

  encapsulate(publicKey) {
    const key = crypto.createPublicKey({
      key: asBytes(publicKey, 'publicKey'),
      format: 'der',
      type: 'spki',
    });
    const { sharedKey, ciphertext } = crypto.encapsulate(key);
    return { sharedSecret: sharedKey, ciphertext };
  },

  decapsulate(privateKey, ciphertext) {
    const key = crypto.createPrivateKey({
      key: asBytes(privateKey, 'privateKey'),
      format: 'der',
      type: 'pkcs8',
    });
    return crypto.decapsulate(key, asBytes(ciphertext, 'ciphertext'));
  },
};

const sig = {
  keygen(alg = DEFAULT_SIG) {
    const name = normalize(alg, SIG_ALGS, DEFAULT_SIG);
    const { publicKey, privateKey } = crypto.generateKeyPairSync(name.toLowerCase());
    return {
      publicKey: publicKey.export({ format: 'der', type: 'spki' }),
      privateKey: privateKey.export({ format: 'der', type: 'pkcs8' }),
    };
  },

  sign(privateKey, message, context) {
    const key = crypto.createPrivateKey({
      key: asBytes(privateKey, 'privateKey'),
      format: 'der',
      type: 'pkcs8',
    });
    const ctx = checkContext(context);
    const data = asBytes(message, 'message');
    return ctx.length
      ? crypto.sign(null, data, { key, context: ctx })
      : crypto.sign(null, data, key);
  },

  verify(publicKey, message, signature, context) {
    const key = crypto.createPublicKey({
      key: asBytes(publicKey, 'publicKey'),
      format: 'der',
      type: 'spki',
    });
    const ctx = checkContext(context);
    const data = asBytes(message, 'message');
    const sigBytes = asBytes(signature, 'signature');
    try {
      return ctx.length
        ? crypto.verify(null, data, { key, context: ctx }, sigBytes)
        : crypto.verify(null, data, key, sigBytes);
    } catch {
      return false;
    }
  },
};

module.exports = { info, kem, sig, VERSION };
