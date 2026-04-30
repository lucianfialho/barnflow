# Board Components — Origin

**Issue**: #2 — PRP-02: The Board — Kanban com Horse Cards & Drag-and-Drop
**Specialist**: frontend-dev
**Date**: 2026-04-30

## Request
4-column Kanban board with drag-and-drop (touch + desktop), horse cards, role-based drag permissions, optimistic updates, conflict toasts.

## Key decisions
- @dnd-kit chosen for native touch support without extra config vs react-beautiful-dnd
- `expected_status` optimistic concurrency pattern avoids stale reads causing silent overwrites
- DndContext omitted entirely for professional role (not just disabled) for cleaner logic
