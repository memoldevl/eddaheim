function cleanText(value, max) {
  return String(value || "").replace(/[^\w -]/g, "").slice(0, max);
}

function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function moveToward(actor, target, step) {
  const dx = target.x - actor.x;
  const dy = target.y - actor.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.05) return;
  actor.x = clamp(actor.x + (dx / length) * Math.min(step, length), 0.4, 19.6);
  actor.y = clamp(actor.y + (dy / length) * Math.min(step, length), 0.4, 19.6);
}

module.exports = {
  cleanText,
  clamp,
  distance,
  moveToward,
};
