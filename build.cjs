'use strict';
const fs = require('node:fs');
const path = require('node:path');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r\n/g, '\n');
}

function build() {
  const licenses = ['LICENSE', 'vendor/LICENSE'].map(read).join('\n');
  return read('index.html')
    .replaceAll("'self'", "'unsafe-inline'")
    .replace('<link rel="stylesheet" href="app.css">', () => '<style>\n' + read('app.css') + '</style>')
    .replace('<body>', () => '<!--\n' + licenses + '-->\n<body>')
    .replace(/<script src="([a-z/.]+)"><\/script>/g, (_, file) =>
      '<script>\n' + read(file).replace(/<\/script/gi, '<\\/script') + '</script>');
}

if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, 'Aktar.html'), build());
}
module.exports = build;
