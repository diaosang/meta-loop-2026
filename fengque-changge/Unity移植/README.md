# 凤阙长歌 · Unity 迁移约定（简化版）

## 本轮网页改动的边界

0.6.0 进一步采用轻简流程：单一重点事件、三项常用导航、隐藏式更多事务与可选记事栏。它不删减原有规则。地图、朝堂、钱粮、官员、军队、外交、案件、建设、选秀、后宫、子女、人物互动、NPC 自主行为、故事推进和存档仍由网页原有规则处理。

网页仍以 `engine.js` 中的 `LiangGame` 作为当前运行逻辑。本目录提供的是 Unity 重写时应遵守的数据与命令边界，不代表已经生成可运行的 Unity 工程，也不建议把整份 HTML 或 DOM 直接塞进 Unity。

## 目标结构

建议采用“规则层—数据层—表现层—存档层”四层，避免按钮脚本里写数值逻辑。

| 层 | Unity 对应 | 职责 |
| --- | --- | --- |
| 规则层 | 纯 C# 服务类 | 处理行动次数、资源变化、关系变化、月末结算、NPC 自主行为与事件结果 |
| 数据层 | JSON + ScriptableObject | 人物、对白、事件、州府、建筑、国家、选秀候选等静态内容 |
| 表现层 | Canvas / Prefab / Presenter | 地图、朝堂、人物档案、弹窗、记事；只显示状态并发出命令 |
| 存档层 | SaveService + JSON | 保存完整状态、随机种子、人物关系、故事进度与版本号 |

建议 Unity 使用 1920×1080 横屏作为参考分辨率，Canvas Scaler 选择 Scale With Screen Size，Match 设为 0.5。地图先用 2D UI / Image / Button 实现，不需要先搭 3D 场景。

## 主循环

1. 上朝：玩家先看一件重点奏报或故事；最多 5 次朝堂行动，未用完可直接下朝。国事、家事、官员、钱粮、军务、案件、建设和外交仍使用原有规则。
2. 下朝：玩家挑一两件想做的事即可；最多 6 次宫中安排。修习、人物互动、赠礼、选秀、后宫、子女和出宫仍使用原有规则。
3. 就寝：推进一个月。结算税粮、俸饷、建设进度、外交、故事后续与 NPC 自主行动。
4. 传承：成年皇嗣可按游戏规则承接王朝，国土、家谱、关系与世界记录继续留存。

不要把这套循环简化为“每月只点一个事件”。界面可以减少按钮，但每个系统的结果仍要进入同一份世界状态。

## 统一命令

所有 UI 操作都转换为 `GameCommand`，由规则层校验并执行。按钮不能直接修改资源、人物好感或关系。

推荐命令类型：

- `ResolveIncident`：处理急报 / 朝堂事件
- `ChooseStoryOption`：推进人物或家族故事
- `SetTaxPolicy`、`StartConstruction`、`AppointOfficial`
- `TrainArmy`、`RecruitArmy`、`Diplomacy`
- `InvestigateCase`、`ResolveCase`
- `InteractNpc`、`GiveGift`、`AcceptInvitation`
- `ChooseCandidate`、`CareForChild`、`PracticeSkill`
- `EndCourt`、`EndPrivateActions`、`AdvanceMonth`

每条命令包含唯一 ID、当前月份、当前阶段、目标 ID 和选项 ID。规则层返回成功 / 失败原因与事件结果。失败命令不得扣资源；重复命令 ID 不得重复结算。

## 状态与存档

- 人物、州府、国家、事件和故事必须使用稳定字符串 ID；不要用列表下标当身份。
- 资源统一保存在世界状态中，UI 不持有第二份国库、粮食或关系数值。
- 随机事件必须由存档中的 seed 驱动，保证读档后结果可复现。
- 存档仅包含可序列化数据：数字、字符串、布尔、列表和字典 / DTO。
- 不保存 GameObject、Transform、Button、委托、协程或场景引用。
- 每次修改存档结构都提升 schemaVersion，并提供旧档迁移函数。

`GameState.cs` 与 `GameCommand.cs` 是目标结构的最小 DTO 示例；实际迁移时需按现有完整存档字段逐步补齐，不能只迁移示例中的几个属性。

## 建议的 Unity 场景与 Prefab

- `GameRoot`：创建 GameState、Rules、SaveService。
- `TopStatusBar`：国库、存粮、稳定、日期。
- `WorldMapPanel`：大梁州府和外国区域，点击只选择目标。
- `CourtPanel`：奏报、故事选项、当前行动次数。
- `PeoplePanel`：人物卡、档案、关系、家谱、互动入口。
- `PalacePanel`：下朝活动、后宫、子女、选秀和出宫。
- `MoreActionsPanel`：官员、案件、建设、军务、外交等低频系统。
- `LogDrawer`：记事、人物动态与他国消息。
- `ModalRoot`：统一承载人物、事件、选择和确认弹窗。

## 推荐迁移顺序

1. 先确定 GameState、GameCommand、存档版本与固定随机种子。
2. 先移植资源、行动次数、月末结算、税粮、工程五组基础规则。
3. 对照网页新开档连续推进 12 个月，逐项比对资源、工程、事件和存档。
4. 再移植州府地图、官员、军队、外交、案件。
5. 再接人物档案、对话、关系阶段、邀约、后宫、子女与家谱。
6. 最后补 UI 动画、立绘、音效和更细的演出。

每完成一组规则，都先用固定输入 / 固定 seed 做自动化测试，再接 UI。不要一开始同时搬地图、人物、所有对白与完整美术。

## 当前未完成事项

本次提交没有把网页 JavaScript 规则自动转换成 C#，也没有声称 Unity 场景、C# 规则或 Windows Build 已通过验证。它提供的是已收拢的网页入口、明确的移植边界和可落地的 C# 数据契约。下一阶段应逐系统翻译 `engine.js` 的规则，并以网页结果作为对照基准。
