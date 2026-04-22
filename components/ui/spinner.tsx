export function Spinner({
  size = 20,
  color = 'var(--color-primary)',
  speed = 0.75,
  strokeWidth = 3,
  lineCount = 12,
  visible = true,
  ariaLabel = 'Loading',
}) {
  if (!visible) return null

  const cx = 24
  const cy = 24
  const innerR = 10
  const outerR = 18

  return (
    <>
      <style>{`
          @keyframes rlines-fade {
            0%   { opacity: 1; }
            100% { opacity: 0.15; }
          }
        `}</style>
      <svg
        xmlns='http://www.w3.org/2000/svg'
        viewBox='0 0 48 48'
        width={size}
        height={size}
        role='progressbar'
        aria-label={ariaLabel}
        aria-busy='true'
        style={{ display: 'inline-block', flexShrink: 0 }}
      >
        {Array.from({ length: lineCount }).map((_, i) => {
          const angle = (i / lineCount) * 360
          const delay = -((lineCount - i) / lineCount) * speed
          const rad = (angle * Math.PI) / 180
          const x1 = cx + innerR * Math.sin(rad)
          const y1 = cy - innerR * Math.cos(rad)
          const x2 = cx + outerR * Math.sin(rad)
          const y2 = cy - outerR * Math.cos(rad)

          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={color}
              strokeWidth={strokeWidth}
              strokeLinecap='round'
              style={{
                animation: `rlines-fade ${speed}s linear ${delay}s infinite`,
                transformOrigin: 'center',
              }}
            />
          )
        })}
      </svg>
    </>
  )
}
