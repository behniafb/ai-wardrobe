from pathlib import Path
root=Path(__file__).parent
p=root/'app/src/main/assets'
html=(p/'index.template.html').read_text(encoding='utf-8')
html=html.replace('/* CSS */',(p/'style.css').read_text(encoding='utf-8')).replace('/* CORE */',(p/'core.js').read_text(encoding='utf-8')).replace('/* APP */',(p/'demo.js').read_text(encoding='utf-8')+'\n'+(p/'app.js').read_text(encoding='utf-8'))
(p/'index.html').write_text(html, encoding='utf-8', newline='\n')
