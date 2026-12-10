"""Package the design review as one offline HTML file; no app build is changed."""
import base64
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUTPUT = ROOT / '.verification/design-review/AI-Wardrobe-UI-review.html'

def build():
    html = (HERE / 'index.html').read_text(encoding='utf-8')
    css = (HERE / 'review.css').read_text(encoding='utf-8')
    script = (HERE / 'review.js').read_text(encoding='utf-8')
    assets = {str(index): 'data:image/jpeg;base64,' + base64.b64encode(
        (HERE / f'assets/garment-{index}.jpg').read_bytes()).decode('ascii')
        for index in range(6)}
    script = ('const reviewEmbeddedImages=' + json.dumps(assets) + ';\n' + script.replace(
        'src="assets/garment-${item.image}.jpg"', 'src="${reviewEmbeddedImages[item.image]}"'))
    script = script.replace('</script', '<\\/script')
    html = html.replace('<link rel="stylesheet" href="review.css">', '<style>\n' + css + '\n</style>')
    html = html.replace('<script defer src="review.js"></script>', '')
    html = html.replace('</body>', '<script>\n' + script + '\n</script>\n</body>')
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(html, encoding='utf-8')
    print(OUTPUT)
    return OUTPUT

if __name__ == '__main__':
    build()
