/** Owner's hero visual. The "It's a match" moments live below this, never over the title. */
export function Hero() {
  return (
    <header className="lp-hero">
      <picture>
        <source srcSet="/hero.webp" type="image/webp" />
        <img
          src="/hero.jpg"
          width={1478}
          height={1064}
          alt="Two people on a bench sharing one pair of wired earphones"
          fetchPriority="high"
          decoding="async"
          className="lp-hero__img"
        />
      </picture>
      <div className="lp-hero__copy">
        <p className="lp-label">Your next show, together</p>
        <h1 className="lp-hero__title">MATCHED AUDIO TWIN</h1>
        <p className="lp-hero__sub">The people at your next show who hear music the way you do.</p>
      </div>
    </header>
  )
}
