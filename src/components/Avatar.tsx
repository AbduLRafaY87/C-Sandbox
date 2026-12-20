const COLORS = ['#9b1d25', '#376a91', '#237a58', '#7a4a1e', '#5b4a8a', '#3d5a5c']
const SHAPES = ['50%', '28%', '50% 50% 50% 12%', '12% 50% 50% 50%']

/** A coloured initial derived from the profile's seed, so it never changes between visits. */
export function Avatar({ seed, name, size = 36 }: { seed: string; name: string; size?: number }) {
  const n = Number.parseInt(seed.slice(0, 6), 16) || 0
  return (
    <span
      aria-hidden="true"
      className="inline-grid shrink-0 place-items-center font-display font-bold text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.46,
        background: COLORS[n % COLORS.length],
        borderRadius: SHAPES[Math.floor(n / COLORS.length) % SHAPES.length],
      }}
    >
      {[...name][0]?.toLocaleUpperCase()}
    </span>
  )
}
