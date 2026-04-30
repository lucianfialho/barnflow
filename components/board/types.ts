export type HorseStatus = 'stall' | 'turnout' | 'riding' | 'treadmill'

export interface Horse {
  id: string
  name: string
  breed: string | null
  photo_url: string | null
  current_status: HorseStatus
  color_tag: string | null
  has_alert: boolean
  created_at: string
}

export const COLUMNS: Array<{ id: HorseStatus; label: string; color: string; bg: string }> = [
  { id: 'stall', label: 'Stall', color: 'text-slate-400', bg: 'bg-slate-800/50' },
  { id: 'turnout', label: 'Turnout', color: 'text-emerald-400', bg: 'bg-emerald-950/40' },
  { id: 'riding', label: 'Riding', color: 'text-blue-400', bg: 'bg-blue-950/40' },
  { id: 'treadmill', label: 'Treadmill', color: 'text-orange-400', bg: 'bg-orange-950/40' },
]
