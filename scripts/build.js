const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'bundle');

// Core game scripts in strict dependency order (data/helpers before app.jsx!)
const GAME_FILES = [
  'utils.jsx',
  'content.jsx',
  'messages-seed.jsx',
  'game.jsx',
  'cloud.jsx',
  'components.jsx',
  'three-clinic-map.jsx',
  'music.jsx',
  'boss-marquee.jsx',
  'falling-teeth.jsx',
  'feedback.jsx',
  'gate.jsx',
  'anti-cheat.jsx',
  'admin-debug.jsx',
  'tooltip-component.jsx',
  'store_upgrades.jsx',
  'xp_upgrades.jsx',
  'dynamic-content.jsx',
  'tweaks-panel.jsx',
  'tweaks.jsx',
  'app.jsx',
];

// Admin scripts loaded lazily only when entering the Admin panel
const ADMIN_FILES = [
  'admin/admin-help-modal.jsx',
  'admin/admin-components.jsx',
  'admin/admin-generators.jsx',
  'admin/admin-click-upgrades.jsx',
  'admin/admin-store-upgrades.jsx',
  'admin/admin-academy-upgrades.jsx',
  'admin/admin-achievements.jsx',
  'admin/admin-bonuses.jsx',
  'admin/admin-prestige.jsx',
  'admin/admin-level.jsx',
  'admin/admin-layout.jsx',
  'admin/admin-templates.jsx',
  'admin/admin-seasons.jsx',
  'admin/admin-music.jsx',
  'admin/admin-clinic.jsx',
  'admin.jsx',
];

// Convert only top-level const/let to var so multi-file global declarations
// behave identically to @babel/standalone without ES5 polyfill bloat.
function topLevelLexicalToVar() {
  return {
    visitor: {
      VariableDeclaration(p) {
        if (p.parent.type === 'Program' && (p.node.kind === 'const' || p.node.kind === 'let')) {
          p.node.kind = 'var';
        }
      },
    },
  };
}

function buildBundle(files, outName) {
  const t0 = Date.now();
  const chunks = [];

  for (const rel of files) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) {
      throw new Error(`Missing source file: ${rel}`);
    }
    const source = fs.readFileSync(abs, 'utf8');
    const result = babel.transformSync(source, {
      filename: rel,
      presets: [['@babel/preset-react', { runtime: 'classic' }]],
      plugins: [topLevelLexicalToVar],
      compact: true,
      comments: false,
      sourceType: 'script',
    });
    chunks.push(`/* === ${rel} === */\n${result.code};\n`);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outPath = path.join(OUT_DIR, outName);
  const output = chunks.join('\n');
  fs.writeFileSync(outPath, output, 'utf8');

  // Verify the concatenated bundle parses cleanly as a standard browser script
  new Function(output);

  const kb = (Buffer.byteLength(output, 'utf8') / 1024).toFixed(1);
  console.log(`[build] ${outName}: ${files.length} files -> ${kb} KB (${Date.now() - t0} ms)`);
}

buildBundle(GAME_FILES, 'game.bundle.js');
buildBundle(ADMIN_FILES, 'admin.bundle.js');
