import { useCallback, useEffect, useRef, useState } from 'react'
import { AppIcon } from '@/components/icons'
import type { KeyboardEvent, MouseEvent, PointerEvent, ReactNode } from 'react'
import { cn } from './utils'

export interface ScrollRailProps {
  children: ReactNode
  label: string
  hint?: string
  className?: string
}

export function ScrollRail({ children, label, hint = 'Geser kartu atau gunakan tombol panah', className }: ScrollRailProps) {
  const railRef = useRef<HTMLDivElement>(null)
  const dragState = useRef({ active: false, startX: 0, startScroll: 0, moved: false, target: null as HTMLElement | null })
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const [dragging, setDragging] = useState(false)

  const updateControls = useCallback(() => {
    const rail = railRef.current
    if (!rail) return
    setCanPrev(rail.scrollLeft > 4)
    setCanNext(rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 4)
  }, [])

  useEffect(() => {
    const rail = railRef.current
    if (!rail) return
    updateControls()
    rail.addEventListener('scroll', updateControls, { passive: true })
    window.addEventListener('resize', updateControls)
    return () => {
      rail.removeEventListener('scroll', updateControls)
      window.removeEventListener('resize', updateControls)
    }
  }, [updateControls])

  const scrollByPage = (direction: -1 | 1) => {
    const rail = railRef.current
    if (!rail) return
    rail.scrollBy({ left: direction * Math.max(280, rail.clientWidth * 0.8), behavior: 'smooth' })
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    const rail = railRef.current
    if (!rail) return
    dragState.current = { active: true, startX: event.clientX, startScroll: rail.scrollLeft, moved: false, target: event.target as HTMLElement }
    setDragging(true)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rail = railRef.current
    const drag = dragState.current
    if (!rail || !drag.active) return
    const delta = event.clientX - drag.startX
    if (Math.abs(delta) > 5 && !drag.moved) {
      drag.moved = true
      drag.target?.classList.add('drag-rail-click-suppressed')
      rail.setPointerCapture(event.pointerId)
      setDragging(true)
    }
    rail.scrollLeft = drag.startScroll - delta
  }

  const finishDrag = () => {
    if (!dragState.current.active) return
    dragState.current.active = false
    if (dragState.current.moved && dragState.current.target) {
      const target = dragState.current.target
      requestAnimationFrame(() => {
        target.classList.remove('drag-rail-click-suppressed')
      })
    }
    dragState.current.moved = false
    dragState.current.target = null
    setDragging(false)
  }

  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('.drag-rail-click-suppressed')) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      scrollByPage(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      scrollByPage(1)
    }
  }

  const controlClass =
    'inline-flex size-10 items-center justify-center rounded-xl border border-plum-200 bg-white text-plum-800 transition-colors hover:border-plum-300 hover:bg-plum-50 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-teal-800'

  return (
    <div className={cn('min-w-0', className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">{hint}</p>
        <div className="flex shrink-0 gap-2">
          <button type="button" aria-label={`Geser ${label} ke kiri`} className={controlClass} disabled={!canPrev} onClick={() => scrollByPage(-1)}>
            <AppIcon name="arrow-left" aria-hidden="true" className="size-4" />
          </button>
          <button type="button" aria-label={`Geser ${label} ke kanan`} className={controlClass} disabled={!canNext} onClick={() => scrollByPage(1)}>
            <AppIcon name="arrow-right" aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
      <div
        ref={railRef}
        role="region"
        aria-label={label}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerLeave={finishDrag}
        onClickCapture={onClickCapture}
        onDragStart={(event) => event.preventDefault()}
        onKeyDown={onKeyDown}
        className={cn(
          'drag-rail -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-3 pt-1',
          dragging && 'is-dragging',
        )}
      >
        {children}
      </div>
    </div>
  )
}
