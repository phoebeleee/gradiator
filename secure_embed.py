"""Package the transcript screen into an opaque-origin, offline sandbox."""
import base64
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def encoded_file(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def render_secure_screen(probe_url='https://example.invalid/privacy-check'):
    vendor = ROOT / 'static' / 'vendor'
    paths = ['vendor/pdf.min.js', 'catalog.js', 'engine.js', 'external.js', 'client.js']
    scripts = [encoded_file(ROOT / 'static' / path) for path in paths]
    cmaps = {p.name: encoded_file(p) for p in sorted((vendor / 'cmaps').glob('*.bcmap'))}
    fonts = {p.name: encoded_file(p) for p in sorted((vendor / 'standard_fonts').iterdir()) if p.is_file() and p.suffix.lower() in ('.pfb', '.ttf', '.otf')}
    if not cmaps or not fonts:
        raise RuntimeError('PDF 분석에 필요한 공개 글자표 또는 글꼴이 없습니다.')
    payload = json.dumps({'scripts': scripts, 'worker': encoded_file(vendor / 'pdf.worker.min.js'), 'cmaps': cmaps, 'fonts': fonts}, separators=(',', ':'))
    boot = '''<script>
(function(){
'use strict';
const payload=PAYLOAD;
function decode(data){const binary=atob(data),out=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)out[i]=binary.charCodeAt(i);return out;}
window.PrivatePdfAssets={decode,cmaps:payload.cmaps,fonts:payload.fonts,workerUrl:URL.createObjectURL(new Blob([decode(payload.worker)],{type:'application/javascript'}))};
window.addEventListener('securitypolicyviolation',event=>{if(event.effectiveDirective==='connect-src'){const status=document.getElementById('networkProtection');if(status)status.textContent='보호 화면의 외부 연결 차단을 확인했습니다.';}});
fetch(PROBE_URL,{method:'POST',body:'public-test'}).catch(()=>{});
for(const source of payload.scripts){const script=document.createElement('script');script.textContent=new TextDecoder().decode(decode(source));document.body.appendChild(script);}
})();
</script>'''.replace('PAYLOAD', payload).replace('PROBE_URL', json.dumps(probe_url))
    screen = (ROOT / 'client' / 'index.html').read_text(encoding='utf-8')
    if screen.count('<!-- SECURE_BOOTSTRAP -->') != 1:
        raise RuntimeError('보호 화면을 구성할 수 없습니다.')
    screen = screen.replace('<!-- SECURE_BOOTSTRAP -->', boot)
    return ('<!doctype html><html lang="ko"><head><meta charset="utf-8">'
            '<script>function checkIsolation(f){try{void f.contentWindow.document.body;f.dataset.isolation="failed"}catch(e){f.dataset.isolation=e.name==="SecurityError"?"protected":"error"}}</script><style>html,body{margin:0;padding:0;height:100%;overflow:hidden}'
            'iframe{border:0;width:100%;height:100%;display:block}</style></head><body>'
            '<iframe title="보호된 성적내역 화면" sandbox="allow-forms allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox" '
            'onload="checkIsolation(this)" referrerpolicy="no-referrer" srcdoc="' + html.escape(screen, quote=True) + '"></iframe>'
            '</body></html>')
