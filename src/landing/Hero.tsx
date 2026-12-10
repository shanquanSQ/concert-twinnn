/** Owner's hero visual. The "It's a match" moments live below this, never over the title. */
export function Hero() {
  return (
    <header className="lp-hero" data-fx-hero>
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
        <p className="lp-label" data-fx-part="copy">
          Your next show, together
        </p>
        {/* The spaces between lines keep the heading's accessible name "MATCHED AUDIO TWIN". */}
        <h1 className="lp-hero__title">
          <span className="lp-hero__mask">
            <span className="lp-hero__line" data-fx-part="line">
              MATCHED
            </span>
          </span>{' '}
          <span className="lp-hero__mask">
            <span className="lp-hero__line" data-fx-part="line">
              AUDIO
            </span>
          </span>{' '}
          <span className="lp-hero__mask">
            <span className="lp-hero__line lp-hero__line--twin" data-fx-part="line">
              <span className="lp-hero__slab" data-fx-part="slab" aria-hidden="true" />
              TWIN
            </span>
          </span>
        </h1>
        <p className="lp-hero__sub" data-fx-part="copy">
          Matched on your music taste: your most similar listener, plus your least similar as a wildcard.
        </p>
        <div className="lp-range" data-fx-part="range">
          <span>Twin · Most similar</span>
          <span>Wildcard · Least similar</span>
        </div>
      </div>
      <span className="lp-hero__shutter" data-fx-part="shutter" aria-hidden="true" />
      <span className="lp-hero__shutter" data-fx-part="shutter" aria-hidden="true" />
    </header>
  )
}
