const COLORS = ["#ff9900", "#58a6ff", "#3fb950", "#ffd54a", "#a371f7", "#f85149"];
const PIECES = Array.from({ length: 24 }, (_, i) => ({
  x: `${(i * 37) % 100}%`,
  color: COLORS[i % COLORS.length],
  delay: `${(i % 8) * 90}ms`,
}));
// Decorative burst for a great debrief. Pure CSS animation, hidden from assistive tech.
export default function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {PIECES.map((piece, i) => (
        <span key={i} style={{ "--x": piece.x, "--c": piece.color, "--d": piece.delay }} />
      ))}
    </div>
  );
}
