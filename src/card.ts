import { metrics } from "./profile";
import { drawCode, encode, challengeLink } from "./challenge";
import { accuracy, names, type Result } from "./scoring";
export function breakdown(r: Result) {
  return [
    r.median === null
      ? "No rings hit"
      : r.median +
        " ms median · " +
        Math.round(accuracy(r.stats[0]) * 100) +
        "%",
    r.stats[1].longest + " tiles recalled",
    Math.round(accuracy(r.stats[2]) * 100) + "% accuracy",
  ];
}
export function tip(r: Result) {
  const weakest = r.points.indexOf(Math.min(...r.points));
  return [
    r.stats[0].errors
      ? "Wait for the ring before pressing. Crosses and empty clicks cost points."
      : "Return toward the center after each ring to shorten your next move.",
    "Group tile numbers into pairs and repeat them after the last glow.",
    "Scan each row for the new shape and stop after three matches.",
  ][weakest];
}
export const formats = {
  Classic: [1500, 900],
  Square: [1080, 1080],
  Vertical: [1080, 1920],
  Landscape: [1920, 1080],
} as const;
export async function downloadCard(
  r: Result,
  rank: string,
  tier: string,
  format: keyof typeof formats = "Classic",
  controls = "Mouse",
  eventName?: string,
  cup?: import("./event/model").Cup,
) {
  const [w, h] = formats[format],
    wide = w > h,
    tall = h > w;
  await Promise.all([
    document.fonts.load("900 36px Orbitron"),
    document.fonts.load('700 36px "Space Grotesk Variable"'),
    document.fonts.ready,
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d")!;
  const W = wide ? 1920 : 1080,
    H = tall ? 1920 : 1080;
  g.scale(w / W, h / H);
  const gold = rank === "Champion",
    accent = gold ? "#ffda84" : "#52dfff",
    white = "#f5f9ff",
    sub = "#adc6e6";
  function label(
    text: string,
    x: number,
    y: number,
    size: number,
    width: number,
    color = white,
    display = false,
  ) {
    g.font = display
      ? "900 " + size + "px Orbitron"
      : "700 " + size + 'px "Space Grotesk Variable", sans-serif';
    g.fillStyle = color;
    g.fillText(text, x, y, width);
  }
  function line(y: number) {
    g.strokeStyle = "#2b4766";
    g.beginPath();
    g.moveTo(64, y);
    g.lineTo(W - 64, y);
    g.stroke();
  }
  g.fillStyle = "#051124";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#0a1b35";
  g.beginPath();
  g.moveTo(W * 0.65, 0);
  g.lineTo(W, 0);
  g.lineTo(W, H);
  g.lineTo(W * 0.28, H);
  g.fill();
  for (let n = 0; n < 6; n++) {
    g.fillStyle = n === 0 ? accent : "#1c3757";
    g.beginPath();
    const x = W - 240 + n * 44;
    g.moveTo(x, 0);
    g.lineTo(x + 26, 0);
    g.lineTo(x - 46, 116);
    g.lineTo(x - 72, 116);
    g.fill();
  }
  const img = new Image();
  img.src = import.meta.env.BASE_URL + "icons/logo.svg";
  await img.decode();
  g.drawImage(img, 64, 54, 76, 62);
  label("REFLEX ARENA", 158, 103, 42, 430, white, true);
  label("V3.4", 614, 102, 28, 110, accent, true);
  line(145);
  label(
    rank.toUpperCase() + "   /   " + tier.toUpperCase(),
    66,
    212,
    34,
    W - 140,
    accent,
  );
  label(r.name, 60, tall ? 372 : 328, tall ? 124 : 102, wide ? 1180 : 950);
  label(
    String(r.total),
    52,
    tall ? 670 : 533,
    tall ? 235 : 183,
    wide ? 960 : 678,
    accent,
    true,
  );
  let link = "";
  try {
    if (!r.training) link = challengeLink(encode(r, controls, cup));
  } catch {
    /* Legacy records can lack a ghost. */
  }
  const qr = link.length > 0 && link.length <= 600;
  if (wide || tall || !qr)
    label("/ 3000", wide ? 1060 : 762, tall ? 667 : 530, 52, 246, sub, true);
  const style = metrics(r).style;
  label(
    style?.name ?? "REFLEX PROFILE",
    66,
    tall ? 790 : 605,
    44,
    wide ? 760 : 540,
  );
  label(
    r.accuracy + "% ACCURACY",
    wide ? 866 : 636,
    tall ? 788 : 605,
    32,
    370,
    sub,
  );
  if (wide) {
    if (qr) drawCode(g, link, 1380, 186, 438);
    else {
      g.strokeStyle = accent;
      g.lineWidth = 6;
      for (const n of [62, 118, 172]) {
        g.beginPath();
        g.arc(1600, 391, n, 0, Math.PI * 2);
        g.stroke();
      }
      g.lineWidth = 1;
      g.fillStyle = accent;
      g.fillRect(1580, 371, 40, 40);
    }
  }
  const lower = tall ? 902 : 682;
  names.forEach((name, i) => {
    const width = wide ? 576 : tall ? 952 : 296;
    const x = 64 + (tall ? 0 : i * (width + 24)),
      y = lower + (tall ? i * 146 : 0);
    g.fillStyle = "#112947";
    g.fillRect(x, y, width, tall ? 122 : 236);
    label(
      name,
      x + 19,
      y + (tall ? 74 : 54),
      wide || tall ? 35 : 29,
      tall ? 320 : width - 38,
    );
    label(
      String(r.points[i]),
      x + (tall ? 700 : 19),
      y + (tall ? 82 : 144),
      tall ? 58 : 66,
      tall ? 226 : width - 38,
      accent,
      true,
    );
    label(
      breakdown(r)[i],
      x + (tall ? 359 : 19),
      y + (tall ? 74 : 203),
      tall ? 24 : 26,
      tall ? 315 : width - 38,
      sub,
    );
    g.fillStyle = accent;
    g.fillRect(x, y + (tall ? 116 : 230), (width * r.points[i]) / 1000, 6);
  });
  if (!wide && qr)
    drawCode(g, link, tall ? 334 : 810, tall ? 1350 : 364, tall ? 412 : 206);
  if (tall && !qr) {
    const m = metrics(r);
    line(1390);
    label("RUN STATS", 64, 1490, 36, 900, sub, true);
    [
      ["Successful actions", m.hits],
      ["Best streak", m.best],
      ["Median signal", r.median === null ? "N/A" : r.median + " ms"],
    ].forEach(([tag, value], i) => {
      label(String(tag), 64, 1570 + i * 82, 40, 550);
      label(String(value), 680, 1570 + i * 82, 44, 330, accent, true);
    });
  }
  line(H - 110);
  label(
    eventName ?? (r.practice ? rank : r.competition),
    64,
    H - 46,
    30,
    W - 420,
    sub,
  );
  label(controls, W - 320, H - 46, 30, 250, accent);
  const a = document.createElement("a");
  a.download = "Reflex-Arena-" + r.name + "-" + format + ".png";
  a.href = canvas.toDataURL("image/png");
  a.click();
}
