import { Link } from 'react-router-dom'
import { BrandMark } from '../components/ui/Logo'
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton'
import { useGoogleLogin } from '../hooks/useSession'
import { getErrorMessage } from '../lib/api'

/**
 * Page « Rejoins-nous » — `GET /join`.
 *
 * Connexion via Google uniquement : le jeton est envoyé à
 * `/api/v1/auth/oauth/google/` et vérifié côté serveur. Dès la réponse,
 * la session est mise en cache et `RedirectIfAuth` bascule vers /app.
 */
export default function JoinPage() {
  const googleLogin = useGoogleLogin()

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-14 sm:px-6 sm:py-20">
      <div className="rounded-box border border-line bg-base-100 p-6 shadow-soft sm:p-8">
        <div className="flex flex-col items-center text-center">
          <BrandMark className="size-11" />
          <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-ink">
            Rejoins-nous
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Connecte-toi avec Google pour créer tes posts et retrouver ton
            historique.
          </p>
        </div>

        <div className="mt-7">
          <GoogleSignInButton
            onCredential={(credential) => googleLogin.mutate(credential)}
          />
        </div>

        {googleLogin.isError && (
          <p
            role="alert"
            className="mt-4 rounded-field bg-error/10 px-3 py-2.5 text-center text-sm text-error"
          >
            {getErrorMessage(googleLogin.error)}
          </p>
        )}

        <p className="mt-6 text-center text-xs leading-relaxed text-ink-mute">
          Aucun mot de passe : PostBridge s'appuie uniquement sur ton compte
          Google.
        </p>
      </div>

      <Link
        to="/"
        className="mt-6 text-center text-sm text-ink-soft transition duration-150 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
      >
        Retour à l'accueil
      </Link>
    </div>
  )
}
