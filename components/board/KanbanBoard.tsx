'use client'

import { useState, useCallback } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { KanbanColumn } from './KanbanColumn'
import { HorseCard } from './HorseCard'
import { COLUMNS, type Horse, type HorseStatus } from './types'

interface KanbanBoardProps {
  initialHorses: Horse[]
  canDrag: boolean
}

interface ToastState {
  message: string
  id: number
}

export function KanbanBoard({ initialHorses, canDrag }: KanbanBoardProps) {
  const [horses, setHorses] = useState<Horse[]>(initialHorses)
  const [activeHorse, setActiveHorse] = useState<Horse | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const showToast = useCallback((message: string) => {
    const id = Date.now()
    setToast({ message, id })
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 4000)
  }, [])

  function handleDragStart({ active }: DragStartEvent) {
    const horse = horses.find((h) => h.id === active.id)
    if (horse) setActiveHorse(horse)
  }

  async function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveHorse(null)
    if (!over) return

    const horse = horses.find((h) => h.id === active.id)
    if (!horse) return

    // Determine target column: over.id is either a column id or a horse id
    const targetColumnId = COLUMNS.find((c) => c.id === over.id)?.id
      ?? horses.find((h) => h.id === over.id)?.current_status

    if (!targetColumnId || targetColumnId === horse.current_status) return

    const previousStatus = horse.current_status

    // Optimistic update
    setHorses((prev) =>
      prev.map((h) =>
        h.id === horse.id ? { ...h, current_status: targetColumnId as HorseStatus } : h,
      ),
    )

    try {
      const res = await fetch(`/api/horses/${horse.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: targetColumnId, expected_status: previousStatus }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string; current_status?: string }
        // Revert optimistic update
        setHorses((prev) =>
          prev.map((h) =>
            h.id === horse.id
              ? { ...h, current_status: (data.current_status as HorseStatus) ?? previousStatus }
              : h,
          ),
        )
        showToast(data.error ?? 'Failed to move horse')
      }
    } catch {
      // Revert on network error
      setHorses((prev) =>
        prev.map((h) =>
          h.id === horse.id ? { ...h, current_status: previousStatus } : h,
        ),
      )
      showToast('Connection error — move reverted')
    }
  }

  const board = (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {COLUMNS.map((col) => (
        <KanbanColumn
          key={col.id}
          id={col.id}
          label={col.label}
          color={col.color}
          bg={col.bg}
          horses={horses.filter((h) => h.current_status === col.id)}
          canDrag={canDrag}
        />
      ))}
    </div>
  )

  return (
    <div className="relative">
      {/* Hidden keyboard instructions for screen readers */}
      <p id="dnd-instructions" className="sr-only">
        Press Space or Enter to pick up a horse card. Use arrow keys to move it between columns.
        Press Space or Enter to drop, or Escape to cancel.
      </p>

      {canDrag ? (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          {board}
          <DragOverlay>
            {activeHorse && (
              <HorseCard horse={activeHorse} isDragging canDrag={canDrag} />
            )}
          </DragOverlay>
        </DndContext>
      ) : (
        board
      )}

      {/* Toast notification (conflict / error) */}
      {toast && (
        <div
          role="alert"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-lg bg-red-900/90 px-4 py-2 text-sm text-white shadow-lg backdrop-blur"
        >
          {toast.message}
        </div>
      )}
    </div>
  )
}
