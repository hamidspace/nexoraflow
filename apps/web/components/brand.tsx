import { cn } from "@/lib/utils/format";

/**
 * NexoraFlow mark: two conversation nodes joined by a flow path, suggesting
 * message in, revenue out. Pure SVG so it scales and themes with the palette.
 */
export function Logo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="NexoraFlow"
      className={className}
    >
      <defs>
        <linearGradient id="nxf-a" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4f46e5" />
          <stop offset="0.55" stopColor="#6366f1" />
          <stop offset="1" stopColor="#14b8a6" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="37" height="37" rx="11" fill="url(#nxf-a)" />
      <path
        d="M11.5 15.5c0-1.38 1.12-2.5 2.5-2.5h5.2c1.38 0 2.5 1.12 2.5 2.5v3.4c0 1.38-1.12 2.5-2.5 2.5h-5.2a2.5 2.5 0 0 1-2.5-2.5v-3.4Z"
        fill="white"
        fillOpacity="0.95"
      />
      <path
        d="M18.3 21.4c0-1.27 1.03-2.3 2.3-2.3h6.4c1.27 0 2.3 1.03 2.3 2.3v4.6c0 1.27-1.03 2.3-2.3 2.3h-6.4a2.3 2.3 0 0 1-2.3-2.3v-4.6Z"
        fill="white"
        fillOpacity="0.62"
      />
      <path d="M9 27.75h4.6" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.75" />
      <path d="M28.2 12.6h3.1" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.75" />
    </svg>
  );
}

export function Wordmark({ className, size = 30 }: { className?: string; size?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Logo size={size} />
      <span className="text-[17px] font-semibold tracking-tight">
        Nexora<span className="text-brand-500">Flow</span>
      </span>
    </span>
  );
}
