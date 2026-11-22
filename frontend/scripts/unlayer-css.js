const fs = require('fs');
const path = require('path');

function unwrapLayers(css) {
  let result = "";
  let i = 0;
  while (i < css.length) {
    if (css.startsWith("@layer", i)) {
      let braceIdx = css.indexOf("{", i);
      let semiIdx = css.indexOf(";", i);
      if (semiIdx !== -1 && (braceIdx === -1 || semiIdx < braceIdx)) {
        i = semiIdx + 1;
        continue;
      }
      if (braceIdx !== -1) {
        i = braceIdx + 1;
        let depth = 1;
        let contentStart = i;
        while (i < css.length && depth > 0) {
          if (css[i] === "{") depth++;
          else if (css[i] === "}") {
            depth--;
            if (depth === 0) break;
          }
          i++;
        }
        let content = css.slice(contentStart, i);
        result += unwrapLayers(content);
        i++;
        continue;
      }
    }
    result += css[i];
    i++;
  }
  return result;
}

function processDirectory(dir) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      processDirectory(fullPath);
    } else if (entry.name.endsWith('.css')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('@layer')) {
        const unlayered = unwrapLayers(content);
        fs.writeFileSync(fullPath, unlayered, 'utf8');
        console.log(`[unlayer-css] Unlayered @layer in ${entry.name} (${content.length} -> ${unlayered.length} bytes) for Chrome 90+ compatibility.`);
      }
    }
  }
}

const staticChunksDir = path.join(__dirname, '..', '.next', 'static');
console.log('[unlayer-css] Checking CSS bundles for legacy browser support (Chrome 90+)...');
processDirectory(staticChunksDir);
console.log('[unlayer-css] Completed legacy browser CSS optimization.');
