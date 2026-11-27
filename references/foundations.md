# 基础：三层 token 与现场盘点

> **什么时候读这个**：不知道项目现有什么、token 该怎么分层、从哪下手。
> **只读一段的话**：「三层」表 + 「命名规则」。建骨架只需要这两节。
> **继续深入**：没有下一层。抄 `../assets/tokens.skeleton.css` 直接能用。

## 为什么要分层

不是因为 Material 这么做，是因为三个具体后果：

- **改主题只改一层**：暗色模式、品牌换色，只动语义层，组件一行不改。
- **一致性可验证**：一个值只有一个来源，所以"这个按钮和那个按钮为什么不一样"变成可查的问题，不再是审美争论。
- **表达意图**：`--color-danger` 说的是"危险"，`#ba1a1a` 说的是"红"。前者能在暗色模式下依然成立。

## 三层

| 层 | 名字 | 内容 | 谁可以引用 |
|---|---|---|---|
| L1 | 原始（reference） | 纯数值，无语义：`--raw-blue-40: #6750a4`、`--raw-space-4: 4px`、`--raw-radius-12: 12px` | 只允许 L2 |
| L2 | 语义（system） | 用途命名：`--color-primary`、`--space-md`、`--radius-card` | L3、少量直接写样式的地方 |
| L3 | 组件（component） | 单个组件的私有变量：`--button-bg: var(--color-primary)` | 只有该组件自己 |

**引用方向只能是 L3 → L2 → L1。**

塌掉的样子：

```css
/* 塌：组件直连原始值或裸值 */
.card { background: #fef7ff; padding: 16px; }

/* 塌：语义层里反向引用组件 */
:root { --color-primary: var(--button-bg); }

/* 对 */
:root {
  --raw-purple-40: #6750a4;
  --raw-purple-90: #e8def8;
  --color-primary: var(--raw-purple-40);
  --color-primary-container: var(--raw-purple-90);
}
.card { background: var(--color-surface-container-low); padding: var(--space-md); }
```

名字随便起，层次不许塌。两个 token 层也算分层，只要语义层是独立的一层。

## 命名规则

**语义名说用途，不说外观。**

- `--color-surface` ✅ / `--color-gray-100` ❌（换主题后这个变量还是灰色的吗？）
- `--space-md` ✅ / `--space-16` ❌（改刻度后这个名字在撒谎）
- `--text-body` ✅ / `--font-16` ❌

例外：L1 层可以用数值名，因为它本来就是数值。

**状态用统一后缀**：`--color-primary-hover`、`--color-surface-pressed`。不要一个组件写 `-active` 另一个写 `-press`。

## 现场盘点（四步）

1. **抓现值**
   ```powershell
   # 十六进制
   Select-String -Path src\**\*.css,src\**\*.vue -Pattern '#[0-9a-fA-F]{3,8}\b'
   # 内联 px 间距
   Select-String -Path src\**\*.css -Pattern '(margin|padding)[^;]*:\s*[^;]*\d+px'
   ```
   也直接跑 `scripts/check-system.mjs`，一次拿全。

2. **按角色计数**：把抓到的值按"它想干什么"归类。比如所有卡片背景一共出现了几种？出现 5 种就是 5 个问题，不是 5 个值的问题。

3. **提层**：出现 ≥3 次且语义明确的 → 进 L1；被多个组件共用的语义 → 进 L2。只出现一次、又没有特殊理由的 → 收进刻度或直接删。

4. **标孤儿**：找不到归属的样式（"这个 22px 是谁写的"）要么归位，要么承认是例外并写进例外清单。

## 起步

`assets/tokens.skeleton.css` 是一个可直接改的空骨架：三层都建好、注释标了每个槽位该填什么。抄进项目，把值换成品牌值，再从组件往上收。

**不要一次改完。** 先建 L2 语义层（哪怕它暂时指向现存的散值），再逐个组件改成引用语义层。中途项目始终可运行。
