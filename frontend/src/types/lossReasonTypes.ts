import type { PageQuery } from './sharedTypes'

export interface LossReason {
  loss_reason_id: number
  name: string
  /** null = the reason fits every service. */
  service_id: number | null
  service_name: string | null
  /** Inactive: newly lost leads cannot choose it, old ones keep it. */
  is_active: boolean
}

export interface LossReasonsQuery extends PageQuery {
  /** The reasons that fit this service: its own, and the ones of all services. */
  service_id?: number
  is_active?: boolean
}

export type LossReasonOptionsQuery = Pick<LossReasonsQuery, 'search' | 'service_id'>

export interface CreateLossReasonRequest {
  name: string
  service_id: number | null
  is_active: boolean
}

/** PATCH: only the fields sent change. */
export interface UpdateLossReasonRequest extends Partial<CreateLossReasonRequest> {
  loss_reason_id: number
}
