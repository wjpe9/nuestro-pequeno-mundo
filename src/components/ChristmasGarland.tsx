interface ChristmasGarlandProps {
  className?: string;
}

export function ChristmasGarland({ className = '' }: ChristmasGarlandProps) {
  return (
    <svg
      viewBox="0 0 320 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Rama central sutil */}
      <path
        d="M12 14 C 75 6, 125 22, 160 14 C 195 6, 245 22, 308 14"
        stroke="#184836"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Agujas de pino izquierdas */}
      <path d="M44 12 L36 6 M48 12 L45 4 M64 11 L58 5 M84 12 L80 6 M106 15 L100 22 M124 16 L120 23" stroke="#184836" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
      {/* Agujas de pino derechas */}
      <path d="M196 12 L200 5 M216 14 L222 7 M238 16 L244 23 M258 16 L262 22 M276 14 L283 7" stroke="#184836" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
      {/* Bayas navideñas en rojo arándano */}
      <circle cx="74" cy="11" r="2.6" fill="#9C2738" />
      <circle cx="80" cy="14" r="2.2" fill="#9C2738" opacity="0.85" />
      <circle cx="152" cy="13" r="2.6" fill="#9C2738" />
      <circle cx="168" cy="15" r="2.4" fill="#9C2738" opacity="0.85" />
      <circle cx="240" cy="14" r="2.6" fill="#9C2738" />
      <circle cx="246" cy="11" r="2.2" fill="#9C2738" opacity="0.85" />
      {/* Estrellas doradas discretas */}
      <path d="M160 3 L161.8 8 L167 9.5 L161.8 11 L160 16 L158.2 11 L153 9.5 L158.2 8 Z" fill="#C4933F" />
      <circle cx="30" cy="12" r="1.6" fill="#C4933F" />
      <circle cx="290" cy="13" r="1.6" fill="#C4933F" />
    </svg>
  );
}

export function WaxSealMark({ locked = false }: { locked?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center w-8 h-8 rounded-full border shrink-0 ${
        locked
          ? 'bg-[#9C2738] border-[#7B1C2A] text-[#FFFDF9]'
          : 'bg-[#184836] border-[#113527] text-[#FFFDF9]'
      }`}
    >
      <svg viewBox="0 0 20 20" className="w-4 h-4" fill="currentColor">
        <path d="M10 2.5L11.9 7.1L16.8 7.5L13.1 10.7L14.2 15.5L10 12.9L5.8 15.5L6.9 10.7L3.2 7.5L8.1 7.1L10 2.5Z" />
      </svg>
    </span>
  );
}
