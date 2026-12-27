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
export async function downloadCard(r: Result, rank: string, tier: string) {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 1500;
  canvas.height = 900;
  const c = canvas.getContext("2d")!;
  const cyan = "#51deff",
    white = "#f3f7ff",
    sub = "#a2bddd";
  const bg = c.createRadialGradient(1270, 120, 0, 1270, 120, 1200);
  bg.addColorStop(0, "#154f87");
  bg.addColorStop(1, "#050e22");
  c.fillStyle = bg;
  c.fillRect(0, 0, 1500, 900);
  for (let j = 0; j < 24; j++) {
    c.strokeStyle = "#40beff29";
    c.beginPath();
    c.moveTo(0, 430 + j * 10);
    c.lineTo(940, 540 + j * 7);
    c.lineTo(1510, 140 + j * 18);
    c.stroke();
  }
  function label(
    text: string,
    x: number,
    y: number,
    size: number,
    color = white,
    width = 1300,
    display = false,
  ) {
    c.fillStyle = color;
    c.font = display
      ? "900 " + size + "px Orbitron"
      : "700 " + size + 'px "Space Grotesk Variable", sans-serif';
    c.fillText(text, x, y, width);
  }
  c.fillStyle = cyan;
  c.fillRect(0, 0, 1500, 10);
  c.save();
  c.transform(1, 0, -0.14, 1, 0, 0);
  label("REFLEX ARENA", 90, 96, 38, cyan, 520, true);
  c.restore();
  label(rank.toUpperCase(), 1110, 96, 38, white, 306);
  label(r.name, 80, 228, 80, white, 750);
  label(tier.toUpperCase(), 82, 295, 34, cyan);
  label(String(r.total), 76, 464, 150, white, 660, true);
  label("/ 3000", 795, 458, 56, sub);
  label(r.accuracy + "%", 1110, 363, 76, cyan);
  label("AVG. ACCURACY", 1110, 413, 26, sub);
  names.forEach((name, i) => {
    const x = 80 + i * 457;
    c.fillStyle = "#0c203b";
    c.fillRect(x, 550, 424, 220);
    label(name, x + 24, 606, 33, white, 370);
    label(String(r.points[i]), x + 24, 687, 58, cyan, 370, true);
    label(breakdown(r)[i], x + 24, 735, 26, sub, 370);
    c.fillStyle = cyan;
    c.fillRect(x, 766, (424 * r.points[i]) / 1000, 4);
  });
  label(
    r.practice ? "PRACTICE · UNRANKED" : r.competition,
    80,
    846,
    27,
    sub,
    1340,
  );
  const a = document.createElement("a");
  a.download = "Reflex-Arena-" + r.name + ".png";
  a.href = canvas.toDataURL("image/png");
  a.click();
}
