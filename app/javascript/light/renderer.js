// One WebGL2 context for every wall on the page. It draws off screen and hands the
// finished picture to the section that asked, so the picture scrolls with its words.
import { VERTEX, FRAGMENT } from "light/shaders";

const UNIFORMS = ["R", "B", "L", "SC", "P", "C", "N", "K", "SK", "Z", "CONE"];
let shared;

export function getRenderer() {
  if (shared === undefined) shared = build();
  return shared;
}

function build() {
  const canTransfer = typeof OffscreenCanvas !== "undefined" && "transferToImageBitmap" in OffscreenCanvas.prototype;
  const canvas = canTransfer ? new OffscreenCanvas(1, 1) : document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return null;

  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  const listeners = new Set();
  let program, u, lost = false;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }

  function setup() {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    u = Object.fromEntries(UNIFORMS.map((key) => [key, gl.getUniformLocation(program, key)]));
  }

  try {
    setup();
  } catch (error) {
    console.warn("The wall stays plain:", error.message);
    return null;
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    listeners.forEach((listener) => listener("lost"));
  });
  canvas.addEventListener("webglcontextrestored", () => {
    setup();
    lost = false;
    listeners.forEach((listener) => listener("restored"));
  });

  return {
    // Drawn by the processor, not a graphics chip: show single frames, never an animation.
    software: /swiftshader|llvmpipe|software|basic render/i.test(name),
    get lost() { return lost; },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    texture(field, previous) {
      const texture = previous || gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, field.width, field.height, 0, gl.RED, gl.FLOAT, field.data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    },
    release(texture) {
      if (texture) gl.deleteTexture(texture);
    },

    draw(target, width, height, texture, v) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform2f(u.R, width, height);
      gl.uniform4fv(u.B, v.box);
      gl.uniform1f(u.Z, v.scale);
      gl.uniform2fv(u.L, v.sun);
      gl.uniform3fv(u.SC, v.sunColour);
      gl.uniform2fv(u.SK, v.shade);
      gl.uniform4fv(u.P, v.lamps);
      gl.uniform3fv(u.C, v.colours);
      gl.uniform1i(u.N, 8);
      gl.uniform1f(u.K, 1);
      gl.uniform1f(u.CONE, v.cone);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (canTransfer) {
        target.getContext("bitmaprenderer").transferFromImageBitmap(canvas.transferToImageBitmap());
      } else {
        if (target.width !== width || target.height !== height) {
          target.width = width;
          target.height = height;
        }
        target.getContext("2d").drawImage(canvas, 0, 0);
      }
    }
  };
}
