import PageHeader from '../../../components/common/PageHeader'
import ChangePasswordForm from '../../../components/DashboardComponents/ProfileComponents/ChangePasswordForm'
import ProfileDetailsForm from '../../../components/DashboardComponents/ProfileComponents/ProfileDetailsForm'

/** The account of the logged-in admin. */
export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile" description="Your name, your login email and your password." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ProfileDetailsForm />
        <ChangePasswordForm />
      </div>
    </>
  )
}
