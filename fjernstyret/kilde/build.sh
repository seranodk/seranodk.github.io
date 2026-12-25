set -e; cd /home/claude/g; mkdir -p ud; npx esbuild motor-src.js --bundle --format=esm --minify --legal-comments=inline --outfile=ud/motor.js --log-level=warning
python3 pak.py; cp src/index.html src/spil.js ud/; ls -la ud
