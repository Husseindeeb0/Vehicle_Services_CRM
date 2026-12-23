import PageHeader from '../../../components/common/PageHeader'
import DealsTable from '../../../components/DashboardComponents/DealsComponents/DealsTable'

/** All deals: status, invoice sent, expiry date. */
export default function DealsPage() {
  return (
    <>
      <PageHeader title="Deals" description="Services the client agreed to. Every deal comes from a lead, so a new one is added by converting a lead." />
      <DealsTable />
    </>
  )
}
