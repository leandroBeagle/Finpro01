import { useState, useMemo } from 'react'
import { useApp } from '../contexts/AppContext'
import { 
  Landmark, Plus, ChevronLeft, ChevronRight, 
  TrendingUp, TrendingDown, AlertCircle, CheckCircle2,
  Filter, Calendar, Trash2, Edit2
} from 'lucide-react'
import { EmptyState, KPICard, SectionHeader } from '../components/ui/Components'
import { formatCurrency } from '../data/mockData'

export default function Budgeting() {
  const { 
    activeEntity, 
    entities, 
    categories, 
    transactions, 
    budgets, 
    addBudget, 
    updateBudget, 
    deleteBudget 
  } = useApp()

  const [currentMonth, setCurrentMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [showModal, setShowModal] = useState(false)
  const [editingBudget, setEditingBudget] = useState(null)
  
  // Modal state
  const [modalCategoryId, setModalCategoryId] = useState('')
  const [modalAmount, setModalAmount] = useState('')
  const [modalEntityId, setModalEntityId] = useState('all')

  const isPJContext = useMemo(() => {
    if (activeEntity === 'all') return true
    const ent = entities.find(e => e.id === activeEntity)
    return ent?.personType === 'PJ'
  }, [activeEntity, entities])

  const filteredBudgets = useMemo(() => {
    return budgets.filter(b => 
      b.month === currentMonth && 
      (activeEntity === 'all' || b.entityId === activeEntity || b.entityId === 'all')
    )
  }, [budgets, currentMonth, activeEntity])

  const budgetReport = useMemo(() => {
    const expenseCategories = categories.filter(c => c.type === 'expense')
    
    return expenseCategories.map(cat => {
      const budget = filteredBudgets.find(b => b.categoryId === cat.id)
      const actual = transactions
        .filter(t => 
          t.type === 'expense' && 
          t.categoryId === cat.id && 
          t.date && t.date.startsWith(currentMonth) &&
          (activeEntity === 'all' || t.entityId === activeEntity)
        )
        .reduce((sum, t) => sum + Number(t.amount || 0), 0)

      return {
        category: cat,
        budget: budget ? budget.amount : 0,
        actual,
        budgetId: budget?.id || null,
        diff: budget ? budget.amount - actual : -actual,
        percent: budget && budget.amount > 0 ? (actual / budget.amount) * 100 : 0
      }
    }).filter(item => item.budget > 0 || item.actual > 0)
    .sort((a, b) => b.budget - a.budget)
  }, [categories, filteredBudgets, transactions, currentMonth, activeEntity])

  const totals = useMemo(() => {
    const budgeted = budgetReport.reduce((s, i) => s + i.budget, 0)
    const actual = budgetReport.reduce((s, i) => s + i.actual, 0)
    return { budgeted, actual, diff: budgeted - actual, percent: budgeted > 0 ? (actual / budgeted) * 100 : 0 }
  }, [budgetReport])

  const handleOpenModal = (budget = null) => {
    if (budget) {
      setEditingBudget(budget)
      setModalCategoryId(budget.category.id)
      setModalAmount(String(budget.budget))
      setModalEntityId(filteredBudgets.find(b => b.id === budget.budgetId)?.entityId || activeEntity)
    } else {
      setEditingBudget(null)
      setModalCategoryId('')
      setModalAmount('')
      setModalEntityId(activeEntity)
    }
    setShowModal(true)
  }

  const handleSaveBudget = () => {
    const payload = {
      entityId: modalEntityId,
      categoryId: modalCategoryId,
      amount: Number(modalAmount),
      month: currentMonth
    }

    if (editingBudget?.budgetId) {
      updateBudget(editingBudget.budgetId, payload)
    } else {
      addBudget(payload)
    }
    setShowModal(false)
  }

  const changeMonth = (offset) => {
    const [year, month] = currentMonth.split('-').map(Number)
    const date = new Date(year, month - 1 + offset, 1)
    setCurrentMonth(date.toISOString().slice(0, 7))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Orçamento</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Planejado vs. Realizado por categoria.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-[var(--surface-1)] rounded-xl p-1 border border-[var(--border-default)]">
            <button onClick={() => changeMonth(-1)} className="p-2 hover:bg-[var(--surface-2)] rounded-lg transition-colors">
              <ChevronLeft size={18} />
            </button>
            <span className="px-4 text-sm font-bold min-w-[120px] text-center capitalize">
              {new Date(currentMonth + '-01').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            </span>
            <button onClick={() => changeMonth(1)} className="p-2 hover:bg-[var(--surface-2)] rounded-lg transition-colors">
              <ChevronRight size={18} />
            </button>
          </div>
          <button className="btn-primary flex items-center gap-2" onClick={() => handleOpenModal()}>
            <Plus size={18} /> <span className="hidden sm:inline">Definir Orçamento</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KPICard 
          title="Total Orçado" 
          value={formatCurrency(totals.budgeted)} 
          icon={Landmark} 
          color="#6C3AFF" 
          delay={0} 
        />
        <KPICard 
          title="Total Realizado" 
          value={formatCurrency(totals.actual)} 
          icon={TrendingDown} 
          color={totals.actual > totals.budgeted ? '#FF4757' : '#3B82F6'} 
          trend={totals.actual > totals.budgeted ? 'up' : 'down'}
          trendValue={totals.percent.toFixed(1) + '%'}
          delay={100} 
        />
        <KPICard 
          title="Disponível" 
          value={formatCurrency(totals.diff)} 
          icon={totals.diff >= 0 ? CheckCircle2 : AlertCircle} 
          color={totals.diff >= 0 ? '#00D68F' : '#FF4757'} 
          subtitle={totals.diff >= 0 ? 'Dentro do planejado' : 'Orçamento estourado'}
          delay={200} 
        />
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-[var(--border-default)] bg-[var(--surface-1)]">
          <SectionHeader title="Detalhamento por Categoria" subtitle="Comparativo de gastos reais contra o teto definido" />
        </div>

        {budgetReport.length === 0 ? (
          <div className="p-12">
            <EmptyState 
              icon={Landmark}
              title="Nenhum orçamento definido"
              description="Comece definindo metas de gastos para suas categorias neste mês."
            />
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-default)]">
            {budgetReport.map((item) => (
              <div key={item.category.id} className="p-4 hover:bg-[var(--surface-1)] transition-colors group">
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                  <div className="flex items-center gap-3 min-w-[200px]">
                    <span className="text-2xl">{item.category.icon}</span>
                    <div>
                      <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{item.category.name}</p>
                      <p className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        {item.category.dreGroup || 'Despesas'}
                      </p>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <div className="flex items-center gap-4">
                        <span style={{ color: 'var(--text-secondary)' }}>Real: {formatCurrency(item.actual)}</span>
                        <span style={{ color: 'var(--text-muted)' }}>Meta: {formatCurrency(item.budget)}</span>
                      </div>
                      <span style={{ color: item.percent > 100 ? '#FF4757' : 'var(--text-secondary)' }}>
                        {item.percent.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[var(--surface-2)] rounded-full overflow-hidden">
                      <div 
                        className="h-full transition-all duration-500"
                        style={{ 
                          width: `${Math.min(100, item.percent)}%`,
                          backgroundColor: item.percent > 100 ? '#FF4757' : (item.percent > 85 ? '#FFAA2C' : '#6C3AFF')
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-4 min-w-[150px] justify-end">
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                        {item.diff >= 0 ? 'Sobra' : 'Excedente'}
                      </p>
                      <p className="text-sm font-bold" style={{ color: item.diff >= 0 ? '#00D68F' : '#FF4757' }}>
                        {formatCurrency(Math.abs(item.diff))}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleOpenModal(item)}
                        className="p-2 hover:bg-[var(--surface-2)] rounded-lg text-brand-500 transition-colors"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button 
                        onClick={() => deleteBudget(item.budgetId)}
                        className="p-2 hover:bg-[var(--surface-2)] rounded-lg text-[#FF4757] transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-fade-in" onClick={() => setShowModal(false)} />
          <div className="relative w-full max-w-md rounded-3xl p-8 bg-[var(--surface-0)] shadow-2xl animate-scale-in">
            <h2 className="text-xl font-bold mb-6" style={{ color: 'var(--text-primary)' }}>
              {editingBudget ? 'Editar Orçamento' : 'Definir Orçamento'}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Categoria de Despesa
                </label>
                <select 
                  className="input-field"
                  value={modalCategoryId}
                  onChange={(e) => setModalCategoryId(e.target.value)}
                  disabled={!!editingBudget}
                >
                  <option value="">Selecione a categoria</option>
                  {categories.filter(c => c.type === 'expense').map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Valor da Meta (R$)
                </label>
                <input 
                  type="number"
                  className="input-field"
                  placeholder="0,00"
                  value={modalAmount}
                  onChange={(e) => setModalAmount(e.target.value)}
                />
              </div>

              {activeEntity === 'all' && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Aplicar a
                  </label>
                  <select 
                    className="input-field"
                    value={modalEntityId}
                    onChange={(e) => setModalEntityId(e.target.value)}
                  >
                    <option value="all">Todas as Entidades</option>
                    {entities.map(e => (
                      <option key={e.id} value={e.id}>{e.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-3 pt-4">
                <button 
                  className="flex-1 py-3 rounded-2xl font-bold transition-all bg-[var(--surface-1)] hover:bg-[var(--surface-2)]"
                  onClick={() => setShowModal(false)}
                >
                  Cancelar
                </button>
                <button 
                  className="flex-[2] btn-primary py-3"
                  onClick={handleSaveBudget}
                  disabled={!modalCategoryId || !modalAmount}
                >
                  Salvar Orçamento
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
