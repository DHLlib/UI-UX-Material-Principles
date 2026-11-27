# 布局形态切换的具体写法

> **这是层 2。** 你在 `../adaptive.md` 看到"要按尺寸类别换形态"之后才来。
> **只读一段的话**：「列表 + 详情」那一节，它是最值得做的一处替换。
> **读完就停**：拿完模式回 `../adaptive.md` 过测试清单。

## 原则回顾

`../adaptive.md` 说的是"替换优先于缩放"。这里给可抄的实现。三个模式覆盖绝大多数产品：

1. 单栏 → 列表 + 详情
2. 底部导航 → 侧轨 → 常驻侧栏
3. 数据表 → 卡片列表

## 一、列表 + 详情

compact 用两个页面，expanded 用左右分栏。

```css
.split {
  display: grid;
  grid-template-columns: 1fr;
  min-height: 0;
}

@media (min-width: 840px) {
  .split {
    grid-template-columns: minmax(280px, 360px) 1fr;
    gap: var(--space-xl);
  }
  .split__detail { display: block; }
}

/* compact 下详情是独立路由，靠这个隐藏内联详情 */
@media (max-width: 839px) {
  .split__detail { display: none; }
}
```

路由层配合：compact 下点列表项 push 一个详情路由；expanded 下同一个点击只更新右侧。

```js
const wide = window.matchMedia('(min-width: 840px)');
const onSelect = (id) => {
  if (wide.matches) {
    history.replaceState({ id }, '', `/items/${id}`); // 不新增历史条目
    renderDetail(id);
  } else {
    navigate(`/items/${id}`);
  }
};
```

`replaceState` 而不是 `pushState`：返回键不该回到"上一个详情"。

## 二、导航形态

```css
.nav--bottom { display: flex; }      /* compact 默认 */
.nav--rail   { display: none; }
.nav--side   { display: none; }

@media (min-width: 600px) {
  .nav--bottom { display: none; }
  .nav--rail   { display: flex; flex-direction: column; width: 80px; }
}

@media (min-width: 840px) {
  .nav--rail   { display: none; }
  .nav--side   { display: flex; flex-direction: column; width: 240px; }
  .nav--side .label { display: inline; }   /* 侧栏带文字，侧轨只有图标 */
}
```

三条判断：

- 底部导航上限 5 项。超过就换抽屉或侧轨，别做横向滚动。
- 侧轨只有图标 → 必须有 `aria-label`，且当前项要有非颜色标记（见 `../states.md`）。
- 常驻侧栏的宽度别再跟着内容长，用固定档位（240 / 280）。

## 三、表格降级

```css
/* expanded：真表格 */
@media (min-width: 840px) { .as-table { display: table; } .as-cards { display: none; } }

/* compact：卡片列表，表格语义仍在 DOM 里 */
@media (max-width: 839px) { .as-table { display: none; } .as-cards { display: grid; gap: var(--space-md); } }
```

两种做法二选一：

- **同一份 DOM 两套样式**（推荐）：用 `role="table"` 保留语义，CSS 换布局。代价是 CSS 复杂，收益是无障碍不打折。
- **两个组件**：简单，但容易只维护一个，另一个长期腐烂。

不要用横向滚动糊过去——用户不会左右滑看表。真要保留，至少固定首列。

## 四、容器查询

按**组件所在容器**适配，比按视口更准。同一张卡片在侧栏和主栏里应该两种形态，但视口宽度是同一个。

```css
.card-host { container-type: inline-size; }

@container (min-width: 400px) {
  .card { display: grid; grid-template-columns: 120px 1fr; }
}
@container (max-width: 399px) {
  .card { display: flex; flex-direction: column; }
}
```

注意：

- 要给容器显式 `container-type`，否则 `@container` 不生效。
- 容器查询和视口查询会叠加，写之前先确定这块归哪一个管，别两套都写。
- 支持已经很广，但老浏览器会退化成默认样式——默认样式必须先写得能用。

## 五、指针 vs 触摸的完整写法

```css
.btn { min-height: 40px; min-width: 40px; }

@media (pointer: coarse) {
  .btn { min-height: 48px; min-width: 48px; }
}

/* hover 只在真有指针时生效，避免手机上"粘住" */
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: var(--color-primary-hover); }
}
```

`pointer: coarse` 比 `max-width` 更可靠：触摸屏笔记本是宽屏但不是精细指针。

## 六、栅格与窗格的数值

**这些数字是起点，不是依据。** 列数一项在不同资料里就有"4/8/12"和"4/8/12/12/12"两种给法，列间距 8/12/16/24 都有人写。

| 项 | 参考值 | 可信度 |
|---|---|---|
| 边距（Margin） | Compact 16，其余 24 | [多源一致] |
| 列间距（Gutter） | 16（紧凑）、24（大屏） | [项目约定] |
| 列数 | 4 / 8 / 12 | [项目约定]，争议最大 |
| 窗格间隔（spacer） | 24 | [多源一致] |
| 固定窗格宽度 | Expanded ~360、Large 以上 ~412 | [单源，落地前核实] |

两条结构性规则比具体数字重要：

1. **至少保留一个弹性窗格**随窗口伸缩，其余可以定宽。
2. **导航区不占主内容的列栅格**——rail / drawer 先占掉宽度，主区在**剩余空间**里重新算列。把导航算进 12 列是常见错。

## 流式还是定宽

- **Fluid**：列宽随视口拉伸，边距和间距固定。适合信息密度高的操作界面。
- **Fixed**：内容到最大宽度后居中，外边距自动变大。适合阅读为主的页面。

```css
.layout {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  column-gap: var(--gutter);
  padding-inline: var(--margin);
  max-width: 1600px;      /* 定宽上限，超过就居中 */
  margin-inline: auto;
}
```

`minmax(0, 1fr)` 不能省：写成 `1fr` 时长内容（URL、代码、表格）会把列撑破。

卡片流可以退化成 `repeat(auto-fill, minmax(280px, 1fr))`，不必套 12 列。

## 测试矩阵

| 宽度 | 检查什么 |
|---|---|
| 320 | 有没有横向滚动；表格是否已降级 |
| 390 | 触摸目标是否 48；底部导航是否 ≤5 项 |
| 768 | 是否已切到侧轨；正文行宽是否仍 45–75ch |
| 1024 | 是否已双栏；详情是否内联 |
| 1440 | 表单是否被拉满（应限宽 ~480）；正文是否超宽 |

每个宽度再做三件事：浏览器缩放到 200%、系统字号调大、关掉动效。这三项过的界面，才算适配完成。
