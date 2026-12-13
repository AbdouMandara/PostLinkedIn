import { Link } from 'react-router-dom'
import { buttonStyles } from '../components/ui/buttonStyles'
import { cn } from '../lib/cn'

/** Route inconnue — `*`. Rendue dans le layout public ou dans `/app/*`. */
export default function NotFoundPage() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-20 text-center sm:px-6">
      <p
        aria-hidden="true"
        className="font-display text-6xl font-semibold tracking-tight text-brand-soft"
      >
        404
      </p>
      <h1 className="mt-4 font-display text-2xl font-semibold text-ink">
        Page introuvable
      </h1>
      <p className="mt-2 text-ink-soft">
        Cette page n'existe pas ou a été déplacée.
      </p>
      <Link
        to="/"
        className={cn(buttonStyles({ variant: 'outline' }), 'mt-8')}
      >
        Retour à l'accueil
      </Link>
    </div>
  )
}
