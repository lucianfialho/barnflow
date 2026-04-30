# Board Components — Context

**Type**: React Client Components
**Specialist**: frontend-dev
**Last updated**: 2026-04-30

## Purpose
Kanban board for the BarnFlow stable management system. Renders 4 columns (Stall/Turnout/Riding/Treadmill), each containing sortable horse cards. Drag-and-drop uses @dnd-kit with optimistic updates and conflict detection via 409 responses.

## Key dependencies
- `@dnd-kit/core` — DnD context, sensors (Pointer, Touch, Keyboard)
- `@dnd-kit/sortable` — SortableContext and useSortable per card
- `@dnd-kit/utilities` — CSS.Transform helper

## Patterns
- KanbanBoard is the only `'use client'` boundary; KanbanColumn and HorseCard receive props only
- Optimistic update: horses state updated immediately, reverted on API error or 409
- `expected_status` sent with PATCH to enable server-side conflict detection
- professional role: canDrag=false → DndContext not mounted, drag handles not rendered

## Notes
- DragOverlay renders a ghost card while dragging (prevents layout shift)
- Touch sensor has 200ms delay / 8px tolerance to avoid conflicts with scroll
- Keyboard sensor uses sortableKeyboardCoordinates for accessible drag
