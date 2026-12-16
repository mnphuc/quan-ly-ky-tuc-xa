import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useFormFieldControlProps } from './form-field-context'

export interface SelectOption {
  value: string
  label: string
}

interface SelectInputProps {
  id?: string
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
  'aria-label'?: string
}

export function SelectInput({
  id,
  value,
  onChange,
  options,
  placeholder = 'Chọn...',
  disabled,
  'aria-label': ariaLabel,
}: SelectInputProps) {
  const fieldProps = useFormFieldControlProps(id)

  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger
        id={id}
        className="w-full"
        aria-label={ariaLabel}
        {...fieldProps}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
