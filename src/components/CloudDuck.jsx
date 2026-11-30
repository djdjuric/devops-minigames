// CloudDuck, drawn as inline SVG so it scales and animates with CSS only.
// Moods: idle, talk, happy, sad, party, think.
export default function CloudDuck({ mood = "idle", size = 72, className = "" }) {
  return (
    <svg
      className={`cloudduck mood-${mood} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <g className="cd-cloud">
        <ellipse cx="50" cy="88" rx="40" ry="10" />
        <circle cx="28" cy="83" r="11" />
        <circle cx="48" cy="80" r="14" />
        <circle cx="70" cy="83" r="11" />
      </g>
      <g className="cd-body-group">
        <ellipse className="cd-body" cx="48" cy="66" rx="27" ry="18" />
        <path className="cd-tail" d="M22 60 L12 52 L20 66 Z" />
        <g className="cd-wing">
          <ellipse cx="42" cy="66" rx="13" ry="8" />
        </g>
        <g className="cd-head-group">
          <circle className="cd-head" cx="60" cy="38" r="19" />
          <g className="cd-bill">
            <path className="cd-bill-top" d="M74 38 Q92 36 94 42 Q86 45 74 44 Z" />
            <path className="cd-bill-bottom" d="M74 44 Q86 45 92 45 Q86 51 74 48 Z" />
          </g>
          <g className="cd-eye">
            <ellipse className="cd-eye-white" cx="65" cy="32" rx="5.5" ry="6" />
            <circle className="cd-pupil" cx="67" cy="32.5" r="3" />
            <circle className="cd-glint" cx="68" cy="31" r="1" />
          </g>
          <ellipse className="cd-cheek" cx="58" cy="44" rx="4" ry="2.4" />
          <path className="cd-brow" d="M60 23 Q66 21 71 24" />
          <g className="cd-hat">
            <path d="M41 30 Q42 14 60 13 Q77 14 79 28 Z" />
            <rect x="37" y="27" width="46" height="5" rx="2.5" />
            <path className="cd-hat-stripe" d="M58 13.5 L62 13.5 L62 28 L58 28 Z" />
          </g>
          <path className="cd-sweat" d="M45 30 Q42 36 45 38 Q48 36 45 30 Z" />
        </g>
      </g>
      <g className="cd-sparkles">
        <path d="M14 22 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" />
        <path d="M86 14 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5 Z" />
        <path d="M90 62 l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5 Z" />
      </g>
      <g className="cd-think">
        <circle cx="30" cy="20" r="2.5" />
        <circle cx="24" cy="12" r="3.5" />
        <circle cx="15" cy="5" r="4.5" />
      </g>
    </svg>
  );
}
