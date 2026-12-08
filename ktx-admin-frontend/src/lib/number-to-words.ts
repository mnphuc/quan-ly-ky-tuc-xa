const DIGITS = [
  'không',
  'một',
  'hai',
  'ba',
  'bốn',
  'năm',
  'sáu',
  'bảy',
  'tám',
  'chín',
]

const UNITS = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ']

function readTriple(value: number, full: boolean) {
  const hundreds = Math.floor(value / 100)
  const tens = Math.floor((value % 100) / 10)
  const ones = value % 10
  const words: string[] = []

  if (full || hundreds > 0) {
    words.push(DIGITS[hundreds], 'trăm')
  }
  if (tens === 0) {
    if (ones > 0) {
      if (words.length > 0) words.push('linh')
      words.push(DIGITS[ones])
    }
    return words
  }
  words.push(tens === 1 ? 'mười' : `${DIGITS[tens]} mươi`)
  if (ones === 1) words.push(tens > 1 ? 'mốt' : 'một')
  else if (ones === 4) words.push(tens > 1 ? 'tư' : 'bốn')
  else if (ones === 5) words.push('lăm')
  else if (ones > 0) words.push(DIGITS[ones])
  return words
}

export function numberToVietnameseWords(input: number) {
  let value = Math.round(Math.abs(input))
  if (value === 0) return 'Không'

  const groups: number[] = []
  while (value > 0) {
    groups.push(value % 1000)
    value = Math.floor(value / 1000)
  }

  const words: string[] = []
  for (let index = groups.length - 1; index >= 0; index--) {
    const group = groups[index]
    if (group === 0) continue
    words.push(...readTriple(group, index < groups.length - 1))
    if (UNITS[index]) words.push(UNITS[index])
  }

  const text = words.join(' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function currencyInWords(value: number | null | undefined) {
  return `${numberToVietnameseWords(value ?? 0)} đồng`
}
