export function EcoCollectLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="EcoCollect Logo"
    >
      <rect width="36" height="36" rx="8" fill="#059669" />
      <path
        d="M10 23.5L15.5 14.5L21 19.5L26 12"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="23.5" r="2.2" fill="#A7F3D0" />
      <circle cx="15.5" cy="14.5" r="2" fill="#FFFFFF" />
      <circle cx="21" cy="19.5" r="2" fill="#FFFFFF" />
      <circle cx="26" cy="12" r="2.4" fill="#ECFDF5" />
    </svg>
  )
}
