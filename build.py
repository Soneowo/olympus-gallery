"""Build a self-contained, offline file from the local sources. Python 3.10+."""
from pathlib import Path
import base64, re, json
root = Path(__file__).resolve().parent
def read(f):
    return (root/f).read_text(encoding='utf-8')
def embed(p, kind):
    return 'data:'+kind+';base64,'+base64.b64encode((root/p).read_bytes()).decode('ascii')
def render():
    html = '\n'.join(line for line in read('index.html').splitlines() if '<link rel="preload"' not in line)
    css = re.sub(r'\.\./fonts/([\w.]+)',lambda m: embed('fonts/'+m[1], 'font/woff2'), read('src/exhibit.css'))
    html=html.replace('<link rel="stylesheet" href="src/exhibit.css">','<style>'+css+'</style>')
    html=re.sub(r'src="(assets/\w+\.webp)"',lambda m:'src="'+embed(m[1], 'image/webp')+'"',html)
    maps={f'assets/{key}.webp':embed(f'assets/{key}.webp','image/webp') for key in ('acropolis','cyprus','arcadia')}
    html=html.replace('  <script src="src/gallery.js">','<script>window.PLATES='+json.dumps(maps)+'</script>\n  <script src="src/gallery.js">')
    html=re.sub(r'<script src="(src/\w+.js)"></script>',lambda m:'<script>\n'+read(m[1])+'\n</script>' if (root/m[1]).exists() else '',html)
    license_text='\n'.join(p.read_text('utf-8') for p in (root/'license').glob('*OFL.txt'))
    return html.replace('</head>', '<!--\n'+license_text.replace('--','—')+'\n-->\n</head>')
if __name__=='__main__':
    out=root/'神相·奥林匹斯.html'
    out.write_text(render(),encoding='utf-8')
    print(out.name,round(out.stat().st_size/1024/1024,2),'MiB')
