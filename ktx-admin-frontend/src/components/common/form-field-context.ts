import { createContext, useContext } from 'react'

interface FormFieldContextValue {
  controlId?: string
  errorId: string
  invalid: boolean
}

export const FormFieldContext = createContext<FormFieldContextValue | null>(
  null,
)

export function useFormFieldControlProps(id?: string) {
  const field = useContext(FormFieldContext)
  if (!field) return {}
  if (field.controlId && id && field.controlId !== id) return {}
  if (!field.invalid) return {}
  return {
    'aria-invalid': true,
    'aria-describedby': field.errorId,
  } as const
}
