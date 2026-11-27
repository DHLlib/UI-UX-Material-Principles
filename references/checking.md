# 体检器：报告 → 该读哪一节

> **只读一段的话**：下面的规则映射表。查到你看到的那行规则编号，修法就在指定文件的那一节。
> **什么时候需要这个**：跑完 `scripts/check-system.mjs`，报告里有你看不懂的条目。
> **继续深入**：本文档读完即可，没有下一层。

## 用法

```powershell
node <skill-base>/scripts/check-system.mjs <目录或文件>
```

`<skill-base>` 是含 SKILL.md 的目录。可传多个路径。自动跳过 `node_modules`、打包产物（`bundle.js`、`*.min.*`、`chunk-*`）和 token/theme 文件——那些地方的值是产物或定义本身，不是问题。

退出码：有 error 时 1，否则 0。可以直接挂进 CI 或 pre-push。

## 输出怎么读

| 级别 | 该怎么办 |
|---|---|
| ✗ 错误 | 先修。它们是结构问题，会持续产生新的不一致 |
| ! 警告 | **线索不是判决**。回代码确认，误报常见 |
| · 提示 | 权衡，不必都改 |

先修错误，再挑警告里"同类最多"的那一类批量处理，不要按文件顺序逐条改。

## 规则映射表

| 规则 | 含义 | 修法读哪里 |
|---|---|---|
| `no-token-layer` | 全项目没有任何 CSS 自定义属性 | `foundations.md` → 三层；起步用 `assets/tokens.skeleton.css` |
| `possible-missing-semantic-layer` | 多数 token 用数值命名（`--gray-100`） | `foundations.md` → 命名规则 |
| `raw-color` | 组件里出现裸色值 | `color-roles.md` → 硬规则 |
| `raw-color-in-token` | 自定义属性里存了裸色值 | 确认属 L1 就正常；`foundations.md` → 三层 |
| `shadow-raw-color` | 阴影／滤镜里的色值写死 | `scales.md` → 层级高度 |
| `inline-raw-color` | `style="..."` 里有裸色值 | `color-roles.md` → 硬规则 |
| `spacing-off-scale` | 间距不在刻度上 | `scales.md` → 间距 |
| `font-size-off-scale` | 字号不在阶梯上 | `scales.md` → 字号 |
| `radius-off-scale` | 圆角不在刻度上 | `scales.md` → 圆角 |
| `zindex-off-scale` | z-index 不在刻度上 | `scales.md` → 刻度是封闭集合 |
| `duration-literal` | 时长写死 | `motion.md` → 配对规则 |
| `easing-literal` | 曲线用关键字裸写 | `motion.md` → 曲线表 |
| `easing-inline` | 就地写了 `cubic-bezier()` | `motion.md` → 曲线表 |
| `transition-all` | `transition: all` | `motion.md` → 三条禁令 |
| `outline-none` | 去掉了焦点轮廓 | `accessibility.md` → 键盘 |
| `hover-without-focus` | 有 `:hover` 没 `:focus-visible` | `states.md` → 状态矩阵 |
| `hover-unscoped` | `:hover` 没做触屏保护 | `adaptive.md` → 指针 vs 触摸 |
| `touch-target` | 交互元素尺寸偏小 | `states.md` → CSS 骨架 |
| `img-no-alt` | 图片缺 `alt` | `accessibility.md` → 语义与命名 |
| `generic-aria-label` | 可访问名空泛 | `accessibility.md` → 语义与命名 |
| `important-density` | 一处塞了多个 `!important` | `foundations.md` → 为什么要分层 |

## 已知误报

这些情况会报，但通常不该改：

- `transform: translate(13px, 0)` —— 几何位移，不是排版间距。
- 内联 SVG 的 `fill="#fff"` —— 装饰性图标可忽略。
- 打印样式里的裸值 —— 打印是独立媒介，可忽略。
- 单个文件里合法定义 L1 色值时的 `raw-color-in-token` —— 那是确认项。
- 第三方组件被复制进仓库 —— 优先隔离而不是改它。

报告出现误报时，**不要逐条硬改**。先判断是不是这类；确实要长期豁免，在项目里加 `.checkignore` 是下一步扩展，当前版本只能靠人筛。

## 规则抓不到的部分

工具只能判"写没写对"，判不了"该不该这样"。下面这些必须人看：

- 强调层级是否过剩（满屏主色不会有规则报错）
- 状态是否只换了颜色、没有非颜色标记（色觉障碍）
- 反馈通道是否用错语义（弹窗干告知的活）
- 刻度虽然封闭，但选了不合适的那一档
- 断点虽然用了尺寸类别，但布局形态没变
- 页头文案是否冗余、首屏是否被说明和元信息压低；这需要看渲染截图，见 `content-first.md`

这几件事看 `states.md`、`feedback-channels.md`、`adaptive.md`。没法机械判定，靠上面的原则判断。
