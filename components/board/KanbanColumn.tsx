import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { HorseCard } from './HorseCard'
import type { Horse, HorseStatus } from './types'

interface SortableHorseCardProps {
  horse: Horse
  canDrag: boolean
}

function SortableHorseCard({ horse, canDrag }: SortableHorseCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: horse.id,
    disabled: !canDrag,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style}>
      <HorseCard
        horse={horse}
        isDragging={isDragging}
        canDrag={canDrag}
        dragHandleProps={canDrag ? { ...attributes, ...listeners } : undefined}
      />
    </div>
  )
}

interface KanbanColumnProps {
  id: HorseStatus
  label: string
  color: string
  bg: string
  horses: Horse[]
  canDrag: boolean
}

export function KanbanColumn({ id, label, color, bg, horses, canDrag }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id })

  return (
    <section
      aria-label={`${label} — ${horses.length} horse${horses.length !== 1 ? 's' : ''}`}
      className={`flex flex-col gap-2 rounded-2xl p-3 transition-colors ${bg} ${
        isOver ? 'ring-2 ring-blue-500/40' : ''
      }`}
    >
      {/* Column header */}
      <div className="flex items-center justify-between px-1 pb-1">
        <h2 className={`text-sm font-semibold ${color}`}>{label}</h2>
        <span className="rounded-full bg-slate-700/60 px-2 py-0.5 text-xs text-slate-400">
          {horses.length}
        </span>
      </div>

      {/* Cards */}
      <div ref={setNodeRef} className="flex min-h-[120px] flex-col gap-2">
        <SortableContext items={horses.map((h) => h.id)} strategy={verticalListSortingStrategy}>
          {horses.map((horse) => (
            <SortableHorseCard key={horse.id} horse={horse} canDrag={canDrag} />
          ))}
        </SortableContext>

        {horses.length === 0 && (
          <p className="flex flex-1 items-center justify-center text-xs text-slate-600 select-none">
            No horses here
          </p>
        )}
      </div>
    </section>
  )
}
