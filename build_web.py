from pathlib import Path
root=Path(__file__).parent
p=root/'app/src/main/assets'
html=(p/'index.template.html').read_text(encoding='utf-8')
scripts=['analysis.js','styling.js','weather.js','image-view.js','photo-tools.js','demo.js','app.js','photo-workflow.js']
html=html.replace('/* CSS */',(p/'style.css').read_text(encoding='utf-8')).replace('/* CORE */',(p/'core.js').read_text(encoding='utf-8')).replace('/* APP */','\n'.join((p/name).read_text(encoding='utf-8') for name in scripts))
(p/'index.html').write_text(html, encoding='utf-8', newline='\n')
