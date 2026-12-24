import { useState } from 'react'
import { Briefcase, Target, Wrench } from 'lucide-react'
import { useGetClientServicesQuery } from '../../../clients/clientReportApi'
import { useGetDealsQuery } from '../../../clients/dealApi'
import { useGetLeadsQuery } from '../../../clients/leadApi'
import Tabs from '../../common/Tabs'
import ClientReportDeals from './ClientReportDeals'
import ClientReportLeads from './ClientReportLeads'
import ClientReportServices from './ClientReportServices'

type ReportTab = 'deals' | 'leads' | 'services'

/** The client's deals, leads and services. The numbers are of everything, whatever is searched inside a tab. */
export default function ClientReportTabs({ clientId }: { clientId: number }) {
  const [tab, setTab] = useState<ReportTab>('deals')
  const firstPage = { page: 1, client_id: clientId }
  const deals = useGetDealsQuery(firstPage).data?.meta.total
  const leads = useGetLeadsQuery(firstPage).data?.meta.total
  const services = useGetClientServicesQuery(firstPage).data?.meta.total

  return (
    <div className="flex flex-col items-start gap-5">
      <Tabs
        label="Client report sections"
        items={[
          { value: 'deals', label: 'Deals', icon: Briefcase, count: deals },
          { value: 'leads', label: 'Leads', icon: Target, count: leads },
          { value: 'services', label: 'Services', icon: Wrench, count: services },
        ]}
        value={tab}
        onChange={setTab}
      />
      <div className="w-full">
        {tab === 'deals' && <ClientReportDeals clientId={clientId} />}
        {tab === 'leads' && <ClientReportLeads clientId={clientId} />}
        {tab === 'services' && <ClientReportServices clientId={clientId} />}
      </div>
    </div>
  )
}
