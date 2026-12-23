import { useState } from 'react'
import { Plus } from 'lucide-react'
import ServiceFormModal from '../../../components/DashboardComponents/ServiceCatalogComponents/ServiceFormModal'
import ServicesTable from '../../../components/DashboardComponents/ServiceCatalogComponents/ServicesTable'
import Button from '../../../components/Shared/Button'
import PageHeader from '../../../components/Shared/PageHeader'
import type { Service } from '../../../types/serviceTypes'

/** Settings: the services the office offers, with their sub-services. */
export default function ServiceCatalogPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Service | null>(null)

  const openForm = (service: Service | null) => {
    setEditing(service)
    setFormOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Services"
        description="What the office offers. Every lead and deal is for one of these services."
        action={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} /> Add service
          </Button>
        }
      />
      <ServicesTable onEdit={openForm} />
      <ServiceFormModal open={formOpen} service={editing} onClose={() => setFormOpen(false)} />
    </>
  )
}
