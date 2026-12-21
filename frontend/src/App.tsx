import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

// Each page is its own file, downloaded the first time it is opened.
const Login = lazy(() => import('./pages/Login'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Clients = lazy(() => import('./pages/Dashboard/Clients'))
const ClientDetails = lazy(() => import('./pages/Dashboard/ClientDetails'))
const Leads = lazy(() => import('./pages/Dashboard/Leads'))
const Deals = lazy(() => import('./pages/Dashboard/Deals'))
const Reminders = lazy(() => import('./pages/Dashboard/Reminders'))
const Statuses = lazy(() => import('./pages/Dashboard/Statuses'))
const ServiceCatalog = lazy(() => import('./pages/Dashboard/ServiceCatalog'))
const LossReasons = lazy(() => import('./pages/Dashboard/LossReasons'))
const MessageTemplates = lazy(() => import('./pages/Dashboard/MessageTemplates'))

// Temporary: the dashboard Layout (menu, session check), ErrorBoundary and PageLoader
// will come from components/Shared.
export default function App() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <Routes>
        <Route path="login" element={<Login />} />

        <Route index element={<Navigate to="/clients" replace />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/:clientId" element={<ClientDetails />} />
        <Route path="leads" element={<Leads />} />
        <Route path="deals" element={<Deals />} />
        <Route path="reminders" element={<Reminders />} />

        <Route path="settings">
          <Route path="statuses" element={<Statuses />} />
          <Route path="services" element={<ServiceCatalog />} />
          <Route path="loss-reasons" element={<LossReasons />} />
          <Route path="message-templates" element={<MessageTemplates />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
