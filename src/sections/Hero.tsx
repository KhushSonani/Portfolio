import { heroFigure } from '../data/hero'
import { TimeStone } from './TimeStone'
import { profile } from '../data/profile'
import css from '../pages/Home.module.css'

const github = 'https://github.com/' + profile.handles.github

export function Hero() {
  return (
    <section data-stage="hero" className={css.hero}>
      <div data-wave="" className={css.scenery}>
        <div className={css.temple} />
        <div className={css.foreground} />
        <div className={css.shade} />
      </div>
      <div className={css.layout}>
        <div className={css.copy}>
          <p className={css.role}>
            <span>
              {profile.role}
            </span>
          </p>
          <h1 tabIndex={-1}>
            {profile.name.split(' ')[0]} <span>{profile.name.split(' ')[1]}</span>
          </h1>
          <p className={css.intro}>{profile.heroLine}</p>
          <nav aria-label="Portfolio">
            <a target="_blank" rel="noopener noreferrer" href={github + '?tab=repositories'}>
              Work
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 12h17m-7-7 7 7-7 7" />
              </svg>
            </a>
            <a target="_blank" rel="noopener noreferrer" href={github}>
              GitHub
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 19 19 5M6 5h13v13" />
              </svg>
            </a>
          </nav>
        </div>
        <div className={css.figure} data-figure="">
          <div className={css.portrait}>
            <picture className="scene-photo">
              <source media="(max-width: 700px), (pointer: coarse)" srcSet={heroFigure.mobile} />
              <img alt="Doctor Strange wearing the glowing Eye of Agamotto" src={heroFigure.desktop} />
            </picture>
            <span className="figure-haze" aria-hidden="true" />
            <TimeStone />
          </div>
        </div>
      </div>
    </section>
  )
}
