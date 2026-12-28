import type { SlaLevel, Tahap } from '@/types/domain'
import { AppIcon } from '@/components/icons'
import { formatTanggalJam } from '@/lib/format'
import { AKSI_LABEL, TAHAP_LABEL } from '@/lib/status'
import { SLA_LABEL } from '@/lib/sla'
import { Badge } from '@/components/ui'

export interface TimelineItem {
  key?: string | number
  waktu: string
  aksi: string
  tahap?: Tahap | null
  aktor?: string | null
  actorPeran?: string | null
  catatan?: string | null
  sla?: SlaLevel
}

export interface TimelineProps {
  items: TimelineItem[]
  showActor?: boolean
  showNotes?: boolean
}

export function Timeline({ items, showActor = true, showNotes = true }: TimelineProps) {
  if (!items.length) return <p className="text-sm text-slate-600">Belum ada riwayat tindakan.</p>
  return (
    <ol className="relative space-y-0">
      {items.map((item, index) => {
        const key = item.key ?? `${item.waktu}-${item.aksi}-${index}`
        const isLast = index === items.length - 1
        return (
          <li key={key} className="relative grid grid-cols-[1.9rem_minmax(0,1fr)] gap-3 pb-6 last:pb-0">
            {!isLast && <span aria-hidden="true" className="absolute left-[.7rem] top-6 h-full w-0.5 bg-plum-200" />}
            <span
              className={
                isLast
                  ? 'relative z-10 inline-flex size-6 items-center justify-center rounded-full bg-plum-700 text-white ring-4 ring-plum-100'
                  : 'relative z-10 inline-flex size-6 items-center justify-center rounded-full border border-plum-200 bg-plum-50 text-plum-800 ring-4 ring-white'
              }
            >
              {isLast ? <AppIcon name="check" aria-hidden="true" className="size-4" /> : <AppIcon name="circle" aria-hidden="true" className="size-3.5" />}
            </span>
            <div className="min-w-0 pt-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-bold text-plum-950">{AKSI_LABEL[item.aksi] ?? item.aksi}</h3>
                {item.sla && item.sla !== 'tidak_aktif' && (
                  <Badge tone={item.sla === 'tepat' ? 'green' : item.sla === 'mendekati' ? 'amber' : 'red'}>
                    <AppIcon name="clock" aria-hidden="true" className="size-3" />
                    {SLA_LABEL[item.sla]}
                  </Badge>
                )}
              </div>
              <time dateTime={item.waktu} className="mt-1 block text-sm text-slate-600">{formatTanggalJam(item.waktu)}</time>
              {item.tahap && <p className="mt-1 text-base text-slate-700">Tahap: {TAHAP_LABEL[item.tahap]}</p>}
              {showActor && (item.aktor || item.actorPeran) && (
                <p className="mt-1 text-base text-slate-700">
                  {item.aktor ?? 'Petugas'}
                  {item.actorPeran ? ` — ${item.actorPeran}` : ''}
                </p>
              )}
              {showNotes && item.catatan && (
                <p className="mt-2.5 whitespace-pre-wrap rounded-xl border border-plum-100 bg-plum-50/70 p-3 text-sm leading-6 text-slate-700">
                  {item.catatan}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
