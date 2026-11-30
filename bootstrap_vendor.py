"""Fetch pinned public browser libraries on a fresh Streamlit deployment.

Only public library archives are requested; no transcript or user input is sent.
"""
import hashlib
import io
from pathlib import Path
import tarfile
from urllib.request import Request, urlopen


SOURCES = {
    'pdf': ('https://registry.npmjs.org/pdfjs-dist/-/pdfjs-dist-3.11.174.tgz', '11402926f38e7d5c71e63f4c3fdcfcb9172afd5bd202900994cecfa8ee7a98c4'),

}


def download(key):
    url, expected = SOURCES[key]
    with urlopen(Request(url, headers={'User-Agent': 'graduation-app-assets/1'}), timeout=60) as response:
        data = response.read(30_000_001)
    if len(data) > 30_000_000 or hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f'공개 라이브러리 무결성 확인 실패: {key}')
    return data


def install_vendor(vendor: Path):
    vendor.mkdir(parents=True, exist_ok=True)
    for key in ('pdf',):
        with tarfile.open(fileobj=io.BytesIO(download(key)), mode='r:gz') as archive:
            for item in archive:
                if not item.isfile():
                    continue
                path = item.name
                dest = None
                if key == 'pdf':
                    if path in ('package/build/pdf.min.js', 'package/build/pdf.worker.min.js'):
                        dest = vendor / Path(path).name
                    elif path == 'package/LICENSE':
                        dest = vendor / 'LICENSE-APACHE-2.0.txt'
                    elif path.startswith(('package/cmaps/', 'package/standard_fonts/')):
                        dest = vendor / path.removeprefix('package/')
                if dest is not None:
                    if not dest.resolve().is_relative_to(vendor.resolve()):
                        raise ValueError('잘못된 라이브러리 경로')
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_bytes(archive.extractfile(item).read())
