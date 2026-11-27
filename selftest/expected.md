# 自检样本

用来验证 `scripts/check-system.mjs` 真的在工作，也用来防止改动后规则悄悄失效。

```powershell
# 错例：应该报 8 个错误、18 个警告、3 个提示，退出码 1
node ../scripts/check-system.mjs ./bad.css ./bad.html

# 正确写法：应该 0 错误 0 警告，退出码 0
node ../scripts/check-system.mjs ./good.css
```

## 错例里故意埋的问题

`bad.css`

| 位置 | 问题 | 期望规则 |
|---|---|---|
| `background: #fef7ff` | 裸色值 | `raw-color`（错误） |
| `padding: 22px` | 间距不在刻度 | `spacing-off-scale` |
| `border-radius: 10px` | 圆角不在刻度 | `radius-off-scale` |
| `box-shadow: ... rgba(0,0,0,.2)` | 阴影色值写死 | `shadow-raw-color` |
| `transition: all 0.3s ease` | all + 时长 + 曲线三连 | `transition-all`（错误）/ `duration-literal` / `easing-literal` |
| `.btn { height: 28px }` | 触摸目标偏小 | `touch-target` |
| `font-size: 15px` | 字号不在阶梯 | `font-size-off-scale` |
| `outline: none` | 焦点轮廓被去掉 | `outline-none`（错误） |
| `.card:hover` 无 focus | 状态不全 | `hover-without-focus` |
| `z-index: 777` | 不在刻度 | `zindex-off-scale` |

`bad.html`

| 位置 | 问题 | 期望规则 |
|---|---|---|
| `<img src>` 无 alt | 无障碍 | `img-no-alt` |
| `aria-label="点击这里"` | 可访问名空泛 | `generic-aria-label` |
| `style="color: #333"` | 内联裸色值 | `inline-raw-color` |
| `<style>` 里 `#fff` | 裸色值 | `raw-color`（错误） |

两个文件都不含 CSS 自定义属性，所以还会额外命中一次项目级 `no-token-layer`。

## 已知误报（设计如此，不是 bug）

- `transform: translate(13px, 0)` 这类位移不参与间距检查——它是几何不是排版。
- 内联 SVG 的 `fill="#fff"`：会被 `inline-raw-color` 报出来，装饰性图标可忽略。
- 打印样式里的裸值：会报，可忽略。
- 单个文件里合法定义 L1 色值时，会得到 `raw-color-in-token` 提示——那是确认项，不是问题。
