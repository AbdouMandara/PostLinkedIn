import { forwardRef, type InputHTMLAttributes } from 'react'
import { fieldStyles } from './fieldStyles'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Met le champ en erreur (filet + anneau rouges, `aria-invalid`). */
  invalid?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid = false, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={fieldStyles({ invalid, className })}
      {...props}
    />
  )
})
