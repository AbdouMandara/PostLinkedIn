import { Link } from 'react-router-dom'
import { ArrowRight, Check, Copy, PenAlt, Sparkles } from '@getpapillon/papicons'
import { LinkedinMark, XMark } from '../components/brand/Marks'
import { Reveal } from '../components/Reveal'
import { buttonStyles } from '../components/ui/buttonStyles'
import { Card } from '../components/ui/Card'
import { cn } from '../lib/cn'

const steps = [
  {
    icon: PenAlt,
    title: 'Écris ton idée',
    description: 'Une phrase suffit : ce que tu veux dire, à qui, et pourquoi.',
  },
  {
    icon: Sparkles,
    title: 'Deux versions sont générées',
    description:
      'Une version pensée pour le format LinkedIn, une autre pour X.',
  },
  {
    icon: Copy,
    title: 'Copie et publie',
    description: "Tu gardes la main : rien n'est publié sans toi.",
  },
]

const benefits = [
  {
    title: 'Un texte, deux rédactions',
    description:
      'LinkedIn attend de la profondeur, X de la concision. !Pozterrr écrit les deux à partir de la même idée.',
  },
  {
    title: 'Tu gardes la main',
    description:
      'Aucune publication automatique : tu relis, tu ajustes, tu copies, tu colles.',
  },
  {
    title: 'Rien ne se perd',
    description:
      'Chaque génération reste dans ton historique et se retrouve en un clic.',
  },
]

/** Page d'accueil — `GET /`. */
export default function LandingPage() {
  return (
    <>
      {/* Hero ---------------------------------------------------------------- */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pb-24 sm:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="hero-surface rounded-[1.5rem] p-7 sm:p-10 lg:col-span-2 lg:grid lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-12 lg:p-14">
            <div className="relative z-[1]">
            <p className="section-kicker">De l'idée à la publication</p>

            <h1 className="mt-5 max-w-2xl font-display text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-ink sm:text-5xl lg:text-[4rem]">
              Transforme une idée en{' '}
              <span className="text-brand-light">posts prêts à publier</span>.
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">
              !Pozterrr rédige deux versions de ton message — LinkedIn et X —
              à partir d'une simple idée.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/join" className={buttonStyles({ size: 'lg' })}>
                Rejoins-nous
                <ArrowRight size={18} />
              </Link>
              <a
                href="#comment-ca-marche"
                className={buttonStyles({ variant: 'ghost', size: 'lg' })}
              >
                Voir comment ça marche
              </a>
            </div>
            </div>

          {/* Aperçu produit : décoratif, décrit en une phrase. */}
          <Reveal delay={120} className="relative z-[1]">
            <Card
              role="img"
              aria-label="Aperçu : une idée transformée en deux versions prêtes à copier-coller, une pour LinkedIn et une pour X."
              className="product-preview overflow-hidden rounded-[1.25rem] p-0"
            >
              <div className="border-b border-line bg-canvas px-5 py-4">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-mute">
                  Ton idée
                </p>
                <p className="mt-1.5 text-sm text-ink">
                  « On lance enfin notre espace d'équipe — trois semaines de
                  travail. »
                </p>
              </div>

              <div className="grid gap-3 p-4 sm:grid-cols-2">
                <div className="rounded-field border border-line bg-base-100 p-3.5">
                  <div className="flex items-center gap-2 text-ink">
                    <LinkedinMark className="size-4" />
                    <span className="text-xs font-semibold">LinkedIn</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                    Trois semaines de travail aboutissent aujourd'hui : notre
                    espace d'équipe est ouvert. Ce qui a pris le plus de temps
                    n'est pas le code, mais les choix…
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-field bg-canvas px-2 py-1 text-[11px] font-medium text-ink-soft">
                    <Copy size={12} />
                    Copier
                  </span>
                </div>

                <div className="rounded-field border border-line bg-base-100 p-3.5">
                  <div className="flex items-center gap-2 text-ink">
                    <XMark className="size-4" />
                    <span className="text-xs font-semibold">X</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                    Trois semaines de travail. Notre espace d'équipe est
                    ouvert. Le plus long a été de choisir quoi ne pas faire.
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-field bg-canvas px-2 py-1 text-[11px] font-medium text-ink-soft">
                    <Copy size={12} />
                    Copier
                  </span>
                </div>
              </div>
            </Card>
          </Reveal>
          </div>
        </div>
      </section>

      {/* Étapes -------------------------------------------------------------- */}
      <section
        id="comment-ca-marche"
        aria-labelledby="titre-etapes"
        className="scroll-mt-20 border-t border-line bg-surface/75"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <Reveal>
            <p className="section-kicker">Le geste est simple</p>
            <h2
              id="titre-etapes"
              className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
            >
              Comment ça marche
            </h2>
            <p className="mt-2 max-w-2xl text-ink-soft">
              Trois gestes, pas un de plus.
            </p>
          </Reveal>

          <ol className="mt-10 grid gap-6 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title}>
                <Reveal delay={index * 90}>
                  <Card className="h-full rounded-[1rem] border-transparent bg-canvas/70 p-5 shadow-none transition duration-200 hover:-translate-y-1 hover:border-line hover:bg-surface hover:shadow-soft">
                    <span className="grid size-9 place-items-center rounded-field bg-brand-soft text-brand-light">
                      <step.icon size={18} />
                    </span>
                    <p className="mt-4 text-xs font-medium text-ink-mute">
                      {String(index + 1).padStart(2, '0')}
                    </p>
                    <h3 className="mt-1 font-display text-base font-semibold text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                      {step.description}
                    </p>
                  </Card>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Bénéfices ----------------------------------------------------------- */}
      <section
        aria-labelledby="titre-benefices"
        className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20"
      >
        <Reveal>
          <p className="section-kicker">Pensé pour ton rythme</p>
          <h2
            id="titre-benefices"
            className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            Ce que tu obtiens
          </h2>
        </Reveal>

        <ul className="mt-10 grid gap-8 sm:grid-cols-3">
          {benefits.map((benefit, index) => (
            <li key={benefit.title}>
              <Reveal delay={index * 90}>
                <span className="grid size-9 place-items-center rounded-field bg-brand-soft text-brand-light shadow-[0_0_0_6px_rgb(238_231_242_/_0.55)]">
                  <Check size={18} />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-ink">
                  {benefit.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                  {benefit.description}
                </p>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      {/* Appel final --------------------------------------------------------- */}
      <section
        aria-labelledby="titre-cta"
        className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6"
      >
        <Reveal>
          <div className="rounded-[1.5rem] bg-primary px-6 py-10 text-center shadow-[0_22px_60px_rgb(51_19_68_/_0.22)] sm:px-12 sm:py-14">
            <h2
              id="titre-cta"
              className="font-display text-2xl font-semibold tracking-tight text-primary-content sm:text-3xl"
            >
              Prêt à écrire ton premier post ?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-primary-content/85 sm:text-base">
              Crée ton compte, écris une idée, récupère tes deux versions.
            </p>
            <div className="mt-7 flex justify-center">
              <Link
                to="/join"
                className={cn(buttonStyles({ size: 'lg', variant: 'outline' }))}
              >
                Rejoins-nous
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
