import { useEffect, useRef } from 'react'
import { AppIcon } from '@/components/icons'
import { Button } from '@/components/ui'

interface Props {
  labels: [string, string, string]
  step: number
}

export function SubmissionSteps({ labels, step }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const previous = useRef(step)
  useEffect(() => {
    if (step !== previous.current) {
      previous.current = step
      heading.current?.focus()
      heading.current?.parentElement?.scrollIntoView({ block: 'nearest' })
    }
  }, [step])
  return (
    <div>
      <ol className="submission-steps" aria-label="Langkah pengajuan">
        {labels.map((label, index) => (
          <li key={label} aria-current={step === index ? 'step' : undefined} data-done={step > index}>
            <span>
              {step > index ? <AppIcon name="check" aria-hidden="true" className="size-5" /> : index + 1}
            </span>
            {label}
          </li>
        ))}
      </ol>
      <h2 className="sr-only" tabIndex={-1} ref={heading}>
        Langkah {step + 1} dari 3. {labels[step]}
      </h2>
    </div>
  )
}

export function SubmissionActions({
  step,
  back,
  busy,
  label,
  disabled,
}: {
  step: number
  back: () => void
  busy: boolean
  label: string
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {step > 0 && (
        <Button variant="outline" onClick={back} disabled={busy}>
          Kembali
        </Button>
      )}
      <Button type="submit" loading={busy} disabled={disabled}>
        {step === 2 ? label : 'Lanjutkan'} <AppIcon name="arrow-right" className="size-4" aria-hidden="true" />
      </Button>
    </div>
  )
}

export function SubmissionReview({ fields }: { fields: Record<string, string> }) {
  return (
    <dl className="grid gap-4 rounded-2xl bg-plum-50 p-5">
      {Object.entries(fields).map(([key, value]) => (
        <div key={key} className="min-w-0">
          <dt className="font-bold text-primary">{key}</dt>
          <dd className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{value.trim() || 'Tidak diisi'}</dd>
        </div>
      ))}
    </dl>
  )
}
