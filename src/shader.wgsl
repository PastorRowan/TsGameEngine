
struct Globals {
    time : f32,
    playerX: f32,
    playerY: f32,
    angle: f32
};

@group(0) @binding(0)
var<uniform> globals : Globals;

struct VSOut {
    @builtin(position) pos : vec4<f32>,
    @location(0) color : vec3<f32>,
};

@vertex
fn vs_main(
    @location(0) position : vec2<f32>
) -> VSOut {

    let c = cos(globals.angle);
    let s = sin(globals.angle);

    // rotate
    let rotated = vec2<f32>(
        position.x * c - position.y * s,
        position.x * s + position.y * c
    );

    let moved = rotated + vec2<f32>(
        globals.playerX,
        globals.playerY
    );

    var out : VSOut;

    out.pos = vec4<f32>(moved, 0.0, 1.0);

    out.color = vec3<f32>(
        rotated.x + 0.5,
        rotated.y + 0.5,
        0.0
    );

    return out;

};

@fragment
fn fs_main(
    input: VSOut
) -> @location(0) vec4<f32> {

    return vec4<f32>(input.color, 1.0);

};
