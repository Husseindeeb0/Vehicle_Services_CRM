import { useState } from 'react'
import { DollarSign, Hash } from 'lucide-react'
import { useGetServicesReportQuery } from '../../../clients/servicesReportApi'
import { SERVICES_REPORT_RECORDS } from '../../../constants/servicesReportRecords'
import { getServicesChart, type ChartMeasure } from '../../../helpers/servicesChart'
import { getErrorMessage } from '../../../store'
import type { ServicesReportQuery } from '../../../types/reportTypes'
import ListMessage from '../../common/ListMessage'
import Loader from '../../common/Loader'
import Tabs from '../../common/Tabs'
import ServicesBarChart from './ServicesBarChart'

/** How the services go up or down over time, by number or by money. */
export default function ServicesReportChart({ query }: { query: ServicesReportQuery }) {
  const [measure, setMeasure] = useState<ChartMeasure>('count')
  const { data, error, isFetching } = useGetServicesReportQuery(query)
  const { countLabel, amountLabel } = SERVICES_REPORT_RECORDS[query.records]

  if (error) {
    return <ListMessage isError>{getErrorMessage(error)}</ListMessage>
  }
  if (!data) {
    return <Loader />
  }

  const measureLabel = measure === 'count' ? countLabel : amountLabel

  return (
    <section aria-label="Chart" className="mb-5 rounded-xl border border-line bg-surface p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">
          {measureLabel} by {query.period}
        </h2>
        <Tabs
          label="What the chart shows"
          items={[
            { value: 'count', label: countLabel, icon: Hash },
            { value: 'amount', label: amountLabel, icon: DollarSign },
          ]}
          value={measure}
          onChange={setMeasure}
        />
      </div>
      {data.count === 0 ? (
        <p className="py-16 text-center text-sm text-muted">Nothing to show for these filters.</p>
      ) : (
        // The old bars stay visible, dimmed, while the new ones load.
        <div className={`transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
          <ServicesBarChart {...getServicesChart(data, measure)} measure={measure} />
        </div>
      )}
    </section>
  )
}
