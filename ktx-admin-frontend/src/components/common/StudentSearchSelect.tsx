import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronDown, X } from 'lucide-react'
import { studentsApi } from '@/api/students'
import { Input } from '@/components/ui/input'
import { useDebounce } from '@/hooks/useDebounce'
import { cn } from '@/lib/utils'
import type { Student } from '@/types'

const RESULT_SIZE = 20

interface StudentSearchSelectProps {
  id?: string
  value: string
  onChange: (value: string, student: Student | null) => void
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
}

function studentLabel(student: Student) {
  return `${student.studentCode} - ${student.fullName}`
}

export function StudentSearchSelect({
  id,
  value,
  onChange,
  placeholder = 'Tìm theo tên hoặc mã sinh viên',
  disabled,
  invalid,
}: StudentSearchSelectProps) {
  const listId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Student | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)

  const keyword = useDebounce(query.trim())
  const { data, isFetching } = useQuery({
    queryKey: ['students', 'search', keyword],
    queryFn: () =>
      studentsApi.list({
        keyword: keyword || undefined,
        page: 0,
        size: RESULT_SIZE,
      }),
    placeholderData: keepPreviousData,
    enabled: open,
  })

  const students = data?.content ?? []
  const current = selected && String(selected.id) === value ? selected : null
  const isSearching = isFetching || query.trim() !== keyword
  const activeStudent = open ? students[activeIndex] : undefined

  const openList = () => {
    if (disabled) return
    setOpen(true)
  }

  const closeList = () => {
    setOpen(false)
    setQuery('')
    setActiveIndex(0)
  }

  const choose = (student: Student) => {
    setSelected(student)
    onChange(String(student.id), student)
    closeList()
  }

  const clear = () => {
    setSelected(null)
    onChange('', null)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        openList()
        return
      }
      setActiveIndex((index) => Math.min(index + 1, students.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      if (open) {
        event.preventDefault()
        if (activeStudent) choose(activeStudent)
      }
    } else if (event.key === 'Escape') {
      if (open) {
        event.stopPropagation()
        closeList()
      }
    } else if (event.key === 'Tab') {
      closeList()
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={(event) => {
        if (!containerRef.current?.contains(event.relatedTarget as Node | null)) {
          closeList()
        }
      }}
    >
      <Input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={
          activeStudent ? `${listId}-${activeStudent.id}` : undefined
        }
        aria-autocomplete="list"
        aria-invalid={invalid || undefined}
        autoComplete="off"
        disabled={disabled}
        className="pr-14"
        placeholder={open && current ? studentLabel(current) : placeholder}
        value={open ? query : current ? studentLabel(current) : ''}
        onFocus={openList}
        onClick={openList}
        onChange={(event) => {
          setQuery(event.target.value)
          setActiveIndex(0)
          openList()
        }}
        onKeyDown={handleKeyDown}
      />
      <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-0.5">
        {current && !disabled && (
          <button
            type="button"
            aria-label="Bỏ chọn sinh viên"
            className="rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
            onMouseDown={(event) => event.preventDefault()}
            onClick={clear}
          >
            <X className="size-4" />
          </button>
        )}
        <ChevronDown className="pointer-events-none size-4 text-muted-foreground" />
      </div>
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full right-0 left-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10"
        >
          {students.length === 0 ? (
            <li className="px-2 py-1.5 text-sm text-muted-foreground">
              {isSearching ? 'Đang tìm kiếm...' : 'Không tìm thấy sinh viên'}
            </li>
          ) : (
            students.map((student, index) => (
              <li
                key={student.id}
                id={`${listId}-${student.id}`}
                role="option"
                aria-selected={String(student.id) === value}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm',
                  index === activeIndex && 'bg-accent text-accent-foreground',
                  String(student.id) === value && 'font-medium',
                )}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(student)}
              >
                <span className="truncate">{student.fullName}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {student.studentCode}
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
