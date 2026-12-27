import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import MainLayout from './components/layout/MainLayout'
import AlertDialog from './components/common/AlertDialog'
import ErrorBoundary from './components/common/ErrorBoundary'
import Loader from './components/common/Loader'

// Each page is its own file, downloaded the first time it is opened.
const Login = lazy(() => import('./pages/Login'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Clients = lazy(() => import('./pages/Dashboard/Clients'))
const Leads = lazy(() => import('./pages/Dashboard/Leads'))
const Deals = lazy(() => import('./pages/Dashboard/Deals'))
const DealsReport = lazy(() => import('./pages/Dashboard/DealsReport'))
const ServicesReport = lazy(() => import('./pages/Dashboard/ServicesReport'))
const Reminders = lazy(() => import('./pages/Dashboard/Reminders'))
const Reports = lazy(() => import('./pages/Dashboard/Reports'))
const Statuses = lazy(() => import('./pages/Dashboard/Statuses'))
const ServiceCatalog = lazy(() => import('./pages/Dashboard/ServiceCatalog'))
const LossReasons = lazy(() => import('./pages/Dashboard/LossReasons'))
const Profile = lazy(() => import('./pages/Dashboard/Profile'))
const MessageTemplates = lazy(() => import('./pages/Dashboard/MessageTemplates'))

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<Loader layout="screen" />}>
        <Routes>
          <Route path="login" element={<Login />} />

<<<<<<< HEAD
        <Route element={<MainLayout />}>
          <Route index element={<Navigate to="/clients" replace />} />
          <Route path="clients" element={<Clients />} />
          <Route path="leads" element={<Leads />} />
          <Route path="deals" element={<Deals />} />
          <Route path="reminders" element={<Reminders />} />
=======
          <Route element={<MainLayout />}>
            <Route index element={<Navigate to="/clients" replace />} />
            <Route path="clients" element={<Clients />} />
            <Route path="clients/:clientId" element={<ClientDetails />} />
            <Route path="leads" element={<Leads />} />
            <Route path="deals" element={<Deals />} />
            <Route path="reminders" element={<Reminders />} />
>>>>>>> f8df31f1f9a4f0096708a7fb93832edc7ad8a938

            <Route path="reports">
              <Route path="clients" element={<Reports />} />
              <Route path="deals" element={<DealsReport />} />
              <Route path="services" element={<ServicesReport />} />
            </Route>

            <Route path="settings">
              <Route path="statuses" element={<Statuses />} />
              <Route path="services" element={<ServiceCatalog />} />
              <Route path="loss-reasons" element={<LossReasons />} />
              <Route path="message-templates" element={<MessageTemplates />} />
            </Route>

            <Route path="profile" element={<Profile />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
        <AlertDialog />
      </Suspense>
    </ErrorBoundary>
  )
}