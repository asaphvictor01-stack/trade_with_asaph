export function BrandMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-lg bg-[#ff6b1a] flex items-center justify-center shrink-0 shadow-[0_0_0_1px_rgba(255,255,255,0.08)_inset]`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-5 h-5"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M8.5 5V7.5M8.5 16.5V19"
          stroke="#0a0f1a"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect
          x="6.25"
          y="7.5"
          width="4.5"
          height="9"
          rx="1"
          fill="#0a0f1a"
        />
        <path
          d="M15.5 6V9.5M15.5 15.5V18"
          stroke="#0a0f1a"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect
          x="13.25"
          y="9.5"
          width="4.5"
          height="6"
          rx="1"
          stroke="#0a0f1a"
          strokeWidth="1.9"
          fill="none"
        />
      </svg>
    </div>
  );
}
