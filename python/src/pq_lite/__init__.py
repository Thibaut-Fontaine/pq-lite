"""pq-lite — thin FIPS 203/204 façade over pyca/cryptography.

Formats (see SPEC.md):
  publicKey   X.509 SubjectPublicKeyInfo, DER
  privateKey  PKCS#8 PrivateKeyInfo, DER
  ciphertext / signature / sharedSecret   raw FIPS bytes
"""

from __future__ import annotations

from typing import Dict, List

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import mldsa, mlkem

__all__ = ["info", "kem", "sig", "VERSION", "__version__"]

VERSION = "0.1.0"
__version__ = VERSION

DEFAULT_KEM = "ML-KEM-768"
DEFAULT_SIG = "ML-DSA-65"

KEM_ALGS: List[str] = ["ML-KEM-768", "ML-KEM-1024"]
SIG_ALGS: List[str] = ["ML-DSA-44", "ML-DSA-65", "ML-DSA-87"]

_MAX_CONTEXT = 255

_KEM_PRIVATE: Dict[str, type] = {
    "ML-KEM-768": mlkem.MLKEM768PrivateKey,
    "ML-KEM-1024": mlkem.MLKEM1024PrivateKey,
}

_SIG_PRIVATE: Dict[str, type] = {
    "ML-DSA-44": mldsa.MLDSA44PrivateKey,
    "ML-DSA-65": mldsa.MLDSA65PrivateKey,
    "ML-DSA-87": mldsa.MLDSA87PrivateKey,
}


def _name(alg: str, allowed: List[str], default: str) -> str:
    if alg is None:
        return default
    if not isinstance(alg, str):
        raise TypeError("algorithm must be a string")
    key = alg.strip().upper()
    if key not in allowed:
        raise ValueError(
            f"unsupported algorithm {alg!r}; expected one of {', '.join(allowed)}"
        )
    return key


def _bytes(value, name: str) -> bytes:
    if isinstance(value, bytes):
        return value
    if isinstance(value, (bytearray, memoryview)):
        return bytes(value)
    raise TypeError(f"{name} must be bytes-like")


def _context(context) -> bytes:
    if context is None:
        return b""
    ctx = _bytes(context, "context")
    if len(ctx) > _MAX_CONTEXT:
        raise ValueError(f"context must be at most {_MAX_CONTEXT} bytes")
    return ctx


def info() -> Dict[str, object]:
    return {
        "name": "pq-lite",
        "version": VERSION,
        "kem": list(KEM_ALGS),
        "sig": list(SIG_ALGS),
        "defaultKem": DEFAULT_KEM,
        "defaultSig": DEFAULT_SIG,
    }


def _export(private_key) -> Dict[str, bytes]:
    return {
        "publicKey": private_key.public_key().public_bytes(
            serialization.Encoding.DER,
            serialization.PublicFormat.SubjectPublicKeyInfo,
        ),
        "privateKey": private_key.private_bytes(
            serialization.Encoding.DER,
            serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption(),
        ),
    }


class _Kem:
    @staticmethod
    def keygen(alg: str = DEFAULT_KEM) -> Dict[str, bytes]:
        return _export(_KEM_PRIVATE[_name(alg, KEM_ALGS, DEFAULT_KEM)].generate())

    @staticmethod
    def encapsulate(public_key) -> Dict[str, bytes]:
        key = serialization.load_der_public_key(_bytes(public_key, "publicKey"))
        shared_secret, ciphertext = key.encapsulate()
        return {"sharedSecret": shared_secret, "ciphertext": ciphertext}

    @staticmethod
    def decapsulate(private_key, ciphertext) -> bytes:
        key = serialization.load_der_private_key(
            _bytes(private_key, "privateKey"), password=None
        )
        return key.decapsulate(_bytes(ciphertext, "ciphertext"))


class _Sig:
    @staticmethod
    def keygen(alg: str = DEFAULT_SIG) -> Dict[str, bytes]:
        return _export(_SIG_PRIVATE[_name(alg, SIG_ALGS, DEFAULT_SIG)].generate())

    @staticmethod
    def sign(private_key, message, context=None) -> bytes:
        key = serialization.load_der_private_key(
            _bytes(private_key, "privateKey"), password=None
        )
        ctx = _context(context)
        return key.sign(_bytes(message, "message"), ctx or None)

    @staticmethod
    def verify(public_key, message, signature, context=None) -> bool:
        key = serialization.load_der_public_key(_bytes(public_key, "publicKey"))
        ctx = _context(context)
        try:
            key.verify(
                _bytes(signature, "signature"),
                _bytes(message, "message"),
                ctx or None,
            )
            return True
        except InvalidSignature:
            return False


kem = _Kem()
sig = _Sig()
