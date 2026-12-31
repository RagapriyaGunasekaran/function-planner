export default function ProgressBar({ value, max, label }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="h-2.5 overflow-hidden rounded-full bg-gold/25"
    >
      <div
        className="h-full rounded-full bg-maroon transition-[width] duration-700 motion-reduce:transition-none"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}