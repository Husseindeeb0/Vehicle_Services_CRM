import { useState } from 'react'
import PageHeader from '../../../components/common/PageHeader'
import ExportServicesButton from '../../../components/DashboardComponents/ServicesReportComponents/ExportServicesButton'
import ServicesReportChart from '../../../components/DashboardComponents/ServicesReportComponents/ServicesReportChart'
import ServicesReportFilters from '../../../components/DashboardComponents/ServicesReportComponents/ServicesReportFilters'
import ServicesReportSummary from '../../../components/DashboardComponents/ServicesReportComponents/ServicesReportSummary'
import ServicesReportTable from '../../../components/DashboardComponents/ServicesReportComponents/ServicesReportTable'
import { getDefaultServicesReportFilters, getServicesReportQuery } from '../../../helpers/servicesReportFilters'

/** The demand and money of the services over time. The totals, the chart, the table and the Excel file use the same filters. */
export default function ServicesReportPage() {
  const [filters, setFilters] = useState(getDefaultServicesReportFilters)
  const query = getServicesReportQuery(filters)

  return (
    <>
      <PageHeader
        title="Services report"
        description="How much each service is asked for, and how much money it brings, over time."
        action={<ExportServicesButton query={query} />}
      />
      <ServicesReportFilters filters={filters} onChange={setFilters} />
      <ServicesReportSummary query={query} />
      <ServicesReportChart query={query} />
      <ServicesReportTable query={query} />
    </>
  )
}
