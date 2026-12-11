from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
catalog=json.loads((root/'design-system/screen-catalog.json').read_text())
registry=json.loads((root/'design-system/component-registry.json').read_text())
required=['id','name','group','provenance','emotion','entry','exits','why','components','states','subScreens','copy','analytics','motion','accessibility','edgeCases','data','luxuryTest']
defaults = catalog.pop('defaults', {})
for screen in catalog['screens']:
    for key, value in defaults.items():
        screen.setdefault(key, value)
errors=[]
for screen in catalog['screens']:
    for field in required:
        if field not in screen or not screen[field]: errors.append(f"{screen.get('id','?')} missing {field}")
    for state in ['default','loading','empty','error','offline']:
        if state not in [x.get('id') for x in screen.get('states', [])]: errors.append(f"{screen.get('id','?')} missing state {state}")
ids=[s.get('id') for s in catalog['screens']]
if len(ids)!=len(set(ids)): errors.append('Duplicate screen IDs')
for component in registry:
    for field in ['name','category','role','variants','anatomy','rule','exampleScreen','provenance']:
        if field not in component: errors.append(f"{component.get('name','?')} missing {field}")
print(f"Audited {len(catalog['screens'])} screens and {len(registry)} components")
if errors:
    print('\n'.join(errors)); raise SystemExit(1)
print('PASS: registry integrity, required fields, state coverage, and unique IDs')
