export function EcoCollectLogo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="EcoCollect Logo"
    >
      <rect width="40" height="40" rx="10" fill="#059669" />
      {/* Stylized recycling / route nodes + leaf */}
      <path
        d="M11 25C11 17.5 16.5 11.5 27.5 11C26.5 20.5 22 27.5 13.5 27.5C12.3 27.5 11.4 26.5 11 25Z"
        fill="#ECFDF5"
        fillOpacity="0.95"
      />
      <path
        d="M12.5 26.5C16.5 22.5 20.5 18.5 25 14"
        stroke="#059669"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="13" cy="26" r="2.2" fill="#10B981" stroke="#064E3B" strokeWidth="1.2" />
      <circle cx="25.5" cy="13.5" r="2.2" fill="#34D399" stroke="#064E3B" strokeWidth="1.2" />
      <circle cx="28" cy="27" r="2.5" fill="#A7F3D0" />
      <path
        d="M21 25.5L26 26.8"
        stroke="#A7F3D0"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="2 2"
      />
    </svg>
  )
}
