import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  convertMillimetersToTwip,
} from 'docx'

type Block = Paragraph | Table

const PAGE_MARGIN = { top: 20, right: 20, bottom: 20, left: 25 }
const CONTENT_WIDTH = convertMillimetersToTwip(210 - PAGE_MARGIN.left - PAGE_MARGIN.right)

const BLOCK_TAGS = new Set([
  'P',
  'DIV',
  'TABLE',
  'UL',
  'OL',
  'LI',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'BLOCKQUOTE',
  'SECTION',
])

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
const NO_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
  insideHorizontal: NO_BORDER,
  insideVertical: NO_BORDER,
}

const pxToTwip = (px: number) => Math.round(px * 15)
const pxToHalfPoint = (px: number) => Math.round(px * 1.5)

function isBlock(node: Node): node is HTMLElement {
  return node instanceof HTMLElement && BLOCK_TAGS.has(node.tagName)
}

function alignmentOf(element: HTMLElement) {
  switch (getComputedStyle(element).textAlign) {
    case 'center':
      return AlignmentType.CENTER
    case 'right':
    case 'end':
      return AlignmentType.RIGHT
    case 'justify':
      return AlignmentType.JUSTIFIED
    default:
      return AlignmentType.LEFT
  }
}

function collectRuns(node: Node, runs: TextRun[], pendingBreak: { value: number }) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = (node.textContent ?? '').replace(/\s+/g, ' ')
    if (!text) return
    const parent = node.parentElement
    const style = parent ? getComputedStyle(parent) : null
    runs.push(
      new TextRun({
        text,
        bold: style ? Number(style.fontWeight) >= 600 : false,
        italics: style?.fontStyle === 'italic',
        underline: style?.textDecorationLine.includes('underline') ? {} : undefined,
        size: style ? pxToHalfPoint(parseFloat(style.fontSize)) : undefined,
        break: pendingBreak.value || undefined,
      }),
    )
    pendingBreak.value = 0
    return
  }
  if (node instanceof HTMLBRElement) {
    pendingBreak.value += 1
    return
  }
  node.childNodes.forEach((child) => collectRuns(child, runs, pendingBreak))
}

function hasText(nodes: Node[]) {
  return nodes.some((node) => node.textContent?.trim())
}

function paragraphFrom(container: HTMLElement, nodes: Node[]) {
  const style = getComputedStyle(container)
  const runs: TextRun[] = []
  const pendingBreak = { value: 0 }
  nodes.forEach((node) => collectRuns(node, runs, pendingBreak))
  const filled = hasText(nodes)
  const height = container.getBoundingClientRect().height
  return new Paragraph({
    children: filled ? runs : [],
    alignment: alignmentOf(container),
    spacing: {
      before: pxToTwip(parseFloat(style.marginTop) || 0),
      after: filled
        ? pxToTwip(parseFloat(style.marginBottom) || 0)
        : pxToTwip(Math.max(height - 20, 0)),
    },
  })
}

function tableFrom(table: HTMLTableElement): Table {
  const rows = Array.from(table.rows)
  const firstCells = rows[0] ? Array.from(rows[0].cells) : []
  const tableWidth = table.getBoundingClientRect().width || 1
  const columnWidths = firstCells.map((cell) =>
    Math.round((cell.getBoundingClientRect().width / tableWidth) * CONTENT_WIDTH),
  )

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths,
    borders: NO_BORDERS,
    rows: rows.map(
      (row) =>
        new TableRow({
          children: Array.from(row.cells).map((cell, index) => {
            const children = blocksFrom(cell)
            return new TableCell({
              width: { size: columnWidths[index] ?? 0, type: WidthType.DXA },
              borders: NO_BORDERS,
              children: children.length > 0 ? children : [new Paragraph('')],
            })
          }),
        }),
    ),
  })
}

function blocksFrom(container: HTMLElement): Block[] {
  if (container instanceof HTMLTableElement) return [tableFrom(container)]

  const children = Array.from(container.childNodes)
  if (!children.some(isBlock)) {
    return [paragraphFrom(container, children)]
  }

  const blocks: Block[] = []
  let inline: Node[] = []
  const flush = () => {
    if (hasText(inline)) blocks.push(paragraphFrom(container, inline))
    inline = []
  }
  for (const child of children) {
    if (isBlock(child)) {
      flush()
      blocks.push(...blocksFrom(child))
    } else {
      inline.push(child)
    }
  }
  flush()
  return blocks
}

export async function htmlToDocx(root: HTMLElement) {
  const document = new Document({
    styles: {
      default: {
        document: {
          run: { font: 'Times New Roman', size: 26 },
          paragraph: { spacing: { line: 312 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
            },
            margin: {
              top: convertMillimetersToTwip(PAGE_MARGIN.top),
              right: convertMillimetersToTwip(PAGE_MARGIN.right),
              bottom: convertMillimetersToTwip(PAGE_MARGIN.bottom),
              left: convertMillimetersToTwip(PAGE_MARGIN.left),
            },
          },
        },
        children: blocksFrom(root),
      },
    ],
  })
  return Packer.toBlob(document)
}
