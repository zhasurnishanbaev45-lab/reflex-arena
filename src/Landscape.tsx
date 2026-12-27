import { useEffect, useRef } from "react";
import { random } from "./scoring";
export default function Landscape() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!,
      c = el.getContext("2d")!;
    function draw() {
      const w = innerWidth,
        h = innerHeight,
        d = Math.min(devicePixelRatio, 2),
        rand = random("sky");
      el.width = w * d;
      el.height = h * d;
      c.scale(d, d);
      const line = (
        x: number,
        y: number,
        u: number,
        v: number,
        color: string,
        width = 1,
      ) => {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(u, v);
        c.stroke();
      };
      function glow(
        x: number,
        y: number,
        rx: number,
        ry: number,
        color: string,
      ) {
        c.save();
        c.translate(x, y);
        c.scale(rx, ry);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, color);
        g.addColorStop(1, "transparent");
        c.fillStyle = g;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      }
      const horizon = h * 0.79;
      glow(w / 2, h * 0.44, w * 0.65, h * 0.7, "#103369");
      glow(w / 2, horizon, w * 0.8, h * 0.38, "#005bff");
      for (let i = 0; i < w * 0.45; i++) {
        const x = rand() * w,
          y = rand() * h * 0.79,
          r = rand() ** 5 * 1.6 + 0.45;
        c.fillStyle = "rgba(125,213,255," + (0.2 + rand() * 0.65) + ")";
        c.fillRect(x, y, r, r);
        if (r > 1.8) glow(x, y, 7, 7, "#25bfffaa");
      }
      for (let i = 0; i < 38; i++) {
        const x = rand() * w,
          y = rand() * h * 0.75,
          l = rand() * 90 + 10;
        if (Math.abs(x / w - 0.5) > 0.3 || y < h * 0.2)
          line(x, y, x + l, y - l * 0.52, "#308cff55");
      }
      glow(w / 2, horizon, w * 0.6, h * 0.14, "#00dcff");
      for (const side of [0, 1]) {
        c.save();
        c.beginPath();
        c.rect(0, 0, w, horizon);
        c.clip();
        if (side) {
          c.translate(w, 0);
          c.scale(-1, 1);
        }
        for (let layer = 0; layer < 3; layer++) {
          let prev: number[][] = [];
          const cols = Math.max(18, Math.round(w / 36));
          for (let j = 0; j <= 13; j++) {
            const row: number[][] = [];
            for (let i = 0; i <= cols; i++) {
              const t = i / cols,
                z = j / 13;
              const x =
                (t + ((rand() - 0.5) * 0.68) / cols - 0.02) *
                w *
                (0.55 - layer * 0.04);
              const ridge =
                (1 - t) ** 1.45 *
                  (0.27 +
                    0.085 * Math.cos(t * 17 + layer * 2 + side) +
                    0.05 * Math.sin(t * 39 + side) +
                    0.09 * rand()) +
                0.025 * (1 - t);
              const y =
                horizon -
                h *
                  ((ridge - layer * 0.037 * (1 - t)) * (1 - z) +
                    0.035 * Math.sin(t * 21 + j * 0.5) * Math.sin(z * Math.PI) -
                    0.018 * z * layer);
              row.push([x, y]);
              if (i && j) {
                const [a, b] = row[i - 1],
                  [u, v] = prev[i],
                  [m, n] = prev[i - 1];
                c.fillStyle = ["#092455", "#061938", "#041127"][layer];
                c.beginPath();
                c.moveTo(x, y);
                c.lineTo(a, b);
                c.lineTo(m, n);
                c.lineTo(u, v);
                c.fill();
                const color = "rgba(24,148,255," + (0.19 + rand() * 0.48) + ")";
                line(x, y, a, b, color, 0.8);
                line(x, y, u, v, color, 0.7);
                line(x, y, m, n, color, 0.6);
                if (j === 1) line(m, n, u, v, "#43cdff", 1.3);
              }
            }
            prev = row;
          }
        }
        c.restore();
      }
      for (let i = -36; i <= 36; i++)
        line(
          w / 2 + i * w * 0.016,
          horizon,
          w / 2 + i * w * 0.125,
          h,
          "#167aff77",
          0.85,
        );
      for (let i = 0; i < 16; i++) {
        const y = horizon + h * 0.003 * 1.345 ** i;
        line(0, y, w, y, "#237fff88", 0.85);
      }
      glow(w / 2, horizon, w * 0.55, h * 0.045, "#2dadff");
      glow(w / 2, horizon, w * 0.36, 3, "#d8ffff");
      for (let i = 0; i < 60; i++) {
        const x = rand() * w,
          y = horizon - rand() ** 2 * h * 0.26;
        glow(x, y, 5, 5, "#38cdff");
        c.fillStyle = "#afffff";
        c.fillRect(x, y, 2, 2);
      }
    }
    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, []);
  return <canvas className="land" ref={ref} aria-hidden />;
}
