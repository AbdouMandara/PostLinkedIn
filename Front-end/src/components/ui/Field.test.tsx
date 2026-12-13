import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Field } from './Field'
import { Input } from './Input'
import { Textarea } from './Textarea'

describe('Field', () => {
  it("lie l'étiquette au champ via `htmlFor`/`id`", () => {
    render(
      <Field id="email" label="Adresse e-mail" hint="Jamais partagée">
        <Input id="email" name="email" />
      </Field>,
    )

    const input = screen.getByLabelText('Adresse e-mail')
    expect(input).toHaveAttribute('id', 'email')
    expect(screen.getByText('Jamais partagée')).toBeInTheDocument()
  })

  it("affiche l'erreur en `role=\"alert\"` et masque l'aide", () => {
    render(
      <Field
        id="password"
        label="Mot de passe"
        hint="Au moins 8 caractères"
        error="8 caractères minimum"
      >
        <Input id="password" name="password" invalid />
      </Field>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      '8 caractères minimum',
    )
    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(screen.queryByText('Au moins 8 caractères')).not.toBeInTheDocument()
  })
})

describe('Input', () => {
  it('transmet les attributs natifs et reste contrôlable', () => {
    render(
      <Input
        id="title"
        name="title"
        placeholder="Titre du post"
        defaultValue="Hello"
        aria-describedby="help"
      />,
    )

    const input = screen.getByPlaceholderText('Titre du post')
    expect(input).toHaveValue('Hello')
    expect(input).toHaveAttribute('aria-describedby', 'help')
    expect(input).not.toHaveAttribute('aria-invalid')
  })
})

describe('Textarea', () => {
  it('rend une zone de saisie multipligne avec le style du thème', () => {
    render(<Textarea id="body" name="body" aria-label="Contenu du post" />)

    const textarea = screen.getByLabelText('Contenu du post')
    expect(textarea.tagName.toLowerCase()).toBe('textarea')
    expect(textarea.className).toContain('rounded-field')
    expect(textarea.className).toContain('resize-y')
  })
})
