import { useId, type ReactNode } from 'react'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { FormFieldContext } from './form-field-context'

interface FormFieldProps {
  label: string
  htmlFor?: string
  error?: string
  children: ReactNode
}

export function FormField({ label, htmlFor, error, children }: FormFieldProps) {
  const generatedId = useId()
  const errorId = `${htmlFor ?? generatedId}-error`
  const invalid = Boolean(error)

  return (
    <FormFieldContext.Provider
      value={{ controlId: htmlFor, errorId, invalid }}
    >
      <Field data-invalid={invalid}>
        <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
        {children}
        {error && <FieldError id={errorId}>{error}</FieldError>}
      </Field>
    </FormFieldContext.Provider>
  )
}
