extends Control

# A lightweight, editable OC portrait drawn with Godot primitives.
# Replace this Control with layered PNG/SVG sprites later without changing game logic.

const SKIN_COLORS: Array[Color] = [
	Color("#ffe2d3"), Color("#f4c6a9"), Color("#d99d78"), Color("#9c684f")
]
const HAIR_COLORS: Array[Color] = [
	Color("#60443f"), Color("#302c38"), Color("#d6a36c"), Color("#c77d91"), Color("#788ba9")
]
const EYE_COLORS: Array[Color] = [Color("#51404b"), Color("#6e8d86"), Color("#8b6ca8"), Color("#9a6b54")]
const OUTFIT_COLORS: Array[Color] = [
	Color("#a9b8d9"), Color("#d9a7b6"), Color("#a9c7ae"), Color("#e6c08d")
]
const OUTLINE := Color("#65545f")

var avatar_data: Dictionary = {
	"face": 0,
	"skin": 0,
	"eyes": 0,
	"brows": 0,
	"mouth": 0,
	"hair": 0,
	"hair_color": 0,
	"outfit": 0,
	"accessory": 0
}

func set_data(value: Dictionary) -> void:
	avatar_data = value.duplicate(true)
	queue_redraw()

func _draw() -> void:
	if size.x <= 1.0 or size.y <= 1.0:
		return
	var scale_factor: float = minf(size.x / 220.0, size.y / 280.0)
	var origin := Vector2((size.x - 220.0 * scale_factor) * 0.5, (size.y - 280.0 * scale_factor) * 0.5)
	draw_set_transform(origin, 0.0, Vector2(scale_factor, scale_factor))
	_draw_character()
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

func _draw_character() -> void:
	var skin: Color = SKIN_COLORS[clampi(int(avatar_data.get("skin", 0)), 0, SKIN_COLORS.size() - 1)]
	var hair: Color = HAIR_COLORS[clampi(int(avatar_data.get("hair_color", 0)), 0, HAIR_COLORS.size() - 1)]
	var eye: Color = EYE_COLORS[clampi(int(avatar_data.get("eyes_color", 0)), 0, EYE_COLORS.size() - 1)]
	var outfit: Color = OUTFIT_COLORS[clampi(int(avatar_data.get("outfit", 0)), 0, OUTFIT_COLORS.size() - 1)]
	var hair_style: int = int(avatar_data.get("hair", 0))
	var face_style: int = int(avatar_data.get("face", 0))
	var eye_style: int = int(avatar_data.get("eyes", 0))
	var mouth_style: int = int(avatar_data.get("mouth", 0))
	var accessory: int = int(avatar_data.get("accessory", 0))

	# Soft ground shadow and body.
	_ellipse(Vector2(110, 258), Vector2(61, 12), Color(0.55, 0.43, 0.52, 0.16))
	_ellipse(Vector2(110, 218), Vector2(43, 47), outfit, 36, OUTLINE, 4.0)
	_ellipse(Vector2(110, 180), Vector2(15, 23), skin)
	# Tiny collar and sleeves.
	var collar := PackedVector2Array([Vector2(94, 180), Vector2(110, 194), Vector2(126, 180), Vector2(120, 205), Vector2(100, 205)])
	draw_colored_polygon(collar, Color("#fff1e9"))
	draw_polyline(PackedVector2Array([collar[0], collar[1], collar[2]]), OUTLINE, 2.5, true)
	_ellipse(Vector2(72, 214), Vector2(15, 25), outfit, 24, OUTLINE, 3.0)
	_ellipse(Vector2(148, 214), Vector2(15, 25), outfit, 24, OUTLINE, 3.0)

	# Hair behind the head.
	_ellipse(Vector2(110, 105), Vector2(68, 80), hair, 40, OUTLINE, 4.0)
	if hair_style == 1:
		_ellipse(Vector2(57, 145), Vector2(18, 76), hair, 24, OUTLINE, 3.0)
		_ellipse(Vector2(163, 145), Vector2(18, 76), hair, 24, OUTLINE, 3.0)
	elif hair_style == 2:
		_ellipse(Vector2(42, 127), Vector2(19, 40), hair, 24, OUTLINE, 3.0)
		_ellipse(Vector2(178, 127), Vector2(19, 40), hair, 24, OUTLINE, 3.0)
	elif hair_style == 3:
		_ellipse(Vector2(110, 37), Vector2(25, 24), hair, 28, OUTLINE, 3.0)
		_ellipse(Vector2(151, 69), Vector2(19, 32), hair, 24, OUTLINE, 3.0)

	# Face shape, ears and blush.
	_ellipse(Vector2(58, 112), Vector2(10, 15), skin, 20, OUTLINE, 2.5)
	_ellipse(Vector2(162, 112), Vector2(10, 15), skin, 20, OUTLINE, 2.5)
	var face_radii := Vector2(52, 59)
	if face_style == 1:
		face_radii = Vector2(48, 64)
	elif face_style == 2:
		face_radii = Vector2(50, 56)
	_ellipse(Vector2(110, 109), face_radii, skin, 40, OUTLINE, 4.0)
	_ellipse(Vector2(77, 140), Vector2(9, 4), Color(1.0, 0.48, 0.52, 0.28))
	_ellipse(Vector2(143, 140), Vector2(9, 4), Color(1.0, 0.48, 0.52, 0.28))

	# Front hair fringe varies by hairstyle.
	_draw_fringe(hair, hair_style)

	# Brows and eyes.
	var brow_y: float = 96.0
	if int(avatar_data.get("brows", 0)) == 1:
		draw_line(Vector2(76, brow_y), Vector2(92, brow_y - 4), OUTLINE, 2.5, true)
		draw_line(Vector2(128, brow_y - 4), Vector2(144, brow_y), OUTLINE, 2.5, true)
	elif int(avatar_data.get("brows", 0)) == 2:
		draw_line(Vector2(77, brow_y - 1), Vector2(93, brow_y - 1), OUTLINE, 2.0, true)
		draw_line(Vector2(127, brow_y - 1), Vector2(143, brow_y - 1), OUTLINE, 2.0, true)
	else:
		draw_line(Vector2(77, brow_y), Vector2(91, brow_y - 2), OUTLINE, 1.7, true)
		draw_line(Vector2(129, brow_y - 2), Vector2(143, brow_y), OUTLINE, 1.7, true)

	if eye_style == 2:
		draw_arc(Vector2(85, 112), 9.0, PI * 0.15, PI * 0.85, 16, OUTLINE, 3.0, true)
		draw_arc(Vector2(135, 112), 9.0, PI * 0.15, PI * 0.85, 16, OUTLINE, 3.0, true)
	else:
		var eye_h: float = 10.0 if eye_style == 0 else 13.0
		_ellipse(Vector2(85, 112), Vector2(5.5, eye_h), eye, 20, OUTLINE, 1.5)
		_ellipse(Vector2(135, 112), Vector2(5.5, eye_h), eye, 20, OUTLINE, 1.5)
		_ellipse(Vector2(87, 108), Vector2(2.0, 3.0), Color.WHITE)
		_ellipse(Vector2(137, 108), Vector2(2.0, 3.0), Color.WHITE)
		if eye_style == 3:
			draw_line(Vector2(76, 105), Vector2(84, 101), OUTLINE, 2.0, true)
			draw_line(Vector2(136, 101), Vector2(145, 105), OUTLINE, 2.0, true)

	# Nose and mouth.
	_ellipse(Vector2(110, 130), Vector2(2.2, 1.8), Color("#c58e83"))
	if mouth_style == 1:
		_ellipse(Vector2(110, 145), Vector2(7, 8), Color("#9d5e69"), 20, OUTLINE, 1.3)
	elif mouth_style == 2:
		draw_line(Vector2(110, 143), Vector2(105, 148), OUTLINE, 2.0, true)
		draw_line(Vector2(110, 143), Vector2(115, 148), OUTLINE, 2.0, true)
		draw_line(Vector2(105, 148), Vector2(101, 145), OUTLINE, 1.8, true)
		draw_line(Vector2(115, 148), Vector2(119, 145), OUTLINE, 1.8, true)
	elif mouth_style == 3:
		draw_line(Vector2(104, 146), Vector2(116, 146), OUTLINE, 2.2, true)
	else:
		draw_arc(Vector2(110, 140), 9.0, 0.20, PI - 0.20, 18, Color("#9d5e69"), 2.5, true)

	# Hair accessory.
	if accessory == 1:
		_ellipse(Vector2(62, 65), Vector2(9, 7), Color("#f1b5bf"), 18, OUTLINE, 1.5)
		_ellipse(Vector2(75, 65), Vector2(9, 7), Color("#f1b5bf"), 18, OUTLINE, 1.5)
		_ellipse(Vector2(69, 65), Vector2(4, 4), Color("#ffe7a8"))
	elif accessory == 2:
		_ellipse(Vector2(154, 62), Vector2(10, 10), Color("#f4d58a"), 18, OUTLINE, 1.5)
		_ellipse(Vector2(154, 62), Vector2(4, 4), Color("#fff4ce"))
	elif accessory == 3:
		var crown := PackedVector2Array([Vector2(83, 49), Vector2(89, 31), Vector2(102, 43), Vector2(111, 25), Vector2(120, 43), Vector2(133, 31), Vector2(138, 51)])
		draw_colored_polygon(crown, Color("#f2ce7e"))
		draw_polyline(PackedVector2Array([crown[0], crown[1], crown[2], crown[3], crown[4], crown[5], crown[6]]), OUTLINE, 2.0, true)

func _draw_fringe(hair: Color, style: int) -> void:
	if style == 0:
		var p := PackedVector2Array([Vector2(58, 91), Vector2(63, 55), Vector2(90, 43), Vector2(111, 44), Vector2(143, 57), Vector2(160, 91), Vector2(144, 84), Vector2(132, 101), Vector2(119, 88), Vector2(105, 104), Vector2(91, 88), Vector2(77, 102), Vector2(68, 88)])
		draw_colored_polygon(p, hair)
		draw_polyline(PackedVector2Array([p[0], p[1], p[2], p[3], p[4], p[5]]), OUTLINE, 3.0, true)
	elif style == 1:
		var p := PackedVector2Array([Vector2(57, 92), Vector2(62, 52), Vector2(88, 40), Vector2(116, 41), Vector2(149, 58), Vector2(162, 93), Vector2(145, 85), Vector2(134, 98), Vector2(123, 88), Vector2(108, 100), Vector2(96, 88), Vector2(81, 99), Vector2(69, 86)])
		draw_colored_polygon(p, hair)
		draw_polyline(PackedVector2Array([p[0], p[1], p[2], p[3], p[4], p[5]]), OUTLINE, 3.0, true)
	elif style == 2:
		_ellipse(Vector2(110, 54), Vector2(54, 28), hair, 32, OUTLINE, 3.0)
		_ellipse(Vector2(63, 94), Vector2(12, 22), hair)
		_ellipse(Vector2(157, 94), Vector2(12, 22), hair)
	else:
		var p := PackedVector2Array([Vector2(61, 91), Vector2(66, 53), Vector2(91, 42), Vector2(117, 42), Vector2(151, 60), Vector2(160, 91), Vector2(143, 87), Vector2(130, 100), Vector2(116, 88), Vector2(102, 101), Vector2(88, 87), Vector2(75, 98)])
		draw_colored_polygon(p, hair)
		draw_polyline(PackedVector2Array([p[0], p[1], p[2], p[3], p[4], p[5]]), OUTLINE, 3.0, true)

func _ellipse(center: Vector2, radii: Vector2, color: Color, segments: int = 32, outline: Color = Color.TRANSPARENT, outline_width: float = 0.0) -> void:
	var points := PackedVector2Array()
	for i in range(segments):
		var angle: float = TAU * float(i) / float(segments)
		points.append(center + Vector2(cos(angle) * radii.x, sin(angle) * radii.y))
	draw_colored_polygon(points, color)
	if outline_width > 0.0:
		var closed := points.duplicate()
		closed.append(points[0])
		draw_polyline(closed, outline, outline_width, true)