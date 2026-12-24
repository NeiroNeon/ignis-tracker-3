import re, glob

css_classes = set()
with open('css/style.css') as f:
    css = f.read()
css_classes = set(re.findall(r'\.([a-zA-Z][a-zA-Z0-9_-]*)', css))

html_classes = set()
with open('index.html') as f:
    html = f.read()
for m in re.findall(r'class="([^"]+)"', html):
    for c in m.split():
        html_classes.add(c)

js_ops = set()
for f in glob.glob('js/*.js'):
    with open(f) as fh:
        content = fh.read()
    for m in re.findall(r"classList\.(?:add|remove|toggle)\(['\"`]([^'`\"]+)['\"`]", content):
        # Пропускаем однобуквенные/конкатенированные фрагменты ('t' + tier) — не отдельные CSS-классы
        if len(m) <= 1 or '+' in m:
            continue
        js_ops.add(m)

all_needed = html_classes | js_ops
missing = sorted(all_needed - css_classes)
print('MISSING CSS classes:')
for c in missing:
    print(c)
print(f'Total missing: {len(missing)}')

js_template = set()
for f in glob.glob('js/*.js'):
    with open(f) as fh:
        content = fh.read()
    for m in re.findall(r'className\s*=\s*`([^`]*)`', content):
        for c in m.split():
            # Пропускаем не-CSS фрагменты шаблонных литералов: ${...}, кавычки, операторы
            if c.startswith('$') or c.startswith('{') or c.startswith("'") or c.startswith('"') or c in (':', '?', '}', '`'):
                continue
            js_template.add(c)
print()
print('JS template literal classes:')
for c in sorted(js_template):
    print(c)
