#!/bin/bash
# Bygger spillet til én fil: ./byg.sh  (kræver npm i three esbuild @fontsource/oswald)
cd "$(dirname "$0")"; V=$(cat VERSION)
npx esbuild src/main.js --bundle --minify --format=esm --define:VERSION="\"$V\"" --loader:.json=json --outfile=/tmp/fm.js --log-level=warning || exit 1
python3 - "$V" <<'P'
import base64,sys
h=open('src/index.html').read();js=open('/tmp/fm.js').read().replace('</script','<\\/script')
f=''.join("@font-face{font-family:Oswald;font-weight:%d;src:url(data:font/woff2;base64,%s) format('woff2')}"%(w,base64.b64encode(open(f'node_modules/@fontsource/oswald/files/oswald-latin-{w}-normal.woff2','rb').read()).decode()) for w in(500,600,700))
h=h.replace('__V__',sys.argv[1]).replace('__FONT__',f).replace('__JS__',js)
open('index.html','w').write(h);print(len(h)//1024,'KB')
P
