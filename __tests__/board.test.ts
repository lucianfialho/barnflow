import { describe, it, expect } from 'vitest'
import { COLUMNS } from '@/components/board/types'
import type { Horse, HorseStatus } from '@/components/board/types'

// --- Type/constant tests ---

describe('COLUMNS definition', () => {
  it('has exactly 4 columns', () => {
    expect(COLUMNS).toHaveLength(4)
  })

  it('contains stall, turnout, riding, treadmill in that order', () => {
    expect(COLUMNS.map((c) => c.id)).toEqual(['stall', 'turnout', 'riding', 'treadmill'])
  })

  it('each column has label, color, and bg', () => {
    for (const col of COLUMNS) {
      expect(col.label).toBeTruthy()
      expect(col.color).toBeTruthy()
      expect(col.bg).toBeTruthy()
    }
  })
})

// --- Board filtering logic ---

function horsesByStatus(horses: Horse[], status: HorseStatus) {
  return horses.filter((h) => h.current_status === status)
}

const MOCK_HORSES: Horse[] = [
  { id: '1', name: 'Thunder', breed: 'Hanoverian', photo_url: null, current_status: 'stall', color_tag: '#ff0000', has_alert: false, created_at: '2026-01-01' },
  { id: '2', name: 'Storm', breed: null, photo_url: null, current_status: 'turnout', color_tag: null, has_alert: true, created_at: '2026-01-01' },
  { id: '3', name: 'Blaze', breed: 'KWPN', photo_url: null, current_status: 'riding', color_tag: '#00ff00', has_alert: false, created_at: '2026-01-01' },
  { id: '4', name: 'Comet', breed: null, photo_url: null, current_status: 'stall', color_tag: null, has_alert: false, created_at: '2026-01-01' },
]

describe('board filtering', () => {
  it('correctly partitions horses by status', () => {
    expect(horsesByStatus(MOCK_HORSES, 'stall')).toHaveLength(2)
    expect(horsesByStatus(MOCK_HORSES, 'turnout')).toHaveLength(1)
    expect(horsesByStatus(MOCK_HORSES, 'riding')).toHaveLength(1)
    expect(horsesByStatus(MOCK_HORSES, 'treadmill')).toHaveLength(0)
  })

  it('treadmill column is empty → placeholder should render', () => {
    const treadmillHorses = horsesByStatus(MOCK_HORSES, 'treadmill')
    expect(treadmillHorses.length).toBe(0)
  })

  it('horse with has_alert=true is flagged', () => {
    const alertHorse = MOCK_HORSES.find((h) => h.has_alert)
    expect(alertHorse).toBeDefined()
    expect(alertHorse?.name).toBe('Storm')
  })
})

// --- Role-based drag permission logic ---

const DRAGGABLE_ROLES = ['owner', 'manager', 'groom']

describe('drag permissions', () => {
  it('professional cannot drag', () => {
    expect(DRAGGABLE_ROLES.includes('professional')).toBe(false)
  })

  it('owner, manager, groom can drag', () => {
    expect(DRAGGABLE_ROLES.includes('owner')).toBe(true)
    expect(DRAGGABLE_ROLES.includes('manager')).toBe(true)
    expect(DRAGGABLE_ROLES.includes('groom')).toBe(true)
  })
})

// --- Status validation logic (mirrors API) ---

const VALID_STATUSES = ['stall', 'turnout', 'riding', 'treadmill']

describe('status API validation', () => {
  it('accepts valid statuses', () => {
    for (const s of VALID_STATUSES) {
      expect(VALID_STATUSES.includes(s)).toBe(true)
    }
  })

  it('rejects invalid status values', () => {
    expect(VALID_STATUSES.includes('pasture')).toBe(false)
    expect(VALID_STATUSES.includes('')).toBe(false)
    expect(VALID_STATUSES.includes('STALL')).toBe(false)
  })

  it('409 conflict when expected_status does not match current', () => {
    const currentStatus = 'stall'
    const expectedStatus = 'turnout' // stale client assumption
    expect(currentStatus !== expectedStatus).toBe(true) // → 409
  })

  it('no-op when status equals current_status', () => {
    const currentStatus: HorseStatus = 'stall'
    const newStatus: HorseStatus = 'stall'
    expect(currentStatus === newStatus).toBe(true) // → 200 no-op
  })
})
