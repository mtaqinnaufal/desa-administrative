import { Card } from '@/components/ui'
import { formatFieldValue, parseFieldSchema } from '../schema'
import type { JenisSuratRow } from '../types'

interface SuratDataDisplayProps {
  jenisSurat: JenisSuratRow | null | undefined
  data: Record<string, unknown>
}

export function SuratDataDisplay({ jenisSurat, data }: SuratDataDisplayProps) {
  const fields = parseFieldSchema(jenisSurat?.field_schema)

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="mb-4 text-base font-bold text-slate-950">Isian Permohonan</h2>
      {fields.length === 0 ? (
        <p className="text-sm text-slate-600">Tidak ada data tambahan.</p>
      ) : (
        <dl className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <div key={field.key} className={field.type === 'textarea' ? 'sm:col-span-2' : undefined}>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{field.label}</dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm text-slate-900">
                {formatFieldValue(field, data[field.key])}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  )
}
