import glob, brotli, os, sys
root = sys.argv[1] if len(sys.argv) > 1 else 'build/assets_stage'
n = 0
for p in glob.glob(root + '/data/*.json.br') + glob.glob(root + '/data/books/*.json.br'):
    out = p[:-3]
    if os.path.exists(out):
        continue
    with open(p, 'rb') as f:
        data = brotli.decompress(f.read())
    with open(out, 'wb') as f:
        f.write(data)
    n += 1
print('plain json written:', n)
