export type StatusType = 'client' | 'lead' | 'deal'

/** Statuses the backend relies on: they can only be renamed and recolored. */
export type StatusKey = 'blocked' | 'won' | 'lost' | 'cancelled'

export interface Status {
  status_id: number
  type: StatusType
  name: string
  /** Hexadecimal, such as #22C55E. */
  color: string | null
  /** null = an ordinary status. */
  system_key: StatusKey | null
  /** The status every new client, lead or deal gets. Each type has exactly one. */
  is_default: boolean
}

export interface CreateStatusRequest {
  type: StatusType
  name: string
  color: string | null
  is_default: boolean
}

/** PATCH: only the fields sent change. The type never changes. */
export interface UpdateStatusRequest {
  status_id: number
  name?: string
  color?: string | null
  /** Only true: to change the default, make another status the default. */
  is_default?: true
}

/** A client, lead or deal that has a status. */
export interface StatusRecord {
  /** Its client_id, lead_id or deal_id. */
  record_id: number
  client_name: string
  /** null for clients. */
  service_name: string | null
  /** null for clients, and for leads and deals without a vehicle. */
  plate_number: string | null
}

export interface StatusRecordsQuery {
  status_id: number
  page?: number
  search?: string
}

/** Every record of the deleted status needs a new one: its own from "changes", or the one for all the rest. */
export interface DeleteStatusRequest {
  status_id: number
  replacement_status_id: number | null
  changes: { record_id: number; status_id: number }[]
}
