import "server-only"

import { createReportPdf, type PdfLine } from "./pdf"
import { createXlsxBuffer } from "./xlsx"

export type ExportCell = string | number | null | undefined

export type ExportReport = {
  title: string
  sheetName: string
  organization: string
  filename: string
  columns: string[]
  rows: ExportCell[][]
  subtitle?: string
  summary?: PdfLine[]
}

export function createExcelReport(report: ExportReport): Buffer {
  return createXlsxBuffer(report.sheetName, [report.columns, ...report.rows])
}

export function createPdfReport(report: ExportReport): Buffer {
  return createReportPdf({
    title: report.title,
    organization: report.organization,
    subtitle: report.subtitle,
    generatedAt: new Date().toLocaleString("es-EC"),
    summary: report.summary,
    columns: report.columns,
    rows: report.rows,
    footer: "ALMELLER Workforce OS - documento interno generado desde Supabase",
  })
}

export function exportResponse(report: ExportReport, format: "xlsx" | "pdf"): Response {
  const body = format === "xlsx" ? createExcelReport(report) : createPdfReport(report)
  const extension = format === "xlsx" ? "xlsx" : "pdf"
  const contentType =
    format === "xlsx"
      ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      : "application/pdf"

  return new Response(new Uint8Array(body), {
    headers: {
      "content-type": contentType,
      "content-disposition": `attachment; filename="${report.filename}.${extension}"`,
      "cache-control": "no-store",
    },
  })
}

export function slugDate(): string {
  return new Date().toISOString().slice(0, 10)
}
