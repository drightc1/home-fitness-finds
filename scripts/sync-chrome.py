"""Regenerate statically rendered shared navigation/footer (no runtime dependency)."""
from pathlib import Path
import re
ROOT = Path(__file__).resolve().parents[1]
header = (ROOT/'templates/header.html').read_text().strip()
footer = (ROOT/'templates/footer.html').read_text().strip()
for path in sorted(ROOT.glob('*.html'))+sorted((ROOT/'guides').glob('*.html')):
    text = path.read_text()
    current = '/' if path.stem == 'index' else '/'+path.stem
    if path.parent.name == 'guides': current = '/guides'
    if path.stem == 'strength-training-picks': current='/recommended-gear'
    if path.stem == 'fitness-after-40': current='/training'
    active=header.replace(f'<a href="{current}">',f'<a href="{current}" aria-current="page">',1)
    if re.search(r'<header\b',text,re.I):
        text=re.sub(r'<header\b[^>]*>.*?</header>',lambda _:active,text,count=1,flags=re.S|re.I)
    else:
        text=re.sub(r'<body\b[^>]*>',lambda _: '<body>'+active+'<main class="ff-prose">',text,count=1,flags=re.I)
        text=re.sub(r'</body>', '</main>'+footer+'</body>',text,count=1,flags=re.I)
        text=text.replace('<a href="/">← Home</a>','')
    if re.search(r'<footer\b',text,re.I):
        text=re.sub(r'<footer\b[^>]*>.*?</footer>',lambda _:footer,text,count=1,flags=re.S|re.I)
    else: text=text.replace('</body>',footer+'</body>')
    if '/assets/ffhq.css' not in text: text=text.replace('</head>','<link rel="stylesheet" href="/assets/ffhq.css"></head>')
    path.write_text(text)
