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
      {/* Dock gate portal arch */}
      <path
        d="M8.5 23.5V12.5C8.5 10.29 10.29 8.5 12.5 8.5H19.5C21.71 8.5 23.5 10.29 23.5 12.5V23.5"
        fill="none"
        stroke="#f5f2ec"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Loading bay apron & dock lane */}
      <path
        d="M12.5 23.5V16.5C12.5 15.4 13.4 14.5 14.5 14.5H17.5C18.6 14.5 19.5 15.4 19.5 16.5V23.5"
        fill="none"
        stroke="#f7dcb8"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.88"
      />
      {/* Live bay status beacon */}
      <circle cx="24" cy="8.5" r="2.6" fill="#e8862a" />
    </svg>
  );
}
