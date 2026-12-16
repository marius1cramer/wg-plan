#!/bin/sh
# Baut die Web-Version (für iPhone / Netlify) nach dist-web/
set -e
npm run build
rm -rf dist-web && mkdir dist-web
cp www/app.js dist-web/ && cp web-extra/* dist-web/
sed 's#<title>WG Plan</title>#<title>WG Plan</title>\n<link rel="manifest" href="manifest.json">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="WG Plan">#' www/index.html > dist-web/index.html
echo "Fertig: dist-web/"
