# 阿婆嘅一日：香港长者生活体验游戏

一款面向手机竖屏的互动体验游戏。玩家会经历十段香港日常生活片段，从起床、看药袋、乘坐小巴，到过马路、覆诊、爬楼梯和夜间如厕，感受长者在视力、听力、关节活动、平衡和反应速度方面遇到的不便。

游戏界面和文案使用繁体中文及香港本地用语。当前仓库只保留“岁月之镜”十关版本；根路径 `/` 与兼容路径 `/mirror` 会进入同一套游戏。

![游戏预览](public/pixel/og.png)

## 游戏内容

| 时段 | 关卡 | 主要体验 |
| --- | --- | --- |
| 清晨 | 起身企稳 | 手机倾斜与身体抖动叠加，左右按钮辅助稳住 |
| 晨早 | 睇清医院药袋 | 视力下降时辨认密集药物说明 |
| 上午 | 截绿色小巴 | 认路线、及时扬手、按钟与等车停稳 |
| 上午 | 安全岛分段过路 | 连点节奏控制步速、体力与灯号判断 |
| 上午 | 街市买餸找续 | 嘈杂环境下听价、辨认港币与心算 |
| 下昼 | 公立医院覆诊 | 屏幕反光、自助登记与量血压 |
| 下昼 | 旧楼行楼梯 | 膝关节负担、交替迈步与心率管理 |
| 晚上 | 猜猜我是谁 | 在电话骗局中核实身份 |
| 晚上 | 按时食降压药 | 压泡罩、接药片、手指力量与手眼协调 |
| 深夜 | 摸黑去洗手间 | 黑暗环境中的跌倒风险 |

## 技术栈

- Next.js 16、React 19、TypeScript
- CSS Modules：界面、粗像素视觉和响应式布局
- `requestAnimationFrame`：角色移动、力度条和实时小游戏逻辑
- Device Orientation API：支持手机倾斜控制药杯
- Vinext、Vite、Cloudflare Worker 兼容构建
- Node.js `>= 22.13.0`

项目不使用 Phaser，也没有游戏账号或数据库。关卡的已体验状态、过关状态及最高分保存在当前浏览器的 localStorage 中，刷新后可继续选关；进行中的单局不保存。失败计入已体验，但不会标记为过关。首页与最终页的“重新体验”在确认后清空本机进度。

进度不跨设备、浏览器或域名同步，清除网站数据也会清空记录。浏览器不允许存储时仍可游玩，首页会提示无法保存。

## 快速开始

```bash
npm ci
npm run dev
```

浏览器打开：

```text
http://localhost:3000
```

## 局域网手机测试

让电脑和手机连接同一个 Wi-Fi，然后运行：

```bash
npm run dev:lan
```

终端会显示类似下面的地址：

```text
Network: http://192.168.x.x:3000/
```

在手机浏览器中打开该 `Network` 地址即可。如果无法访问：

1. 允许 macOS 或 Windows 防火墙放行 Node.js。
2. 暂时关闭可能阻断局域网连接的 VPN。
3. 检查路由器是否启用了“客户端隔离”。

普通局域网 HTTP 可以测试触控玩法。iOS Safari 通常只允许网页在 HTTPS 安全环境中读取陀螺仪；没有陀螺仪权限时，“按时食降压药”仍然可以用手指拖动药杯。

### 测试重力感应

第一关首次需要授权时，点击“允許感應並開始”后，手机倾斜与自身抖动会叠加影响光标；左右按钮始终可用。授权期间不会消耗游戏时间，也可选择“用按鈕開始”。没有传感器时直接使用按钮玩法。传感器以地面为水平参考，不需要手动校准。

第一关和接药片共用传感器授权状态：在任一关允许后，再进入另一关或重玩会直接启用，不再显示游戏内的授权提示。刷新页面后先静默监听真实感应数据；能收到数据就直接开始，未检测到且浏览器需要授权时才显示提示。不使用本机存档冒充系统权限；不支持感应或非安全环境直接保留触控玩法。

过马路不再长按行走：每次点击更新步频，最快为原步速的 115%，停止点击后在 0.65 秒内停步，不积攒步数。红灯不会接受行走输入；玩家自行决定在安全岛停下休息或继续前进。

手机传感器需要 HTTPS。先在第一个终端启动本地游戏：

```bash
npm run dev:lan
```

再打开第二个终端，建立临时 HTTPS 隧道：

```bash
npm run tunnel:https
```

第一次运行时会询问是否下载 Cloudflare 官方 `cloudflared`，输入 `y`。随后终端会显示一个临时的：

```text
https://随机名称.trycloudflare.com
```

用手机打开该 HTTPS 地址，进入“按时食降压药”后点击“允许并开始”，在系统提示中允许访问“动作与方向”。显示“重力：开”后，压泡罩、等待和接药时都可以倾斜手机移动药杯；拖动时优先跟随手指。也可以选择“直接开始”，或拒绝权限后用手指拖动。

临时隧道仅用于调试：地址每次都会变化，停止命令后立即失效，并且任何知道地址的人都可能在隧道运行期间访问游戏。

## 常用命令

```bash
npm run dev       # 仅本机访问的开发服务器
npm run dev:lan   # 同一局域网内可访问
npm run tunnel:https # 建立手机传感器测试用的临时 HTTPS 地址
npm run lint      # 代码检查
npm run typecheck # TypeScript 类型检查
npm run build     # 生产构建
npm test          # 构建并运行服务端回归测试
npm run start     # 启动已构建版本
```

提交代码前建议至少运行：

```bash
npm run lint
npm test
```

## 项目结构

```text
app/
├── layout.tsx                    # 全局页面结构与分享元数据
├── page.tsx                      # 默认入口
└── mirror/
    ├── MirrorExperience.tsx      # 首页、流程、结算页及四个关卡
    ├── HongKongGames.tsx         # 其余六个香港生活关卡
    ├── mirror.module.css         # 全部场景视觉、动画和手机适配
    ├── gameLogic.ts              # 存档校验、结果累计及杯口碰撞判定
    └── page.tsx                  # /mirror 兼容入口
public/pixel/                     # 当前版本使用的人物、背景和道具图片
tests/                           # 页面、资源及游戏规则回归测试
worker/index.ts                   # Cloudflare Worker 入口
vite.config.ts                    # Vinext/Vite 本地与构建配置
.openai/hosting.json              # OpenAI Sites 项目标识，不含访问密钥
```

`public/pixel` 是沿用下来的资源路径名称，不代表项目仍保留旧 Phaser 版本。

## 修改关卡

- 关卡顺序和标题：`app/mirror/MirrorExperience.tsx` 中的 `LEVELS`
- 首页、结算页、起身、药袋、过马路、电话骗局：`MirrorExperience.tsx`
- 小巴、街市、医院、楼梯、药片、夜间如厕：`HongKongGames.tsx`
- 视觉与移动端适配：`app/mirror/mirror.module.css`
- 图片资源：`public/pixel/`

新增或删除关卡时，请同步更新 `LEVELS`、页面分支和 `tests/rendered-html.test.mjs`。

## GitHub 分享

仓库没有必须提交的密钥或 `.env` 文件。首次上传到新的 GitHub 仓库时：

```bash
git remote add origin <你的 GitHub 仓库地址>
git push -u origin main
```

`.openai/hosting.json` 中的 `project_id` 只是现有 OpenAI Sites 项目标识，不是访问密钥。若同事只做本地开发，可以原样保留；若要部署到自己的 Sites 项目，应改用其新项目生成的配置。

## 素材与授权

人物、背景和道具图片集中在 `public/pixel/`。仓库目前未附带开源许可证；公开发布或允许仓库外复用素材前，请先按团队要求确认代码和 AI 美术资源的授权范围。
