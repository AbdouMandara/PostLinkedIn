import { useEffect, useRef, useState, type ComponentType } from 'react'
import { Link } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Copy } from '@getpapillon/papicons'
import { LinkedinMark, XMark } from '../components/brand/Marks'
import { PageHeader } from '../components/PageHeader'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field } from '../components/ui/Field'
import { Textarea } from '../components/ui/Textarea'
import { buttonStyles } from '../components/ui/buttonStyles'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'
import { useCreateAndGenerate } from '../hooks/usePosts'
import { generateAi } from '../services/posts.service'
import { getErrorMessage } from '../lib/api'
import {
  createPostSchema,
  type CreatePostValues,
} from '../schemas/post.schema'
import type { AiVersions } from '../types/api'

interface VersionProps {
  title: string
  mark: ComponentType<{ className?: string; title?: string }>
  text: string
}

/** Un des deux blocs « copier-coller » : texte intégral + bouton de copie. */
function Version({
  title,
  mark: Mark,
  text,
  copied,
  failed,
  onCopy,
}: VersionProps & { copied: boolean; failed: boolean; onCopy: () => void }) {
  return (
    <Card role="group" aria-label={title} className="flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Mark className="size-4" />
          {title}
        </span>
        <button
          type="button"
          onClick={onCopy}
          className={buttonStyles({ variant: 'soft', size: 'sm' })}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          <span aria-live="polite">{copied ? 'Copié !' : 'Copier'}</span>
        </button>
      </div>

      <p className="flex-1 whitespace-pre-wrap px-4 py-4 text-sm leading-relaxed text-ink">
        {text}
      </p>

      {failed && (
        <p role="alert" className="px-4 pb-3 text-xs leading-relaxed text-error">
          Copie impossible : sélectionne le texte et copie-le à la main.
        </p>
      )}
    </Card>
  )
}

/**
 * Création de post — `GET /app/create`.
 *
 * Le post est d'abord enregistré, puis ses deux versions IA sont
 * générées. Si la génération échoue, le post est conservé et l'utilisateur
 * peut réessayer sans recréer le post. Rien n'est publié : l'utilisateur
 * copie-colle lui-même.
 */
export default function CreatePostPage() {
  const create = useCreateAndGenerate()
  const { copiedId, failedId, copy } = useCopyToClipboard()

  const [generated, setGenerated] = useState<{
    idea: string
    versions: AiVersions
  } | null>(null)

  /** Post créé mais dont la génération IA a échoué, en attente de retry. */
  const [retryTarget, setRetryTarget] = useState<{
    id: string
    text: string
  } | null>(null)
  const [regenerating, setRegenerating] = useState(false)
  const [retryError, setRetryError] = useState<string | null>(null)

  const headingRef = useRef<HTMLHeadingElement>(null)
  const textRef = useRef<HTMLTextAreaElement | null>(null)
  // Positionne le focus après le basculement formulaire ↔ résultat.
  const focusForm = useRef(false)

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<CreatePostValues>({
    resolver: zodResolver(createPostSchema),
    defaultValues: { text: '' },
  })

  // Compteur de caractères : `useWatch` s'abonne proprement à la valeur,
  // là que `watch()` force le compilateur React à abandonner le composant.
  const idea = useWatch({ control, name: 'text', defaultValue: '' }) ?? ''

  // Le focus suit l'endroit où se trouve l'utilisateur.
  useEffect(() => {
    if (generated) {
      headingRef.current?.focus()
    } else if (focusForm.current) {
      focusForm.current = false
      textRef.current?.focus()
    }
  }, [generated])

  function onSubmit(values: CreatePostValues) {
    create.mutate(values.text, {
      onSuccess: ({ post, result, generationError }) => {
        reset()

        if (result) {
          setGenerated({ idea: values.text, versions: result.versions })
        } else if (generationError) {
          // Le post existe, la génération a échoué : on propose un retry.
          setRetryTarget({ id: post.id, text: values.text })
          setRetryError(getErrorMessage(generationError))
        }
      },
    })
  }

  async function regenerate() {
    if (!retryTarget) return
    setRegenerating(true)
    setRetryError(null)

    try {
      const result = await generateAi(retryTarget.id)
      setGenerated({ idea: retryTarget.text, versions: result.versions })
      setRetryTarget(null)
    } catch (err) {
      setRetryError(getErrorMessage(err))
    } finally {
      setRegenerating(false)
    }
  }

  function startOver() {
    setGenerated(null)
    setRetryTarget(null)
    setRetryError(null)
    reset()
    focusForm.current = true
  }

  const { ref: fieldRef, ...textareaProps } = register('text')

  // Résultat affiché (génération réussie ou post créé en attente de génération).
  const resultView =
    generated ??
    (retryTarget && {
      idea: retryTarget.text,
      versions: { linkedin: '', twitter: '' },
    })

  if (resultView) {
    return (
      <div>
        <PageHeader
          title="Créer un post"
          description="Deux versions à copier-coller : rien n'est publié à ta place."
        />

        <div className="max-w-4xl">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-lg font-semibold tracking-tight text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
          >
            {retryTarget ? "L'idée est enregistrée" : 'Tes deux versions sont prêtes'}
          </h2>

          <Card className="mt-4 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-mute">
              Ton idée
            </p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink">
              {resultView.idea}
            </p>
          </Card>

          {generated ? (
            <>
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <Version
                  title="LinkedIn"
                  mark={LinkedinMark}
                  text={resultView.versions.linkedin}
                  copied={copiedId === 'linkedin'}
                  failed={failedId === 'linkedin'}
                  onCopy={() =>
                    void copy('linkedin', resultView.versions.linkedin)
                  }
                />
                <Version
                  title="X"
                  mark={XMark}
                  text={resultView.versions.twitter}
                  copied={copiedId === 'twitter'}
                  failed={failedId === 'twitter'}
                  onCopy={() =>
                    void copy('twitter', resultView.versions.twitter)
                  }
                />
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={startOver}
                  className={buttonStyles()}
                >
                  Écrire une autre idée
                </button>
                <Link
                  to="/app/history"
                  className={buttonStyles({ variant: 'ghost' })}
                >
                  Voir l’historique
                </Link>
              </div>
            </>
          ) : (
            <>
              {retryError && (
                <p
                  role="alert"
                  className="mt-4 rounded-field bg-error/10 px-3 py-2.5 text-sm text-error"
                >
                  {retryError}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  onClick={regenerate}
                  loading={regenerating}
                  disabled={regenerating}
                >
                  {regenerating ? 'Génération…' : 'Réessayer la génération'}
                </Button>
                <button
                  type="button"
                  onClick={startOver}
                  className={buttonStyles({ variant: 'ghost' })}
                >
                  Écrire une autre idée
                </button>
                <Link
                  to="/app/history"
                  className={buttonStyles({ variant: 'ghost' })}
                >
                  Voir l’historique
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Créer un post"
        description="Écris ton idée : PostBridge en sort deux versions à copier-coller."
      />

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-2xl"
      >
        <Field
          id="text"
          label="Ton idée"
          hint={`${idea.length} / 5000 caractères`}
          error={errors.text?.message}
        >
          <Textarea
            id="text"
            {...textareaProps}
            ref={(node) => {
              fieldRef(node)
              textRef.current = node
            }}
            placeholder="Ce que tu veux dire, à qui, et pourquoi…"
            invalid={Boolean(errors.text)}
            aria-describedby={errors.text ? 'text-error' : 'text-hint'}
          />
        </Field>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button type="submit" loading={create.isPending}>
            {create.isPending ? 'Génération…' : 'Générer les deux versions'}
          </Button>
          <span className="text-xs leading-relaxed text-ink-mute">
            Deux blocs à copier-coller, rien n’est publié à ta place.
          </span>
        </div>

        {create.isError && (
          <p
            role="alert"
            className="mt-4 rounded-field bg-error/10 px-3 py-2.5 text-sm text-error"
          >
            {getErrorMessage(create.error)}
          </p>
        )}
      </form>
    </div>
  )
}
