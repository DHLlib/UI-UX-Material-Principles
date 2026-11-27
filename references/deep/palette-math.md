# 从品牌色算出整套角色

> **这是层 2。** 你在 `../color-roles.md` 看到"tone 40 / 90 那套映射"之后才来。
> **只读一段的话**：「结论」那一段 + 「用法」。**不要手算**，跑生成器。
> **读完就停**：算出变量后回 `../color-roles.md` 检查硬规则。

## 结论（先看这个）

**用官方算法生成，不要手算。** 我们实测过手算配方的偏差：25 个角色里 ΔE00 中位数 **2.3**、最大 **21.4**，5 个角色肉眼明显不同。手算不是"微小偏差"，是会产生可见错误。

```powershell
npx tsx scripts/gen-palette.mjs "#你的品牌色" --raw
```

下面保留手算的原理，是为了让你**看得懂生成结果**，不是让你照着算。

## M3 用的是 HCT，不是 OKLCH

Material 的调色板由 **HCT**（Hue、Chroma、Tone）生成，Tone 就是 L\*——这才是"tone 40 在任何色相上明暗一致"的根源。官方实现是 `@material/material-color-utilities`。当前版本（0.4.x）默认走 **ColorSpec2025**，和 2021 版规范的角色映射**已经不一样了**（见下方"规范在变"）。

OKLCH 只在一种情况值得用：你想零依赖、纯 CSS 解决问题，并且接受手写所有值。那也请用下面的校正表，别用 `tone/100`。

## 实测：手算配方错在哪

用种子 `#6750a4` 跑官方算法，和 `oklch(L C 306)` 手算配方逐角色对比：

| 角色 | 官方 | 手算 | ΔE00 |
|---|---|---|---|
| `on-primary-container`（亮） | #4d3d75（tone 30） | #12081b（tone 3） | **21.4** |
| `on-primary`（暗） | #36275d（tone 20） | #2c193e（tone 13） | **7.0** |
| `primary`（亮） | #65558f（tone 40） | #6d4494（tone 37） | **6.6** |
| `primary-container`（暗） | #4d3d75（tone 30） | #4c2a6a（tone 24） | **6.0** |
| `outline`（亮） | #7a757f（tone 50） | #88848d（tone 56） | **5.7** |
| `surface-container-lowest`（暗） | #0f0d13（tone 4） | #1e1c21（tone 11） | 4.2 |
| `on-surface-variant`（亮） | #49454e（tone 30） | #57535c（tone 36） | 4.8 |
| `surface`（亮） | #fdf7ff（tone 98） | #fcfbfe（tone 99） | 3.6 |

三个根因，每个都得单独记：

### 一、`L ≈ tone/100` 是错的

OKLCH 的 L 和 L\* 不是线性关系。实测：

| tone | `tone/100` | 实际 OKLCH L | 偏差 |
|---|---|---|---|
| 10 | 0.10 | **0.243** | +0.143 |
| 20 | 0.20 | **0.325** | +0.125 |
| 30 | 0.30 | **0.410** | +0.110 |
| 40 | 0.40 | **0.496** | +0.096 |
| 80 | 0.80 | 0.834 | +0.034 |
| 90 | 0.90 | 0.917 | +0.017 |

**暗端错得最狠**：tone 10 实际是 0.243，差了近 0.15——那足够把一个深色文字变成几乎全黑。亮端误差小，所以只看浅色主题时不容易发现。

### 二、色度不是"两端都压小"

OKLCH 的 C 和 HCT 的 chroma 不是一回事。实测主色阶梯：

| tone | 6 | 10 | 20 | 40 | 80 | 90 | 98 |
|---|---|---|---|---|---|---|---|
| C | 0.118 | **0.140** | 0.135 | 0.130 | 0.094 | 0.047 | 0.012 |

色度在**暗端最高**（tone 10 到 0.14），往亮端才迅速下降。原来"极暗和极亮处都要压色度"的经验是错的：暗端 sRGB 放得下，压了反而发死。

### 三、角色映射也过期了

2021 版规范和现在的 ColorSpec2025 不同：

| 角色 | 2021 | 现在 |
|---|---|---|
| `on-primary-container`（亮） | tone 10 | **tone 30** |
| `error`（亮） | #b3261e | **#ba1a1a** |
| `error`（暗） | #f2b8b5 | **#ffb4ab** |
| 暗色 `surface-container-lowest` | 无人用 | **tone 4**（不是 12）|

这就是"写死映射表"的根本问题：**规范在演进，手写的表会静默过期**。生成器跟着库升级，手算不会。

## 角色映射（ColorSpec2025，供核对生成结果）

亮色走 40 / 90 / 30，暗色走 80 / 30 / 90：

| 角色 | 亮色 tone | 暗色 tone | 取自哪个色板 |
|---|---|---|---|
| `primary` | 40 | 80 | primary |
| `on-primary` | 100 | 20 | primary |
| `primary-container` | 90 | 30 | primary |
| `on-primary-container` | 30 | 90 | primary |
| `surface` | 98 | 6 | neutral |
| `surface-container-lowest` | 100 | 4 | neutral |
| `surface-container-low` | 96 | 10 | neutral |
| `surface-container` | 94 | 12 | neutral |
| `surface-container-high` | 92 | 17 | neutral |
| `surface-container-highest` | 90 | 22 | neutral |
| `on-surface` | 10 | 90 | neutral |
| `on-surface-variant` | 30 | 80 | **neutral-variant** |
| `outline` | 50 | 60 | **neutral-variant** |
| `outline-variant` | 80 | 30 | **neutral-variant** |
| `inverse-surface` | 20 | 90 | neutral |
| `inverse-on-surface` | 95 | 20 | neutral |
| `error` | 40 | 80 | error（固定红，不随品牌） |

注意 `on-surface-variant`、`outline`、`outline-variant` 来自 **neutral-variant**，不是 neutral。用错色板，描边会偏灰、和文字不协调。

## 用法

```powershell
# 生成全套语义变量（可直接粘进项目）
npx tsx scripts/gen-palette.mjs "#3b5bdb"

# 连原始色阶一起，用于自定义角色
npx tsx scripts/gen-palette.mjs "#3b5bdb" --raw
```

依赖：`npm i -D @material/material-color-utilities`。

**为什么必须用 tsx**：这个包是 ESM，但内部 `import` 没写 `.js` 扩展名，裸 `node` 会报 `ERR_MODULE_NOT_FOUND`。项目里用 Vite / webpack 没这个问题（打包器会解析），只有单独跑脚本才需要 tsx。

生成结果里每个角色都带 tone 注释，方便核对。

## 对比度必须算，不能估

WCAG 用相对亮度比，和 OKLCH 的 L、HCT 的 tone 都不是一回事，三套数值不能互相换算；ΔE00 也不是其中任何一套，下节分开讲。

```js
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

ratio('#65558f', '#ffffff'); // 6.46 ✓ 正文可用
ratio('#cfbdfe', '#141218'); // 10.95 ✓ 暗色 primary
ratio('#7a757f', '#fdf7ff'); // 4.26 ✓ 够 3:1（描边），✗ 不够 4.5（当文字色）
```

最后一行值得记住：`outline` 是给**边框**设计的 3:1 档，拿它当正文色会不达标。同一个色值在两种用途下门槛不同。

要过：

- `on-X` 与 `X`：≥ 4.5:1（正文类），≥ 3:1（≥24px 或 ≥18.66px 加粗）
- `on-surface-variant` 这类次要文字：仍要 ≥ 4.5:1，不要因为"次要"就降到 3
- 功能性描边与底色：≥ 3:1，否则输入框在低对比屏上消失；装饰分隔线不受 WCAG 1.4.11 约束，但仍要可读

配不出满足的值，说明这一档 tone 选错了，往上或往下挪一档，不要改对比度要求。

## 每个数值属于哪个空间

同一个"40"在四套系统里不是同一件事。写进 DESIGN.md、代码注释或验收记录时，标清楚它属于哪套：

| 数值 | 属于 | 用来做什么 | 不能拿来做什么 |
|---|---|---|---|
| HCT `tone` | Material HCT（tone = CIE L\*） | 跨色相的明度对齐、角色生成 | 当 WCAG 对比度、当 OKLCH 的 L |
| OKLCH `L` | OKLab 的感知明度 | 零依赖 CSS、手写色阶 | 直接当 tone、当 WCAG 亮度 |
| WCAG 相对亮度 | sRGB 线性化后的 Y | 算 4.5:1 / 3:1 | 当感知明度、当色差 |
| ΔE00 | CIELAB 上的 CIEDE2000 色差 | 判断两个颜色是否可分辨 | 当对比度门槛、跨介质直接套 |

ΔE00 的经验起点（不是 WCAG，也不是本 skill 的实测值）：< 1 基本不可辨；1–2 要并排细看；≥ 5 通常一眼可辨；分类色板 ≥ 10 起步，仍要过灰度／CVD。阈值随面积、底色和观察条件变，别把它当规范。

**规范状态**：WCAG 2.2（2023-10 首次发布，2024-12 现行版）仍是基线；WCAG 3 截至 2026-11 仍是 Working Draft，APCA 是讨论中的对比度方法，不是现行要求。不要在项目里悄悄用 APCA 替换 4.5:1 / 3:1；要试就明确记录为预研，并保留 WCAG 2.2 的验收。

## 色彩无障碍

不只算对比度。红绿型色盲（最常见）看到 `error` 和 `success` 几乎是同一个颜色。所以：**状态必须另有非颜色标记**，见 `../states.md` 硬规则 2。

抽查方法：Chrome DevTools → Rendering → Emulate vision deficiencies，看红绿、蓝黄两种，重点看错误态、成功态、图表分块。

## 常见坑

- 用 `tone/100` 当 OKLCH 的 L —— 暗端偏差 0.14，直接错。
- 暗端压色度 —— 实测 tone 10 的 C 是 0.140，压了会发死。
- `on-surface-variant`、`outline` 用 neutral 而不是 neutral-variant —— 描边偏灰。
- `error` 接进 seed —— 用户换品牌色后，错误提示看不出是错误。
- 抄 2021 版的映射表 —— `on-primary-container` 是 tone 30 不是 10。
- 只算 `primary` 的对比度，不算 `outline` —— 输入框在浅背景上消失。
- 用 HSL 生成阶梯 —— 不同色相的"40"明暗不一，映射全乱。
