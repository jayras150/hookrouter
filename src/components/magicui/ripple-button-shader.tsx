"use client";

import * as React from "react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type RippleButtonShaderProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  shader?: string;
};

const DEFAULT_SURFACE = `
vec3 spectrum(float x) {
  return exp(-pow((x - vec3(.76, .5, .24)) * 3.6, vec3(2)));
}

vec3 surface(vec2 p) {
  float y = p.y / size.y;
  float rim = edge(p);
  float lens = ring(p, 8., -8.) - ring(p, 8., 8.);

  // Black glass that splits light along its lower edge.
  float bent = y + lens * .2;
  vec3 c = mix(vec3(.17, .17, .2), vec3(.035, .035, .05), smoothstep(0., .5, bent));
  c *= bent < .46 ? 1. : .55;
  vec3 light = .28 + spectrum(clamp(p.x / size.x + lens * .06, 0., 1.));
  c += light * exp(-rim * .8) * smoothstep(.45, 1., y) * 1.3;
  c += light * exp(-rim / 7.) * smoothstep(.4, 1., y) * .5;
  c += exp(-abs(rim - .8) * 1.6) * (1. - smoothstep(0., .55, y)) * .6;

  // Red leads the wave and blue trails it, around a white crest.
  vec3 light_wave = vec3(ring(p, 6., 5.), ring(p, 6.), ring(p, 6., -5.));
  light_wave += .8 * ring(p, 2.) + vec3(.22, .16, .52) * wake(p, 28.);
  return c + light_wave * mix(1., .6, label(p));
}`;

export const RippleButtonShader = React.forwardRef<HTMLButtonElement, RippleButtonShaderProps>(
  ({ className, children, shader = DEFAULT_SURFACE, onPointerDown, ...props }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [active, setActive] = React.useState(false);
    const clickRef = useRef<{ x: number; y: number; time: number }>({ x: -1, y: -1, time: -10 });

    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      clickRef.current = {
        x: (e.clientX - rect.left) * dpr,
        y: (rect.height - (e.clientY - rect.top)) * dpr,
        time: performance.now(),
      };
      setActive(true);
      onPointerDown?.(e);
    };

    useEffect(() => {
      if (!active) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const gl = canvas.getContext("webgl", { alpha: true });
      if (!gl) return;
      const vertex = gl.createShader(gl.VERTEX_SHADER);
      const fragment = gl.createShader(gl.FRAGMENT_SHADER);
      if (!vertex || !fragment) return;
      gl.shaderSource(vertex, "attribute vec2 position; void main(){gl_Position=vec4(position,0.,1.);}");
      const fragmentSource = `precision mediump float;
uniform float time;
uniform vec2 resolution;
uniform vec2 clickPos;
uniform float clickAge;
vec2 size;
float t = 0.;
float edge(vec2 p) {
  return min(min(p.x, size.x - p.x), min(p.y, size.y - p.y));
}
float label(vec2 p) {
  return 0.0;
}
float ring(vec2 p, float radius, float offset) {
  if (clickAge < 0.0 || clickAge > 1.4) return 0.0;
  float dist = length(p - clickPos);
  float front = clickAge * max(size.x, size.y) * 1.15 + offset * 4.0;
  float fade = exp(-clickAge * 2.4);
  return exp(-abs(dist - front) / max(radius * 2.5, 6.0)) * fade * 0.9;
}
float ring(vec2 p, float radius) {
  return ring(p, radius, 0.0);
}
float wake(vec2 p, float spread) {
  float x = p.x / max(size.x, 1.0);
  return exp(-abs(p.y - size.y * .5) / spread) * (.5 + .5 * sin(x * 18.0 - t * 3.0));
}
${shader}
void main() {
  t = time * .001;
  size = resolution;
  vec2 p = gl_FragCoord.xy;
  float mask = smoothstep(0., 5., edge(p));
  vec3 color = surface(p);
  float rim = exp(-edge(p) * .75);
  color += vec3(.35, .55, 1.) * rim * .45;
  gl_FragColor = vec4(color, mask);
}`;
      gl.shaderSource(fragment, fragmentSource);
      gl.compileShader(vertex); gl.compileShader(fragment);
      const program = gl.createProgram(); if (!program) return;
      gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program); gl.useProgram(program);
      const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, "position"); gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      const timeLocation = gl.getUniformLocation(program, "time");
      const resolutionLocation = gl.getUniformLocation(program, "resolution");
      const clickPosLocation = gl.getUniformLocation(program, "clickPos");
      const clickAgeLocation = gl.getUniformLocation(program, "clickAge");
      let frame = 0;
      const render = (time: number) => {
        const age = (performance.now() - clickRef.current.time) / 1000;
        if (age > 1.4) {
          setActive(false);
          return;
        }
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform1f(timeLocation, time);
        gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
        gl.uniform2f(clickPosLocation, clickRef.current.x, clickRef.current.y);
        gl.uniform1f(clickAgeLocation, age);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        frame = requestAnimationFrame(render);
      };
      frame = requestAnimationFrame(render);
      return () => cancelAnimationFrame(frame);
    }, [active, shader]);
    return (
      <button ref={ref} onPointerDown={handlePointerDown} className={cn("ripple-shader-button group relative overflow-hidden", className)} {...props}>
        <canvas ref={canvasRef} className={cn("pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-200", active ? "opacity-90" : "opacity-0")} aria-hidden="true" />
        <span className="relative z-10">{children}</span>
      </button>
    );
  }
);
RippleButtonShader.displayName = "RippleButtonShader";