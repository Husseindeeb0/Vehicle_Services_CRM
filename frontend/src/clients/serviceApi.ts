import { api } from '../store'

/** ServiceController (ServiceCatalog feature). Its endpoints are added when the feature is built. */
export const serviceApi = api.injectEndpoints({
  endpoints: () => ({}),
})
