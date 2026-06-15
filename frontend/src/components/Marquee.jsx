const WORDS = ['Upload', 'Prompt', 'Render', 'Post', 'Repeat', 'Go viral']

export default function Marquee() {
  // duplicated track for a seamless loop (translateX -50%)
  const run = [...WORDS, ...WORDS]
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee__track">
        {run.map((w, i) => (
          <span key={i} className={i % 2 ? 'marquee__word hot' : 'marquee__word'}>
            {w}<i className="marquee__star">✦</i>
          </span>
        ))}
      </div>
    </div>
  )
}
