export default function BrandMark({ size = 28, className = '' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id="dg-mark-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#262632" />
          <stop offset="100%" stopColor="#121218" />
        </linearGradient>
      </defs>
      {/* Rounded squircle container */}
      <rect width="32" height="32" rx="8.5" fill="url(#dg-mark-bg)" />
      {/* Warehouse pitched roof & walls */}
      <path
        d="M6.5 13.5L16 7.5L25.5 13.5V23.5H6.5V13.5Z"
        fill="none"
        stroke="#f5f2ec"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Loading bay door */}
      <rect
        x="11.5"
        y="15.5"
        width="9"
        height="8"
        rx="1"
        fill="none"
        stroke="#f7dcb8"
        strokeWidth="1.6"
      />
      {/* Roll-up door slats */}
      <line x1="12.5" y1="18.2" x2="19.5" y2="18.2" stroke="#f7dcb8" strokeWidth="1.3" />
      <line x1="12.5" y1="20.8" x2="19.5" y2="20.8" stroke="#f7dcb8" strokeWidth="1.3" />
      {/* Amber status beacon */}
      <circle cx="24" cy="8.5" r="2.4" fill="#e8862a" />
    </svg>
  );
}
