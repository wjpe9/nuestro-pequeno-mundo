export function WinterStarCrest({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <path
        d="M16 2.5L18.2 13.8L29.5 16L18.2 18.2L16 29.5L13.8 18.2L2.5 16L13.8 13.8L16 2.5Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function HollySprigIcon({ className = 'w-7 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M18 13C13 8 7 8 4 11C7 14 11 16 17 15"
        fill="#2E7D5B"
      />
      <path
        d="M22 13C27 8 33 8 36 11C33 14 29 16 23 15"
        fill="#2E7D5B"
      />
      <circle cx="20" cy="11.5" r="2.3" fill="#FFFDF8" />
      <circle cx="17.3" cy="14.5" r="2" fill="#E9C46A" />
      <circle cx="22.7" cy="14.5" r="2" fill="#E9C46A" />
    </svg>
  );
}

export function PineSprigDivider({
  light = false,
  className = '',
}: {
  light?: boolean;
  className?: string;
}) {
  const leafStroke = light ? '#E9C46A' : '#164A37';
  const lineGradLeft = light
    ? 'bg-gradient-to-r from-transparent via-[#F4D58D]/50 to-[#F4D58D]/25'
    : 'bg-gradient-to-r from-transparent via-[#B88938]/45 to-[#DFC9AA]';
  const lineGradRight = light
    ? 'bg-gradient-to-l from-transparent via-[#F4D58D]/50 to-[#F4D58D]/25'
    : 'bg-gradient-to-l from-transparent via-[#B88938]/45 to-[#DFC9AA]';

  return (
    <div
      className={`flex items-center justify-center gap-3 text-[var(--theme-gold)] ${className}`}
      aria-hidden="true"
    >
      <span className={`h-px flex-1 ${lineGradLeft}`} />
      <svg viewBox="0 0 96 24" fill="none" className="w-24 h-6 shrink-0">
        <path
          d="M4 12H36M60 12H92"
          stroke="#E9C46A"
          strokeOpacity="0.65"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M21 12C24 8.5 27.5 6.5 31 5.5M21 12C24 15.5 27.5 17.5 31 18.5M75 12C72 8.5 68.5 6.5 65 5.5M75 12C72 15.5 68.5 17.5 65 18.5"
          stroke={leafStroke}
          strokeOpacity="0.85"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <circle cx="34" cy="9.5" r="1.6" fill={light ? '#FFFDF8' : '#9B2335'} />
        <circle cx="62" cy="14.5" r="1.6" fill={light ? '#FFFDF8' : '#9B2335'} />
        <path
          d="M48 4L50 10L56 12L50 14L48 20L46 14L40 12L46 10L48 4Z"
          fill="#E9C46A"
        />
      </svg>
      <span className={`h-px flex-1 ${lineGradRight}`} />
    </div>
  );
}

export function ChristmasLightsStrip({ enabled }: { enabled: boolean }) {
  const bulbs = Array.from({ length: 16 }, (_, idx) => ({
    id: idx,
    color: idx % 3 === 0 ? '#F7DF9C' : idx % 3 === 1 ? '#FFFDF8' : '#70C19A',
    delay: `${(idx % 5) * 0.45}s`,
  }));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none w-full overflow-hidden border-b border-white/10 bg-[#6F131F]/40"
    >
      <div className="max-w-6xl mx-auto px-4 h-4 flex items-center justify-between">
        {bulbs.map((b) => (
          <span
            key={b.id}
            className={`w-1.5 h-1.5 rounded-full ${enabled ? 'animate-twinkle' : ''}`}
            style={{
              backgroundColor: b.color,
              boxShadow: `0 0 8px ${b.color}`,
              animationDelay: b.delay,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function WaxSealIcon({
  locked = false,
  className = 'w-10 h-10',
}: {
  locked?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 44 44" fill="none" aria-hidden="true" className={className}>
      <path
        d="M22 4C25.5 4 27.6 5.9 30.8 6.8C34 7.7 36.7 10.1 37.8 13.3C38.9 16.5 40.3 18.8 40 22.3C39.7 25.8 38.2 28.4 36.8 31.3C35.4 34.2 32.5 36.1 29.3 37.3C26.1 38.5 24.4 40.1 21 39.8C17.6 39.5 14.9 38.1 11.9 36.7C8.9 35.3 6.9 32.4 5.7 29.2C4.5 26 3.7 23.8 4.2 20.4C4.7 17 6.3 14.3 7.8 11.4C9.3 8.5 12.1 6.7 15.3 5.5C18.5 4.3 19.6 4 22 4Z"
        fill={locked ? '#9B2335' : '#164A37'}
      />
      <circle
        cx="22"
        cy="22"
        r="12"
        stroke="#E9C77B"
        strokeOpacity="0.7"
        strokeWidth="1.2"
      />
      <path
        d="M22 14.5L23.7 20.3L29.5 22L23.7 23.7L22 29.5L20.3 23.7L14.5 22L20.3 20.3L22 14.5Z"
        fill="#FFFDF8"
        fillOpacity="0.95"
      />
    </svg>
  );
}
