# 状态：投入产出比最高的一条

> **什么时候读这个**：按钮"点了没感觉"、状态缺、键盘用户走不通。
> **只读一段的话**：「状态矩阵」表 + 「硬规则」前三条。
> **继续深入**：没有下一层。

一个交互元素没写全状态，就不算做完。这条比配色和圆角加起来都重要，因为它直接决定"点了有没有反应"。

## 状态矩阵

| 状态 | 必须表达 | 常用手段 |
|---|---|---|
| `enabled` | 可交互 | 基准样式 |
| `hover` | 指针在这上面 | 底色加深一档（约 8%）或描边出现 |
| `focus-visible` | **键盘聚焦**（不只是鼠标点过） | 2px 环形描边 + 2px 外偏移，颜色用 `outline` |
| `pressed` / `active` | 正在被按 | 底色再深一档（约 12%）或 `scale(.98)` |
| `disabled` | 不可交互 | 降低不透明度 + 去阴影 + `cursor: not-allowed` |
| `selected` | 当前选中（多选/导航/标签） | `*-container` 底色 **加** 一个非颜色标记（勾/条/图标） |
| `error` | 校验失败 | `error` 描边 + 图标 + 文字说明，三者至少两项 |
| `loading` | 等待中 | 进度或骨架 + 禁用重复提交 |

`hover` 和 `focus-visible` 是两个状态，不能用一个选择器糊过去。触屏没有 hover，键盘用户没有鼠标。

## 状态层叠加（用透明度的地方）

Material 的做法是：在 `on-*` 色上叠一层低透明度，而不是给每个状态定义一个新颜色。

| 状态 | 叠加 `on-*` 的不透明度 |
|---|---|
| hover | 8% |
| focus | 10% |
| pressed | 10% |
| dragged | 16% |
| disabled（内容） | 38% |
| disabled（容器） | 12% |

```css
.btn:hover::after {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--color-on-primary);
  opacity: 0.08;
  border-radius: inherit;
  pointer-events: none;
}
```

**这是唯一允许用透明度表达状态的地方。** 用透明度去造层级（`rgba(0,0,0,0.05)` 叠三层）仍然禁止——那会让结果依赖上下文，无法预测。区别在于：状态层是"叠加在已知底色上的一次性遮罩"，层级是被多个组件继承的语义。

比例是 [多源一致] 的起始值，项目可以调，但必须全站一致。另一个更省事的做法：直接用 `color-mix()` 在 token 层算出 `--color-primary-hover`，组件里就不出现透明度。

## CSS 骨架

```css
.btn {
  background: var(--color-primary);
  color: var(--color-on-primary);
  min-height: 40px;              /* 指针环境；触屏 ≥ 48 */
  min-width: 40px;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  transition: background var(--dur-short) var(--ease-standard),
              transform var(--dur-short) var(--ease-standard);
}
.btn:hover       { background: var(--color-primary-hover); }
.btn:active      { background: var(--color-primary-pressed); transform: scale(.98); }
.btn:focus-visible {
  outline: 2px solid var(--color-outline);
  outline-offset: 2px;
}
.btn[disabled],
.btn[aria-disabled="true"] {
  background: var(--color-surface-container);
  color: var(--color-on-surface-disabled);
  box-shadow: none;
  cursor: not-allowed;
  pointer-events: none;          /* 前提：状态已由 aria 暴露 */
}
.btn[aria-busy="true"] { /* 进度 + 阻止重复点击 */ }
```

## 硬规则

1. **`focus-visible` 不能省，也不能用 `outline: none` 了事。** 键盘用户唯一的位置指示就是它。需要去掉默认 outline 时，必须同时提供替代的可见样式。
2. **状态不能只靠颜色。** 选中/错误/成功都要有非颜色标记（图标、形状、文字），否则色觉障碍用户看不出。还要满足对比度：状态色与基准色之间至少 3:1。
3. **`disabled` 不等于消失。** 仍要能看清它是什么（文字对比度 ≥ 3:1），只是明显不可用。另一个做法是保留可聚焦、点击时给出为什么不能用的说明，这对可访问性更好。
4. **hover 不能是唯一的发现方式。** 只在 hover 时出现的操作，触屏用户永远看不到。
5. **按下必须有即时反馈**（≤150ms），否则用户会重复点击。
6. **所有状态都要能被读屏感知**：`disabled` 用 `disabled` 属性或 `aria-disabled`，加载用 `aria-busy`，错误用 `aria-invalid` + `aria-describedby` 指向错误文本。
7. **状态后缀统一命名**：`--color-*-hover / -pressed / -disabled`，别混用 `-active`、`-press`、`-focus`。

## 常见遗漏

- 只写了 hover，没写 focus-visible。
- 输入框校验失败只变红边，没有文字说明。
- 选中态只有底色，复选框看不见勾。
- 提交按钮点完没有 loading，用户连点三次。
- 表格里的按钮整列没有 disabled 态，数据加载中也能点。
- `:hover` 写在触屏媒体查询外面，手机上点了变"粘住"。
- 深色模式下状态色没重映射，hover 之后反而变浅。

## 自检清单

新建或改一个交互组件，逐条过：

- [ ] enabled / hover / focus-visible / pressed / disabled 全覆盖
- [ ] 需要的话补 selected / error / loading
- [ ] 触屏环境 48px 触摸目标，指针环境 40px 起
- [ ] 键盘 Tab 能到，Space/Enter 能触发
- [ ] 状态不只靠颜色区分
- [ ] 动效尊重 `prefers-reduced-motion`
