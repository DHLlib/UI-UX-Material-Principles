# 动效：时长和曲线必须命名、复用

> **什么时候读这个**：过渡生硬、8 个组件 8 个时长、`transition: all` 遍布、动画掉帧。
> **只读一段的话**：「曲线」表 + 「配对规则」。这两节定完，剩下的都是执行。
> **继续深入**：跟手拖拽、可中断动效的弹簧参数 → `deep/motion-physics.md`
> （只有符合那三种情况才往下读，否则 CSS `transition` 就够）

## 曲线

| 名字 | 值 | 用在 |
|---|---|---|
| standard | `cubic-bezier(0.2, 0, 0, 1)` | 元素在屏幕上移动、状态切换 |
| decelerate | `cubic-bezier(0, 0, 0, 1)` | **进场**（从屏外/收起进入） |
| accelerate | `cubic-bezier(0.3, 0, 1, 1)` | **出场**（离开、消失） |
| emphasized | `cubic-bezier(0.2, 0, 0, 1)` + 更长时长 | 重要转场、大面积元素 |

进场慢起快停，出场快起慢停——这是"自然"的底层原因，不是品味。

```css
:root {
  --dur-short: 120ms;   /* 微反馈 */
  --dur-medium: 240ms;  /* 元素过渡 */
  --dur-long: 400ms;    /* 整屏转场 */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-decelerate: cubic-bezier(0, 0, 0, 1);
  --ease-accelerate: cubic-bezier(0.3, 0, 1, 1);
}
```

## 配对规则

- 进场 `decelerate`，出场 `accelerate`，同屏移动 `standard`。
- **同一次转场两侧用同一时长**，不要进场 200ms 出场 400ms（除非有意让关闭更慢，那要能说出理由）。
- 时长随距离：小元素 120ms，跨区域 240ms，整屏 400ms。
- 交互反馈（hover、按下）**≤ 150ms**，超过就显得迟钝。

## 编排

- 一次转场最多两级错峰，间隔 30–50ms。三级以上就开始拖沓。
- 同一时刻动的属性不超过两个。
- 列表入场最多动前 10 项，其余直接出现（性能 + 用户不会等的）。

详细时间轴 → `deep/motion-physics.md#编排`

## 手势

拖拽、滑动关闭这类跟手动效不能用固定时长，要用弹簧物理（可中断、速度延续）。参数和实现 → `deep/motion-physics.md`

非手势场景不要用弹簧，会显得浮夸。

## 三条禁令

1. **禁止 `transition: all`。** 它会把布局属性、颜色、阴影一起插值，掉帧且不可预期。写成明确属性列表。
2. **禁止给 `display` / `visibility` 加 transition**（无效），要用 `opacity` + `pointer-events`，或用 `@starting-style` + `transition-behavior: allow-discrete`。
3. **禁止无限循环的装饰性动画出现在内容区**（闪烁、呼吸光）。只允许出现在加载态，且要有 `prefers-reduced-motion` 降级。

## 无障碍降级

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
```

降级不是"没有动效"，是"不再位移"。可以用 100ms 的淡入替代位移，保留状态变化的可感知性。

## 自检

- [ ] 时长全部来自 token，没有裸的 `0.3s`
- [ ] 曲线至少分了 standard / decelerate / accelerate
- [ ] 没有 `transition: all`
- [ ] 进场用 decelerate、出场用 accelerate
- [ ] 只动 transform / opacity
- [ ] 有 reduced-motion 降级
