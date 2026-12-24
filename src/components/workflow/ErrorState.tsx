import { Alert, Button, Card } from '@/components/ui'
import { AppIcon } from '@/components/icons'

export interface ErrorStateProps {
  title?: string
  message?: string
  onRetry?: () => void
}

export function ErrorState({ title = 'Data belum dapat dimuat', message = 'Terjadi kendala saat memuat data. Silakan coba lagi.', onRetry }: ErrorStateProps) {
  return (
    <Card className="grid justify-items-start gap-4 border-red-200 bg-red-50/30">
      <Alert tone="error" title={title}><span>{message}</span></Alert>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <AppIcon name="refresh" aria-hidden="true" className="size-4" />
          Coba lagi
        </Button>
      )}
    </Card>
  )
}
