"""Retain the preview signer locally; sign verified unsigned CI candidates offline.

Passwords are random, encrypted with Windows user DPAPI, and passed to Java only
through a transient child environment. No GitHub signing secret is required.
"""
import argparse
import base64
import ctypes
from ctypes import wintypes
import hashlib
import getpass
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / '.signing'
KEYSTORE = DIRECTORY / 'wardrobe-preview.p12'
RECORD = DIRECTORY / 'windows-password.json'
PIN = ROOT / 'app/preview-signing.sha256'
ALIAS = 'wardrobe-preview'
PASSWORD_ENV = 'WARDROBE_SIGNING_PASSWORD'


class Blob(ctypes.Structure):
    _fields_ = [('size', wintypes.DWORD), ('data', ctypes.POINTER(ctypes.c_ubyte))]


def crypt(data, decrypt=False):
    if os.name != 'nt':
        raise RuntimeError('This local signer requires Windows user DPAPI.')
    library = ctypes.WinDLL('crypt32', use_last_error=True)
    kernel = ctypes.WinDLL('kernel32', use_last_error=True)
    kernel.LocalFree.argtypes = [ctypes.c_void_p]
    kernel.LocalFree.restype = ctypes.c_void_p
    protect, unprotect = library.CryptProtectData, library.CryptUnprotectData
    protect.argtypes = [ctypes.POINTER(Blob), wintypes.LPCWSTR, ctypes.c_void_p,
                        ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(Blob)]
    unprotect.argtypes = [ctypes.POINTER(Blob), ctypes.c_void_p, ctypes.c_void_p,
                          ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(Blob)]
    protect.restype = unprotect.restype = wintypes.BOOL
    buffer = (ctypes.c_ubyte * len(data)).from_buffer_copy(data)
    source, result = Blob(len(data), buffer), Blob()
    ok = (unprotect(ctypes.byref(source), None, None, None, None, 1, ctypes.byref(result))
          if decrypt else protect(ctypes.byref(source), 'AI Wardrobe preview signer',
                                  None, None, None, 1, ctypes.byref(result)))
    if not ok:
        raise RuntimeError('Windows user encryption failed; no signing output produced.')
    try:
        return ctypes.string_at(result.data, result.size)
    finally:
        kernel.LocalFree(ctypes.cast(result.data, ctypes.c_void_p))


def environment(password):
    value = os.environ.copy()
    value[PASSWORD_ENV] = password
    return value


def run(arguments, password=None):
    return subprocess.check_output(arguments, env=environment(password) if password else None,
                                   stderr=subprocess.PIPE, text=True)


def certificate(password):
    destination = DIRECTORY / 'preview-certificate.der'
    run(['keytool', '-exportcert', '-alias', ALIAS, '-keystore', str(KEYSTORE),
         '-storepass:env', PASSWORD_ENV, '-file', str(destination)], password)
    return hashlib.sha256(destination.read_bytes()).hexdigest()


def load_password():
    if not KEYSTORE.is_file() or not RECORD.is_file() or not PIN.is_file():
        raise RuntimeError('Retained signing files are missing. Restore their backup; do not generate a replacement signer.')
    record = json.loads(RECORD.read_text(encoding='utf-8'))
    if record.get('format') != 'windows-user-dpapi-v1' or record.get('alias') != ALIAS:
        raise RuntimeError('Unrecognized local signing record.')
    password = crypt(base64.b64decode(record['encrypted_password']), True).decode('utf-8')
    if certificate(password) != PIN.read_text(encoding='ascii').strip():
        raise RuntimeError('Retained signing certificate differs from the committed pin.')
    return password


def initialize():
    if KEYSTORE.exists() or RECORD.exists() or PIN.exists():
        load_password()
        print('Existing retained signer verified; nothing replaced.')
        return
    DIRECTORY.mkdir(parents=True, exist_ok=True)
    password = secrets.token_urlsafe(36)
    # Persist the encrypted password first so an interrupted generation is recoverable.
    RECORD.write_text(json.dumps({'format': 'windows-user-dpapi-v1', 'alias': ALIAS,
                                 'encrypted_password': base64.b64encode(crypt(password.encode())).decode()}),
                      encoding='utf-8')
    run(['keytool', '-genkeypair', '-keystore', str(KEYSTORE), '-storetype', 'PKCS12',
         '-alias', ALIAS, '-keyalg', 'RSA', '-keysize', '3072', '-validity', '10000',
         '-dname', 'CN=AI Wardrobe Preview, O=Personal',
         '-storepass:env', PASSWORD_ENV, '-keypass:env', PASSWORD_ENV], password)
    fingerprint = certificate(password)
    PIN.write_text(fingerprint + '\n', encoding='ascii')
    print(json.dumps({'signer_sha256': fingerprint, 'private_files': str(DIRECTORY.relative_to(ROOT)),
                      'action': 'Retain the keystore and save its password separately in your password manager.'}))


def entries(path):
    with zipfile.ZipFile(path) as archive:
        return {name: hashlib.sha256(archive.read(name)).hexdigest() for name in archive.namelist()}


def sign(candidate, jar, output):
    password = load_password()
    candidate, jar, output = candidate.resolve(), jar.resolve(), output.resolve()
    if candidate == output:
        raise RuntimeError('Keep the unsigned candidate separate from the signed delivery.')
    if not candidate.is_file() or not jar.is_file():
        raise RuntimeError('Download and verify the CI candidate and official SDK apksigner tool first.')
    evidence = json.loads(candidate.with_suffix('.verified.json').read_text(encoding='utf-8'))
    if (evidence.get('package') != 'com.aiwardrobe.app.preview'
            or evidence.get('sha256') != hashlib.sha256(candidate.read_bytes()).hexdigest()
            or Path(evidence.get('sdk_signing_tool', '')).resolve() != jar
            or evidence.get('sdk_signing_tool_sha256') != hashlib.sha256(jar.read_bytes()).hexdigest()):
        raise RuntimeError('Verify the preview candidate and SDK signing tool before signing.')
    output.parent.mkdir(parents=True, exist_ok=True)
    run(['java', '-jar', str(jar), 'sign', '--ks', str(KEYSTORE), '--ks-key-alias', ALIAS,
         '--ks-pass', 'env:' + PASSWORD_ENV, '--key-pass', 'env:' + PASSWORD_ENV,
         '--v1-signing-enabled', 'false', '--v2-signing-enabled', 'true',
         '--out', str(output), str(candidate)], password)
    verification = run(['java', '-jar', str(jar), 'verify', '--verbose', '--print-certs', str(output)])
    fingerprint = PIN.read_text(encoding='ascii').strip()
    if fingerprint not in verification or 'Verified using v2 scheme (APK Signature Scheme v2): true' not in verification:
        raise RuntimeError('Signed APK failed the pinned certificate/v2 verification.')
    if entries(candidate) != entries(output):
        raise RuntimeError('Signing changed packaged application contents.')
    result = {'apk': str(output), 'bytes': output.stat().st_size,
              'sha256': hashlib.sha256(output.read_bytes()).hexdigest(),
              'signer_sha256': fingerprint, 'v2_signature': 'verified',
              'packaged_contents': 'identical to verified CI candidate', 'device_install': 'not performed'}
    output.with_suffix('.verification.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(result, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    sub.add_parser('init')
    sub.add_parser('copy-password', help='Copy password locally for your password manager; never print it.')
    sub.add_parser('restore-password', help='Re-encrypt a backed-up password for this Windows user after verifying the same keystore.')
    action = sub.add_parser('sign')
    action.add_argument('candidate', type=Path)
    action.add_argument('apksigner_jar', type=Path)
    action.add_argument('output', type=Path)
    args = parser.parse_args()
    if args.command == 'init':
        initialize()
    elif args.command == 'sign':
        sign(args.candidate, args.apksigner_jar, args.output)
    elif args.command == 'restore-password':
        if not sys.stdin.isatty() or not KEYSTORE.is_file() or not PIN.is_file():
            raise RuntimeError('Restore the original keystore, then run in your own interactive terminal.')
        password = getpass.getpass('Enter the retained keystore password (hidden): ')
        if certificate(password) != PIN.read_text(encoding='ascii').strip():
            raise RuntimeError('Restored keystore does not match the pinned identity.')
        RECORD.write_text(json.dumps({'format': 'windows-user-dpapi-v1', 'alias': ALIAS,
                                     'encrypted_password': base64.b64encode(crypt(password.encode())).decode()}),
                          encoding='utf-8')
        print('Original signer verified; password encrypted for this Windows user.')
    else:
        password = load_password()
        subprocess.run(['powershell', '-NoProfile', '-Command',
                        '$wardrobeSigningSecret=[Console]::In.ReadToEnd(); Set-Clipboard -Value $wardrobeSigningSecret'],
                       input=password, text=True, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        print('Copied signing password locally. Save it in your password manager, then clear the clipboard.')


if __name__ == '__main__':
    try:
        main()
    except RuntimeError as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
    except subprocess.CalledProcessError as error:
        print(f'Signing tool failed with exit code {error.returncode}; sensitive tool output was withheld.', file=sys.stderr)
        sys.exit(1)
    except Exception as error:
        # Provider/shell error streams can contain sensitive input; never echo them.
        print(f'Signing operation failed ({type(error).__name__}). Existing keys were preserved; check local files/tool availability.', file=sys.stderr)
        sys.exit(1)
