# 河谷大富翁 · 全岛 3D 任务交接说明

2026 年 12 月 15 日 · 0.5.0 好友联机交接　｜　[第一版留档](https://github.com/zyb001898/jurassic-monopoly/blob/7192e9a5300441008414dc6ebe4ba5df266e12e6/HANDOFF.md)

> **从 `feature/island-expeditions` 分支接手**　0.5.0 在 0.4.0 基础上加入好友联机和断线重返，对局下方新增「股市」入口，支持悬停或点按折线图查价。先读 [好友联机使用说明](docs/好友联机使用说明.md) 和下方的联机架构、验收记录。

> **本地 0.4.0**　新增地质馆发掘、三阶称号和个人资产页的伙伴头像。下方 0.3.1 的提交和验收数据是历史记录。新版旧档兼容检查用 `node tools/verify-upgrade.mjs <旧版HTML路径>`。保留一份 0.3.1 文件供回归。

[GitHub 工作分支](https://github.com/zyb001898/jurassic-monopoly/tree/feature/island-expeditions) ｜ [离线文件](play/index.html) ｜ [全岛路线图](docs/全岛实机/全岛路线图.png) ｜ [实机转面与技能](docs/美术试样/实机/双人转面与技能.png) ｜ [旧版开发记录](docs/交接记录-2026-12-08.md)

## 一、接手从这里开始

**当前开发分支为 `feature/island-expeditions`。** [`0b67bf0`](https://github.com/zyb001898/jurassic-monopoly/commit/0b67bf0f5f8ccebb552061121b5ee350eaf169c5) 对应 0.3.1 离线构建。原始交接补丁基于 `main` 的 `c8b70b7`，已经在 `9c71075` 纳入历史。不要重新应用压缩包里的补丁。新目录可用 `git clone --branch feature/island-expeditions https://github.com/zyb001898/jurassic-monopoly.git` 获取当前开发版。

在含 `multiplayer/` 的项目根目录先看 `git status -sb` 和 `git log -5 --oneline`。使用 Node.js 24 执行以下命令。

```sh
npm ci
npm test
npm run build
npm run multiplayer
```

浏览器打开 [联机入口](http://localhost:8798/)，选择「联机游戏」。同一 Wi-Fi 下的朋友用房间内的邀请链接或二维码进入。只玩单机可直接打开 `play/index.html` 或沿用本地 8797 静态服务。在大厅点「游园手册」核对版本。客户端入口是 `jurassic/ui.js`。每次改完前端或模型都要重建，若改了服务端或共享规则也要重启服务。重启前先确认没有需要保留的房间。日常开发不需要 Python、Blender、FFmpeg 或 CDN。

### 联机架构与排查顺序

- **网页和连接**　[server.mjs](multiplayer/server.mjs) 使用 Node HTTP 和 `ws` 共用一个端口。仅对 `/` 和 `/index.html` 提供构建好的游戏页面，WebSocket 路径限定为 `/ws`。校验同源 Host 和 Origin，仅允许回环、本机网卡地址和 HTTPS 的 Quick Tunnel 地址。每条入站消息最多 4 KiB，另有限速、心跳和慢连接保护。默认监听全部 IPv4 网卡，主机应使用可信网络，不要转发项目根目录。
- **大厅与身份**　[net-lobby.js](jurassic/net-lobby.js) 用本地 `qrcode-generator` 生成二维码。[net-client.js](jurassic/net-client.js) 按当前页面选 ws 或 wss。只有从本机回环地址进入的页面会收到局域网候选地址。邀请仅含 `?room=六位数字`。服务端为每个真人签发 32 字节随机凭证，单独发给本人。本地使用 `rv.jurassic.net.v1.<房间号>` 记录凭证，`sessionStorage` 的 `rv.jurassic.net.v1.active` 用于刷新恢复。一个席位只允许一条连接。不要记录原始消息中的凭证。
- **房间与时序**　[rooms.mjs](multiplayer/rooms.mjs) 管理房主、席位、准备、电脑和对局。房主修改设置会递增 `settingsVersion` 并清空准备，准备和开局须匹配当前设置。运行中每次操作或自动步骤成功后才递增 `rev`。只变在线状态不推进回合。客户端同一时间只发一项操作，只有本人收到的 `ack` 才能确认成功。断线后请求最新快照，不自动重发上一笔操作。
- **规则与隐私**　[rules.mjs](multiplayer/rules.mjs) 先验证当前阶段、实际响应者 `g.actor`、操作类型和参数，再在副本上调用原 `ParkGame`。竞拍和截牌等场景的响应者会与行动人 `g.player` 不同。服务器负责骰子、事件、移动、电脑、账单、成长和胜负。按席调用 `viewFor`，只传允许公开的字段。对手手牌、背包、遗物和交易明细仅保留数量，过滤日志，隐藏种子、未揭牌索引和未开岩石。新增操作时同步检查动作表、字段表和日志测试。
- **前端**　联机状态只用于渲染和只读计算。保留状态对象和连续竞拍面板的引用，避免摄像机重置和按钮闪烁。视角、音效和菜单独立。联机关闭同屏交接、本地 AI、自动结束和单机存档写入。真人负责结束自己的回合。单机仍走原有调度和 `ParkGame.load`。
- **断线**　房主离线满 60 秒后，在下次检查时转移主持。在线房主可移出离线满 60 秒的候场玩家，或将正在对局的离线席交给电脑。主动退出立即注销凭证，对局中转电脑。全员暂离后暂停推进并保留约 2 小时，最后一名真人主动退出则销毁房间。状态随进程退出而消失，无远程存档或身份找回。

## 二、项目目标和已有取舍

目标是让一群朋友围着一座可探险、可经营的精致立体岛玩大富翁。玩家在路口看得出接下来能做什么，在行动后能看懂是谁受益、何时兑现。优先级依次是画面与动作、地形与路线、玩法联动，再到长期数值平衡。

- **设备**　以 16 GB 内存、512 GB 存储的 Mac 桌面体验为目标，优先画质。保留离线文件是为了方便分发。源码、模型和验收工具按模块分开。小屏和无 WebGL 环境保留基本可玩性。
- **造型**　参考仓库中的[四视图](docs/美术试样/03-四位主角转面与动作.jpg)，要求轮廓清楚、关节连贯、表情和材质有区分。黄色的「奶蛙」就是对话中说的「奶娃」。家族大笑参考了用户提供的动图，节拍已写进代码。角色靠脚步、蹦跳和身体重心表现移动，不用圆底座。
- **路线**　只要走到分岔且仍有步数就可以选，保留剩余步数。到入口时恰好用完点数，会先结算该格，下次正向离开时再选。每条内岛路线都有另一处沿海出口。
- **经营**　伙伴与称号鼓励收集，同时影响经营。片区共享客流，玩家引来的游客也会抬高对手的租金。选海岸也有主动经营机会。保留股票、银行、拍卖、商店和多人同屏交接。
- **本轮边界**　支持 2 至 6 席真人和电脑混合。单机保留原有同屏交接和存档。好友联机使用临时席位，进度保存在服务进程内存中。没有账号、匹配、排行和跨设备云存档。

## 三、三条单机验收路线

### 1. 对照两种打法

在大厅点 **峡谷试玩**。真人用大肥鱼，对手为咕咕嘎嘎，从 12 号暴雨峡口固定掷出 6 点。两次试玩互相独立，均不会写入正式存档。

| 操作 | 应当看见的结果 |
| --- | --- |
| 选择「进入风蚀峡谷」 | 选路时还有 6 步，经回声石门到千层崖。第二次选路还剩 4 步。 |
| 走「寻宝线」 | 风鸣石柱有风险或奖励，天际崖巢获得风羽。在琥珀石拱遇到翼龙，移动暂停。 |
| 选「开放导览」 | 总亲和达到 2，距解锁还差 1 点。得 1 股翼龙索道，风崖高地客流变为 3 级。走完最后一步停在落羽坡。寻宝全程 7 步，所以这次尚未出岛。 |
| 点下方姓名，再查看「探险手册」「经营」 | 资产页有四个伙伴头像，翼龙进度为 2/12。手册可查看各阶效果和风羽。3 级客流使同区挂牌租金上浮 15%，也影响下一次行业报价。 |
| 重开试玩，选「继续环岛 · 沿海招商」 | 落地结算后可以从这段沿岸的三个地块中选择签约或扩建。购买 14 号迅猛龙谷后检查业主旗、租金、现金和片区客流。本回合建设名额随之消耗。 |

对照同一次试玩的 [峡口选路](docs/全岛实机/峡口选路.jpg) → [伙伴相遇](docs/全岛实机/伙伴相遇.jpg) → [客流与股价](docs/全岛实机/客流与股价.jpg)。

再试一次「营地线」和「照顾幼龙」，同样掷 6 点可到 17 号琥珀丘。此时翼龙亲和达到 3，自动佩戴一阶翼龙驯服者。另可在「技能试玩 → 地质馆 · 化石发掘」选中间的火山岩，测试出售头骨或捐赠给研究所。试玩不覆盖存档。

### 2. 核对角色与恐龙

- **旅伴手册**　拖动转面，依次比较大肥鱼和咕咕嘎嘎的脸、侧影与动作。大肥鱼有蓝色渐变虹膜、波浪长发、蕾丝头饰、白围裙和鲸尾，敲盆时勺头四次触及碗沿。咕咕嘎嘎有灰眼、平刘海、企鹅帽喙、短发和蹼鞋，奖励骰从翅尖抛出再接住。正式局抛出的骰面对应本次过圈奖励。
- **技能试玩**　用慢速、开镜头跟随，体验奶蛙大笑免租、大肥鱼募米和咕咕嘎嘎过圈领奖。跳过或加速不应重复发奖、漏结算或把后续动作卡住。
- **3D 环岛漫游**　切换九个旅伴，观察奶茶杯的蹦跳与液面晃动、其他角色迈步和家族大笑。打开「栖息地」，检查 14 号迅猛龙谷的三只小队、21 号食肉牛龙的眉角和沿海三种海生爬行动物。食肉动物张口时重点看两侧最后一颗牙和上下颌闭合处。
- **看奇景**　依次选择迁徙、流星雨、暴雨、补给空投、周年庆。按 T 换时段，按 P 拍照，保存 PNG 应不含界面。选「恢复晴天」后再回大厅，原来的正式局应可继续。

**实机对照**　[九人转面和技能短片](docs/全岛实机/旅伴手册.mp4) · [迅猛龙小队](docs/全岛实机/迅猛龙小队.jpg) · [翼龙迁徙](docs/全岛实机/翼龙迁徙.png) · [周年庆夜景](docs/全岛实机/周年庆夜景.png)

### 3. 正式局的风险点

可以先看[正式局掷骰、跟拍与落地](docs/全岛实机/正式局掷骰.mp4)。录像取自固定种子的双人局，奶蛙从起点走五步到侏罗纪餐厅。正式局中可尝试多骰连续过岔口、倒退、经过银行、多真人交接和持仓交易。分别在分岔、相遇、租金及抽卡中途刷新。恢复后核对当前位置、余步、账单、已领取的奖励和行动人。确认换手前没有泄露私人手牌。禁用 WebGL 2 后，正式局仍应能用平面路线图选择分支和查看地产。

## 四、地图和经营规则

![全岛 64 个站点与 4 条探险线](docs/全岛实机/全岛路线图.png)

**文中站号从 1 起，代码 ID 从 0 起。** 六区各有 6 个沿海站点，共 36 站、24 处地产。另有 4 条支线各 7 站，全图 64 站、72 段连接。海岸 04、20 的「？」抽机会，12、30 的「！」抽命运。岛内红色叹号代表风险站。

| 路线 | 沿海入口 → 出口 | 岛内 ID | 称号及三阶效果 | 寻宝线遗物 |
| --- | --- | --- | --- | --- |
| 巨蕨雨林 | 06 侏罗纪餐厅 → 11 河湾苗圃 | 36–42 | 梁龙守林员，建设费减 15% / 25% / 40% | 树脂琥珀换一张加盖卡 |
| 风蚀峡谷 | 12 暴雨峡口 → 17 琥珀丘 | 43–49 | 翼龙驯服者，每圈乘风 1 / 1 / 2 次，均多掷一骰，二阶起免落地租金 | 风羽另加一骰并免落地租金 |
| 熔岩龙谷 | 20 化石勘探站 → 25 蛇颈龙港 | 50–56 | 霸王龙挚友，植食恐龙地租金减 30% / 50% / 90% | 熔岩龙鳞抵一笔租金 |
| 星潮秘湾 | 30 落石隘口 → 35 展望岩 | 57–63 | 古海引航员，正向经过海生栖息地得 100 / 180 / 300 元 | 星砂贝换两股古海航运 |

- **支线结算**　从入口到出口，走海岸 5 步，走营地 6 步，寻宝 7 步。营地给 240 元。风险站各半概率得 390 元或扣最多 180 元，之后领遗物。瞭台给 15 点券。同圈重访或倒退不能重复领奖。正向经过迅猛龙谷可侦察前方六站并绕开一处围栏。
- **成长**　足迹 +1，照顾幼龙 +2，开放导览 +1。3、7、12 点依次解锁三阶，本局保留进度，同时佩戴一个。解锁任意称号且有至少一处地产，下次出发获得角色专属园长徽章，之后换称号也保留。九种效果以 [badges.js](jurassic/badges.js) 为准。
- **地质馆**　34 号站保留原内部标记，落地进入 `excavation`，三块岩石的结果随存档保存，只有确认领取才结算。奖励概率见 [excavation.js](jurassic/excavation.js)。头骨可卖 1,500 元或捐赠增加 4 点霸王龙亲和，满阶仅可卖出。旧档移除购股折扣，旧二阶 6 点转成 7 点，原已预约的乘风保留本次免租。
- **共享客流**　照顾幼龙给 20 点券、当地客流加 1。开放导览赠当地行业 1 股、客流加 3。上限 5 级。每级增加区内租金 5%，给对应股票的下一次行情增加 1 个百分点。每次市场结算后客流下降 1 级。购买和建设也能引客。
- **行业行情**　入园河谷对应龙谷保育，森林坡道对应河谷园艺，风崖高地对应翼龙索道，火山山麓对应火山温泉，古海潟湖对应古海航运，化石海岸对应化石工坊。净买入每股增加 0.5 个百分点，净卖出相反，合计限于 ±8 个百分点。赠股不计入买单。另有随机波动、新闻和园区事件。按 `stockOf(group)` 查对应行业。
- **沿海招商**　从岔口正向继续主路，每圈同一入口只授予一次机会。落地结算后至本回合结束前，可对被对应支线绕过的沿海地产签约或扩建。与常规建设共用一个名额，不能跨回合囤积。
- **实景**　现有十种园区事件中有五种带实景。正式局读取当前轮事件，真人可点轮次旁带下划线的名称看景。漫游可随时选景。画面不消耗对局随机数，不发放奖励，不改变抽卡或地租。

## 五、工程入口和修改顺序

项目使用 JavaScript ES 模块、原生 DOM、Three.js r180 和 Web Audio。esbuild 把模块、CSS、WebP、GLB、许可文本打进离线文件。渲染器与规则分离，界面从对局状态生成，不靠动画是否播完判定收益。

| 要改的内容 | 先看这些文件 | 联动点 |
| --- | --- | --- |
| 入口、设置与正式局 | `jurassic/index.html`、`ui.js`、`style.css`、`journey.css` | `mountPark` 等第一帧才撤加载层。单机的 `change` 提交操作并存档，`schedule` 控制电脑与自动前进。联机通过 `receiveMatch` 合并服务端快照，复用 `render`。 |
| 引擎、账单与经济 | `jurassic/game.js`、`park.js`、`dist/engine.js`、`dist/commerce.js` | `ParkGame` 继承上游 `Game`。`dist/` 仍有被直接引用的源码，不要当作临时构建目录清理。 |
| 选路、奖励和成长 | `expeditions.js`、`visitors.js`、`coast.js`、`badges.js` | `step` 在分岔暂停为 `branch`，到幼龙处为 `encounter`。结算选择再继续走。`sites` 记录本圈已领奖站点，`permits` 记录当回合的沿海资格。 |
| 探险手册、报价与电脑 | `fieldbook.js`、`exchange.js`、`strategy.js` | 预览、执行、电脑决策尽量共用价格和限制。预览到下次未知岔口就停止，不能提前承诺终点。 |
| 地图、坐标和降级 | `park.js`、`atlas.js`、`board.js`、`isle/route.js` | `TILES` 是 36 站海岸，`PLACES` 才含 64 站。`next` 存邻接关系。漫游可以反向走最短路，正式局沿方向和路径记录行走。 |
| 地形、建筑和挂牌 | `isle/landscape.js`、`terrain.js`、`flora.js`、`paths.js`、`sites.js`、`tiles.js`、`concessions.js`、`joinery.js` | `ground` 给地形高度，`pathHeight` 给行走桥面。地产易主、升级、抵押和租金变动分别处理，价格变动不应触发建筑重建。 |
| 动物和图鉴 | `species.js`、`isle/fauna.js`、`wildlife.js`、`codex.js`、`tools/creatures/` | 14 种史前动物包含 6 种植食、4 种肉食、1 种翼龙和 3 种海生爬行动物。每种有两级网格，共用一份 GLB。近景有眼部和口腔细节，牙根沿牙龈弧线埋入并跟下颌一起动。 |
| 旅伴建模和技能 | `casting.js`、`studio.js`、`isle/friends.js`、`milk.js`、`stars.js`、`portraits.js`、`tresses.js`、`craft.js` | 手册和岛上用同一套 3D 造型。脸型由截面控制，眼、嘴和腮红贴合面部曲面。换发型或五官后检查四视图、眨眼和抬头。 |
| 行走、表演与声音 | `isle/tokens.js`、`motion.js`、`dice.js`、`audio.js` | 共享大笑、勺触碗沿和骰子离手、接住的时刻。保留移动、特写、跳过与减少动态的测试。 |
| 相机、画质和事件 | `isle/world.js`、`camera.js`、`quality.js`、`finish.js`、`weather.js`、`parade.js`、`spectacles.js` | 前景遮挡按镜头处理，近远景切换模型。奇景按需构造和复用。手动切换时段优先于当局事件的推荐时段。 |
| 独立漫游 | `isle/roam.js`、`hud.html`、`hud.css` | 独立状态和 Shadow DOM，共用渲染器。不同屏幕需要检查导览面板、岔口路牌与下方按钮的安全距离。 |

表中前端文件相对 `jurassic/`，连续列出的同目录文件省略了重复前缀。

**单机存档约定。** 正式存档键 `rv.jurassic.v1`，偏好键 `rv.jurassic.pref.v1`，画质键 `valley.island.quality`。`ParkGame.load` 验证数据，`prepareIsland` 为旧四股局补齐六股和新字段。已有地块 ID 和股票顺序是存档的一部分。新功能写入状态时需补默认值、合法性检查和中途读档测试。浏览器对不同 `file://` 路径的存储隔离可能不同。新建正式局会复用同一个槽位。

**工作分支的关键提交**

| 提交 | 里程碑 |
| --- | --- |
| `9c71075` | 复现旧交接包。旧交接时的 36 格、八个观察点和 36 项测试仅供基线比较。 |
| `3c23642`、`f0071f8` | 岛内路线、称号、客流、六股及正式局交互。 |
| `f53ac95`、`bf819a6`、`2c3a127` | 双层动物网格、迅猛龙小队、牙根检查、全岛地形和植被。 |
| `d6ab92f`、`369a3d2`、`341623b`、`1c1aeaa` | 九人动作、表演特写、双人脸型与服装、敲盆和抛接骰。 |
| `a65de1b`、`6498472`、`5df5856` | 沿海招商、电脑策略、九种徽章、多人募米分摊。 |
| `efb24b7`、`cf618c1`、`d74c093` | 业主旗、动态挂牌、夜间窗灯、建筑特写。 |
| `a6b3425`、`93f1705` | 实机旅伴短片工具、旅伴手册与峡谷试玩入口。 |
| `2fde2db`、`0248baf` | 五种奇景和观景镜头、0.3.0 离线文件与整包验收。 |
| `7192e9a` | 第一版任务交接说明、实机短片、连续画面及声音检查。 |
| `0b67bf0` | 0.3.1 修正进岛首帧和 WebKit 点击，补充画面、读档升级和计时工具。 |

## 六、工具和复现命令

联机专项命令和结果见第七节。下面的单机整包工具以 0.3.1 为基线。

历史 0.3.1 验收使用 Debian 13、Node.js 24.22.3、npm 11.19.1、esbuild 0.25.0、Playwright 1.64.1、Chromium 156。Three.js 和补充模块已在 `dist/vendor/`。推荐用锁文件安装。命令在仓库根目录执行，除手动指定的输出外，验收和录制文件都写入已忽略的 `output/`。

### 浏览器与自动检查

```sh
npm ci
npx playwright install chromium
npm run verify
```

`npm run verify` 先做规则与几何测试，再构建离线包，最后按顺序跑浏览器和视线检查。低速软件渲染可能需要较长时间。需要定位某项时可以单独运行下列命令。

| 命令 | 检查内容 |
| --- | --- |
| `npm test` | 规则、存档、经济、地图、脚底、牙根、镜头、动作节拍、奇景轨迹 |
| `npm run build` | 生成 `play/index.html`，无需启动服务 |
| `npm run test:browser` | 基础回归，包括银行、换手、拍卖、骰面、事件、读档和 WebGL 降级 |
| `node tools/verify-release.mjs` | 串行跑各组验收。默认读现有离线文件，结果在 `output/release/` |
| `node tools/verify-excavation.mjs` | 地质馆试玩、三种屏幕尺寸、正式读档、头骨捐赠与出售、称号展示 |
| `node tools/verify-exchange.mjs` | 断网打开 `play/index.html`，从操作栏「股市」查价。检查悬停、触屏、方向键、12 轮窗口、同价和单点。 |
| `node tools/check-views.mjs` | 空地和满建视线、挂牌复用、抵押价格、资源释放 |
| `node tools/verify-casting.mjs`、`node tools/verify-performances.mjs` | 九人转面、选角、像素边界、技能与音效时刻 |
| `SIGNS=1 node tools/verify-expeditions.mjs` | 进岛、导览、股市、招商、徽章及三个尺寸下的全部 16 块路牌 |
| `FLAT=1 node tools/verify-expeditions.mjs` | 强制走平面棋盘，检查读档、侦察、免租及狭窄窗口 |
| `node tools/verify-guide.mjs`、`node tools/verify-island.mjs` | 漫游、换人、结伴、建筑等级、触控和昼夜 |
| `node tools/resume-check.mjs` | 已有房产的存档进出漫游后保持原样，八种尺寸下掷骰按钮可用 |
| `Q=cinema node tools/verify-spectacles.mjs` | 五种奇景、切时段、导出 PNG、回到正式局并继续掷骰 |

用旧版存档验证升级时，可直接传入保留的 0.3.1 离线文件。也可在有 Git 历史的副本中执行 `mkdir -p output`，再执行 `git show 04ab483:play/index.html > output/before.html` 和 `node tools/verify-upgrade.mjs output/before.html`。脚本会在隔离目录复现相遇时更新游戏和领奖后重新载入。Chromium 默认用软件渲染，若实机测试缩放超时，可用 `QA_NATIVE=1` 让浏览器自行选择图形后端。

本次云端 Playwright 缓存位于 `/workspace/.cache/jurassic-monopoly-playwright`。若仍存在，执行 `export PLAYWRIGHT_BROWSERS_PATH=/workspace/.cache/jurassic-monopoly-playwright`。其他机器可使用 Playwright 默认缓存。`CHROME_PATH` 可指定已有的 Chrome。测试使用隔离的离线上下文。

### 补测 WebKit

整包验收使用 Chromium，以下命令单独切换 WebKit。

```sh
npx playwright install webkit
QA_DICE_ENGINE=webkit npm run test:browser
QA_BROWSER=webkit FLAT=1 DEST=output/webkit-flat node tools/verify-expeditions.mjs
QA_BROWSER=webkit DEST=output/webkit-casting node tools/verify-casting.mjs
QA_BROWSER=webkit DEST=output/webkit-shows node tools/verify-spectacles.mjs
QA_BROWSER=webkit DEST=output/webkit-guide node tools/verify-guide.mjs
QA_BROWSER=webkit DEST=output/webkit-save node tools/resume-check.mjs
QA_BROWSER=webkit node tools/verify-upgrade.mjs output/before.html
```

第一项测试只测骰面与回执。最后一项依赖前文导出的旧版 HTML。云端用的是 WPE 版 WebKit 27.2。以下变量仅用于复用当前 Linux 环境，先确认相应路径存在。

```sh
export PLAYWRIGHT_BROWSERS_PATH=/workspace/.cache/jurassic-monopoly-playwright
export WEBKIT_PATH="$PLAYWRIGHT_BROWSERS_PATH/webkit-2370/pw_run.sh"
wklib=/workspace/scratch/island-webkit/sysroot/usr/lib/x86_64-linux-gnu
export LD_LIBRARY_PATH="$wklib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export LP_NUM_THREADS=1
```

### 美术复核、截图与录像

```sh
node tools/render-route.mjs
COLS=2 node tools/render-friends.mjs output/duo.png whale penguin
BITE=1 REACT=1 node tools/render-fauna.mjs jurassic/models/fauna.glb \
  output/teeth.png rex spino carno raptor mosa
W=440 H=288 CARDS=output/cards node tools/render-fauna.mjs \
  jurassic/models/fauna.glb output/fauna.png
node tools/film-friends.mjs
node tools/film-island.mjs
node tools/verify-films.mjs output/studio/旅伴手册.mp4 output/island-turn.mp4
```

- 地图由 `renderAtlas` 和实际路线数据生成，默认写入 `output/island-chart.png`。改地名、出口、站点、称号或奖励后，重绘并复核文案，再更新本文插图。
- 旅伴和动物渲染器都直接使用游戏模型。可以指定 `YAW` 看侧面。动物图鉴小像先生成到临时目录，核对轮廓、眼睛、上下颌和裁切后再换进 `jurassic/field/`。
- 录像需要带 H.264 编码器的 FFmpeg 和 ffprobe。本轮使用 7.1.5。旅伴短片复用角色模型、骨架、运动函数及 Web Audio，固定 19 秒。用 `PROOFS=1 node tools/film-friends.mjs` 先检查构图，正式渲染会在 `output/reel-*` 缓存画面。
- 正式局短片录制离线页面，种子 187，慢速、跟随、保留原游戏骰声与脚步声，检查途经站点及最终购地状态。两段短片都用受控时钟，播放流畅度不能当作设备帧率。`node tools/verify-films.mjs` 不带参数时直接验收仓库中的两段成片。它完整解码视频，检查时长、连续画面和音频起点。动作是否自然、头发和衣摆是否穿插，仍要连续播放并在游戏里转动镜头复查。

### 重新雕刻动物时才需要 Python

```sh
python3 -m venv output/sculpt
output/sculpt/bin/python -m pip install -r tools/creatures/requirements.txt
output/sculpt/bin/python tools/creatures/bake.py --fast rex carno -o output/sample.glb
BITE=1 node tools/render-fauna.mjs output/sample.glb output/heads.png rex carno
```

`tools/creatures/` 以有符号距离场雕刻连续表面，按骨骼划分权重并绘制顶点色。依赖为 NumPy、SciPy、scikit-image、fast-simplification。本次用 Python 3.12.14 在干净目录全量重建，产物与仓库 GLB 逐字节一致。临时库位于 `/workspace/scratch/sculpt-libs`。运行时无需加载这些依赖。正式版 `jurassic/models/fauna.glb` 为 14,161,068 字节，含 14 种动物，每种近景约 47,800 个三角面，远景约 2,480 个。

**只烘焙部分物种时务必指定临时输出路径。** 未指定 `-o` 会直接覆盖正式 GLB。重做全量时先运行 `output/sculpt/bin/python tools/creatures/bake.py -o output/fauna.glb`，验收后再替换正式文件，更新图鉴小像，执行 `npm run verify`。

### 画质与计时

```sh
node tools/measure-island.mjs
NATIVE=1 Q=auto W=1440 H=900 DPR=2 DEST=output/mac-auto node tools/measure-island.mjs
NATIVE=1 Q=cinema W=1440 H=900 DPR=2 DEST=output/mac-fine node tools/measure-island.mjs
```

默认记录全岛、夜景、跟拍三个场景的截图和 `output/measure/measure.json`。可在命令最后传入另一份离线 HTML 进行对照。`NATIVE=1` 只移除强制使用软件渲染的 Chromium 参数。运行后先核对结果中的 `renderer`，若仍为 SwiftShader 或 llvmpipe，就没有测到硬件图形性能。独立的 Safari 实测需在 Mac 上完成。

| 版本与实际渲染尺寸 | 白天全景 | 夜游全景 | 跟拍 |
| --- | ---: | ---: | ---: |
| 初次接手的 3D 版 `9c71075`，1152 × 720 | 1079 ms | 1042 ms | 2191 ms |
| 0.3.1 自动选择流畅，837 × 523 | 387 ms | 407 ms | 521 ms |

两次均用 Linux、Chromium 156 和 SwiftShader，窗口 1152 × 720，像素比 1。每项取 10 次的中位数，包含推进时钟、浏览器通信与像素回读。两版实际渲染尺寸和特效不同。计时只用于查找同一云环境中的变化，不能换算成用户电脑的帧率。

## 七、当前验收记录

### 0.5.0 · 好友联机与股市查价

2026 年 12 月 14 日，在 macOS 和 Node.js 24.14.0 下构建。浏览器使用 Playwright 驱动本机 Chrome，桌面 1320 × 870 和手机竖屏 390 × 844 分别使用隔离上下文。安装 Playwright 浏览器后也可用默认 Chromium 复跑。使用系统 Chrome 时设置 `CHROME_PATH` 指向浏览器可执行文件，`QA_NATIVE=1` 使用原生图形后端。

| 命令 | 已验收内容 |
| --- | --- |
| `npm test` | 148 项通过，0 跳过。含单机基线 122 项和联机 26 项，覆盖动作、隐私、凭证、越权、重复和过期请求、设置版本、换房主、六席与混合局、HTTP 路径限制。 |
| `npm run build` | 生成约 20.97 MiB 的单文件游戏。主机直接提供该文件。 |
| `npm run test:multiplayer` | 回环临时端口，平面棋盘与加速服务时钟。两个隔离浏览器通过真实 WebSocket 开局，第三个陌生环境被拒。两真人一电脑完成 10 轮，76 次真人按钮操作，最终版本号 270。双端地产、行情、冠军和排名一致。结算刷新、退出和房间清理通过，单机存档未改。 |
| 同一联机脚本的专项场景 | 测试进程在内存中设置特定落点和奖励，再由页面操作。覆盖跨席竞拍、刀盾狗截牌后刷新、翻牌免罚、大笑免租、发掘捐赠、银行存款、买股、断网重连、暂离重返和电脑接管。对外没有调试接口。 |
| `LIVE=http://localhost:8798/ npm run test:multiplayer` | 常速主机，房主从本机建房，客人打开实际局域网邀请链接。双端 3D、独立缩放、掷骰同步、查看资产、等待时只读行情、刷新与退出。 |
| `npm run test:browser` | 单机银行、骰面、事件、电脑、同屏交接、手机竞拍、离线 WebGL、自动结束、商店与再来一局通过。 |
| `node tools/verify-camera.mjs`、`node tools/verify-excavation.mjs` | 头像定位、手动镜头、途经岔口、正式局重载、头骨出售和捐赠、称号与响应式布局通过。 |

12 月 15 日补测 `node tools/verify-exchange.mjs`，断网打开离线包后首页与股市面板正常，悬停、触屏模拟、键盘查价和小屏布局通过。联机等待方在另一席掷骰时可继续查价，交易权限保持只读。

联机和股市截图由测试在本地 `output/playwright/` 下的 `network/`、`network-lan/` 和 `exchange/` 目录生成。两个浏览器在同一台电脑上，未覆盖实体手机扫码、不同物理设备、Safari 和弱公网。仅在本机模拟 Quick Tunnel 的 HTTPS Host 与 Origin，验证真实 WebSocket 同房交互和客户端 wss 选址。未建立公网隧道。

### 本地 0.4.0

Node.js 24 下通过 122 项单元测试和离线构建。本机 Chrome 核对地质馆试玩、正式局中途重载、头骨出售和捐赠、资产页切换、平面与 3D 探险、旧版存档升级。桌面、手机竖屏和横屏使用浏览器视口检查。实体手机和 Safari 尚未复测。

两批普通难度四人电脑对局各 504 局、2,016 个席位，轮换九名角色的所有四人组合。每个席位每个阶级只计一次。下表统计该席是否至少有一个称号达到相应等级。

| 复跑命令 | 首个称号中位轮次 | 至少二阶 | 至少三阶 |
| --- | ---: | ---: | ---: |
| `node tools/balance-sim.mjs 1 30 4` | 4 | 1,085（53.8%） | 81（4.0%） |
| `node tools/balance-sim.mjs 1 50 4` | 4 | 1,981（98.3%） | 1,317（65.3%） |

12 点的三阶门槛对 30 轮局偏高。单靠同一条支线，每圈最多 3 点，至少要完整照顾四次。真人试玩时可对比主动培养同一伙伴和轮流收集，观察第一次使用满阶能力后还剩几轮。电脑数据只反映当前选路和相遇策略。

### 0.3.1 留档

| 范围 | 已有结果 | 继续检查 |
| --- | --- | --- |
| 构建 | `0b67bf0` 的离线文件为 21,902,153 字节。从源码快照重建游戏、动物 GLB 和路线图，三份产物分别与仓库文件逐字节一致。 | 更换依赖或重做模型后重新构建，核对版本及校验值。 |
| 规则和界面 | 0.3.1 通过 105 项自动测试及 11 组综合验收。覆盖四股旧存档、八个岔口的 16 块路牌、角色技能、交易和降级棋盘。 | 每次改动引擎后复查倒退、预览与结算、相遇中途刷新。 |
| 地图和存档 | 空地和满建的 844 条采样视线无遮挡。四人存档进出漫游前后逐字节一致。在两款浏览器中原路径升级 0.3.0 存档，相遇时保留余步，重载没有重复赠股。 | 旋转镜头检查陡坡、植被和最高建筑。换浏览器或移动离线文件后，原存档可能不可见。 |
| 浏览器 | Linux Chromium 完成整包验收。Linux WebKit 通过骰面、平面支线、选角、奇景、漫游、读档和版本升级七项专项检查，含首帧、图标点击和八种窗口的操作栏。 | Mac 和 Safari 尚待实测，重点看触控板、中文字体、全屏、照片及长局内存。 |
| 录像 | 两段成片已全长解码。旅伴 570 帧，四次敲击和四次抛接相关音效的起音偏差均在 6 毫秒内。正式局 173 帧，检出一次掷骰和五次走格提示音。 | 受控录像无法证明真机帧率。还需观察正常速度下的动作衔接。 |

提交 `0b67bf0` 的 0.3.1 离线文件 SHA-256 为 `8218bac2a6e7476965ff032f6fc03b416441085f8b10adb4d95ad7018e98e935`。

### 0.3.1 数值观察

下表为未传入调参变量的全电脑对战，共 1,872 局，按所有角色组合轮换席位，固定随机种子。胜率按每局排名首位统计，仅用于找到值得复核的差异。

| 复跑命令 | 局数 | 最低至最高胜率 |
| --- | ---: | --- |
| `node tools/balance-sim.mjs 5 20 2` | 360 | 大肥鱼 42.5% 至奶虫 61.3% |
| `node tools/balance-sim.mjs 2 30 4` | 1,008 | 奶鼠 21.9% 至奶狗 29.0% |
| `node tools/balance-sim.mjs 1 30 6` | 504 | 奶鼠 11.0% 至奶狗 20.5% |

四人样本累计 1,227,726 次决策，75,423 次岔路选择，24,904 次伙伴相遇。双人局优先复核大肥鱼的募米和奶虫收益，多人局重点看奶鼠与奶狗。先收集真人反馈，保留目前参数作为对照。

## 八、下一阶段计划

优先在两台实体设备上测试同一 Wi-Fi 下的扫描、休眠唤醒和长局重连。如后续获得授权，再单独验证真实 Quick Tunnel 及较慢网络下的首次载入和动画节奏。下方保留原有单机体验检查。

1. **复现交接版本。** 先核对工作分支和「游园手册」中的版本号。按第三节走一次峡谷试玩，分别在相遇前后刷新一局正式存档。用独立浏览器用户配置开测试局，避免覆盖旧进度。
2. **目标 Mac 实测。** 用 [Mac 实机验收表](docs/Mac实机验收表.md) 记录芯片、macOS 和浏览器版本。在 Safari 与 Chrome 上分别检查双击离线文件、保存和恢复、中文字体、触控板、全屏和照片导出。用自动、精细、流畅三档比较白天全景、夜间烟花和移动跟拍。记录实测帧时间、首屏耗时和长局内存，再决定是否改默认画质。
3. **近景美术验收。** 保留双人转面作为参照，检查大肥鱼的发尾、勺碗接触与鲸尾，检查咕咕嘎嘎的眼神、短发、翅尖和奖励点数。检查四种肉食恐龙与沧龙张合嘴时的牙根，观察迅猛龙小队的脚底与队形。先修穿插、遮挡和动作滑步，再考虑补充群体行为与其他园区实景。
4. **真人体验与经营平衡。** 用同一岔口比较营地、寻宝和沿海招商，记录玩家能否预判谁会受益。重点观察两人和六人局的募米、持股、过圈奖励及徽章收益。若要调数值，每次只动一组变量，同种子复跑并保留前后结果。饱食度仍为候选，先评估它能否创造值得做的选择。
5. **交付范围。** 本次交付仅更新开发仓库 `feature/island-expeditions` 分支，公开试玩仓库保持原样，未启动公网隧道。对外发布前核对角色和参考素材的授权范围。

```sh
git status -sb
git log -5 --oneline
git diff --check
git diff --cached --check
```

联机新文件在 `multiplayer/`、`jurassic/net-*`、`tests/net-*`、`tools/verify-multiplayer.mjs` 和 `docs/`。构建还需 `jurassic/QR-LICENSE.txt`。交接时保留工作区内所有相关文件。

### 给下一位开发者的开工提示

> 请从 `feature/island-expeditions` 分支和根目录 HANDOFF.md 接手，先核对第七节验收记录。保留单机与联机共用的规则、九人造型、64 站路线、共享客流和六股经济。改动后用独立浏览器环境验证跨席响应、隐私、重连和结算，保留单机读档回归。报告测试证据和未核实项。
