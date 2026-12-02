# 《凤阙长歌 · 人间纪事》Unity 移植说明

网页版包含世界纪事、人物与家族、通用事件弹窗三套视图。女帝可以在重要时刻介入，NPC 每月加权选择行动，事件结果由规则结算。四个叙事地点共用原网页的宫城插画，角色头像沿用原项目的简化立绘。

## 文件和 Unity 对应关系

| 网页文件或数据 | Unity 对应实现 |
| --- | --- |
| game-data.json 的 people、ambitions、scenes | 人物、抱负、地点定义。直接导入 JSON，或在编辑器生成 ScriptableObject |
| game-data.json 的 actions、events、choiceSets | 行为权重、事件文案和数值效果。表项之间通过稳定字符串 ID 引用 |
| game-data.json 的 agendas | 御前安排的当事人、各方式的意愿基准、数值变化及后续文案 |
| simulation.js | 纯规则参考实现。移植为纯 C# 类，在 Edit Mode 测试中独立运行 |
| web.js 与 chronicle.css | 网页层。Unity 中用 UI Toolkit 或 uGUI 绑定世界纪事、人物档案、家谱和事件弹窗 |
| 浏览器导出的 JSON | 运行时存档。Unity 中可保存到 Application.persistentDataPath |
| tests/chronicle.cjs | 同种子续跑、事件结算和世代测试的参考 |

## 移植顺序

1. 先加载静态内容，并建立人物 ID、事件 ID、地点 ID 与抱负 ID 的索引。在运行时将角色状态复制到当前存档，性格维度顺序使用配表中的 traits。
2. 将 month()、resolve(entryId, choiceIndex) 和 addPerson() 作为模拟层的三个入口。month() 先按旁观选项结算上月余下的事件，再推进月份、按权重选动作、结算来往与人生节点，最后挑出最多三则普通事件。婚育、离世和继承另行记录。
3. 关系中的 a 和 b 为无向人物边。affinity 表示亲近程度，trust 表示信任。parents、spouse、partnerHistory 用人物 ID 串起家谱。joined、died、turn、cooldowns 的单位都是回合，一个回合对应一月。
4. 事件采用 template、actors、turn、text、result、choice、accepted。用模板里的 {A}、{B}、{C} 置换参与人名。由事件结果更新关系、记忆与家产，再渲染故事文本。接入叙事生成时，给生成器传入已结算的人物状态和结果。
5. 保存 version、rng、角色与家族、关系、事件和冷却状态。配表版本和存档结构分开管理，网页旧经营模式的存档使用独立入口。若用 Unity JsonUtility 导入，需把存档中的 cooldowns 字典转成键值列表，或为这部分使用支持字典的序列化器。
6. 御前安排通过 beginAgenda(id) 开办、agendaOptions() 读取当前机会、takeAgendaAction(kind) 结算。agenda 存档节点保存当前事项、当月是否已行动和各事项历史。旧存档缺少这个节点时补上空状态。月份推进负责到期与次月后续。

## 随机数与对照测试

网页使用 Xorshift32。C# 保留 uint 状态，连续执行 n ^= n << 13、n ^= n >> 17、n ^= n << 5，将结果除以 4294967296.0。保留候选列表的迭代顺序和随机调用顺序。JavaScript 的 Math.round 对 .5 向正无穷舍入，可用 Math.Floor(n + 0.5) 对照。

在仓库根目录运行 node fengque-changge/tests/chronicle.cjs。种子 99 的固定流程会验证跳过事件、存档续跑以及 420 回合内的婚育、成人、离世和继承，并对照种子 27 检查轨迹差异。
