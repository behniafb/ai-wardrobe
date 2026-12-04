"""Verify downloaded CI preview archives and packaged source before local signing."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def extract(archive, destination):
    with zipfile.ZipFile(archive) as bundle:
        for entry in bundle.infolist():
            name = PurePosixPath(entry.filename)
            if name.is_absolute() or '..' in name.parts or ':' in entry.filename or '\\' in entry.filename:
                raise RuntimeError('Unsafe archive path.')
            if not (destination / entry.filename).resolve().is_relative_to(destination.resolve()):
                raise RuntimeError('Archive escapes local verification storage.')
        bundle.extractall(destination)


def verify(run_id, commit):
    if not run_id.isdigit() or not re.fullmatch('[a-f0-9]{40}', commit):
        raise RuntimeError('Specify the successful run ID and full tested source commit.')
    directory = ROOT / '.verification/ci' / ('run-' + run_id)
    metadata = json.loads((directory / 'artifacts.json').read_text(encoding='utf-8-sig'))
    names = {'ai-wardrobe-preview-unsigned', 'ai-wardrobe-preview-verification-reports'}
    artifacts = [a for a in metadata['artifacts'] if a['name'] in names]
    if {a['name'] for a in artifacts} != names:
        raise RuntimeError('Both successful preview build artifacts are required.')
    for artifact in artifacts:
        archive = directory / (artifact['name'] + '.zip')
        if artifact.get('digest') != 'sha256:' + sha256(archive):
            raise RuntimeError('Archive digest differs from GitHub metadata.')
        workflow = artifact.get('workflow_run', {})
        if workflow and (str(workflow.get('id')) != run_id or workflow.get('head_sha') != commit):
            raise RuntimeError('Artifact came from a different run/source commit.')
        extract(archive, directory / artifact['name'])
    apk = directory / 'ai-wardrobe-preview-unsigned/app-preview-unsigned.apk'
    reports = directory / 'ai-wardrobe-preview-verification-reports/app/build/reports'
    report = (reports / 'preview-verification.txt').read_text(encoding='utf-8')
    tool = reports / 'apksigner.jar'
    def source(path):
        return subprocess.check_output(['git', 'show', commit + ':' + path], cwd=ROOT)
    version = re.search(rb'versionCode\s+(\d+)', source('app/build.gradle'))
    if not version:
        raise RuntimeError('Tested source does not declare an Android version code.')
    version_code = int(version.group(1))
    if sha256(apk) not in report or sha256(tool) not in report:
        raise RuntimeError('Candidate/SDK signing tool does not match the CI checksums.')
    if "package: name='com.aiwardrobe.app.preview'" not in report or f"versionCode='{version_code}'" not in report:
        raise RuntimeError('Unexpected preview package/version.')
    with zipfile.ZipFile(apk) as bundle:
        if not {'AndroidManifest.xml', 'classes.dex', 'resources.arsc', 'assets/index.html'}.issubset(bundle.namelist()):
            raise RuntimeError('Candidate is missing application files.')
        if bundle.read('assets/index.html') != source('app/src/main/assets/index.html'):
            raise RuntimeError('Packaged web app differs from the tested source.')
        provenance = json.loads(bundle.read('assets/vendor/PROVENANCE.json'))
        for name, digest in provenance['files'].items():
            data = bundle.read('assets/vendor/' + name)
            if hashlib.sha256(data).hexdigest() != digest or data != source('app/src/main/assets/vendor/' + name):
                raise RuntimeError('Packaged model/runtime/license differs from committed pins.')
    result = {'run_id': run_id, 'source_commit': commit, 'package': 'com.aiwardrobe.app.preview',
              'version_code': version_code, 'unsigned_apk': str(apk), 'sha256': sha256(apk),
              'archive_digests': 'matched', 'packaged_source_and_vendor': 'matched',
              'sdk_signing_tool': str(tool), 'sdk_signing_tool_sha256': sha256(tool),
              'signed': False, 'device_install': 'not performed'}
    apk.with_suffix('.verified.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('run_id')
    parser.add_argument('commit')
    arguments = parser.parse_args()
    verify(arguments.run_id, arguments.commit)
