import { useState } from 'react'
import { Pencil, Power, PowerOff, Trash } from 'lucide-react'
import { useDeleteServiceMutation, useGetServicesQuery, useUpdateServiceMutation } from '../../../clients/serviceApi'
import { usePagedSearch } from '../../../hooks/usePagedSearch'
import { getErrorMessage } from '../../../store'
import type { Service } from '../../../types/serviceTypes'
import { confirmDelete, showError, showSuccess } from '../../../helpers/alerts'
import ActiveBadge from '../../common/ActiveBadge'
import IconButton from '../../common/IconButton'
import Input from '../../common/Input'
import ListMessage from '../../common/ListMessage'
import Loader from '../../common/Loader'
import Pagination from '../../common/Pagination'
import Select from '../../common/Select'
import SubServiceNames from './SubServiceNames'

export default function ServicesTable({ onEdit }: { onEdit: (service: Service) => void }) {
  const { page, setPage, searchInput, setSearchInput, search } = usePagedSearch()
  // null = active and inactive.
  const [isActive, setIsActive] = useState<boolean | null>(null)
  const { data: services, isFetching, error } = useGetServicesQuery({ page, search: search || undefined, is_active: isActive ?? undefined })
  const [updateService, { isLoading: isUpdating }] = useUpdateServiceMutation()
  const [deleteService] = useDeleteServiceMutation()

  /** When the only row of the last page leaves the list, that page no longer exists. */
  const leaveEmptyPage = () => {
    if (services?.data.length === 1 && page > 1) {
      setPage(page - 1)
    }
  }

  const handleToggle = async (service: Service) => {
    try {
      await updateService({ service_id: service.service_id, is_active: !service.is_active }).unwrap()
      // With a filter, the service moves to the other list.
      if (isActive !== null) {
        leaveEmptyPage()
      }
      showSuccess(service.is_active ? `"${service.name}" is inactive: new leads cannot choose it` : `"${service.name}" is active again`)
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  const handleDelete = async (service: Service) => {
    const subServices = service.sub_services.length > 0 ? ' and its sub-services' : ''
    if (!(await confirmDelete(`"${service.name}"${subServices} will be permanently deleted.`))) {
      return
    }

    try {
      await deleteService(service.service_id).unwrap()
      leaveEmptyPage()
      showSuccess('Service deleted')
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  return (
    <section aria-label="Services">
      <div className="mb-4 flex flex-wrap gap-3">
        <Input type="search" aria-label="Search services" placeholder="Search by name..." className="sm:max-w-72" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
        <Select
          aria-label="Show"
          className="sm:max-w-44"
          value={isActive === null ? '' : String(isActive)}
          onChange={(event) => {
            setIsActive(event.target.value === '' ? null : event.target.value === 'true')
            setPage(1)
          }}
        >
          <option value="">All services</option>
          <option value="true">Active only</option>
          <option value="false">Inactive only</option>
        </Select>
      </div>

      {error && <ListMessage isError>{getErrorMessage(error)}</ListMessage>}
      {!error && !services && <Loader />}
      {!error && services?.data.length === 0 && <ListMessage>{search || isActive !== null ? 'Nothing found.' : 'No services yet. Add the first one.'}</ListMessage>}

      {!error && services && services.data.length > 0 && (
        <div className="rounded-xl border border-line bg-surface">
          <div className={`overflow-x-auto transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Service</th>
                  <th className="px-4 py-3 font-medium">Sub-services</th>
                  <th className="px-4 py-3 font-medium">State</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {services.data.map((service) => (
                  <tr key={service.service_id} className="border-b border-line last:border-0">
                    <td className="max-w-80 min-w-40 px-4 py-3">
                      <p className="font-medium break-words">{service.name}</p>
                      {service.description && (
                        <p className="line-clamp-2 text-muted" title={service.description}>
                          {service.description}
                        </p>
                      )}
                    </td>
                    <td className="min-w-48 px-4 py-3">
                      <SubServiceNames subServices={service.sub_services} />
                    </td>
                    <td className="px-4 py-3">
                      <ActiveBadge isActive={service.is_active} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <IconButton label={`${service.is_active ? 'Deactivate' : 'Activate'} ${service.name}`} disabled={isUpdating} onClick={() => handleToggle(service)}>
                        {service.is_active ? <PowerOff size={18} /> : <Power size={18} />}
                      </IconButton>
                      <IconButton label={`Delete ${service.name}`} className="hover:text-danger" onClick={() => handleDelete(service)}>
                        <Trash size={18} />
                      </IconButton>
                      <IconButton label={`Edit ${service.name}`} onClick={() => onEdit(service)}>
                        <Pencil size={18} />
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={services.meta} onPageChange={setPage} />
        </div>
      )}
      <p className="mt-3 text-sm text-muted">A service that leads already use cannot be deleted. Deactivate it instead: old leads and deals keep it, and new leads cannot choose it.</p>
    </section>
  )
}
