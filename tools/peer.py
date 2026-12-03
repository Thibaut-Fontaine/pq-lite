#!/usr/bin/env python3
"""Interop peer for tools/interop.mjs. Not part of the installed package."""
import sys
from pathlib import Path

import pq_lite

cmd = sys.argv[1]


def w(p, b):
    Path(p).write_bytes(b)


def r(p):
    return Path(p).read_bytes()


if cmd == "kem-keygen":
    kp = pq_lite.kem.keygen()
    w(sys.argv[2], kp["publicKey"])
    w(sys.argv[3], kp["privateKey"])
elif cmd == "sig-keygen":
    kp = pq_lite.sig.keygen()
    w(sys.argv[2], kp["publicKey"])
    w(sys.argv[3], kp["privateKey"])
elif cmd == "kem-encaps":
    e = pq_lite.kem.encapsulate(r(sys.argv[2]))
    w(sys.argv[3], e["ciphertext"])
    w(sys.argv[4], e["sharedSecret"])
elif cmd == "kem-decaps":
    w(sys.argv[4], pq_lite.kem.decapsulate(r(sys.argv[2]), r(sys.argv[3])))
elif cmd == "sign":
    w(sys.argv[5], pq_lite.sig.sign(r(sys.argv[2]), r(sys.argv[3]), r(sys.argv[4])))
elif cmd == "verify":
    ok = pq_lite.sig.verify(r(sys.argv[2]), r(sys.argv[3]), r(sys.argv[4]), r(sys.argv[5]))
    print("true" if ok else "false")
else:
    sys.exit(f"unknown command {cmd}")
