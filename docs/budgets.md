# C8 budgets

Measured on 2027-01-01 from `origin/main` (`b32172c`) with the C8 working-tree docs/config.

## Bundle size

Command:

```sh
npm run build
python3 - <<'PY'
from pathlib import Path
import gzip
root = Path('dist')
total = sum(p.stat().st_size for p in root.rglob('*') if p.is_file())
js = sum(p.stat().st_size for p in root.rglob('*.js'))
js_gz = sum(len(gzip.compress(p.read_bytes())) for p in root.rglob('*.js'))
css = sum(p.stat().st_size for p in root.rglob('*.css'))
css_gz = sum(len(gzip.compress(p.read_bytes())) for p in root.rglob('*.css'))
html = sum(p.stat().st_size for p in root.rglob('*.html'))
tess = sum(p.stat().st_size for p in root.rglob('*') if p.is_file() and 'tesseract' in p.parts)
print(f'total={total} js={js} js_gz={js_gz} css={css} css_gz={css_gz} html={html}')
print(f'tesseract={tess} non_tesseract={total - tess}')
PY
```

Measured:

- Total `dist/`: `47,664,377` bytes (`45.46 MiB`), 56 files
- JavaScript: `28,346,329` bytes (`27.03 MiB`), gzip `10,314,706` bytes (`9.84 MiB`)
- CSS: `82,874` bytes (`80.9 KiB`), gzip `18,684` bytes (`18.2 KiB`)
- HTML: `1,813` bytes
- Tesseract OCR assets: `46,377,722` bytes (`44.23 MiB`)
- Non-Tesseract app assets: `1,286,655` bytes (`1.23 MiB`)

Budget:

- Total `dist/` <= `50 MiB` (includes offline OCR assets)
- JavaScript gzip <= `11 MiB`
- CSS gzip <= `20 KiB`
- Non-Tesseract app assets <= `1.5 MiB`

## Coverage

Command:

```sh
npm run test:unit -- --run --coverage --coverage.reporter=text-summary
```

Measured (80 files, 272 tests):

- Statements: `79.93%` (`2227/2786`)
- Branches: `69.49%` (`1328/1911`)
- Functions: `76.58%` (`494/645`)
- Lines: `81.85%` (`2052/2507`)

The command exits 1 because `vitest.config.ts` currently sets an 80% threshold for all four metrics; statements, branches, and functions are below it. Lines passes.

Budget:

- Floor while cleanup is pending: statements >= `79%`, branches >= `69%`, functions >= `76%`, lines >= `80%` (no regression below measured values)
- Target for CI enforcement: all four >= `80%` matching `vitest.config.ts`; do not enforce failing thresholds as a required gate until the gaps are closed.
