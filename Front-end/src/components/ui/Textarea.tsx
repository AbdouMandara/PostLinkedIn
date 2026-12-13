import { forwardRef, type TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'
import { fieldStyles } from './fieldStyles'

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Met le champ en erreur (filet + anneau rouges, `aria-invalid`). */
  invalid?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ className, invalid = false, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        aria-invalid={invalid || undefined}
        className={fieldStyles({
          invalid,
          className: cn('min-h-32 resize-y leading-relaxed', className),
        })}
        {...props}
      />
    )
  },
)
