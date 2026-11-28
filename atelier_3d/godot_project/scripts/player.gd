extends CharacterBody3D

@export var walk_speed: float = 2.5
@export var run_speed: float = 5.5
@export var gravity: float = 9.8
@export var mouse_sensitivity: float = 0.003

@onready var spring_arm: SpringArm3D = $SpringArm3D
@onready var visual_model: Node3D = $VisualModel

@onready var clips: AnimationPlayer = visual_model.find_child("AnimationPlayer", true, false)
var allure: StringName

func _ready() -> void:
	add_to_group("player")
	for nom in [&"idle", &"walk", &"run"]:
		clips.get_animation(nom).loop_mode = Animation.LOOP_LINEAR
	changer_allure(&"idle")
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func changer_allure(nom: StringName) -> void:
	if allure != nom:
		allure = nom
		clips.play(nom, 0.16)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		rotate_y(-event.relative.x * mouse_sensitivity)
		spring_arm.rotate_x(-event.relative.y * mouse_sensitivity)
		spring_arm.rotation.x = clamp(spring_arm.rotation.x, deg_to_rad(-60), deg_to_rad(45))
	
	if event is InputEventKey and event.is_action_pressed("ui_cancel"):
		if Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
			Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
		else:
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity.y -= gravity * delta

	var input_dir := Input.get_vector("move_left", "move_right", "move_forward", "move_backward")
	var direction := (transform.basis * Vector3(input_dir.x, 0, input_dir.y)).normalized()
	
	var current_speed = run_speed if Input.is_action_pressed("sprint") else walk_speed

	if direction:
		velocity.x = direction.x * current_speed
		velocity.z = direction.z * current_speed
		visual_model.rotation.y = lerp_angle(visual_model.rotation.y, atan2(-direction.x, -direction.z), 0.15)
	else:
		velocity.x = move_toward(velocity.x, 0, current_speed)
		velocity.z = move_toward(velocity.z, 0, current_speed)

	move_and_slide()
	var vitesse := Vector2(get_real_velocity().x, get_real_velocity().z).length()
	if vitesse < 0.1:
		changer_allure(&"idle")
	elif vitesse > walk_speed + 0.2:
		changer_allure(&"run")
	else:
		changer_allure(&"walk")
