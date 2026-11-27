#!/usr/bin/env node
/**
 * gen-palette.mjs —— 用官方 HCT 算法从一个种子色生成整套语义角色
 *
 * 用法：
 *   npx tsx scripts/gen-palette.mjs "#3b5bdb"            # 生成 CSS
 *   npx tsx scripts/gen-palette.mjs "#3b5bdb" --raw      # 额外打印原始色阶
 *
 * 为什么用 tsx 而不是 node：
 *   @material/material-color-utilities 是 ESM 但内部 import 没写 .js 扩展名，
 *   裸 node 会报 ERR_MODULE_NOT_FOUND。项目里用 Vite/webpack 不受影响，
 *   单独跑脚本才需要 tsx。
 *
 * 依赖：npm i -D @material/material-color-utilities
 *       （脚本用动态 import，没装时会给出提示而不是崩溃）
 */

const seed = (process.argv[2] || '#6750a4').trim();
const wantRaw = process.argv.includes('--raw');

if (!/^#[0-9a-fA-F]{6}$/.test(seed)) {
  console.error(`种子色格式不对：${seed}（要 #rrggbb）`);
  process.exit(1);
}

let MCU;
try {
  MCU = await import('@material/material-color-utilities');
} catch (e) {
  console.error('缺少依赖 @material/material-color-utilities。');
  console.error('  npm i -D @material/material-color-utilities');
  console.error('  然后用 npx tsx 运行本脚本（裸 node 解析不了它的内部 import）。');
  console.error('  原始错误：' + e.code);
  process.exit(1);
}

const { Hct, SchemeTonalSpot, argbFromHex, hexFromArgb } = MCU;

const seedHct = Hct.fromInt(argbFromHex(seed));
const tone = (v) => Hct.fromInt(v).tone;

const ROLES = [
  ['primary', (s) => s.primary],
  ['on-primary', (s) => s.onPrimary],
  ['primary-container', (s) => s.primaryContainer],
  ['on-primary-container', (s) => s.onPrimaryContainer],
  ['secondary', (s) => s.secondary],
  ['on-secondary', (s) => s.onSecondary],
  ['secondary-container', (s) => s.secondaryContainer],
  ['on-secondary-container', (s) => s.onSecondaryContainer],
  ['tertiary', (s) => s.tertiary],
  ['on-tertiary', (s) => s.onTertiary],
  ['tertiary-container', (s) => s.tertiaryContainer],
  ['on-tertiary-container', (s) => s.onTertiaryContainer],
  ['error', (s) => s.error],
  ['on-error', (s) => s.onError],
  ['error-container', (s) => s.errorContainer],
  ['on-error-container', (s) => s.onErrorContainer],
  ['surface', (s) => s.surface],
  ['on-surface', (s) => s.onSurface],
  ['on-surface-variant', (s) => s.onSurfaceVariant],
  ['surface-container-lowest', (s) => s.surfaceContainerLowest],
  ['surface-container-low', (s) => s.surfaceContainerLow],
  ['surface-container', (s) => s.surfaceContainer],
  ['surface-container-high', (s) => s.surfaceContainerHigh],
  ['surface-container-highest', (s) => s.surfaceContainerHighest],
  ['outline', (s) => s.outline],
  ['outline-variant', (s) => s.outlineVariant],
  ['inverse-surface', (s) => s.inverseSurface],
  ['inverse-on-surface', (s) => s.inverseOnSurface],
];

function emitScheme(isDark) {
  const s = new SchemeTonalSpot(seedHct, isDark, 0);
  const lines = [];
  for (const [name, get] of ROLES) {
    const argb = get(s);
    if (argb === undefined) continue;
    const hex = hexFromArgb(argb);
    lines.push(`  --color-${name}: ${hex};`.padEnd(46) + `/* tone ${tone(argb).toFixed(0).padStart(3)} */`);
  }
  return { lines, scheme: s };
}

const light = emitScheme(false);
const dark = emitScheme(true);

console.log(`/* 由 gen-palette.mjs 生成`);
console.log(` * 种子 ${seed} → HCT(H ${seedHct.hue.toFixed(1)}, C ${seedHct.chroma.toFixed(1)}, T ${seedHct.tone.toFixed(1)})`);
console.log(` * 算法 @material/material-color-utilities（默认 ColorSpec2025）`);
console.log(` * 这只是语义层；组件只引用这一层，不要往回写十六进制。`);
console.log(` */`);
console.log(':root {');
console.log(light.lines.join('\n'));
console.log('}');
console.log('');
console.log('@media (prefers-color-scheme: dark) {');
console.log('  :root {');
console.log(dark.lines.map((l) => '  ' + l).join('\n'));
console.log('  }');
console.log('}');

if (wantRaw) {
  const TONES = [4, 6, 10, 12, 17, 20, 22, 30, 40, 50, 60, 80, 90, 92, 94, 96, 98, 100];
  const palettes = [
    ['primary', light.scheme.primaryPalette],
    ['neutral', light.scheme.neutralPalette],
    ['neutral-variant', light.scheme.neutralVariantPalette],
    ['secondary', light.scheme.secondaryPalette],
    ['tertiary', light.scheme.tertiaryPalette],
  ];
  console.log('');
  console.log('/* 原始色阶（L1）。只有要自定义语义角色时才用它。 */');
  console.log(':root {');
  for (const [name, pal] of palettes) {
    if (!pal) continue;
    for (const t of TONES) {
      console.log(`  --raw-${name}-${t}: ${hexFromArgb(pal.tone(t))};`);
    }
    console.log('');
  }
  console.log('}');
}
