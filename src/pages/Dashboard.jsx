import { useApp } from '../contexts/AppContext'
import { KPICard, SectionHeader, StatusBadge, ProgressBar } from '../components/ui/Components'
import {
  Wallet, TrendingUp, TrendingDown, PieChart, ArrowUpRight,
  ArrowDownLeft, Clock, Target, CreditCard, AlertCircle, Landmark
} from 'lucide-react'
import {
  formatCurrency
} from '../data/mockData'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart as RechartsPie, Pie, Cell, AreaChart, Area, CartesianGrid,
  ComposedChart, Line
} from 'recharts'
import { useMemo } from 'react'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card px-3 py-2 text-xs shadow-card" style={{ border: '1px solid var(--border-default)' }}>
      <p className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const {
    activeEntity,
    entities,
    accounts,
    investments,
    transactions,
    bills,
    goals,
    creditCards,
    getEntityBills,
    getEntityGoals,
    getEntityCards,
    getEntityAccounts,
    getEntityInvestments,
    getEntityTransactions,
    getCategoryById,
    budgets,
  } = useApp()

  const entityId = activeEntity
  const monthKey = new Date().toISOString().slice(0, 7)

  const activeAccounts = entityId === 'all' ? accounts : getEntityAccounts(entityId)
  const activeInvestments = entityId === 'all' ? investments : getEntityInvestments(entityId)
  const activeTransactions = entityId === 'all' ? transactions : getEntityTransactions(entityId)

  const balance = activeAccounts.reduce((sum, a) => sum + a.balance, 0)
  const invested = activeInvestments.reduce((sum, i) => sum + i.currentValue, 0)
  const income = activeTransactions
    .filter(t => t.type === 'income' && t.date?.startsWith(monthKey))
    .reduce((sum, t) => sum + t.amount, 0)
  const expenses = activeTransactions
    .filter(t => t.type === 'expense' && t.date?.startsWith(monthKey))
    .reduce((sum, t) => sum + t.amount, 0)
  const patrimony = balance + invested

  const activeBudgets = useMemo(() => {
    return budgets.filter(b => 
      b.month === monthKey && 
      (entityId === 'all' || b.entityId === entityId || b.entityId === 'all')
    )
  }, [budgets, monthKey, entityId])

  const budgetProgress = useMemo(() => {
    const totalBudgeted = activeBudgets.reduce((s, b) => s + b.amount, 0)
    if (totalBudgeted === 0) return null
    return {
      total: totalBudgeted,
      actual: expenses,
      percent: (expenses / totalBudgeted) * 100
    }
  }, [activeBudgets, expenses])

  const barData = useMemo(() => {
    const now = new Date()
    const series = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = d.toISOString().slice(0, 7)
      const label = d.toLocaleDateString('pt-BR', { month: 'short' })
      const monthTx = activeTransactions.filter(t => String(t.date || '').startsWith(key))
      const receitas = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + (Number(t.amount || 0) || 0), 0)
      const despesas = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + (Number(t.amount || 0) || 0), 0)
      series.push({
        month: label,
        receitas,
        despesas,
      })
    }
    return series
  }, [activeTransactions])

  const pieData = useMemo(() => {
    const colors = ['#6C3AFF', '#00D68F', '#FF4757', '#FFAA2C', '#00B8D9', '#9B59B6', '#2ECC71', '#E67E22']
    const rows = activeTransactions.filter(t => t.type === 'expense' && String(t.date || '').startsWith(monthKey))
    const byCategory = new Map()
    rows.forEach(t => {
      const key = t.categoryId || 'uncategorized'
      byCategory.set(key, (byCategory.get(key) || 0) + (Number(t.amount || 0) || 0))
    })

    const items = Array.from(byCategory.entries())
      .map(([categoryId, value]) => {
        const cat = categoryId === 'uncategorized' ? null : getCategoryById(categoryId)
        return {
          categoryId,
          name: cat?.name || 'Sem categoria',
          value,
        }
      })
      .filter(i => i.value > 0)
      .sort((a, b) => b.value - a.value)

    const top = items.slice(0, 6).map((i, idx) => ({ ...i, color: colors[idx % colors.length] }))
    const rest = items.slice(6)
    const restSum = rest.reduce((s, i) => s + i.value, 0)
    if (restSum > 0) {
      top.push({ categoryId: 'others', name: 'Outros', value: restSum, color: '#9CA3AF' })
    }
    return top
  }, [activeTransactions, getCategoryById, monthKey])

  // Bills
  const pendingBills = (entityId === 'all' ? bills : getEntityBills(entityId)).filter(b => b.status === 'pending')
  const upcomingBills = pendingBills.slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4)

  // Goals
  const activeGoals = entityId === 'all'
    ? goals
    : getEntityGoals(entityId)

  // Cards
  const activeCards = entityId === 'all'
    ? creditCards
    : getEntityCards(entityId)

  // Cashflow projection based on bar data
  const cashflowData = barData.map(d => ({
    ...d,
    saldo: d.receitas - d.despesas,
    acumulado: 0
  }))
  let acc = 0
  cashflowData.forEach(d => {
    acc += d.saldo
    d.acumulado = acc
  })

  const entityLabel = entityId === 'all'
    ? 'Consolidado'
    : entities.find(e => e.id === entityId)?.name || ''

  const isPJ = useMemo(() => {
    if (entityId === 'all') return true
    return entities.find(e => e.id === entityId)?.personType === 'PJ'
  }, [entityId, entities])

  const executiveKPIs = useMemo(() => {
    if (!isPJ) return null
    
    // Quick liquidity (current assets / current liabilities)
    // Simplified: balance / pending bills for next 30 days
    const next30Days = new Date()
    next30Days.setDate(next30Days.getDate() + 30)
    const next30Str = next30Days.toISOString().slice(0, 10)
    
    const bills30 = pendingBills.filter(b => b.dueDate <= next30Str).reduce((s, b) => s + b.amount, 0)
    const liquidity = bills30 > 0 ? (balance / bills30) : 10 // Cap at 10 for display

    // Net Margin (Simplified)
    const margin = income > 0 ? ((income - expenses) / income) * 100 : 0

    return { liquidity, margin }
  }, [isPJ, balance, pendingBills, income, expenses])

  const monthLabel = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Dashboard
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
          Visão geral — {entityLabel} — {monthLabel}
        </p>
      </div>

      {/* Executive Indicators (PJ only) */}
      {executiveKPIs && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-slide-up" style={{ animationDelay: '180ms' }}>
          <div className="glass-card p-5 border-l-4 border-emerald-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Margem Líquida</p>
                <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {executiveKPIs.margin.toFixed(1)}%
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                <TrendingUp size={20} />
              </div>
            </div>
            <p className="text-[10px] mt-2 text-muted-foreground">Lucro líquido dividido pela receita total do mês.</p>
          </div>
          
          <div className="glass-card p-5 border-l-4 border-brand-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Liquidez Imediata</p>
                <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {executiveKPIs.liquidity.toFixed(2)}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center text-brand-500">
                <Wallet size={20} />
              </div>
            </div>
            <p className="text-[10px] mt-2 text-muted-foreground">Capacidade de pagar contas dos próximos 30 dias com o saldo atual.</p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        <KPICard
          title="Saldo em contas"
          value={formatCurrency(balance)}
          icon={Wallet}
          color="#6C3AFF"
          trend="up"
          trendValue="+4.2%"
          subtitle="vs mês anterior"
          delay={0}
        />
        <KPICard
          title="Receitas do mês"
          value={formatCurrency(income)}
          icon={ArrowUpRight}
          color="#00D68F"
          trend="up"
          trendValue="+12%"
          subtitle="vs mês anterior"
          delay={60}
        />
        <KPICard
          title="Despesas do mês"
          value={formatCurrency(expenses)}
          icon={ArrowDownLeft}
          color="#FF4757"
          trend="down"
          trendValue="-8%"
          subtitle="vs mês anterior"
          delay={120}
        />
        <KPICard
          title="Patrimônio total"
          value={formatCurrency(patrimony)}
          icon={TrendingUp}
          color="#FFAA2C"
          trend="up"
          trendValue="+6.1%"
          subtitle="contas + investimentos"
          delay={180}
        />
      </div>

      {/* Budget & Alerts Row */}
      {(budgetProgress || upcomingBills.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
          {budgetProgress && (
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Landmark size={18} style={{ color: 'var(--text-muted)' }} />
                  <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Meta de Gastos do Mês</h3>
                </div>
                <span className="text-xs font-bold px-2 py-1 rounded-full" style={{ 
                  background: budgetProgress.percent > 100 ? '#FF475715' : '#6C3AFF15',
                  color: budgetProgress.percent > 100 ? '#FF4757' : '#6C3AFF' 
                }}>
                  {budgetProgress.percent.toFixed(1)}% utilizado
                </span>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  <span>Consumido: {formatCurrency(budgetProgress.actual)}</span>
                  <span>Teto: {formatCurrency(budgetProgress.total)}</span>
                </div>
                <ProgressBar 
                  value={budgetProgress.actual} 
                  max={budgetProgress.total} 
                  color={budgetProgress.percent > 100 ? '#FF4757' : '#6C3AFF'} 
                />
                <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {budgetProgress.percent > 100 
                    ? `Você excedeu o orçamento em ${formatCurrency(budgetProgress.actual - budgetProgress.total)}`
                    : `Você ainda tem ${formatCurrency(budgetProgress.total - budgetProgress.actual)} disponíveis para gastar este mês.`
                  }
                </p>
              </div>
            </div>
          )}

          {upcomingBills.length > 0 && (
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <Clock size={18} style={{ color: 'var(--text-muted)' }} />
                <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Próximos Vencimentos</h3>
              </div>
              <div className="space-y-3">
                {upcomingBills.slice(0, 2).map(bill => {
                  const daysLeft = Math.ceil((new Date(bill.dueDate) - new Date()) / 86400000)
                  return (
                    <div key={bill.id} className="flex items-center justify-between p-2 rounded-xl bg-[var(--surface-1)]">
                      <div className="min-w-0 flex-1 pr-3">
                        <p className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>{bill.description}</p>
                        <p className="text-[10px]" style={{ color: daysLeft <= 2 ? '#FF4757' : 'var(--text-muted)' }}>
                          Vence {daysLeft === 0 ? 'hoje' : (daysLeft === 1 ? 'amanhã' : `em ${daysLeft} dias`)}
                        </p>
                      </div>
                      <span className="text-xs font-bold" style={{ color: '#FF4757' }}>{formatCurrency(bill.amount)}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Revenue vs Expenses Bar Chart */}
        <div className="glass-card p-5 lg:col-span-2 animate-slide-up" style={{ animationDelay: '200ms' }}>
          <SectionHeader title="Receitas vs despesas" subtitle="Últimos 6 meses" />
          <div className="h-64 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} barGap={4} barSize={20}>
                <CartesianGrid stroke="var(--border-default)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="receitas" name="Receitas" fill="#00D68F" radius={[6, 6, 0, 0]} />
                <Bar dataKey="despesas" name="Despesas" fill="#FF4757" radius={[6, 6, 0, 0]} opacity={0.75} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart - Expenses by Category */}
        <div className="glass-card p-5 animate-slide-up" style={{ animationDelay: '260ms' }}>
          <SectionHeader title="Despesas por categoria" />
          <div className="h-48 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPie>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
              </RechartsPie>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2">
            {pieData.map((cat, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: cat.color }} />
                {cat.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Cashflow */}
        <div className="glass-card p-5 animate-slide-up" style={{ animationDelay: '300ms' }}>
          <SectionHeader title="Fluxo de caixa" subtitle="Projeção acumulada" />
          <div className="h-48 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cashflowData}>
                <defs>
                  <linearGradient id="cashflowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6C3AFF" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#6C3AFF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border-default)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="acumulado" name="Acumulado" stroke="#6C3AFF" fill="url(#cashflowGrad)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Upcoming Bills */}
        <div className="glass-card p-5 animate-slide-up" style={{ animationDelay: '360ms' }}>
          <SectionHeader title="Próximos vencimentos" action="Ver todos" />
          <div className="flex flex-col gap-3">
            {upcomingBills.map(bill => {
              const cat = getCategoryById(bill.categoryId)
              const daysLeft = Math.ceil((new Date(bill.dueDate) - new Date()) / 86400000)
              const isUrgent = daysLeft <= 3
              return (
                <div
                  key={bill.id}
                  className="flex items-center gap-3 p-3 rounded-xl transition-colors hover:bg-[var(--surface-1)]"
                >
                  <span className="text-lg">{cat?.icon || '📄'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {bill.description}
                    </p>
                    <p className="text-xs" style={{ color: isUrgent ? '#FF4757' : 'var(--text-muted)' }}>
                      {isUrgent && <AlertCircle size={10} className="inline mr-1" />}
                      {daysLeft > 0 ? `em ${daysLeft} dias` : 'Hoje'}
                    </p>
                  </div>
                  <span className="text-sm font-semibold number-display" style={{ color: '#FF4757' }}>
                    {formatCurrency(bill.amount)}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Goals Progress */}
        <div className="glass-card p-5 animate-slide-up" style={{ animationDelay: '420ms' }}>
          <SectionHeader title="Metas financeiras" action="Ver todas" />
          <div className="flex flex-col gap-4">
            {activeGoals.slice(0, 3).map(goal => {
              const pct = Math.round((goal.current / goal.target) * 100)
              return (
                <div key={goal.id}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{goal.icon}</span>
                      <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                        {goal.name}
                      </span>
                    </div>
                    <span className="text-xs font-semibold" style={{ color: goal.color }}>{pct}%</span>
                  </div>
                  <ProgressBar value={goal.current} max={goal.target} color={goal.color} />
                  <div className="flex justify-between mt-1.5">
                    <span className="text-xs number-display" style={{ color: 'var(--text-muted)' }}>
                      {formatCurrency(goal.current)}
                    </span>
                    <span className="text-xs number-display" style={{ color: 'var(--text-muted)' }}>
                      {formatCurrency(goal.target)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Credit Cards Row */}
      {activeCards.length > 0 && (
        <div className="animate-slide-up" style={{ animationDelay: '480ms' }}>
          <SectionHeader title="Cartões de crédito" subtitle="Limite e utilização" action="Ver cartões" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeCards.map(card => {
              const usedPct = Math.round((card.used / card.limit) * 100)
              const available = card.limit - card.used
              return (
                <div key={card.id} className="glass-card overflow-hidden">
                  {/* Card visual header */}
                  <div
                    className="p-5 text-white relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${card.color} 0%, ${card.color}CC 50%, ${card.color}99 100%)`,
                    }}
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-10 -translate-y-8 translate-x-8" style={{ background: 'white' }} />
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-xs font-medium opacity-80">{card.brand}</p>
                        <p className="text-base font-bold mt-1">{card.name}</p>
                      </div>
                      <CreditCard size={24} className="opacity-60" />
                    </div>
                    <p className="mt-4 text-lg font-mono tracking-widest opacity-90">
                      •••• •••• •••• {card.lastDigits}
                    </p>
                  </div>

                  {/* Card details */}
                  <div className="p-5">
                    <div className="flex justify-between text-sm mb-3">
                      <span style={{ color: 'var(--text-muted)' }}>Usado</span>
                      <span className="font-semibold number-display" style={{ color: 'var(--text-primary)' }}>
                        {formatCurrency(card.used)} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>/ {formatCurrency(card.limit)}</span>
                      </span>
                    </div>
                    <ProgressBar
                      value={card.used}
                      max={card.limit}
                      color={usedPct > 80 ? '#FF4757' : usedPct > 60 ? '#FFAA2C' : '#00D68F'}
                    />
                    <div className="flex justify-between mt-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                      <span>{usedPct}% utilizado</span>
                      <span>Disponível: <span className="font-semibold" style={{ color: '#00D68F' }}>{formatCurrency(available)}</span></span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
