# UI-UX-Material-Principles

**简体中文** · [English](./README.en.md)

> 面向新手的视觉引导式设计助手，在 Vibe Coding 时确立项目专属的设计公约。

## 这是什么

`material-principles` 是一个用于新系统设计与既有系统重新设计的 Agent Skill。它借用 Material Design 的工程方法，但不要求界面采用 Material 的外观。

它解决的不是“AI 会不会写 CSS”，而是 AI 在每个页面和组件里反复做出不同的局部决定：对齐漂移、卡片样式不一、配色随意、圆角关系失调、状态缺失。

这套 Skill 通过**简单引导、视觉比较和明确公约**，减少无意义的随机发挥，同时保留品牌、构图和视觉个性的创作空间。

## 核心工作方式

当设计方向不明确时，按以下顺序进行：

```text
系统类型／主要任务
  → 布局偏好
  → 配色方向
  → 3–5 个带颜色的骨架图
  → 用户选择、组合或修改
  → 形成项目专属的 DESIGN.md
```

- 每次只解决一个决定，不重复询问已经提供的信息。
- 不知道如何选择时，会给出推荐项和具体取舍。
- 所有候选使用同一内容、同一主要视口和相近完成度，确保可以比较。
- 骨架图实际呈现布局、颜色、层级、密度与圆角关系，而不是只有文字描述。
- **没有获得明确视觉确认，不生成正式 DESIGN.md。**

候选图是探索证据，不是生产组件代码。已有已批准设计稿，或用户明确要求沿用现有视觉方向时，可以跳过重复引导。

## 三种使用方式

| 模式 | 用途 | 默认产出 |
|---|---|---|
| 建立／修订公约 | 为新系统或重新设计确定共同规则 | 项目专属 DESIGN.md |
| 应用公约 | 按既有公约完成用户要求的界面 | 用户要求的页面或组件，以及实际验证结果 |
| 审计实现 | 检查实现是否偏离公约 | 按严重／偏离／建议分级的报告 |

**建立公约时，不默认生成组件库、token 代码或目标页面。** 只有另行要求实现时，才修改业务代码。

对于既有系统的重新设计，保留产品事实、业务功能和必要品牌资产；旧布局、旧样式和旧 DESIGN.md 只作为现状证据，不自动成为新方向的约束。

## 设计公约覆盖什么

根据项目实际需要，公约可以约定：

- 首屏内容预算、文案减法与视觉／交互引导
- 配色角色、明暗主题、状态层与对比度
- 字体阶梯、行高、字重、行宽与中英文回退
- 间距刻度、密度、栅格、窗格与共享对齐线
- 圆角刻度、组件分配与嵌套同心关系
- 边框、阴影和表面层级的分工
- 图标尺寸、线宽、光学对齐与图片裁切
- 组件解剖、变体、状态和异常内容边界
- 动效时长、曲线、编排与减少动态效果
- 反馈通道、空／加载／错误状态与文案
- 响应式、键盘、触摸和无障碍底线
- 例外清单、验收方式与修订记录

每条约定尽量包含：**规则、适用范围、值或关系、验收方式**。公约是当前系统的具体决定，不是 Material Design 的摘抄。

## 安装

需要一个支持 `SKILL.md` 的 Agent 环境。将完整仓库放入其技能目录，并保持 `SKILL.md` 位于技能根目录。

### DeepSeek Harness

在 PowerShell 中：

```powershell
git clone git@github.com:DHLlib/UI-UX-Material-Principles.git "$HOME/.dsh/skills/material-principles"
```

也可以将仓库复制到已有的技能目录。技能目录名建议使用 `material-principles`。

## 快速开始

新系统或重新设计：

```text
请使用 material-principles，为我的项目管理后台重新设计界面。
先通过简单问题和彩色骨架图帮助我确认方向，再生成 DESIGN.md。
```

应用已有公约：

```text
请先读取 DESIGN.md，再按公约设计这个页面。
不要未经确认就修改已经确定的设计规则。
```

只审计、不改代码：

```text
请依据 DESIGN.md 审计当前界面，按严重程度列出偏离，不要修改实现。
```

## 附带的起草与检查工具

这些工具用于取证、起草和自检，不是默认交付给业务项目的组件代码。

| 工具 | 用途 |
|---|---|
| `assets/DESIGN.template.md` | 项目设计公约模板 |
| `assets/tokens.skeleton.css` | 三层 token 与明暗角色骨架 |
| `scripts/gen-palette.mjs` | 使用官方 HCT 算法，从种子色生成配色角色 |
| `scripts/check-system.mjs` | 启发式检查裸色值、刻度、状态、动效和基础无障碍问题 |
| `scripts/check-links.mjs` | 校验渐进式文档中的相对路径和标题锚点 |

### 配色生成器

在需要使用生成器的项目中安装依赖：

```bash
npm i -D @material/material-color-utilities tsx
npx tsx scripts/gen-palette.mjs "#6750a4" --raw
```

`@material/material-color-utilities` 的内部 ESM import 没有完整扩展名，因此独立运行脚本时使用 `tsx`；在 Vite、webpack 等项目构建流程中通常不存在这个问题。

### 结构检查器

```bash
node scripts/check-system.mjs <目录或文件>
```

检查结果是线索，不是判决。内联 SVG、几何位移、打印样式和第三方代码可能产生误报，需要回到代码确认。

## 项目结构

```text
SKILL.md                    # 入口、产出边界、任务路由与工作流
references/                # 按需加载的领域规则
references/deep/           # 只有上层明确指向时才读取的深入内容
assets/                    # 公约模板与 token 骨架
scripts/                   # 配色、结构检查与链接校验工具
selftest/                  # 检查器的正反样本与预期结果
```

## 开发验证

```bash
node --check scripts/gen-palette.mjs
node --check scripts/check-system.mjs
node --check scripts/check-links.mjs
node scripts/check-links.mjs .
node scripts/check-system.mjs selftest/good.css
node scripts/check-system.mjs selftest/bad.css selftest/bad.html
```

最后一条用于验证错误样本，预期退出码为 **1**；正确样本的退出码应为 **0**。

## 设计立场

> 规则负责消除无意义的随机性，公约负责保存项目个性，视觉验收负责检查真实结果。

约束 AI，不是让它失去审美；而是让它把创作精力放在真正应该不同的地方。
