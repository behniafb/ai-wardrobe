"""Verify pinned, offline model/runtime bytes and accompanying license notices."""
import hashlib
import json
from pathlib import Path

vendor = Path(__file__).resolve().parents[1] / 'app/src/main/assets/vendor'
provenance = json.loads((vendor / 'PROVENANCE.json').read_text(encoding='utf-8'))
for filename, expected in provenance['files'].items():
    actual = hashlib.sha256((vendor / filename).read_bytes()).hexdigest()
    assert actual == expected, f'{filename}: pinned SHA256 mismatch'
assert len(provenance['files']) == 7
print('PASS: all seven pinned model/runtime/license files match SHA256 provenance')
