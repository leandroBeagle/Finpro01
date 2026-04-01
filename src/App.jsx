import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppProvider, useApp } from './contexts/AppContext'
import Sidebar from './components/layout/Sidebar'
import TopBar from './components/layout/TopBar'
import NewTransactionModal from './components/ui/NewTransactionModal'
import Dashboard from './pages/Dashboard'
import Accounts from './pages/Accounts'
import Transactions from './pages/Transactions'
import Bills from './pages/Bills'
import Receivables from './pages/Receivables'
import CreditCards from './pages/CreditCards'
import Investments from './pages/Investments'
import Goals from './pages/Goals'
import Categories from './pages/Categories'
import Reports from './pages/Reports'
import Budgeting from './pages/Budgeting'
import Contacts from './pages/Contacts'
import SettingsPage from './pages/Settings'
import Reconciliation from './pages/Reconciliation'
import Login from './pages/Login'
import { Navigate } from 'react-router-dom'

function AppLayout() {
  const { sidebarOpen, isAuthenticated } = useApp()

  if (!isAuthenticated) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    )
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen" style={{ background: 'var(--surface-1)' }}>
        <Sidebar />
        <TopBar />
        <main
          className="pt-16 transition-all duration-300 min-h-screen"
          style={{ marginLeft: sidebarOpen ? 260 : 72 }}
        >
          <div className="p-6 max-w-[1400px] mx-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="/contas" element={<Accounts />} />
              <Route path="/movimentacoes" element={<Transactions />} />
              <Route path="/pagar" element={<Bills />} />
              <Route path="/receber" element={<Receivables />} />
              <Route path="/cartoes" element={<CreditCards />} />
              <Route path="/investimentos" element={<Investments />} />
              <Route path="/metas" element={<Goals />} />
              <Route path="/orcamento" element={<Budgeting />} />
              <Route path="/contatos" element={<Contacts />} />
              <Route path="/categorias" element={<Categories />} />
              <Route path="/relatorios" element={<Reports />} />
              <Route path="/conciliacao" element={<Reconciliation />} />
              <Route path="/configuracoes" element={<SettingsPage />} />
            </Routes>
          </div>
        </main>
        <NewTransactionModal />
      </div>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppLayout />
    </AppProvider>
  )
}
