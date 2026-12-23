import { Card, Skeleton } from '@/components/ui'

export function DasborSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat data dasbor" className="grid gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="grid gap-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-3 w-44" />
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="grid gap-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-64 w-full" />
        </Card>
        <Card className="grid gap-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-64 w-full" />
        </Card>
      </div>

      <Card className="grid gap-3">
        <Skeleton className="h-5 w-52" />
        <Skeleton className="h-48 w-full" />
      </Card>
    </div>
  )
}
