"""Builds the downloadable demo packages into release-build/.

  Zaika-Demo-Windows-x64.zip  - portable: includes Node.js and the MongoDB engine (works offline)
  Zaika-Demo-macOS-Linux.zip  - needs Node.js 20+; downloads the MongoDB engine on first start

Run from the project root after `npm run install:all`:  python scripts/build-release.py
"""
import glob, json, os, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'release-build')
STAGE = os.path.join(OUT, 'Zaika-Demo')
NPM = 'npm.cmd' if os.name == 'nt' else 'npm'
version = json.load(open(os.path.join(ROOT, 'package.json'))).get('version', '1.0.0')

def run(cmd, cwd, env=None):
    print('>', ' '.join(cmd)); subprocess.run(cmd, cwd=cwd, check=True, env={**os.environ, **(env or {})})

shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(STAGE)

# 1. Website built for same-origin use (VITE_API_URL deliberately empty).
run([NPM, 'run', 'build'], os.path.join(ROOT, 'client'), {'VITE_API_URL': '', 'VITE_SOCKET_URL': ''})
shutil.copytree(os.path.join(ROOT, 'client', 'dist'), os.path.join(STAGE, 'client', 'dist'))

# 2. Server with production dependencies only (pure JavaScript, works on every OS).
srv = os.path.join(STAGE, 'server')
shutil.copytree(os.path.join(ROOT, 'server', 'src'), os.path.join(srv, 'src'))
for f in ('package.json', 'package-lock.json', '.env.example'):
    shutil.copy(os.path.join(ROOT, 'server', f), srv)
run([NPM, 'ci', '--omit=dev', '--no-audit', '--no-fund'], srv, {'MONGOMS_DISABLE_POSTINSTALL': '1'})

# 3. Launchers and instructions.
for f in os.listdir(os.path.join(ROOT, 'release')):
    shutil.copy(os.path.join(ROOT, 'release', f), STAGE)

def make_zip(name, extra=()):
    path = os.path.join(OUT, name)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for base, _dirs, files in os.walk(STAGE):
            for f in files:
                full = os.path.join(base, f)
                arc = os.path.join('Zaika-Demo', os.path.relpath(full, STAGE)).replace(os.sep, '/')
                info = zipfile.ZipInfo.from_file(full, arc)
                # Executable bit so macOS/Linux can run the launcher directly.
                info.external_attr = (0o755 if f.endswith(('.command', '.sh')) else 0o644) << 16
                info.compress_type = zipfile.ZIP_DEFLATED
                with open(full, 'rb') as fh: z.writestr(info, fh.read())
        for src, arc in extra:
            z.write(src, 'Zaika-Demo/' + arc)
    print(f'built {name}: {os.path.getsize(path) / 1e6:.0f} MB')

make_zip('Zaika-Demo-macOS-Linux.zip')

# 4. Windows: bundle node.exe (this machine's) and the cached MongoDB engine for a fully offline package.
if os.name == 'nt':
    node = shutil.which('node')
    mongod = glob.glob(os.path.join(ROOT, 'server', 'node_modules', '.cache', 'mongodb-memory-server', 'mongod-x64-win32-*.exe'))
    if not mongod:
        sys.exit('MongoDB engine not cached yet: run the server once (npm run server) and try again.')
    make_zip('Zaika-Demo-Windows-x64.zip', [
        (node, 'runtime/node.exe'),
        (mongod[0], 'server/node_modules/.cache/mongodb-memory-server/' + os.path.basename(mongod[0])),
    ])
else:
    print('Skipping the Windows package (build it on Windows).')
