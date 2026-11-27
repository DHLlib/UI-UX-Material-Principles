#!/usr/bin/env node
/**
 * check-system.mjs —— Web 界面结构体检器（启发式）
 *
 * 用法：
 *   node check-system.mjs <目录或文件> [更多路径...]
 *   node check-system.mjs src
 *
 * 检查的是「结构」不是「长相」：
 *   裸色值 / 间距字号圆角不在刻度 / 动效时长与曲线硬编码 / transition: all
 *   去掉 outline / 有 hover 没 focus / 悬停样式没做触屏保护
 *   触摸目标偏小 / 图片缺 alt / 可访问名空泛 / 全项目没有 token 层
 *
 * 这是线索不是判决。transform、内联 SVG、打印样式、第三方片段都会误报，
 * 每一条都回代码确认。退出码：有 error 时为 1，否则 0。
 */

import fs from 'node:fs';
import path from 'node:path';

const SCALE = {
  space: new Set([0, 1, 2, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128]),
  font: new Set([12, 14, 16, 20, 24, 32, 40, 48, 56, 64]),
  radius: new Set([0, 2, 4, 6, 8, 12, 16, 20, 24, 28, 32, 999]),
  z: new Set([0, 1, 2, 3, 4, 5, 10, 20, 30, 40, 50, 100, 1000]),
};

const CSS_EXT = new Set(['.css', '.scss', '.sass', '.less']);
const MARKUP_EXT = new Set(['.html', '.htm', '.vue', '.svelte']);
const JSX_EXT = new Set(['.jsx', '.tsx', '.js', '.ts', '.mjs', '.cjs']);
const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', 'coverage', '.next', '.nuxt',
  '.output', 'vendor', '.tmp', '.cache', '.turbo', 'storybook-static', '.dsh',
]);

const findings = [];
const metrics = { colors: new Set(), spaces: new Set(), hoverNoFocus: new Set() };
let scanned = 0;
let generated = 0;
let tokenFiles = 0;
let hasCustomProps = false;
const customPropNames = [];

const SPACING_RE =
  /^\s*(margin|padding|gap|row-gap|column-gap|inset)(?:-(?:top|right|bottom|left|x|y|inline|block|inline-start|inline-end|block-start|block-end))?\s*:\s*([^;{}]+)/i;
const FONT_SIZE_RE = /font-size\s*:\s*([^;{}]+)/i;
const RADIUS_RE = /border(?:-[a-z]+)?-radius\s*:\s*([^;{}]+)/i;
const TIMING_RE = /(?:transition|animation)(?:-duration|-delay|-timing-function)?\s*:\s*([^;{}]+)/i;
const ZINDEX_RE = /z-index\s*:\s*([^;{}]+)/i;
const SIZE_RE = /(?:min-height|min-width|height|width)\s*:\s*([^;{}]+)/i;
const COLOR_LIT_RE = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\bcolor-mix\(/;

function add(file, line, severity, rule, message, snippet, hint) {
  findings.push({
    file, line, severity, rule, message,
    snippet: (snippet || '').replace(/\s+/g, ' ').trim().slice(0, 110),
    hint,
  });
}

function isTokenFile(file) {
  const p = file.replace(/\\/g, '/').toLowerCase();
  const base = path.basename(p);
  return /(^|\/)(tokens?|theme|themes|design-tokens)(\/|\.|$)/.test(p) || /token|theme/.test(base);
}

function walk(dir, out) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name.toLowerCase())) continue;
      walk(full, out);
    } else if (e.isFile()) {
      const ext = path.extname(e.name).toLowerCase();
      if (!(CSS_EXT.has(ext) || MARKUP_EXT.has(ext) || JSX_EXT.has(ext))) continue;
      // 打包产物不是源码，扫了全是噪音
      if (/^(?:bundle|chunk[-.]|vendor[-.]|.*\.min|.*\.bundle)\.(?:js|mjs|cjs|css)$/i.test(e.name)) {
        generated++;
        continue;
      }
      out.push(full);
    }
  }
}

function collect(targets) {
  const files = [];
  for (const t of targets) {
    let st;
    try {
      st = fs.statSync(t);
    } catch {
      console.error(`跳过不存在的路径：${t}`);
      continue;
    }
    if (st.isDirectory()) walk(t, files);
    else files.push(t);
  }
  return files;
}

/** 取出会被当成 CSS 解析的片段：整文件 / <style> 块 / style="" 属性 */
function cssRegions(file, text) {
  const ext = path.extname(file).toLowerCase();
  if (CSS_EXT.has(ext)) return [{ offset: 0, css: text }];
  const regions = [];
  if (MARKUP_EXT.has(ext)) {
    let m;
    const re = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
    while ((m = re.exec(text))) {
      regions.push({ offset: m.index + m[0].indexOf('>') + 1, css: m[1] });
    }
    if (ext === '.html' || ext === '.htm') {
      const re2 = /style\s*=\s*"([^"]*)"/gi;
      while ((m = re2.exec(text))) regions.push({ offset: m.index, css: m[1] });
    }
  }
  return regions;
}

function lineOf(text, absIndex) {
  let n = 1;
  for (let i = 0; i < absIndex && i < text.length; i++) if (text[i] === '\n') n++;
  return n;
}

function pxNumbers(value) {
  const out = [];
  const re = /(-?\d+(?:\.\d+)?)px\b/g;
  let m;
  while ((m = re.exec(value))) out.push(parseFloat(m[1]));
  return out;
}

function lastCompound(selector) {
  const parts = selector.split(/[\s>+~]+/).filter(Boolean);
  return parts[parts.length - 1] || '';
}

const INTERACTIVE_SEL =
  /(?:^|[.#\-\[])(btn|button|tab|chip|switch|checkbox|radio|link|menu-item|cell|icon-btn|fab|toggle)\b/i;

function checkCss(file, text) {
  for (const region of cssRegions(file, text)) {
    const lines = region.css.split(/\r?\n/);
    let selector = '';
    const selLine = () => selector.split('\n').pop().trim();
    let importantCount = 0;

    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      if (raw.length > 600) continue; // 压缩过的行
      const at = lineOf(text, region.offset + sumLen(lines, i));
      const t = raw.trim();
      if (!t) continue;

      if (t.endsWith('{')) {
        const sel = t.slice(0, -1).trim();
        if (!sel.startsWith('@')) selector = sel;
        continue;
      }
      if (t === '}' || t === '};' || t.startsWith('@')) continue;

      const decl = t;
      if (/!important/.test(decl)) importantCount++;

      // ---- 色值 ----
      if (COLOR_LIT_RE.test(decl) && !/url\(|data:image/.test(decl)) {
        const isCustomProp = /^\s*--[\w-]+\s*:/.test(decl);
        const isSurfacePaint = /box-shadow|text-shadow|filter\s*:|backdrop|background-image/i.test(decl);
        if (isCustomProp) {
          add(file, at, 'info', 'raw-color-in-token', '自定义属性里存了裸色值', decl,
            '确认它属于 L1 原始层；语义层应该引用它，而不是再写一遍');
        } else if (isSurfacePaint) {
          add(file, at, 'warn', 'shadow-raw-color', '阴影/滤镜里的色值写死了', decl,
            '收敛成 --elevation-* 变量，否则换主题时阴影还是黑乎乎的');
        } else {
          for (const c of decl.match(new RegExp(COLOR_LIT_RE.source, 'g')) || []) {
            metrics.colors.add(c.toLowerCase().replace(/\s+/g, ''));
          }
          add(file, at, 'error', 'raw-color', '组件里出现裸色值', decl,
            '改用语义角色（var(--color-primary)、var(--color-surface-container-low) 这类），不要写十六进制');
        }
      }

      // ---- transition / animation ----
      if (/transition(?:-property)?\s*:[^;]*\ball\b/.test(decl)) {
        add(file, at, 'error', 'transition-all', 'transition 用了 all', decl,
          '写成明确的属性列表，否则布局属性和颜色一起插值，掉帧且不可预期');
      }
      const tm = decl.match(TIMING_RE);
      if (tm && !/var\(/.test(tm[1])) {
        if (/(?:^|[\s,:(])\d*\.?\d+m?s\b/.test(tm[1]) && !/^\s*0m?s\s*$/.test(tm[1].trim())) {
          add(file, at, 'warn', 'duration-literal', '动效时长是硬编码的', decl,
            '用 --dur-short / -medium / -long；时长和曲线都要 token 化');
        }
        if (/\b(ease-in-out|ease-in|ease-out|ease|linear)\b/.test(tm[1])) {
          add(file, at, 'warn', 'easing-literal', '缓动曲线是关键字裸写', decl,
            '按语义选：进场 decelerate、出场 accelerate、移动 standard，都走 token');
        } else if (/cubic-bezier\(|steps\(/.test(tm[1])) {
          add(file, at, 'info', 'easing-inline', '缓动曲线就地写成了贝塞尔', decl,
            '如果这条曲线有意义，给它起名字放进 token，别在组件里重写');
        }
      }

      // ---- 焦点轮廓 ----
      if (/outline\s*:\s*(?:none|0(?:px)?)\s*[;}]?/i.test(decl)) {
        add(file, at, 'error', 'outline-none', '去掉了焦点轮廓', decl,
          '键盘用户唯一的位置指示。必须保留可见的替代样式（2px 环 + 2px 偏移）');
      }

      // ---- 刻度 ----
      const sp = decl.match(SPACING_RE);
      if (sp && !/var\(|calc\(|%|auto|em\b/i.test(sp[2])) {
        for (const n of pxNumbers(sp[2])) {
          metrics.spaces.add(n);
          if (!SCALE.space.has(Math.abs(n))) {
            add(file, at, 'warn', 'spacing-off-scale', `间距 ${n}px 不在刻度上`, decl,
              '刻度：4 8 12 16 24 32 48 64。归到最近档位，或先改刻度表再新增');
            break;
          }
        }
      }

      const fsz = decl.match(FONT_SIZE_RE);
      if (fsz && !/var\(|calc\(|em\b|rem\b|%|clamp\(/i.test(fsz[1])) {
        for (const n of pxNumbers(fsz[1])) {
          if (!SCALE.font.has(n)) {
            add(file, at, 'warn', 'font-size-off-scale', `字号 ${n}px 不在阶梯上`, decl,
              '阶梯：12 14 16 20 24 32 40。同一层级全站只用一个字号');
            break;
          }
        }
      }

      const rd = decl.match(RADIUS_RE);
      if (rd && !/var\(|calc\(|%|em\b/i.test(rd[1])) {
        for (const n of pxNumbers(rd[1])) {
          if (!SCALE.radius.has(n)) {
            add(file, at, 'warn', 'radius-off-scale', `圆角 ${n}px 不在刻度上`, decl,
              '刻度：0 4 8 12 16 24 999。圆角是语义梯度，不是装饰');
            break;
          }
        }
      }

      const zi = decl.match(ZINDEX_RE);
      if (zi && /^\s*-?\d+\s*[;}]?$/.test(zi[1]) && !SCALE.z.has(Math.abs(parseInt(zi[1], 10)))) {
        add(file, at, 'info', 'zindex-off-scale', `z-index ${zi[1].trim()} 不在刻度上`, decl,
          'z-index 是最容易打架的值，收敛到 0–5 档');
      }

      // ---- 触摸目标（只看选择器最后一段是不是交互元素本身）----
      const sz = decl.match(SIZE_RE);
      if (sz && INTERACTIVE_SEL.test(lastCompound(selLine()))) {
        for (const n of pxNumbers(sz[1])) {
          if (n > 0 && n < 40) {
            add(file, at, 'warn', 'touch-target', `交互元素尺寸 ${n}px 偏小`,
              `${selLine()} · ${decl}`,
              '触摸目标 44–48px，指针环境 40px 起。小图标要外扩可点区域');
            break;
          }
        }
      }
    }

    if (importantCount > 4) {
      add(file, lineOf(text, region.offset), 'info', 'important-density',
        `本段有 ${importantCount} 处 !important`, '',
        '密度高说明选择器在互相打架，收语义层比加权重有用');
    }

    const hasHover = /:hover\b/.test(region.css);
    const hasFocus = /:focus-visible\b|:focus\b/.test(region.css);
    if (hasHover && !hasFocus) {
      metrics.hoverNoFocus.add(file);
      add(file, lineOf(text, region.offset), 'warn', 'hover-without-focus',
        '有 :hover 却没有 :focus / :focus-visible', '',
        '键盘用户没有任何位置指示。两个状态都要写，不能共用一个选择器');
    }
    if (hasHover && !/@media\s*\(\s*hover\s*:\s*hover/i.test(text)) {
      add(file, lineOf(text, region.offset), 'info', 'hover-unscoped',
        ':hover 没做触屏保护', '',
        '用 @media (hover: hover) and (pointer: fine) 包住，避免手机上"粘住"');
    }
  }
}

function sumLen(lines, upTo) {
  let n = 0;
  for (let i = 0; i < upTo; i++) n += lines[i].length + 1;
  return n;
}

function checkMarkup(file, text) {
  const ext = path.extname(file).toLowerCase();
  if (!MARKUP_EXT.has(ext) && !JSX_EXT.has(ext)) return;

  let m;
  const imgRe = /<img\b[^>]*>/gi;
  while ((m = imgRe.exec(text))) {
    if (!/\balt\s*=/.test(m[0])) {
      add(file, lineOf(text, m.index), 'warn', 'img-no-alt', '图片缺少 alt', m[0],
        '内容图写描述，装饰图写 alt=""（不能省略属性）');
    }
  }

  const labelRe = /aria-label\s*=\s*["']([^"']*)["']/gi;
  while ((m = labelRe.exec(text))) {
    const v = m[1].trim();
    if (/^(click here|点击这里|点击|按钮|button|icon|图标|更多|more|操作)$/i.test(v)) {
      add(file, lineOf(text, m.index), 'warn', 'generic-aria-label',
        `可访问名空泛："${v}"`, m[0], '读屏用户需要知道点了会发生什么，写清动作和对象');
    }
  }

  if (MARKUP_EXT.has(ext)) {
    const inlineRe = /style\s*=\s*"([^"]*)"/gi;
    while ((m = inlineRe.exec(text))) {
      if (COLOR_LIT_RE.test(m[1])) {
        add(file, lineOf(text, m.index), 'warn', 'inline-raw-color',
          '内联样式里有裸色值', m[0], '挪进 token 或类名；内联样式无法参与主题和暗色模式');
      }
    }
  }

  if (JSX_EXT.has(ext)) {
    const objRe = /\b(?:color|background|backgroundColor|borderColor|fill|stroke)\s*:\s*['"](#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))['"]/g;
    while ((m = objRe.exec(text))) {
      metrics.colors.add(m[1].toLowerCase().replace(/\s+/g, ''));
      add(file, lineOf(text, m.index), 'error', 'raw-color', '代码里写死了颜色', m[0],
        '改用 token 变量，否则主题和暗色模式覆盖不到');
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  const targets = args.filter((a) => !a.startsWith('-'));

  if (targets.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log([
      'check-system.mjs —— Web 界面结构体检器（启发式）',
      '',
      '用法： node check-system.mjs <目录或文件> [更多路径...]',
      '',
      '检查：裸色值、间距/字号/圆角/时长是否走刻度、transition: all、',
      '      去掉 outline、有 hover 没 focus、触摸目标、图片 alt、',
      '      可访问名空泛、项目有没有 token 层',
      '',
      '退出码：有 error 时 1，否则 0。',
    ].join('\n'));
    process.exit(targets.length === 0 ? 1 : 0);
  }

  const files = collect(targets);

  for (const file of files) {
    let text;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    if (text.length > 2_000_000) continue;
    scanned++;
    if (isTokenFile(file)) {
      tokenFiles++;
      continue;
    }
    const props = text.match(/--[\w-]+\s*:/g);
    if (props) {
      hasCustomProps = true;
      for (const p of props) customPropNames.push(p.replace(/\s*:\s*$/, '').trim());
    }
    checkCss(file, text);
    checkMarkup(file, text);
  }

  if (files.length > 0) {
    if (!hasCustomProps && tokenFiles === 0) {
      add(targets.join(', '), 0, 'error', 'no-token-layer',
        '整个项目里没有任何 CSS 自定义属性', '',
        '没有 token 层就没有单一来源。从 assets/tokens.skeleton.css 起步');
    } else if (customPropNames.length > 3) {
      const numeric = customPropNames.filter((p) => /^--(?:raw-)?[a-z]+-\d+$/i.test(p)).length;
      if (numeric / customPropNames.length > 0.6) {
        add(targets.join(', '), 0, 'info', 'possible-missing-semantic-layer',
          `${numeric}/${customPropNames.length} 个 token 用数值命名`, '',
          '名字说外观，换主题就名不副实。语义层应该叫 --color-surface 而不是 --gray-100');
      }
    }
  }

  report();
}

function report() {
  const order = { error: 0, warn: 1, info: 2 };
  findings.sort(
    (a, b) => a.file.localeCompare(b.file) || a.line - b.line || order[a.severity] - order[b.severity]
  );

  const tally = { error: 0, warn: 0, info: 0 };
  for (const f of findings) tally[f.severity]++;
  const tag = { error: '✗ 错误', warn: '! 警告', info: '· 提示' };

  console.log('');
  console.log('界面结构体检 · 启发式');
  console.log(`扫描 ${scanned} 个文件（跳过 ${generated} 个打包产物、${tokenFiles} 个 token/theme 文件）`);

  if (findings.length === 0) {
    console.log('');
    console.log('没有命中任何规则。这只说明没有明显问题，不说明结构是对的。');
    process.exit(0);
  }

  let current = null;
  for (const f of findings) {
    if (f.file !== current) {
      current = f.file;
      console.log('');
      console.log(`──── ${current} ────`);
    }
    const loc = f.line > 0 ? `:${f.line}` : '';
    console.log(`  ${tag[f.severity]}  ${f.rule}${loc}`);
    console.log(`      ${f.message}`);
    if (f.snippet) console.log(`      > ${f.snippet}`);
    if (f.hint) console.log(`      → ${f.hint}`);
  }

  console.log('');
  console.log('─'.repeat(52));
  console.log('结构指标');
  console.log(`  组件里的不同色值   ${metrics.colors.size} 种${metrics.colors.size ? '（理想为 0）' : ''}`);
  console.log(`  用到的间距值       ${metrics.spaces.size} 种`);
  console.log(`  有 hover 没 focus  ${metrics.hoverNoFocus.size} 个文件`);

  console.log('');
  console.log('═'.repeat(52));
  console.log(`✗ 错误 ${tally.error}    ! 警告 ${tally.warn}    · 提示 ${tally.info}`);
  console.log('');
  console.log('错误先修：它们是结构问题，会持续产生新的不一致。');
  console.log('警告是线索不是判决：transform、内联 SVG、打印样式、第三方片段都会误报。');
  console.log('提示是权衡，不必都改。');

  process.exit(tally.error > 0 ? 1 : 0);
}

main();
