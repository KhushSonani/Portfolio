import { useState, type CSSProperties } from 'react'
import { arsenal as c, groups } from './arsenalConfig'
import css from './Arsenal.module.css'

export function Arsenal() {
  const [active, select] = useState(0)
  const [show, setShow] = useState(false)
  function intent(index: number) {
    const choose = () => {
      select(index)
      setShow(false)
    }
    return {
      onPointerEnter: (event: React.PointerEvent) => {
        if (event.pointerType !== 'touch') choose()
      },
      onFocus: choose,
      onClick: choose,
    }
  }
  const style = { '--gem': c.gems[active], '--panel-chip': c.panelChipPx + 'px' } as CSSProperties
  return (
    <section data-stage="arsenal" className={css.section} style={style} aria-labelledby="arsenal">
      <div className={css.stage}>
        <div className={css.figure}>
          <div className={css.seal} aria-hidden="true" />
          <picture className="scene-photo">
            <source media="(max-width:639px)" srcSet="/art/arsenal-mobile.png" />
            <img
              src="/art/arsenal.png"
              alt="Multi-armed Doctor Strange holding six stones"
              width="667"
              height="847"
            />
          </picture>
          <span className="figure-haze" aria-hidden="true" />
          <svg data-sigil="" className={css.mandala} aria-hidden="true" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" />
            <circle cx="50" cy="50" r="41" strokeDasharray="2 3" strokeWidth="5" />
            <circle cx="50" cy="50" r="34" />
            <path d="M50 16L74 74H26L50 16ZM50 84L26 26H74L50 84ZM16 50L74 26V74ZM84 50L26 74V26Z" />
            <circle cx="50" cy="50" r="10" />
          </svg>

          {groups.map(({ x, y, name }, i) => (
            <button
              type="button"
              className={css.stone}
              data-gem={i}
              key={name}
              aria-label={name}
              aria-pressed={!show && active === i}
              style={{ '--gem': c.gems[i], left: x + '%', top: y + '%' } as CSSProperties}
              {...intent(i)}
            >
              <span />
              <i className="hotspot-pulse" aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            className={css.sigilTrigger}
            aria-label="Show all skills"
            aria-pressed={show}
            onClick={() => setShow(value => !value)}
          >
            <i className="hotspot-pulse" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className={css.info}>
        <h2 id="arsenal">Arsenal</h2>
        <p aria-live="polite">
          {show ? 'Six stones, one arsenal' : 'Choose a stone to explore my skills.'}
        </p>
        <div className={css.key}>
          {groups.map(({ name }, i) => (
            <button
              key={name}
              aria-label={'0' + (i + 1) + ' ' + name}
              aria-pressed={!show && i === active}
              {...intent(i)}
            >
              0{i + 1}
            </button>
          ))}
        </div>
        <div className={show ? css.grid : css.panel} aria-live="polite">
          {(show ? groups : [groups[active]]).map(group => (
            <div key={group.name}>
              <h3>{group.name}</h3>
              <ul>{group.items.map(item => <li key={item}>{item}</li>)}</ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
