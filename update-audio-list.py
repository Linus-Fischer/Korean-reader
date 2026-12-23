#!/usr/bin/env python3
"""Rewrites the AUDIO list in sw.js from the files in audio/. Run it after adding or re-recording audio."""
import hashlib, json, os, re
root = os.path.dirname(os.path.abspath(__file__))
names = sorted(f for f in os.listdir(os.path.join(root, "audio")) if f.endswith(".enc"))
def fingerprint(name):
    with open(os.path.join(root, "audio", name), "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()[:12]
lines = ",\n".join(' "audio/%s":"%s"' % (n, fingerprint(n)) for n in names)
path = os.path.join(root, "sw.js")
with open(path, encoding="utf-8") as f:
    old = f.read()
new, count = re.subn(r"/\*AUDIO\*/.*?/\*ENDAUDIO\*/", lambda m: "/*AUDIO*/\nconst AUDIO={\n" + lines + "\n};\n/*ENDAUDIO*/", old, flags=re.S)
assert count == 1, "AUDIO markers not found in sw.js"
with open(path, "w", encoding="utf-8") as f:
    f.write(new)
print(len(names), "audio files listed", "(no change)" if new == old else "(updated)")
