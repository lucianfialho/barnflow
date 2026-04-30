import type { Horse } from './types'

interface HorseCardProps {
  horse: Horse
  isDragging?: boolean
  canDrag: boolean
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>
}

export function HorseCard({ horse, isDragging, canDrag, dragHandleProps }: HorseCardProps) {
  const initials = horse.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <article
      aria-label={`${horse.name}${horse.breed ? `, ${horse.breed}` : ''}`}
      className={`rounded-xl border border-slate-700/50 bg-slate-900 p-3 shadow-sm transition-shadow ${
        isDragging ? 'shadow-xl ring-2 ring-blue-500/50 opacity-80' : 'hover:shadow-md'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="relative shrink-0">
          {horse.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={horse.photo_url}
              alt={horse.name}
              className="h-10 w-10 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-700 text-sm font-semibold text-slate-300">
              {initials}
            </div>
          )}
          {/* Color tag indicator */}
          {horse.color_tag && (
            <span
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-slate-900"
              style={{ backgroundColor: horse.color_tag }}
              aria-hidden="true"
            />
          )}
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium text-white">{horse.name}</span>
            {horse.has_alert && (
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-red-500"
                aria-label="Health alert"
                role="img"
              />
            )}
          </div>
          {horse.breed && (
            <p className="truncate text-xs text-slate-400">{horse.breed}</p>
          )}
        </div>

        {/* Drag handle — only for users who can drag */}
        {canDrag && (
          <div
            {...dragHandleProps}
            aria-roledescription="draggable"
            aria-describedby="dnd-instructions"
            className="cursor-grab touch-none select-none rounded p-0.5 text-slate-500 hover:text-slate-300 active:cursor-grabbing"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="4" r="1.5" />
              <circle cx="11" cy="4" r="1.5" />
              <circle cx="5" cy="8" r="1.5" />
              <circle cx="11" cy="8" r="1.5" />
              <circle cx="5" cy="12" r="1.5" />
              <circle cx="11" cy="12" r="1.5" />
            </svg>
          </div>
        )}
      </div>
    </article>
  )
}
