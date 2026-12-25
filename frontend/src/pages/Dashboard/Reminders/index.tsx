import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useCheckDueNotificationsMutation } from '../../../clients/adminNotificationApi'
import { showError } from '../../../helpers/alerts'
import Button from '../../../components/common/Button'
import PageHeader from '../../../components/common/PageHeader'
import NotificationActions from '../../../components/DashboardComponents/RemindersComponents/NotificationActions'
import NotificationsList from '../../../components/DashboardComponents/RemindersComponents/NotificationsList'
import ReminderFormModal from '../../../components/DashboardComponents/RemindersComponents/ReminderFormModal'
import RemindersList from '../../../components/DashboardComponents/RemindersComponents/RemindersList'
import RemindersTabs, { type RemindersTab } from '../../../components/DashboardComponents/RemindersComponents/RemindersTabs'
import ReminderStats from '../../../components/DashboardComponents/RemindersComponents/ReminderStats'
import { getErrorMessage } from '../../../store'

export default function RemindersPage() {
  // In the address, so the bell can open the notifications directly.
  const [params, setParams] = useSearchParams()
  const tab: RemindersTab = params.get('tab') === 'notifications' ? 'notifications' : 'reminders'
  const [addOpen, setAddOpen] = useState(false)
  const [checkDue, { isLoading: isChecking }] = useCheckDueNotificationsMutation()

  const handleCheck = async () => {
    try {
      await checkDue().unwrap()
    } catch (error) {
      showError(getErrorMessage(error))
    }
  }

  const showTab = (newTab: RemindersTab) => {
    setParams(newTab === 'notifications' ? { tab: newTab } : {}, { replace: true })
    // Opening the notifications also creates the ones that became due since the last check.
    if (newTab === 'notifications') {
      void handleCheck()
    }
  }

  return (
    <>
      <PageHeader
        title="Reminders & Notifications"
        description="Track client reminders and daily admin notifications."
        action={
          <Button onClick={() => setAddOpen(true)}>
            <Plus size={16} /> New Reminder
          </Button>
        }
      />
      <ReminderStats />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3.5">
        <RemindersTabs value={tab} onChange={showTab} />
        {tab === 'notifications' && <NotificationActions isChecking={isChecking} onCheck={handleCheck} />}
      </div>
      {tab === 'reminders' ? <RemindersList /> : <NotificationsList />}
      <ReminderFormModal open={addOpen} reminder={null} onClose={() => setAddOpen(false)} />
    </>
  )
}
