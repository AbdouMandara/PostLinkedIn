import { Link } from 'react-router-dom'
import { ArrowRight } from '@getpapillon/papicons'
import { buttonStyles } from '../components/ui/buttonStyles'

/**
 * Page d'accueil — `GET /`.
 * Coquille : la mise en page complète arrive à l'étape « landing ».
 */
export default function LandingPage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
      <div className="max-w-2xl">
        <p className="inline-flex items-center rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-soft">
          De l'idée à la publication
        </p>

        <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Transforme une idée en posts prêts à publier.
        </h1>

        <p className="mt-5 text-lg leading-relaxed text-ink-soft">
          PostBridge rédige deux versions de ton message — LinkedIn et X —
          à partir d'une simple idée.
        </p>

        <div className="mt-8">
          <Link to="/join" className={buttonStyles({ size: 'lg' })}>
            Rejoins-nous
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  )
}
