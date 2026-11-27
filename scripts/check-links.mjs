#!/usr/bin/env node
/**
 * check-links.mjs —— 校验 skill 内部指路是否还通
 *
 * 渐进式披露靠的是一堆指针：SKILL.md → references/*.md → references/deep/*.md。
 * 文件改名或段落挪位，指针就会静默失效——读者被送到 404，然后以为自己找错了地方。
 *
 * 检查：markdown 链接、反引号里的 .md 路径、以及 #锚点 是否对得上标题。
 * 用法： node check-links.mjs [skill目录]   退出码：有问题 1
 */

import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2] || '.';
const files = [];

(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name === '.git') continue;
      walk(full);
    } else if (e.name.endsWith('.md')) {
      files.push(full);
    }
  }
})(root);

// 按 GitHub 的 slug 规则归一化：去标点、空格转连字符
const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[`*_]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/[\s-]+/g, '-');

let broken = 0;
let checked = 0;

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const dir = path.dirname(file);
  const refs = [];

  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) refs.push(m[1]);
  for (const m of text.matchAll(/`((?:\.\.?\/)?[\w./-]+\.md)(#[^`\s]*)?`/g)) {
    refs.push(m[1] + (m[2] || ''));
  }

  for (const ref of refs) {
    if (/^https?:/i.test(ref) || ref.startsWith('#')) continue;
    const [p, anchor] = ref.split('#');
    if (!p) continue;
    const target = path.resolve(dir, p);
    checked++;

    if (!fs.existsSync(target)) {
      console.log(`✗ ${path.relative(root, file)}  →  找不到 ${ref}`);
      broken++;
      continue;
    }
    if (anchor) {
      const t = fs.readFileSync(target, 'utf8');
      const heads = [...t.matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) => norm(m[1]));
      if (!heads.some((h) => h.includes(norm(anchor)))) {
        console.log(`! ${path.relative(root, file)}  →  锚点对不上 ${ref}`);
        broken++;
      }
    }
  }
}

console.log(`检查 ${files.length} 个文档、${checked} 处引用，问题 ${broken} 处。`);
process.exit(broken ? 1 : 0);
