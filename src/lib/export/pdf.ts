import "server-only"

export type PdfLine = {
  label: string
  value: string
}

export type PdfReportInput = {
  title: string
  organization: string
  generatedAt: string
  subtitle?: string
  summary?: PdfLine[]
  columns: string[]
  rows: Array<Array<string | number | null | undefined>>
  footer?: string
}

export function createReportPdf(input: PdfReportInput): Buffer {
  const operations: string[] = [
    "BT",
    "/F1 10 Tf",
    "50 816 Td",
    "(ALMELLER) Tj",
    "/F1 7 Tf",
    "82 816 Td",
    "(WORKFORCE OS) Tj",
    "ET",
    "0.8 w",
    "50 808 m 545 808 l S",
    "BT",
    "/F1 18 Tf",
    "50 790 Td",
    `(${escapePdf(input.title)}) Tj`,
    "/F1 9 Tf",
    "0 -18 Td",
    `(${escapePdf(input.organization)}) Tj`,
    "0 -14 Td",
    `(${escapePdf(`Generado: ${input.generatedAt}`)}) Tj`,
    "ET",
    "0.15 w",
    "50 735 m 545 735 l S",
  ]

  let y = 712
  if (input.subtitle) {
    operations.push("BT", "/F1 10 Tf", `50 ${y} Td`, `(${escapePdf(input.subtitle)}) Tj`, "ET")
    y -= 24
  }

  for (const line of input.summary ?? []) {
    operations.push(
      "BT",
      "/F1 9 Tf",
      `50 ${y} Td`,
      `(${escapePdf(line.label)}) Tj`,
      `260 ${y} Td`,
      `(${escapePdf(line.value)}) Tj`,
      "ET"
    )
    y -= 16
  }
  if ((input.summary ?? []).length > 0) y -= 12

  const visibleColumns = input.columns.slice(0, 5)
  const columnX = [50, 155, 260, 365, 470]
  operations.push("BT", "/F1 8 Tf")
  visibleColumns.forEach((column, index) => {
    operations.push(`${columnX[index]} ${y} Td`, `(${escapePdf(truncate(column, 20))}) Tj`)
  })
  operations.push("ET", "0.15 w", `50 ${y - 6} m 545 ${y - 6} l S`)
  y -= 22

  for (const row of input.rows.slice(0, 24)) {
    operations.push("BT", "/F1 8 Tf")
    visibleColumns.forEach((_, index) => {
      operations.push(`${columnX[index]} ${y} Td`, `(${escapePdf(truncate(String(row[index] ?? ""), 22))}) Tj`)
    })
    operations.push("ET")
    y -= 18
    if (y < 82) break
  }

  operations.push(
    "0.15 w",
    "50 72 m 545 72 l S",
    "BT",
    "/F1 8 Tf",
    "50 54 Td",
    `(${escapePdf(input.footer ?? "ALMELLER Workforce OS - reporte interno")}) Tj`,
    "ET"
  )

  return buildPdf(operations.join("\n"))
}

export function createPayrollPdf(input: {
  title: string
  subtitle: string
  employee: string
  period: string
  lines: PdfLine[]
  footer: string
}): Buffer {
  const leftLines = input.lines.filter((_, index) => index % 2 === 0)
  const rightLines = input.lines.filter((_, index) => index % 2 === 1)
  const operations: string[] = [
    "BT",
    "/F1 10 Tf",
    "50 812 Td",
    "(ALMELLER) Tj",
    "/F1 7 Tf",
    "82 812 Td",
    "(WORKFORCE OS) Tj",
    "ET",
    "0.8 w",
    "50 804 m 545 804 l S",
    "BT",
    "/F1 18 Tf",
    "50 780 Td",
    `(${escapePdf(input.title)}) Tj`,
    "/F1 10 Tf",
    "0 -20 Td",
    `(${escapePdf(input.subtitle)}) Tj`,
    "0 -28 Td",
    "/F1 12 Tf",
    `(${escapePdf(input.employee)}) Tj`,
    "0 -18 Td",
    `(${escapePdf(`Período: ${input.period}`)}) Tj`,
    "ET",
    "0.15 w",
    "50 700 m 545 700 l S",
  ]

  let y = 670
  for (const line of leftLines.slice(0, 18)) {
    operations.push(
      "BT",
      "/F1 8 Tf",
      `50 ${y} Td`,
      `(${escapePdf(truncate(line.label, 30))}) Tj`,
      `185 ${y} Td`,
      `(${escapePdf(truncate(line.value, 24))}) Tj`,
      "ET"
    )
    y -= 24
  }

  y = 670
  for (const line of rightLines.slice(0, 18)) {
    operations.push(
      "BT",
      "/F1 8 Tf",
      `315 ${y} Td`,
      `(${escapePdf(truncate(line.label, 30))}) Tj`,
      `455 ${y} Td`,
      `(${escapePdf(truncate(line.value, 22))}) Tj`,
      "ET"
    )
    y -= 24
  }

  operations.push(
    "0.15 w",
    "50 92 m 545 92 l S",
    "BT",
    "/F1 8 Tf",
    "50 54 Td",
    `(${escapePdf(input.footer)}) Tj`,
    "ET"
  )

  return buildPdf(operations.join("\n"))
}

function truncate(value: string, length: number): string {
  return value.length > length ? `${value.slice(0, Math.max(0, length - 1))}.` : value
}

function buildPdf(content: string): Buffer {
  const stream = Buffer.from(content, "utf8")
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${content}\nendstream`,
  ]

  const parts: Buffer[] = [Buffer.from("%PDF-1.4\n", "ascii")]
  const offsets: number[] = [0]
  let currentOffset = parts[0].length

  objects.forEach((object, index) => {
    offsets.push(currentOffset)
    const part = Buffer.from(`${index + 1} 0 obj\n${object}\nendobj\n`, "utf8")
    parts.push(part)
    currentOffset += part.length
  })

  const xrefOffset = currentOffset
  const xref = [
    "xref",
    `0 ${objects.length + 1}`,
    "0000000000 65535 f ",
    ...offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n `),
    "trailer",
    `<< /Size ${objects.length + 1} /Root 1 0 R >>`,
    "startxref",
    String(xrefOffset),
    "%%EOF",
  ].join("\n")
  parts.push(Buffer.from(xref, "ascii"))
  return Buffer.concat(parts)
}

function escapePdf(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")
}
