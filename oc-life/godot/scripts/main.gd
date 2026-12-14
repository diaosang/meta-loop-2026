extends Control

const AvatarView = preload("res://scripts/avatar_view.gd")
const SAVE_PATH := "user://oc_life_save.json"
const AGE_LIMIT := 20

const BG := Color("#f8eee9")
const INK := Color("#5d4c59")
const MUTED := Color("#9a8791")
const PINK := Color("#f4d2d8")
const PINK_DARK := Color("#d89eae")
const LAVENDER := Color("#dfe0f2")
const CREAM := Color("#fffaf2")
const MINT := Color("#dcebe0")
const GOLD := Color("#f4d99a")

var main_column: VBoxContainer
var body: VBoxContainer
var current_screen: String = "title"
var profile_name: String = "小桃"
var personality: String = "好奇心旺盛"
var generation: int = 0
var life_day: int = 1
var coins: int = 100
var stats: Dictionary = {"mood": 78, "hunger": 72, "health": 90, "energy": 82, "bond": 20, "growth": 0}
var avatar_data: Dictionary = {"face": 0, "skin": 0, "eyes": 0, "brows": 0, "mouth": 0, "hair": 0, "hair_color": 0, "outfit": 0, "accessory": 0}
var diary_entries: Array[String] = []
var memories: Array[String] = []
var generation_records: Array[Dictionary] = []
var today_message: String = "新的一天，从和TA打个招呼开始。"
var trip_pending: String = ""
var tutorial_completed: bool = false
var tutorial_index: int = 0
var save_exists: bool = false
var ending_text: String = ""
var inherited_trait: String = ""
var editing_existing: bool = false
var generation_complete: bool = false
var creator_name_edit: LineEdit
var preview_avatar
var creator_scroll: ScrollContainer

const DESTINATIONS: Array[Dictionary] = [
	{"name": "春日公园", "desc": "去草地上晒晒太阳，听听风吹过树叶的声音。", "cost": 10, "stories": ["TA在草地上追着一只白蝴蝶跑了好远，回来时鞋边沾了几片小花瓣。", "TA在长椅旁遇见一位画画的老人，收到了人生第一张小小的速写。", "TA躺在树荫下看云，觉得今天什么也不做也很好。"]},
	{"name": "海边小镇", "desc": "沿着海岸慢慢走，捡一枚属于自己的贝壳。", "cost": 16, "stories": ["TA把一枚形状奇怪的贝壳带了回来，说它像一颗歪歪扭扭的心。", "傍晚的海风有一点咸，TA认识了一个短暂同行的旅人。", "TA错过了末班观光车，却意外看见了很漂亮的晚霞。"]},
	{"name": "旧城街巷", "desc": "逛逛旧书店和小摊，看看陌生人的生活。", "cost": 14, "stories": ["TA在旧书店翻到一本泛黄的故事集，夹页里还有陌生人留下的字条。", "TA买了一枚不起眼的小徽章，回家后却一直舍不得摘下来。", "TA在巷口听了一场街头演奏，回来的路上还轻轻哼着旋律。"]}
]

const EVENTS: Array[Dictionary] = [
	{
		"title": "门口的邀请函",
		"story": "下午，邻居家的孩子探出头来：“{name}，要不要和我们一起去看看新开的花店？”TA有点期待，又担心自己会不会显得太拘谨。",
		"choices": [
			{"label": "大方地答应，一起去看看", "effect": {"mood": 12, "bond": 5, "growth": 3}, "result": "TA带回了一小束雏菊，还认识了新朋友。"},
			{"label": "邀请对方进来坐坐", "effect": {"mood": 6, "bond": 8, "energy": -3}, "result": "你们在窗边聊了很久，原来慢慢熟悉也很有趣。"},
			{"label": "今天想一个人待一会儿", "effect": {"energy": 5, "mood": -2}, "result": "TA没有勉强自己，给自己留了一段安静的时间。"}
		]
	},
	{
		"title": "雨天的屋檐下",
		"story": "一场雨来得突然，TA在便利店门口遇见了没带伞的人。雨声很密，TA手里的伞刚好够两个人一起走一段。",
		"choices": [
			{"label": "把伞分给对方一半", "effect": {"mood": 8, "bond": 7, "growth": 4}, "result": "两个人一路踩着水花，分别时都笑了。"},
			{"label": "把自己的伞送给对方", "effect": {"mood": 4, "bond": 9, "energy": -4}, "result": "TA淋了一点雨，却觉得心里暖暖的。"},
			{"label": "先在屋檐下等雨小些", "effect": {"energy": 3, "health": 2}, "result": "TA没有急着做决定，雨停时天空刚好放晴。"}
		]
	},
	{
		"title": "抽屉里的旧照片",
		"story": "整理房间时，TA翻到一张很久以前的照片。照片里的人已经记不清名字了，但那天的阳光，好像还留在相纸上。",
		"choices": [
			{"label": "认真收好，写进日记", "effect": {"mood": 8, "growth": 7, "bond": 3}, "result": "TA把照片夹进日记本，也写下了今天的心情。"},
			{"label": "拿着照片去问问邻居", "effect": {"mood": 7, "bond": 6, "growth": 4}, "result": "邻居讲起一段旧故事，TA发现城市也有自己的记忆。"},
			{"label": "把房间重新整理一遍", "effect": {"energy": -4, "health": 3, "growth": 5}, "result": "抽屉终于清爽了，TA也觉得自己长大了一点。"}
		]
	},
	{
		"title": "一封没有署名的信",
		"story": "信箱里多了一封没有署名的信，里面只有一句话：“谢谢你，那天的善意我记得。”TA盯着字迹看了好一会儿。",
		"choices": [
			{"label": "把信珍藏起来", "effect": {"mood": 10, "bond": 6}, "result": "TA把信放进了最喜欢的书里，时不时还会拿出来看。"},
			{"label": "也回一封不署名的信", "effect": {"growth": 7, "mood": 6, "bond": 4}, "result": "一段小小的善意，就这样悄悄地传递下去。"},
			{"label": "暂时不猜是谁写的", "effect": {"energy": 4, "mood": 2}, "result": "TA决定让这份温柔先保持一点神秘。"}
		]
	}
]

func _ready() -> void:
	randomize()
	_build_shell()
	_load_game()
	_show_title()

func _build_shell() -> void:
	var background := ColorRect.new()
	background.color = BG
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(background)

	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 18)
	margin.add_theme_constant_override("margin_right", 18)
	margin.add_theme_constant_override("margin_top", 18)
	margin.add_theme_constant_override("margin_bottom", 14)
	add_child(margin)

	main_column = VBoxContainer.new()
	main_column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	main_column.size_flags_vertical = Control.SIZE_EXPAND_FILL
	main_column.add_theme_constant_override("separation", 10)
	margin.add_child(main_column)

func _clear_page() -> void:
	for child in main_column.get_children():
		child.queue_free()
	body = null

func _new_page(title: String, with_nav: bool = true, show_back: bool = false) -> void:
	_clear_page()
	var header := HBoxContainer.new()
	header.alignment = BoxContainer.ALIGNMENT_CENTER
	header.add_theme_constant_override("separation", 8)
	main_column.add_child(header)
	if show_back:
		var back := _button(header, "‹", func(): _show_home(), LAVENDER, 44)
		back.custom_minimum_size = Vector2(46, 44)
	var heading := _label(title, 23, INK, true)
	heading.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header.add_child(heading)
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	main_column.add_child(scroll)
	body = VBoxContainer.new()
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation", 12)
	scroll.add_child(body)
	if with_nav:
		_add_navigation()

func _add_navigation() -> void:
	var nav_panel := PanelContainer.new()
	nav_panel.add_theme_stylebox_override("panel", _panel_style(Color("#fffaf5"), 20))
	main_column.add_child(nav_panel)
	var nav := HBoxContainer.new()
	nav.add_theme_constant_override("separation", 4)
	nav_panel.add_child(nav)
	var items := [
		{"name": "家园", "call": Callable(self, "_show_home")},
		{"name": "日记", "call": Callable(self, "_show_diary")},
		{"name": "旅行", "call": Callable(self, "_show_travel")},
		{"name": "状态", "call": Callable(self, "_show_status")}
	]
	for item in items:
		var b := _button(nav, item["name"], item["call"], Color("#f5e9ed"), 42)
		b.add_theme_font_size_override("font_size", 15)

func _panel_style(color: Color, radius: int = 22) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.border_color = Color("#e2cbd0")
	style.set_border_width_all(1)
	style.set_corner_radius_all(radius)
	style.content_margin_left = 14
	style.content_margin_right = 14
	style.content_margin_top = 12
	style.content_margin_bottom = 12
	return style

func _button_style(color: Color) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.border_color = Color("#d6bbc6")
	style.set_border_width_all(1)
	style.set_corner_radius_all(16)
	style.content_margin_left = 10
	style.content_margin_right = 10
	style.content_margin_top = 8
	style.content_margin_bottom = 8
	return style

func _button(parent: Node, text_value: String, callback: Callable, tint: Color = PINK, min_height: int = 54) -> Button:
	var b := Button.new()
	b.text = text_value
	b.custom_minimum_size = Vector2(0, min_height)
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.add_theme_font_size_override("font_size", 17)
	b.add_theme_color_override("font_color", INK)
	b.add_theme_color_override("font_hover_color", INK)
	b.add_theme_stylebox_override("normal", _button_style(tint))
	var hover := _button_style(tint.lightened(0.07))
	b.add_theme_stylebox_override("hover", hover)
	var pressed := _button_style(tint.darkened(0.04))
	b.add_theme_stylebox_override("pressed", pressed)
	b.add_theme_stylebox_override("focus", StyleBoxEmpty.new())
	b.pressed.connect(callback)
	parent.add_child(b)
	return b

func _label(text_value: String, font_size: int = 18, color: Color = INK, centered: bool = false) -> Label:
	var l := Label.new()
	l.text = text_value
	l.add_theme_font_size_override("font_size", font_size)
	l.add_theme_color_override("font_color", color)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if centered:
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	return l

func _card(parent: Node, tint: Color = CREAM) -> VBoxContainer:
	var panel := PanelContainer.new()
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.add_theme_stylebox_override("panel", _panel_style(tint))
	parent.add_child(panel)
	var box := VBoxContainer.new()
	box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	box.add_theme_constant_override("separation", 8)
	panel.add_child(box)
	return box

func _add_section_title(parent: Node, title: String) -> void:
	var label := _label(title, 18, PINK_DARK)
	parent.add_child(label)

func _add_avatar(parent: Node, min_size: Vector2 = Vector2(180, 220)) -> Control:
	var view = AvatarView.new()
	view.custom_minimum_size = min_size
	view.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	view.set_data(avatar_data)
	parent.add_child(view)
	return view

# -----------------------------------------------------------------------------
# Title and character creator
# -----------------------------------------------------------------------------
func _show_title() -> void:
	current_screen = "title"
	_new_page("我的小人生", false)
	body.add_theme_constant_override("separation", 18)
	var top_spacer := Control.new()
	top_spacer.custom_minimum_size = Vector2(0, 8)
	body.add_child(top_spacer)
	var title_card := _card(body, Color("#fff8f4"))
	var hero_title := _label("把一个OC，养成一整个故事。", 23, INK, true)
	title_card.add_child(hero_title)
	var subtitle := _label("捏脸 · 日常 · 旅行 · 记忆 · 世代传承", 15, MUTED, true)
	title_card.add_child(subtitle)
	var avatar_center := CenterContainer.new()
	avatar_center.custom_minimum_size = Vector2(0, 290)
	body.add_child(avatar_center)
	var avatar_preview = AvatarView.new()
	avatar_preview.custom_minimum_size = Vector2(220, 280)
	avatar_preview.set_data(avatar_data)
	avatar_center.add_child(avatar_preview)
	var note := _label("TA会有自己的性格、喜好和小小人生。\n你不必替TA决定一切，只要陪TA慢慢长大。", 16, MUTED, true)
	body.add_child(note)
	_button(body, "开始捏一个OC", Callable(self, "_begin_new_game"), GOLD, 60)
	if save_exists:
		_button(body, "继续上次的生活", Callable(self, "_continue_game"), LAVENDER, 54)
	var small := _label("竖屏原型 · Godot 4 · 自动保存", 12, MUTED, true)
	body.add_child(small)

func _begin_new_game() -> void:
	generation = 1
	editing_existing = false
	generation_complete = false
	profile_name = "小桃"
	personality = "好奇心旺盛"
	life_day = 1
	coins = 100
	stats = {"mood": 78, "hunger": 72, "health": 90, "energy": 82, "bond": 20, "growth": 0}
	avatar_data = {"face": 0, "skin": 0, "eyes": 0, "brows": 0, "mouth": 0, "hair": 0, "hair_color": 0, "outfit": 0, "accessory": 0}
	diary_entries.clear()
	memories.clear()
	generation_records.clear()
	tutorial_completed = false
	trip_pending = ""
	today_message = "刚见面的时候，未来还像一张空白的纸。"
	inherited_trait = ""
	_show_creator()

func _continue_game() -> void:
	if current_screen == "title":
		if generation_complete:
			_show_generation_end()
		elif life_day > 0 and generation > 0:
			_show_home()
		else:
			_show_title()

func _show_creator() -> void:
	current_screen = "creator"
	_new_page("捏一个属于你的OC", false, editing_existing)
	body.add_child(_label("先决定TA的样子吧，细节以后也可以继续修改。", 15, MUTED, true))
	if not inherited_trait.is_empty():
		body.add_child(_label("✦ " + inherited_trait, 13, PINK_DARK, true))
	var preview_card := _card(body, Color("#fff9f5"))
	var preview_center := CenterContainer.new()
	preview_card.add_child(preview_center)
	preview_avatar = AvatarView.new()
	preview_avatar.custom_minimum_size = Vector2(180, 222)
	preview_avatar.set_data(avatar_data)
	preview_center.add_child(preview_avatar)
	var name_card := _card(body, Color("#fffaf5"))
	name_card.add_child(_label("给TA取个名字", 17, PINK_DARK))
	creator_name_edit = LineEdit.new()
	creator_name_edit.text = profile_name
	creator_name_edit.placeholder_text = "输入OC的名字"
	creator_name_edit.custom_minimum_size = Vector2(0, 48)
	creator_name_edit.add_theme_font_size_override("font_size", 18)
	creator_name_edit.add_theme_color_override("font_color", INK)
	creator_name_edit.add_theme_stylebox_override("normal", _panel_style(Color("#fffefe"), 12))
	name_card.add_child(creator_name_edit)

	var personality_card := _card(body, Color("#f6f3fb"))
	_add_section_title(personality_card, "TA的性格底色")
	var personality_grid := GridContainer.new()
	personality_grid.columns = 2
	personality_grid.add_theme_constant_override("h_separation", 8)
	personality_grid.add_theme_constant_override("v_separation", 8)
	personality_card.add_child(personality_grid)
	for trait_name in ["好奇心旺盛", "温柔慢热", "活泼外向", "独立有主见"]:
		var tint: Color = PINK if personality == trait_name else LAVENDER
		_button(personality_grid, trait_name, Callable(self, "_set_personality").bind(trait_name), tint, 44)

	var options_card := _card(body, Color("#fffaf5"))
	_add_section_title(options_card, "五官与造型")
	_add_choice_group(options_card, "脸型", ["圆圆脸", "鹅蛋脸", "小尖脸"], "face")
	_add_choice_group(options_card, "肤色", ["奶油白", "暖杏色", "蜜桃肤", "小麦色"], "skin")
	_add_choice_group(options_card, "眼睛", ["圆圆眼", "水灵眼", "弯弯眼", "猫猫眼"], "eyes")
	_add_choice_group(options_card, "眉毛", ["自然眉", "上挑眉", "平直眉"], "brows")
	_add_choice_group(options_card, "嘴型", ["微笑", "张嘴笑", "小猫嘴", "抿嘴"], "mouth")
	_add_choice_group(options_card, "发型", ["清爽短发", "温柔长发", "双马尾", "丸子头"], "hair")
	_add_choice_group(options_card, "发色", ["栗棕", "黑茶", "奶金", "雾粉", "蓝灰"], "hair_color")
	_add_choice_group(options_card, "服装", ["日常衫", "软萌装", "清新装", "旅行装"], "outfit")
	_add_choice_group(options_card, "配饰", ["不佩戴", "蝴蝶结", "小花朵", "小皇冠"], "accessory")
	_button(body, "完成捏人，开始生活", Callable(self, "_finish_creator"), GOLD, 60)
	body.add_child(_label("外观选项会影响角色呈现；性格会影响后续事件倾向。", 12, MUTED, true))

func _set_personality(value: String) -> void:
	if is_instance_valid(creator_name_edit):
		profile_name = creator_name_edit.text.strip_edges() if not creator_name_edit.text.strip_edges().is_empty() else profile_name
	personality = value
	_show_creator()

func _add_choice_group(parent: Node, title: String, options: Array, key: String) -> void:
	var heading := _label(title, 15, MUTED)
	parent.add_child(heading)
	var grid := GridContainer.new()
	grid.columns = 3
	grid.add_theme_constant_override("h_separation", 6)
	grid.add_theme_constant_override("v_separation", 6)
	parent.add_child(grid)
	for i in range(options.size()):
		var option_index: int = i
		var option_key: String = key
		var selected: bool = int(avatar_data.get(key, 0)) == i
		var tint: Color = GOLD if selected else Color("#f4edf0")
		var btn := _button(grid, String(options[i]), Callable(self, "_set_avatar_option").bind(option_key, option_index), tint, 42)
		btn.add_theme_font_size_override("font_size", 14)

func _set_avatar_option(key: String, index: int) -> void:
	if is_instance_valid(creator_name_edit):
		profile_name = creator_name_edit.text.strip_edges() if not creator_name_edit.text.strip_edges().is_empty() else profile_name
	avatar_data[key] = index
	if is_instance_valid(preview_avatar):
		preview_avatar.set_data(avatar_data)
	_show_creator()

func _finish_creator() -> void:
	if is_instance_valid(creator_name_edit) and not creator_name_edit.text.strip_edges().is_empty():
		profile_name = creator_name_edit.text.strip_edges()
	elif profile_name.is_empty():
		profile_name = "小桃"
	if editing_existing:
		editing_existing = false
		_save_game()
		_show_home()
		return
	life_day = 1
	trip_pending = ""
	today_message = "{name}来到这个小小的世界，第一天就从你好开始。".replace("{name}", profile_name)
	_add_diary(today_message)
	_save_game()
	if not tutorial_completed:
		tutorial_index = 0
		_show_tutorial()
	else:
		_show_home()

# -----------------------------------------------------------------------------
# Onboarding
# -----------------------------------------------------------------------------
func _show_tutorial() -> void:
	current_screen = "tutorial"
	_new_page("新手小指南", false)
	var steps := [
		{"title": "第一步：认识TA", "text": "这就是你亲手捏出来的OC。TA有自己的心情、饱腹、健康和精力，也会慢慢形成自己的生活习惯。", "tip": "先去家园看看TA现在的状态。"},
		{"title": "第二步：一起生活", "text": "吃东西、玩耍、学习和休息都会改变TA的状态。没有唯一正确的养成方式，TA会记住你们一起经历的事情。", "tip": "日常行动会消耗金币或精力，请留意状态变化。"},
		{"title": "第三步：去看看世界", "text": "出门旅行会留下照片般的回忆。随机事件也会带来新朋友、意外和选择，日记会记录这些片段。", "tip": "一代结束后，下一代会继承一点外貌与性格痕迹。"}
	]
	var data: Dictionary = steps[clampi(tutorial_index, 0, steps.size() - 1)]
	var card := _card(body, Color("#fff9f5"))
	card.add_child(_label("✦ 生活手册 · %d / 3" % (tutorial_index + 1), 14, PINK_DARK, true))
	card.add_child(_label(data["title"], 23, INK, true))
	var avatar_center := CenterContainer.new()
	card.add_child(avatar_center)
	var av = AvatarView.new()
	av.custom_minimum_size = Vector2(150, 190)
	av.set_data(avatar_data)
	avatar_center.add_child(av)
	card.add_child(_label(data["text"], 17, INK))
	card.add_child(_label(data["tip"], 14, MUTED))
	if tutorial_index < 2:
		_button(body, "下一步", Callable(self, "_tutorial_next"), GOLD, 58)
	else:
		_button(body, "开始我的小人生", Callable(self, "_tutorial_finish"), GOLD, 58)

func _tutorial_next() -> void:
	tutorial_index += 1
	_show_tutorial()

func _tutorial_finish() -> void:
	tutorial_completed = true
	_save_game()
	_show_home()

# -----------------------------------------------------------------------------
# Home and everyday actions
# -----------------------------------------------------------------------------
func _show_home() -> void:
	if generation_complete:
		_show_generation_end()
		return
	current_screen = "home"
	_new_page("第 %d 代 · 第 %d 天" % [generation, life_day], true)
	var top_card := _card(body, Color("#fff9f5"))
	var top_row := HBoxContainer.new()
	top_card.add_child(top_row)
	var avatar_slot := CenterContainer.new()
	avatar_slot.custom_minimum_size = Vector2(144, 194)
	top_row.add_child(avatar_slot)
	var av = AvatarView.new()
	av.custom_minimum_size = Vector2(140, 184)
	av.set_data(avatar_data)
	avatar_slot.add_child(av)
	var info := VBoxContainer.new()
	info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	info.add_theme_constant_override("separation", 6)
	top_row.add_child(info)
	info.add_child(_label(profile_name, 23, INK))
	info.add_child(_label(personality, 14, PINK_DARK))
	info.add_child(_label("金币  ✦ %d" % coins, 15, MUTED))
	info.add_child(_label("陪伴第 %d 天" % life_day, 14, MUTED))
	info.add_child(_label("羁绊 %d / 100" % int(stats.get("bond", 0)), 14, MUTED))

	var status_card := _card(body, Color("#f7f3fb"))
	status_card.add_child(_label("今天的状态", 17, PINK_DARK))
	_add_stat_bar(status_card, "心情", "mood", Color("#e7a8bf"))
	_add_stat_bar(status_card, "饱腹", "hunger", Color("#e6c27e"))
	_add_stat_bar(status_card, "健康", "health", Color("#a9c8ad"))
	_add_stat_bar(status_card, "精力", "energy", Color("#9eb8d9"))

	var message_card := _card(body, Color("#fff9f2"))
	message_card.add_child(_label("✦ 小小日常", 16, PINK_DARK))
	message_card.add_child(_label(today_message, 16, INK))

	var action_card := _card(body, Color("#fffaf5"))
	action_card.add_child(_label("今天想和TA做什么？", 17, PINK_DARK))
	var actions := GridContainer.new()
	actions.columns = 2
	actions.add_theme_constant_override("h_separation", 8)
	actions.add_theme_constant_override("v_separation", 8)
	action_card.add_child(actions)
	_button(actions, "一起吃点东西", Callable(self, "_act_eat"), Color("#f8e5d8"), 54)
	_button(actions, "陪TA玩一会儿", Callable(self, "_act_play"), Color("#f6e2ed"), 54)
	_button(actions, "学点新东西", Callable(self, "_act_learn"), Color("#e9e6f6"), 54)
	_button(actions, "好好休息", Callable(self, "_act_rest"), Color("#e2eee7"), 54)
	_button(actions, "出门旅行", Callable(self, "_show_travel"), Color("#e3eaf7"), 54)
	_button(actions, "修改OC外观", Callable(self, "_edit_avatar"), Color("#f6edcf"), 54)
	_button(body, "☀ 结束今天 · 迎接明天", Callable(self, "_next_day"), GOLD, 60)
	_add_progress_note(body)

func _add_stat_bar(parent: Node, label_text: String, key: String, tint: Color) -> void:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	parent.add_child(row)
	var name_label := _label(label_text, 14, MUTED)
	name_label.custom_minimum_size = Vector2(42, 0)
	row.add_child(name_label)
	var bar := ProgressBar.new()
	bar.min_value = 0
	bar.max_value = 100
	bar.value = int(stats.get(key, 0))
	bar.show_percentage = false
	bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bar.custom_minimum_size = Vector2(0, 14)
	var bg_style := StyleBoxFlat.new()
	bg_style.bg_color = Color("#eadfe3")
	bg_style.set_corner_radius_all(8)
	var fill_style := StyleBoxFlat.new()
	fill_style.bg_color = tint
	fill_style.set_corner_radius_all(8)
	bar.add_theme_stylebox_override("background", bg_style)
	bar.add_theme_stylebox_override("fill", fill_style)
	row.add_child(bar)
	var value_label := _label(str(int(stats.get(key, 0))), 13, MUTED)
	value_label.custom_minimum_size = Vector2(28, 0)
	value_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	row.add_child(value_label)

func _add_progress_note(parent: Node) -> void:
	var note := _label("一代会经历许多普通又特别的日子。\n第 %d / %d 天 · 你可以随时在状态页记录这一生。" % [life_day, AGE_LIMIT], 12, MUTED, true)
	parent.add_child(note)

func _apply_delta(effects: Dictionary) -> void:
	for key in effects.keys():
		var old_value: int = int(stats.get(key, 0))
		stats[key] = clampi(old_value + int(effects[key]), 0, 100)

func _act_eat() -> void:
	if coins < 5:
		today_message = "金币不太够了，先陪TA散散步或休息一会儿吧。"
	else:
		coins -= 5
		_apply_delta({"hunger": 28, "mood": 4, "health": 2})
		today_message = "%s吃得很满足，还认真地把碗边收拾干净了。" % profile_name
		_add_diary(today_message)
	_save_game()
	_show_home()

func _act_play() -> void:
	_apply_delta({"mood": 18, "energy": -12, "hunger": -5, "bond": 5})
	today_message = "你们玩了一个小小的游戏。%s笑得很开心，好像连时间都变慢了。" % profile_name
	_add_diary(today_message)
	_save_game()
	_show_home()

func _act_learn() -> void:
	_apply_delta({"growth": 10, "energy": -10, "mood": -2})
	today_message = "%s学会了一件新东西，虽然有点累，但眼睛亮亮的。" % profile_name
	_add_diary(today_message)
	_save_game()
	_show_home()

func _act_rest() -> void:
	_apply_delta({"energy": 24, "health": 4, "hunger": -5})
	today_message = "%s把自己裹进毯子里，安安静静地休息了一会儿。" % profile_name
	_add_diary(today_message)
	_save_game()
	_show_home()

func _edit_avatar() -> void:
	editing_existing = true
	_show_creator()

func _next_day() -> void:
	life_day += 1
	_apply_delta({"hunger": -8, "energy": -7, "mood": -2, "health": -1})
	if int(stats.get("hunger", 0)) < 20:
		_apply_delta({"health": -5, "mood": -5})
	if int(stats.get("energy", 0)) < 15:
		_apply_delta({"mood": -4})
	if not trip_pending.is_empty():
		_resolve_trip()
		_save_game()
		_show_home()
		return
	if life_day >= AGE_LIMIT:
		_end_generation()
		return
	if randf() < 0.48:
		_show_event(randi_range(0, EVENTS.size() - 1))
	else:
		today_message = "新的一天开始了。窗外的光线变了，%s也有了新的小期待。" % profile_name
		_add_diary(today_message)
		_save_game()
		_show_home()

# -----------------------------------------------------------------------------
# Events and travel
# -----------------------------------------------------------------------------
func _show_event(event_index: int) -> void:
	current_screen = "event"
	var event_data: Dictionary = EVENTS[clampi(event_index, 0, EVENTS.size() - 1)]
	_new_page("今天发生了一件事", false, true)
	var card := _card(body, Color("#fff8f3"))
	card.add_child(_label("✦ 随机日常事件", 14, PINK_DARK, true))
	card.add_child(_label(String(event_data["title"]), 23, INK, true))
	card.add_child(_label(String(event_data["story"]).replace("{name}", profile_name), 17, INK))
	card.add_child(_label("TA会怎么做呢？", 14, MUTED))
	var choices: Array = event_data["choices"]
	for i in range(choices.size()):
		var choice_index: int = i
		var choice: Dictionary = choices[i]
		_button(body, String(choice["label"]), Callable(self, "_resolve_event").bind(event_index, choice_index), LAVENDER if i == 1 else Color("#f8e5e8"), 54)

func _resolve_event(event_index: int, choice_index: int) -> void:
	var event_data: Dictionary = EVENTS[clampi(event_index, 0, EVENTS.size() - 1)]
	var choices: Array = event_data["choices"]
	var choice: Dictionary = choices[clampi(choice_index, 0, choices.size() - 1)]
	var effects: Dictionary = choice["effect"].duplicate(true)
	match personality:
		"好奇心旺盛":
			effects["growth"] = int(effects.get("growth", 0)) + 2
		"温柔慢热":
			effects["bond"] = int(effects.get("bond", 0)) + 2
		"活泼外向":
			effects["mood"] = int(effects.get("mood", 0)) + 2
		"独立有主见":
			effects["energy"] = int(effects.get("energy", 0)) + 2
	_apply_delta(effects)
	today_message = String(choice["result"])
	_add_diary("【%s】%s" % [event_data["title"], today_message])
	_save_game()
	_show_home()

func _show_travel() -> void:
	current_screen = "travel"
	_new_page("今天想去哪里？", true)
	body.add_child(_label("收拾好小背包，去看看家门外的世界。旅行会在下一天回来，并留下专属回忆。", 15, MUTED))
	body.add_child(_label("当前金币：%d" % coins, 13, MUTED))	
	if not trip_pending.is_empty():
		var pending_card := _card(body, Color("#fff5e3"))
		pending_card.add_child(_label("旅途中：%s" % trip_pending, 17, PINK_DARK))
		pending_card.add_child(_label("TA已经出发啦。等到明天，TA就会带着旅途故事回来。", 14, MUTED))
		return
	for destination in DESTINATIONS:
		var card := _card(body, Color("#f7f6fb"))
		card.add_child(_label(String(destination["name"]), 20, PINK_DARK))
		card.add_child(_label(String(destination["desc"]), 15, INK))
		card.add_child(_label("旅费：%d 金币" % int(destination["cost"]), 13, MUTED))
		var dest_name: String = String(destination["name"])
		_button(card, "收拾行李，出发", Callable(self, "_start_trip").bind(dest_name), GOLD, 48)

func _start_trip(destination_name: String) -> void:
	var found: Dictionary = {}
	for destination in DESTINATIONS:
		if String(destination["name"]) == destination_name:
			found = destination
			break
	if found.is_empty():
		return
	var cost: int = int(found["cost"])
	if coins < cost:
		today_message = "金币不够支付这次旅费，先在家攒一点吧。"
		_show_travel()
		return
	coins -= cost
	trip_pending = destination_name
	today_message = "%s背上小背包，出发去%s了。" % [profile_name, destination_name]
	_add_diary(today_message)
	_save_game()
	_show_home()

func _resolve_trip() -> void:
	for destination in DESTINATIONS:
		if String(destination["name"]) == trip_pending:
			var stories: Array = destination["stories"]
			var story: String = String(stories[randi_range(0, stories.size() - 1)])
			today_message = story
			memories.append("%s｜%s" % [trip_pending, story])
			_add_diary("【旅行归来】" + story)
			_apply_delta({"mood": 16, "energy": -4, "growth": 5, "bond": 3})
			coins += 4
			break
	trip_pending = ""

# -----------------------------------------------------------------------------
# Diary, status, memories, generational loop
# -----------------------------------------------------------------------------
func _add_diary(entry: String) -> void:
	diary_entries.push_front("第%d天 · %s" % [life_day, entry])
	if diary_entries.size() > 80:
		diary_entries.resize(80)

func _show_diary() -> void:
	current_screen = "diary"
	_new_page("生活日记", true)
	body.add_child(_label("这些都是TA认真生活过的痕迹。", 14, MUTED))
	if diary_entries.is_empty():
		body.add_child(_label("还没有日记，去和TA一起创造第一段回忆吧。", 16, INK, true))
	else:
		for entry in diary_entries:
			var card := _card(body, Color("#fffaf5"))
			card.add_child(_label(entry, 15, INK))
	var life_card := _card(body, Color("#f7f2f8"))
	life_card.add_child(_label("这一代的旅程", 17, PINK_DARK))
	life_card.add_child(_label("目前走过 %d 天，留下 %d 条生活记录和 %d 段旅行回忆。" % [life_day, diary_entries.size(), memories.size()], 14, MUTED))
	_button(life_card, "翻开旅行回忆相册", Callable(self, "_show_memories"), LAVENDER, 48)
	if generation_complete:
		_button(life_card, "迎接下一代", Callable(self, "_prepare_next_generation"), GOLD, 52)
	else:
		_button(life_card, "为这一生写下结尾", Callable(self, "_end_generation"), GOLD, 52)

func _show_status() -> void:
	current_screen = "status"
	_new_page("角色状态", true)
	var card := _card(body, Color("#fff9f5"))
	var center := CenterContainer.new()
	card.add_child(center)
	var av = AvatarView.new()
	av.custom_minimum_size = Vector2(150, 190)
	av.set_data(avatar_data)
	center.add_child(av)
	card.add_child(_label(profile_name, 23, INK, true))
	card.add_child(_label("第 %d 代 · 第 %d 天" % [generation, life_day], 14, MUTED, true))
	card.add_child(_label("性格：%s" % personality, 15, PINK_DARK, true))
	card.add_child(_label("羁绊：%d    成长：%d" % [int(stats.get("bond", 0)), int(stats.get("growth", 0))], 15, INK, true))
	var status := _card(body, Color("#f6f3fb"))
	_add_stat_bar(status, "心情", "mood", Color("#e7a8bf"))
	_add_stat_bar(status, "饱腹", "hunger", Color("#e6c27e"))
	_add_stat_bar(status, "健康", "health", Color("#a9c8ad"))
	_add_stat_bar(status, "精力", "energy", Color("#9eb8d9"))
	var legacy := _card(body, Color("#fffaf2"))
	legacy.add_child(_label("关于这一代", 17, PINK_DARK))
	legacy.add_child(_label("每一代最多记录 %d 天。你也可以随时为TA写下结尾，下一代会继承一点外貌特征。" % AGE_LIMIT, 14, MUTED))
	if generation_complete:
		_button(legacy, "迎接下一代", Callable(self, "_prepare_next_generation"), GOLD, 50)	
	else:
		_button(legacy, "结束这一代，写下回忆", Callable(self, "_end_generation"), Color("#f4e2e9"), 50)
	_button(legacy, "重新捏脸", Callable(self, "_edit_avatar"), LAVENDER, 48)

func _show_memories() -> void:
	current_screen = "memories"
	_new_page("旅行与回忆", true)
	if memories.is_empty():
		body.add_child(_label("相册还是空的。\n带TA出门走走，世界就会慢慢留下颜色。", 17, MUTED, true))
	else:
		for memory in memories:
			var card := _card(body, Color("#fff9f5"))
			card.add_child(_label("✦ " + memory, 15, INK))

func _end_generation() -> void:
	if generation <= 0 or generation_complete:
		return
	generation_complete = true
	var bond: int = int(stats.get("bond", 0))
	var growth: int = int(stats.get("growth", 0))
	if bond >= 70:
		ending_text = "%s的一生里，有许多被认真回应的瞬间。TA知道自己一直被珍惜，也把这份温柔留给了后来的人。" % profile_name
	elif growth >= 55:
		ending_text = "%s走过了许多第一次。TA见过不同的风景，也慢慢长成了更坚定的自己。" % profile_name
	elif int(stats.get("mood", 0)) >= 65:
		ending_text = "%s的一生没有惊天动地，却有很多闪闪发亮的普通日子。那些小小的快乐，已经足够珍贵。" % profile_name
	else:
		ending_text = "%s有过一些不太容易的日子，但TA也努力照顾自己，认真地走完了这段旅程。" % profile_name
	var record := {
		"generation": generation,
		"name": profile_name,
		"days": life_day,
		"ending": ending_text,
		"memories": memories.duplicate(),
		"avatar": avatar_data.duplicate(true),
		"personality": personality
	}
	generation_records.push_front(record)
	if generation_records.size() > 20:
		generation_records.resize(20)
	_add_diary("【一生的结尾】" + ending_text)
	_save_game()
	_show_generation_end()

func _show_generation_end() -> void:
	current_screen = "generation_end"
	_new_page("这一代的故事，暂时写到这里", false)
	var card := _card(body, Color("#fff8f3"))
	var center := CenterContainer.new()
	card.add_child(center)
	var av = AvatarView.new()
	av.custom_minimum_size = Vector2(180, 220)
	av.set_data(avatar_data)
	center.add_child(av)
	card.add_child(_label("第 %d 代 · %s" % [generation, profile_name], 21, INK, true))
	card.add_child(_label("TA陪你走过了 %d 天" % life_day, 15, MUTED, true))
	card.add_child(_label(ending_text, 17, INK))
	card.add_child(_label("留下 %d 段旅行回忆 · %d 条日记" % [memories.size(), diary_entries.size()], 14, PINK_DARK, true))
	_button(body, "迎接下一代", Callable(self, "_prepare_next_generation"), GOLD, 60)
	_button(body, "回看这一代的日记", Callable(self, "_show_diary"), LAVENDER, 50)

func _prepare_next_generation() -> void:
	var previous_name: String = profile_name
	generation_complete = false
	editing_existing = false
	generation += 1
	profile_name = previous_name + "的孩子"
	if profile_name.length() > 8:
		profile_name = "新一代"
	personality = ["好奇心旺盛", "温柔慢热", "活泼外向", "独立有主见"][randi_range(0, 3)]
	# Pass a few visual traits forward; the player can freely reshape the new OC.
	avatar_data = avatar_data.duplicate(true)
	avatar_data["hair_color"] = (int(avatar_data.get("hair_color", 0)) + randi_range(0, 1)) % 5
	avatar_data["eyes"] = int(avatar_data.get("eyes", 0))
	avatar_data["face"] = int(avatar_data.get("face", 0))
	stats = {"mood": 78, "hunger": 72, "health": 90, "energy": 82, "bond": 12, "growth": 0}
	coins = 100
	life_day = 1
	diary_entries.clear()
	diary_entries.append("第1天 · 新的一代来到了这个世界，身上带着一点上一代留下的痕迹。")
	memories.clear()
	trip_pending = ""
	today_message = "新的故事开始了。TA会走出和上一代不一样的路。"
	inherited_trait = "继承了上一代的一点发色与记忆。"
	_save_game()
	_show_creator()

# -----------------------------------------------------------------------------
# Saving and loading
# -----------------------------------------------------------------------------
func _save_game() -> void:
	var data := {
		"generation": generation,
		"profile_name": profile_name,
		"personality": personality,
		"life_day": life_day,
		"coins": coins,
		"stats": stats,
		"avatar_data": avatar_data,
		"diary_entries": diary_entries,
		"memories": memories,
		"generation_records": generation_records,
		"today_message": today_message,
		"trip_pending": trip_pending,
		"tutorial_completed": tutorial_completed,
		"ending_text": ending_text,
		"generation_complete": generation_complete
	}
	var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file != null:
		file.store_string(JSON.stringify(data, "\t"))
		save_exists = true

func _load_game() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		save_exists = false
		return
	var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null:
		save_exists = false
		return
	var parsed = JSON.parse_string(file.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		save_exists = false
		return
	var data: Dictionary = parsed
	generation = int(data.get("generation", 0))
	profile_name = String(data.get("profile_name", "小桃"))
	personality = String(data.get("personality", "好奇心旺盛"))
	life_day = int(data.get("life_day", 1))
	coins = int(data.get("coins", 100))
	stats = data.get("stats", stats)
	avatar_data = data.get("avatar_data", avatar_data)
	diary_entries.clear()
	for item in data.get("diary_entries", []):
		diary_entries.append(String(item))
	memories.clear()
	for item in data.get("memories", []):
		memories.append(String(item))
	generation_records.clear()
	for item in data.get("generation_records", []):
		if typeof(item) == TYPE_DICTIONARY:
			generation_records.append(item)
	today_message = String(data.get("today_message", today_message))
	trip_pending = String(data.get("trip_pending", ""))
	tutorial_completed = bool(data.get("tutorial_completed", false))
	ending_text = String(data.get("ending_text", ""))
	generation_complete = bool(data.get("generation_complete", false))
	save_exists = generation > 0