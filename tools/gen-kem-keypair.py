#!/usr/bin/env python3
"""Writes a seed-form ML-KEM-768 key pair into a directory.

Seed-form PKCS#8 is the one private-key encoding readable by Node, Python and
Java alike. Node/OpenSSL emits the expanded form, which pyca/cryptography
rejects, so the shared vector set is anchored on a seed-form key.
"""
import sys
from pathlib import Path

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import mlkem

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)

sk = mlkem.MLKEM768PrivateKey.generate()
(out / "kem-public.spki").write_bytes(
    sk.public_key().public_bytes(
        serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo
    )
)
(out / "kem-private.pkcs8").write_bytes(
    sk.private_bytes(
        serialization.Encoding.DER,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    )
)
