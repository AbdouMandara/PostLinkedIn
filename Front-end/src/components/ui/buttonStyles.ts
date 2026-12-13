import { cn } from '../../lib/cn'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'soft'
  | 'outline'
  | 'ghost'
  | 'danger'

export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonStyleOptions {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

const base =
  'inline-flex items-center justify-center gap-2 rounded-field font-medium whitespace-nowrap select-none ' +
  'transition duration-150 ease-out ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 ' +
  'motion-safe:active:scale-[0.98] ' +
  'disabled:pointer-events-none disabled:opacity-50'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-content shadow-soft hover:bg-primary/90',
  secondary: 'bg-secondary text-secondary-content hover:bg-secondary/90',
  soft: 'bg-brand-soft text-brand-strong hover:bg-brand/10',
  outline:
    'border border-line bg-base-100 text-ink hover:border-ink-mute/60 hover:bg-surface-1',
  ghost: 'text-ink-soft hover:bg-surface-1 hover:text-ink',
  danger: 'bg-error text-error-content hover:bg-error/90',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
}

/** Classes communes à `<Button>` et aux liens-boutons (routes, étapes 4+). */
export function buttonStyles({
  variant = 'primary',
  size = 'md',
  loading = false,
}: ButtonStyleOptions = {}): string {
  return cn(base, variants[variant], sizes[size], loading && 'cursor-wait')
}
