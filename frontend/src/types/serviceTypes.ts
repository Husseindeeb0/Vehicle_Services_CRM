export interface SubService {
  sub_service_id: number
  name: string
  is_active: boolean
}

export interface Service {
  service_id: number
  name: string
  description: string | null
  /** Inactive: new leads cannot choose it, old leads and deals keep it. */
  is_active: boolean
  /** An empty list when the service has none. */
  sub_services: SubService[]
}

export interface ServicesQuery {
  page?: number
  search?: string
  is_active?: boolean
}

export type ServiceOptionsQuery = Pick<ServicesQuery, 'search' | 'is_active'>

export interface SubServiceOptionsQuery {
  service_id: number
  search: string
}

/** null = a new one. */
export interface SubServiceRequest {
  sub_service_id: number | null
  name: string
  is_active: boolean
}

export interface CreateServiceRequest {
  name: string
  description: string | null
  is_active: boolean
  sub_services: SubServiceRequest[]
}

/** PATCH: only the fields sent change. sub_services is the whole new list: the ones left out are removed. */
export interface UpdateServiceRequest extends Partial<CreateServiceRequest> {
  service_id: number
}
