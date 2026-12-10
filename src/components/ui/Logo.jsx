export default function Logo({ size = 'md', withWordmark = true, className = '', onDark = false }) {
  return (
    <span
      className={`fala-logo fala-logo--${size} ${onDark ? 'fala-logo--light' : ''} ${className}`}
      aria-label="Martim"
    >
      <span className="fala-logo__word" aria-hidden="true">
        {withWordmark ? 'Martim' : 'M'}
        <span>.</span>
      </span>
      {withWordmark && (
        <span className="fala-logo__caption">
          CHÁ DE
          <br />
          FRALDAS
        </span>
      )}
    </span>
  )
}
