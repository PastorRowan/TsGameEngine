
import shaderCode from "./shader.wgsl?raw";

async function init() {

    // Throw error if webGPU is not supported
    if (!navigator.gpu) {
        const errorMsg = "WebGPU not supported";
        alert(errorMsg);
        throw new Error(errorMsg);
    };

    // Canvas
    const canvas = document.createElement("canvas");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    // GPU adapter/device
    const adapter = await navigator.gpu.requestAdapter();

    if (!adapter) {
        const errorMsg = "No GPU adapter found";
        alert(errorMsg);
        throw new Error(errorMsg);
    };

    const device = await adapter.requestDevice();

    console.log("device: ", device);

    // WebGPU context
    const context = canvas.getContext("webgpu") as GPUCanvasContext | null;

    if (!context) {
        const errorMsg = "WebGPU context unavailable";
        alert(errorMsg);
        throw new Error(errorMsg);
    };

    const format = navigator.gpu.getPreferredCanvasFormat();

    context.configure({
        device,
        format,
        alphaMode: "opaque",
    });

    const cpuVertexBuffer = new Float32Array([
        0.0,  0.125,
        -0.125, -0.125,
        0.125, -0.125
    ]);

    const gpuVertexBuffer = device.createBuffer({
        size: cpuVertexBuffer.byteLength,
        usage:
            GPUBufferUsage.VERTEX |
            GPUBufferUsage.COPY_DST,
        mappedAtCreation: false,
    });

    device.queue.writeBuffer(
        gpuVertexBuffer,
        0,
        cpuVertexBuffer
    );

    const globalsBuffer = device.createBuffer({
        size: 16,
        usage:
            GPUBufferUsage.UNIFORM |
            GPUBufferUsage.COPY_DST,
    });

    // WGSL shader
    const shader = device.createShaderModule({
        code: shaderCode
    });

    // Render pipeline
    const pipeline = device.createRenderPipeline({

        layout: "auto",

        vertex: {
            module: shader,
            entryPoint: "vs_main",

            buffers: [
                {
                    arrayStride: 8,

                    attributes: [
                        {
                            shaderLocation: 0,
                            offset: 0,
                            format: "float32x2"
                        }
                    ]
                }
            ]
        },

        fragment: {
            module: shader,
            entryPoint: "fs_main",
            targets: [
                {
                    format,
                },
            ],
        },

        primitive: {
            topology: "triangle-list",
        },

    });

    const bindGroup = device.createBindGroup({
        layout : pipeline.getBindGroupLayout(0),

        entries: [
            {
                binding: 0,
                resource: {
                    buffer: globalsBuffer,
                },
            }
        ],
    });

    const keys: Record<string, boolean> = {};

    window.addEventListener("keydown", (e) => {
        keys[e.key] = true;
    });

    window.addEventListener("keyup", (e) => {
        keys[e.key] = false;
    });

    let mouseX = 0;
    let mouseY = 0;

    canvas.addEventListener("mousemove", (e) => {
        const rect = canvas.getBoundingClientRect();

        // convert to NDC (-1 to +1)
        mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouseY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

        console.log(
            "mouseX: ", mouseX,
            "\nmouseY: ", mouseY
        );
    });

    const initialAngleRadians = 1.5707963268;

    let time;
    let playerX = 0.0;
    let playerY = 0.0;
    let dx = mouseX - playerX;
    let dy = mouseY - playerY;
    let angleRadians = Math.atan2(dy, dx) - initialAngleRadians;

    // Render loop
    function frame() {

        time = performance.now() / 1000;

        if (keys["w"]) {
            playerY += 0.01;
        };

        if (keys["s"]) {
            playerY -= 0.01;
        };

        if (keys["a"]) {
            playerX -= 0.01;
        };

        if (keys["d"]) {
            playerX += 0.01;
        };

        dx = mouseX - playerX;
        dy = mouseY - playerY;

        angleRadians = Math.atan2(dy, dx) - initialAngleRadians;

        device.queue.writeBuffer(
            globalsBuffer,
            0,
            new Float32Array([
                time,
                playerX,
                playerY,
                angleRadians
            ])
        );

        const encoder = device.createCommandEncoder();

        // @ts-ignore
        const textureView = context
        .getCurrentTexture()
        .createView();

        const pass = encoder.beginRenderPass({
            colorAttachments: [
                {
                    view: textureView,

                    clearValue: {
                        r: 0.05,
                        g: 0.05,
                        b: 0.08,
                        a: 1.0,
                    },

                    loadOp: "clear",
                    storeOp: "store",
                },
            ],
        });

        pass.setPipeline(pipeline);

        pass.setBindGroup(0, bindGroup);

        pass.setVertexBuffer(0, gpuVertexBuffer);

        pass.draw(3);

        pass.end();

        device.queue.submit([encoder.finish()]);

        requestAnimationFrame(frame);

    };

    requestAnimationFrame(frame);

};

init();
