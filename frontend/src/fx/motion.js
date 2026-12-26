export const COLORS = ["#ffc61a", "#22e3c4", "#ff4f9a", "#38bdf8", "#a78bfa"];
export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// آخر موضع ضغط: تنطلق منه انتقالات الصفحات
export const origin = { x: "50%", y: "50%" };

// عنصر مؤقت يتحرك بـ transform و opacity فقط ثم يُحذف
function spark(x, y, size, style, frames, ms) {
  const el = document.createElement("i");
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = `position:fixed;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;pointer-events:none;z-index:100;${style}`;
  document.body.append(el);
  el.animate(frames, { duration: ms, easing: "cubic-bezier(.2,.8,.3,1)" }).finished.finally(() => el.remove());
}

export function burst(x, y, count = 14, spread = 80) {
  if (calm()) return;
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random();
    const d = spread * (0.5 + Math.random());
    spark(x, y, 6 + Math.random() * 6, `background:${COLORS[i % COLORS.length]}`, [
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 30}px) scale(0)`, opacity: 0.2 },
    ], 700);
  }
}

export function ripple(x, y) {
  if (calm()) return;
  spark(x, y, 24, "border:2px solid #fff", [
    { transform: "scale(.3)", opacity: 0.9 },
    { transform: "scale(4)", opacity: 0 },
  ], 500);
}
