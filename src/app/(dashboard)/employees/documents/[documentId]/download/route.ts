import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

import { createAdminClient } from "@/lib/supabase/admin"
import { getEmployeeDocument } from "@/lib/employee-documents/queries"

export const dynamic = "force-dynamic"

type Params = Promise<{ documentId: string }>

export async function GET(_request: NextRequest, { params }: { params: Params }) {
  const { documentId } = await params
  const document = await getEmployeeDocument(documentId)
  if (!document) return new Response("Documento no disponible", { status: 404 })

  const admin = createAdminClient()
  const { data, error } = await admin.storage
    .from(document.bucket_id)
    .createSignedUrl(document.storage_path, 60, {
      download: document.file_name,
    })

  if (error || !data?.signedUrl) {
    return new Response(error?.message ?? "No se pudo generar la descarga", { status: 500 })
  }

  return NextResponse.redirect(data.signedUrl)
}
