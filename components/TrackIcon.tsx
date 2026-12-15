import { trackPath } from "@/lib/trackShapes";

// Small outline of a circuit, e.g. next to "Monaco" on a profile.
// Unknown (free-text) tracks get a chequered flag instead.
export default function TrackIcon({
  name,
  size = 18,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const d = trackPath(name);
  if (!d) {
    return (
      <span aria-hidden className={className} style={{ fontSize: size * 0.8, lineHeight: 1 }}>
        🏁
      </span>
    );
  }
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={"inline-block shrink-0 align-middle " + className}
    >
      <path d={d} fill="none" stroke="currentColor" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
