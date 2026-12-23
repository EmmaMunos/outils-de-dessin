import React, { useMemo, useState } from 'react';

/**
 * 24 base hues arranged clockwise starting from 12 o'clock (0°)
 * matching the classic segmented artistic color wheel (Yellow top, Green right, Blue bottom, Red left).
 */
const BASE_HUES: string[] = [
  '#F6D424', // 00:00 - 00:30  Warm yellow
  '#F2EA2B', // 00:30 - 01:00  Pure yellow
  '#D6E231', // 01:00 - 01:30  Lemon lime
  '#A3CD39', // 01:30 - 02:00  Yellow green
  '#6EB843', // 02:00 - 02:30  Lime green
  '#37A74A', // 02:30 - 03:00  Vibrant green
  '#21A05F', // 03:00 - 03:30  Emerald
  '#14967E', // 03:30 - 04:00  Teal green
  '#11A1C4', // 04:00 - 04:30  Cyan turquoise
  '#1C85C7', // 04:30 - 05:00  Sky blue
  '#1C65B4', // 05:00 - 05:30  Azure cobalt
  '#234C9E', // 05:30 - 06:00  Royal blue
  '#343C95', // 06:00 - 06:30  Indigo blue
  '#4F358E', // 06:30 - 07:00  Blue violet
  '#70318C', // 07:00 - 07:30  Purple
  '#992882', // 07:30 - 08:00  Plum magenta
  '#C92169', // 08:00 - 08:30  Magenta rose
  '#E42343', // 08:30 - 09:00  Crimson red
  '#EC2427', // 09:00 - 09:30  Pure red
  '#EE4223', // 09:30 - 10:00  Vermilion
  '#EF6522', // 10:00 - 10:30  Red orange
  '#F2861F', // 10:30 - 11:00  Orange
  '#F4A21D', // 11:00 - 11:30  Amber orange
  '#F6BC1E', // 11:30 - 12:00  Golden orange
];

/**
 * 8 radial tone steps from the center (darkest shade) to the outer edge (pale pastel tint).
 * Negative values mix toward black; positive values mix toward white.
 */
const RING_MIX_FACTORS: number[] = [-0.68, -0.48, -0.28, -0.1, 0, 0.28, 0.56, 0.8];

interface WheelSegment {
  id: string;
  hex: string;
  d: string;
  ring: number;
  wedge: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toByte = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

function mixHex(baseHex: string, mixFactor: number): string {
  const [r, g, b] = hexToRgb(baseHex);
  if (mixFactor === 0) return baseHex.toUpperCase();
  const target = mixFactor < 0 ? 0 : 255;
  const t = Math.abs(mixFactor);
  return rgbToHex(r + (target - r) * t, g + (target - g) * t, b + (target - b) * t);
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number): [number, number] {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)];
}

function describeRingSegment(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
): string {
  const [x1, y1] = polarToCartesian(cx, cy, outerR, startAngle);
  const [x2, y2] = polarToCartesian(cx, cy, outerR, endAngle);

  if (innerR <= 0.01) {
    return `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
  }

  const [x3, y3] = polarToCartesian(cx, cy, innerR, endAngle);
  const [x4, y4] = polarToCartesian(cx, cy, innerR, startAngle);

  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `A ${innerR.toFixed(2)} ${innerR.toFixed(2)} 0 0 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function buildWheelSegments(size: number, padding = 4): WheelSegment[] {
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size / 2 - padding;
  const wedgeCount = BASE_HUES.length;
  const ringCount = RING_MIX_FACTORS.length;
  const angleStep = 360 / wedgeCount;
  const radiusStep = maxR / ringCount;

  const segments: WheelSegment[] = [];

  for (let wedge = 0; wedge < wedgeCount; wedge++) {
    const startAngle = wedge * angleStep;
    const endAngle = startAngle + angleStep;
    const baseHex = BASE_HUES[wedge];

    for (let ring = 0; ring < ringCount; ring++) {
      const innerR = ring * radiusStep;
      const outerR = (ring + 1) * radiusStep;
      const hex = mixHex(baseHex, RING_MIX_FACTORS[ring]);
      segments.push({
        id: `${wedge}-${ring}`,
        hex,
        d: describeRingSegment(cx, cy, innerR, outerR, startAngle, endAngle),
        ring,
        wedge,
      });
    }
  }

  return segments;
}

const WHEEL_SIZE = 228;

export const ColorWheelIcon: React.FC<{ className?: string }> = ({ className = 'w-[18px] h-[18px]' }) => {
  const miniSegments = useMemo(() => {
    const count = 12;
    const step = 360 / count;
    const iconHues = BASE_HUES.filter((_, idx) => idx % 2 === 0);
    return iconHues.map((hex, i) => ({
      hex,
      d: describeRingSegment(12, 12, 0, 10.5, i * step, (i + 1) * step),
    }));
  }, []);

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {miniSegments.map((seg, i) => (
        <path key={i} d={seg.d} fill={seg.hex} stroke={seg.hex} strokeWidth={0.25} />
      ))}
    </svg>
  );
};

interface ColorWheelPopoverProps {
  selectedColor: string;
  onSelectColor: (hex: string) => void;
}

export const ColorWheelPopover: React.FC<ColorWheelPopoverProps> = ({
  selectedColor,
  onSelectColor,
}) => {
  const [hoveredHex, setHoveredHex] = useState<string | null>(null);
  const segments = useMemo(() => buildWheelSegments(WHEEL_SIZE, 5), []);

  const normalizedSelected = selectedColor.toUpperCase();
  const displayHex = (hoveredHex ?? selectedColor).toUpperCase();
  const selectedSegment = segments.find((seg) => seg.hex === normalizedSelected) ?? null;
  const hoveredSegment = hoveredHex ? segments.find((seg) => seg.hex === hoveredHex) ?? null : null;

  return (
    <div
      role="dialog"
      aria-label="Palette de couleurs"
      className="mb-3 rounded-2xl bg-[#121212]/95 backdrop-blur-xl border border-white/10 p-3.5 shadow-2xl flex flex-col items-center gap-3"
    >
      <div className="w-full flex items-center justify-between px-0.5">
        <span className="text-xs font-normal text-zinc-300">Palette</span>
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="w-3.5 h-3.5 rounded-full border border-white/25"
            style={{ backgroundColor: displayHex }}
          />
          <span className="text-[11px] font-normal text-zinc-400 tabular-nums tracking-wide">
            {displayHex}
          </span>
        </div>
      </div>

      <svg
        width={WHEEL_SIZE}
        height={WHEEL_SIZE}
        viewBox={`0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`}
        className="block select-none touch-none rounded-full"
        role="listbox"
        aria-label="Nuancier chromatique"
        onMouseLeave={() => setHoveredHex(null)}
      >
        <g>
          {segments.map((seg) => (
            <path
              key={seg.id}
              d={seg.d}
              fill={seg.hex}
              stroke={seg.hex}
              strokeWidth={0.35}
              className="cursor-pointer transition-opacity duration-75"
              role="option"
              aria-selected={seg.hex === normalizedSelected}
              aria-label={seg.hex}
              onMouseEnter={() => setHoveredHex(seg.hex)}
              onClick={() => onSelectColor(seg.hex)}
            />
          ))}
        </g>

        {hoveredSegment && hoveredSegment.id !== selectedSegment?.id && (
          <path
            d={hoveredSegment.d}
            fill="none"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth={1.4}
            pointerEvents="none"
          />
        )}

        {selectedSegment && (
          <path
            d={selectedSegment.d}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={2}
            pointerEvents="none"
          />
        )}
      </svg>
    </div>
  );
};
