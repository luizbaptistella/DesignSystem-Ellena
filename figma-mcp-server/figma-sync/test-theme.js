// Debug: testa com theme explícito
const fs = require('fs');
const path = require('path');

const THEME_PATH = '/Users/baptistella/Desktop/Design System/DS-OneBox/src/themes/theme-onebox.css';
const css = fs.readFileSync(THEME_PATH, 'utf8');

// Extract :root block
const re = /:root\s*\{([\s\S]*?)\n\}/i;
const m = css.match(re);
console.log('Match found:', !!m);
if (m) {
  console.log('Block length:', m[1].length);
  console.log('Has primary-500:', m[1].includes('--primary-500'));
  // Now match individual tokens
  const tokenRe = /--([a-z0-9-]+)\s*:\s*([^;\n]+?)\s*;/gi;
  let mm;
  const tokens = {};
  while ((mm = tokenRe.exec(m[1])) !== null) {
    tokens[mm[1]] = mm[2].trim();
  }
  console.log('Total tokens:', Object.keys(tokens).length);
  console.log('primary-500 in tokens:', tokens['primary-500']);
  console.log('First 5 keys:', Object.keys(tokens).slice(0, 5));
}
