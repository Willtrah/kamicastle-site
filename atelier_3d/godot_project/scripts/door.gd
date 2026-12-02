extends Node3D

@onready var anim: AnimationPlayer = $AnimationPlayer
@onready var area: Area3D = $Area3D
@onready var prompt: Label3D = $Label3D
var player_in_range := false
var is_open := false

func _ready() -> void:
	area.body_entered.connect(func(b): if b.is_in_group("player"): player_in_range = true; prompt.visible = true)
	area.body_exited.connect(func(b): if b.is_in_group("player"): player_in_range = false; prompt.visible = false)
	prompt.visible = false

func _process(_d: float) -> void:
	if player_in_range and Input.is_action_just_pressed("interact"):
		toggle_door()

func toggle_door() -> void:
	is_open = not is_open
	if anim.has_animation("open") and anim.has_animation("close"):
		anim.play("open" if is_open else "close")
	else:
		# Fallback programmatic rotation if keyframe anim not present
		var tween = create_tween()
		var target_rot = deg_to_rad(90.0) if is_open else 0.0
		tween.tween_property($DoorMesh, "rotation:y", target_rot, 0.6)
