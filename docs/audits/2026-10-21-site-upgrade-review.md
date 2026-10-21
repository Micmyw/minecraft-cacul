# 网站升级调研与本地验收 — 2026-10-21

> 后续实施：本报告保留原始审查阶段的范围和证据。Java 26.3、旧方案兼容、指南归因及两篇采矿指南的后续本地改造与验收，见 [升级实施与验收](2026-10-21-site-upgrade-completion.md)。

研究对象：`https://enchantmentcalculator.com` / AnvilPilot。
日期采用 Asia/Shanghai。依据包括线上页面 HTML、当前仓库、Mojang 官方版本清单、校验过 SHA-1 的客户端数据，以及本地生产构建的真实浏览器检查。

## 结论与优先级

| 优先级 | 发现与证据 | 处理情况 / 下一步 |
| --- | --- | --- |
| P1 | 官方清单的最新 Java 稳定版为 **26.3**，发布于 2026-09-15；本站固定支持 26.2，附魔参考页却称其为最新稳定版，并仍把 26.3 称作预发布版。 | 已在本地修正支持范围表述。正式支持 26.3 是下一步最值得做的功能升级，下面已有兼容性预研。 |
| P1 | Prior Work 指南误称砂轮不会清除先前工作惩罚。26.2 官方 `GrindstoneMenu.removeNonCursesFrom` 先移除非诅咒附魔，再从 0 开始按保留的诅咒数量重算修复成本。 | 已修正：无诅咒物品除魔后惩罚归零，同时失去普通附魔；诅咒不能被去除。保留原有目录验证日期，单列正文更正日期。 |
| P2 | 线上 `/minecraft-prior-work-penalty` 的 canonical 正确，但 `og:title`、`og:url` 和 Twitter 文案继承了首页。另一指南使用相同 metadata helper。 | 已修复共享 helper，让次级页面输出自己的标题、描述和地址。修复前的两个回归检查失败，修复后通过；构建 HTML 也核对通过。 |
| P2 | 浮冰砖是相关的新需求，已有精准采集镐预设可以承接；但预览内容与现有计算器的版本范围不同。 | 已实现一篇长期主题地址的指南，链接到现有预设；明确 Java / Bedrock 与稳定版 / 快照边界。 |
| P2 | 目前已记录 `calculation_success` 等事件，但 `example_loaded` 只允许首页三个示例；参考页预设和新指南通过 URL hash 加载，没有单独的指南来源或预设点击事件。 | 建议增加受控的 `guide_cta_click` / 预设来源维度，并在 GA4 实际验证接收。保留当前隐私约束，不发送方案 hash、物品清单或附魔明细。此次未更改埋点。 |
| P3 | 已有十套装备预设，集中在附魔参考页；当前可索引指南数量较少。 | 结合 GSC 查询验证后，优先补充精准采集与时运选择、镐附魔方案等独立搜索意图页。此次不批量生成薄内容、不估算搜索量或收益。 |

## Java 26.3 升级预研

官方依据：[实时版本清单](https://piston-meta.mojang.com/mc/game/version_manifest_v2.json)、[26.3 发布说明](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-3)。

已下载并核对 26.2 与 26.3 的官方客户端 SHA-1，仅分析数据和反汇编，没有运行游戏客户端。

- 两版均有 43 个附魔定义。
- 20 个附魔 JSON 的完整内容有变化，但逐项比较的 `anvil_cost`、`max_level`、`weight`、`supported_items`、`primary_items`、`exclusive_set`、`slots`、`min_cost`、`max_cost` **没有差异**。
- 22 个附魔标签文件及 21 个 `enchantable` 物品标签文件没有差异。
- `AnvilMenu.class` 二进制不同；`javap -p -c` 输出仅去掉常量池索引编号后完全相同。这支持铁砧实现兼容的判断，但不是游戏内运行验证。
- 26.3 客户端没有浮冰砖配方；不能把浮冰砖指南误标为稳定版功能。

建议下一阶段：明确 26.3 支持策略，更新版本快照及来源、请求校验和 Worker 协议、共享方案恢复、界面覆盖说明，再复用混合书、互斥附魔、39/40 级界限和完整计算流程检查。检查使用标签时还应覆盖所引用的其他物品标签。不要只把界面上的 `26.2` 替换成 `26.3`。

当前继续固定 Java 26.2，未改 solver、版本校验或数据目录。

## 已完成的新指南

地址：`/minecraft-packed-ice-bricks`。

- 保留现有视觉样式，首页 Guides、页脚、旧指南与附魔参考页提供入口。
- Java 26.4 Snapshot 5 和 Bedrock Preview 26.70.21 均注明发布于 2026-10-20。
- 配方与数量来自校验过的 Java 快照客户端，不把这些数量冒充为独立验证过的 Bedrock 配方。
- Java 配方：4 浮冰 → 4 砖；3 砖 → 6 台阶；6 砖 → 4 楼梯；6 砖 → 6 墙；2 台阶 → 1 雕纹浮冰。
- 切石机可直接用浮冰制作上述变体，每块原料产生 1 个成品，台阶产生 2 个。64 楼梯的例子比较 64 与 96 个浮冰的消耗。
- 原料浮冰掉落要求精准采集；新砖块家族的 Java 掉落表没有这一条件，页面分开说明。
- CTA 复用现有 `silk_touch_pickaxe`：效率 V、精准采集 I、耐久 III、经验修补 I，并提醒计算器仍使用 Java 26.2。
- 独立 title / description / canonical / Open Graph / Twitter card，1200×630 分享图，Article 与 BreadcrumbList JSON-LD；已加入 sitemap。

来源：[Java 快照](https://www.minecraft.net/en-us/article/minecraft-26-4-snapshot-5)、[Bedrock 预览](https://www.minecraft.net/en-us/article/minecraft-preview-26-70-21)、[浮冰采集说明](https://www.minecraft.net/en-us/article/block-week-ice)、[砂轮历史修复 MC-140236](https://feedback.minecraft.net/hc/en-us/articles/360026407492-Minecraft-Java-Edition-1-14-PRE-RELEASE-5)。

可复核的版本地址、SHA-1、配方原文、掉落表及比较结果保存在 [研究证据 JSON](../research/2026-10-21-minecraft-version-evidence.json)。原始 JAR 仅用于核验，不纳入仓库。

## 验收清单与证据范围

以下记录发布前的本地验收快照；Git、CI、部署及线上验证状态仅代表这一阶段，后续发布结果另行核对。

| 项目 | 状态与证据 |
| --- | --- |
| 唯一标题、description、单一 H1 | PASS；新页 title 55 字符，HTML 和浏览器均检查。 |
| Canonical 与社交 URL | PASS；新页及修复后的旧指南指向各自生产域名路径。保持本站既有不带尾斜杠的路径规范。 |
| 新指南来源及版本说明 | PASS；日期固定为真实核验日期，没有自动刷新日期制造更新。 |
| 结构化数据 | PASS 本地 JSON 解析及字段一致性；未运行外部富媒体结果验证器，不保证获得富媒体展示。 |
| 社交图片 | PASS；本地 HTTP 返回 PNG，1200×630，已目视检查。 |
| 内链、sitemap、robots | PASS；首页和页脚可达，新 URL 加入 sitemap，既有法律页 noindex 规则保留。 |
| 单元 / 集成 | PASS；4 个相关文件，26 项测试，包含预设解码、求解合法性和页面 SEO。 |
| Lint / TypeScript / build | PASS；新文章及分享图片均静态生成。 |
| 端到端 | PASS；10 项桌面 Chromium / Pixel 7 检查，覆盖旧指南、参考页、320px 溢出、metadata、sitemap、robots 和响应头。 |
| 真实浏览器人工流程 | PASS；390px 指南点击精准采集预设，四项附魔载入，计算得到 Exact Optimal / Survival-ready；控制台没有错误或警告。 |
| 布局 | PASS；1440px 桌面、390px 手机截图目视检查；320px 新指南与既有页面没有横向溢出。 |
| 性能 | 新页静态 HTML 约 57 KB；未做 Lighthouse / CrUX 测量，不能据此声称 Core Web Vitals 已达标。 |
| GSC / GA4 私有报表 | NOT_RUN；没有用公开页面信息推断实际排名、曝光、转化率或数据接收状态。 |
| Git 提交 / 推送 / CI / 部署 | NOT_RUN；此次交付为本地实现及调研，未发布到线上。 |
| 新页面线上行为 | NOT_RUN；线上只检查了原有站点，不能把本地验收视作上线成功。 |
| 临时进程清理 | PASS；专用 Playwright 浏览器、Next 预览及其 workerd 子进程已停止，记录的 PID 均已退出，3000 端口不再监听。 |

浏览器截图：

- [桌面指南](../../output/playwright/packed-ice-20261021/desktop-guide.png)
- [手机指南](../../output/playwright/packed-ice-20261021/mobile-guide.png)
- [手机计算结果](../../output/playwright/packed-ice-20261021/mobile-calculation.png)
- [分享卡片](../../output/playwright/packed-ice-20261021/share-card.png)

按照 SEO 审核清单检查元信息、内容、内链和技术输出。没有采用其中已经不适用的强制尾斜杠、动态月日期、meta keywords 或 FAQ / HowTo 富媒体展示承诺。
