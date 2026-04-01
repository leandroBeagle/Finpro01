import { useApp } from '../../contexts/AppContext'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Wallet, ArrowLeftRight, FileDown, FileUp,
  CreditCard, TrendingUp, Target, Tags, BarChart3, Settings,
  ChevronLeft, ChevronRight, Sparkles, FileCheck, Landmark, Users
} from 'lucide-react'

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/contas', icon: Wallet, label: 'Contas' },
  { path: '/movimentacoes', icon: ArrowLeftRight, label: 'Movimentações' },
  { path: '/pagar', icon: FileDown, label: 'Contas a pagar' },
  { path: '/receber', icon: FileUp, label: 'Contas a receber' },
  { path: '/cartoes', icon: CreditCard, label: 'Cartões' },
  { path: '/investimentos', icon: TrendingUp, label: 'Investimentos' },
  { path: '/metas', icon: Target, label: 'Metas' },
  { path: '/orcamento', icon: Landmark, label: 'Orçamento' },
  { path: '/contatos', icon: Users, label: 'Contatos' },
  { path: '/categorias', icon: Tags, label: 'Categorias' },
  { path: '/relatorios', icon: BarChart3, label: 'Relatórios' },
  { path: '/conciliacao', icon: FileCheck, label: 'Conciliação' },
  { path: '/configuracoes', icon: Settings, label: 'Configurações' },
]

export default function Sidebar() {
  const { sidebarOpen, toggleSidebar } = useApp()
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <aside
      className="fixed left-0 top-0 h-screen z-40 flex flex-col transition-all duration-300 ease-out"
      style={{
        width: sidebarOpen ? 260 : 72,
        background: 'var(--surface-0)',
        borderRight: '1px solid var(--border-default)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 flex-shrink-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'var(--brand-gradient)' }}
        >
          <Sparkles size={18} className="text-white" />
        </div>
        {sidebarOpen && (
          <span className="text-lg font-bold tracking-tight gradient-text whitespace-nowrap overflow-hidden">
            FinPro
          </span>
        )}
      </div>

      {/* Divider */}
      <div className="mx-4 h-px" style={{ background: 'var(--border-default)' }} />

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5 overflow-y-auto overflow-x-hidden">
        {navItems.map(item => {
          const isActive = location.pathname === item.path
          const Icon = item.icon
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`sidebar-item ${isActive ? 'active' : ''}`}
              title={!sidebarOpen ? item.label : undefined}
              style={!sidebarOpen ? { justifyContent: 'center', padding: '10px' } : {}}
            >
              <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} className="flex-shrink-0" />
              {sidebarOpen && (
                <span className="whitespace-nowrap overflow-hidden">{item.label}</span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Collapse toggle */}
      <div className="px-3 py-3 flex-shrink-0" style={{ borderTop: '1px solid var(--border-default)' }}>
        <button
          onClick={toggleSidebar}
          className="sidebar-item w-full"
          style={!sidebarOpen ? { justifyContent: 'center', padding: '10px' } : {}}
        >
          {sidebarOpen ? (
            <>
              <ChevronLeft size={20} strokeWidth={1.8} className="flex-shrink-0" />
              <span className="whitespace-nowrap">Recolher menu</span>
            </>
          ) : (
            <ChevronRight size={20} strokeWidth={1.8} className="flex-shrink-0" />
          )}
        </button>
      </div>
    </aside>
  )
}
