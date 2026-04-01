import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { EmptyState, SectionHeader } from '../components/ui/Components'
import { TrendingUp, Plus, BarChart3, Coins, X, Trash2 } from 'lucide-react'
import { formatCurrency } from '../data/mockData'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'

const typeColors = {
  renda_fixa: '#3B82F6',
  renda_variavel: '#00D68F',
  fundos: '#FFAA2C',
}

const typeLabels = {
  renda_fixa: 'Renda fixa',
  renda_variavel: 'Renda variável',
  fundos: 'Fundos',
}

export default function Investments() {
  const {
    activeEntity,
    entities,
    modalOpen,
    openModal,
    closeModal,
    getEntityInvestments,
    addInvestment,
    updateInvestment,
    deleteInvestment,
  } = useApp()

  const invs = getEntityInvestments(activeEntity)
  const totalInvested = invs.reduce((s, i) => s + i.invested, 0)
  const totalCurrent = invs.reduce((s, i) => s + i.currentValue, 0)
  const totalProfit = totalCurrent - totalInvested
  const totalProfitPct = totalInvested > 0 ? (totalProfit / totalInvested) * 100 : 0
  const isProfitPositive = totalProfit >= 0

  // Allocation by type
  const allocation = invs.reduce((acc, inv) => {
    const key = inv.type
    if (!acc[key]) acc[key] = { name: typeLabels[key] || key, value: 0, color: typeColors[key] || '#6C3AFF' }
    acc[key].value += inv.currentValue
    return acc
  }, {})
  const allocationData = Object.values(allocation)

  const parseAmount = (value) => {
    if (typeof value === 'number') return value
    if (!value) return 0
    const raw = String(value).trim()
    if (!raw) return 0
    const only = raw.replace(/[^\d.,-]/g, '')
    const hasComma = only.includes(',')
    const hasDot = only.includes('.')
    const normalized = hasComma && hasDot
      ? only.replace(/\./g, '').replace(',', '.')
      : hasComma
        ? only.replace(',', '.')
        : only
    return Number(normalized)
  }

  const isFormOpen = modalOpen?.id === 'investment-form'

  const [editingId, setEditingId] = useState(null)
  const [entityId, setEntityId] = useState('')
  const [type, setType] = useState('renda_fixa')
  const [name, setName] = useState('')
  const [subtype, setSubtype] = useState('')
  const [investedInput, setInvestedInput] = useState('')
  const [currentValueInput, setCurrentValueInput] = useState('')
  const [monthlyReturnInput, setMonthlyReturnInput] = useState('')
  const [maturity, setMaturity] = useState('')
  const [sharesInput, setSharesInput] = useState('')
  const [avgPriceInput, setAvgPriceInput] = useState('')
  const [currentPriceInput, setCurrentPriceInput] = useState('')
  const [monthlyDividendInput, setMonthlyDividendInput] = useState('')

  const typeOptions = useMemo(() => ([
    { value: 'renda_fixa', label: 'Renda fixa' },
    { value: 'renda_variavel', label: 'Renda variável' },
    { value: 'fundos', label: 'Fundos' },
  ]), [])

  useEffect(() => {
    if (!isFormOpen) return
    const mode = modalOpen?.data?.mode
    const inv = modalOpen?.data?.investment
    const presetEntityId = modalOpen?.data?.entityId
    const defaultEntityId = activeEntity === 'all'
      ? (presetEntityId && presetEntityId !== 'all'
        ? presetEntityId
        : (entities.find(e => e.personType === 'PJ')?.id || entities[0]?.id || ''))
      : activeEntity

    if (mode === 'edit' && inv) {
      setEditingId(inv.id)
      setEntityId(inv.entityId || defaultEntityId)
      setType(inv.type || 'renda_fixa')
      setName(inv.name || '')
      setSubtype(inv.subtype || '')
      setInvestedInput(inv.invested != null ? String(inv.invested) : '')
      setCurrentValueInput(inv.currentValue != null ? String(inv.currentValue) : '')
      setMonthlyReturnInput(inv.monthlyReturn != null ? String(inv.monthlyReturn) : '')
      setMaturity(inv.maturity || '')
      setSharesInput(inv.shares != null ? String(inv.shares) : '')
      setAvgPriceInput(inv.avgPrice != null ? String(inv.avgPrice) : '')
      setCurrentPriceInput(inv.currentPrice != null ? String(inv.currentPrice) : '')
      setMonthlyDividendInput(inv.monthlyDividend != null ? String(inv.monthlyDividend) : '')
      return
    }

    setEditingId(null)
    setEntityId(defaultEntityId)
    setType('renda_fixa')
    setName('')
    setSubtype('')
    setInvestedInput('')
    setCurrentValueInput('')
    setMonthlyReturnInput('')
    setMaturity('')
    setSharesInput('')
    setAvgPriceInput('')
    setCurrentPriceInput('')
    setMonthlyDividendInput('')
  }, [activeEntity, entities, isFormOpen, modalOpen])

  const computeValues = () => {
    if (type !== 'renda_variavel') {
      return {
        invested: parseAmount(investedInput),
        currentValue: parseAmount(currentValueInput),
        shares: undefined,
        avgPrice: undefined,
        currentPrice: undefined,
      }
    }

    const shares = Number(parseAmount(sharesInput))
    const avgPrice = parseAmount(avgPriceInput)
    const currentPrice = parseAmount(currentPriceInput)

    const canCompute = Number.isFinite(shares) && shares > 0
      && Number.isFinite(avgPrice) && avgPrice > 0
      && Number.isFinite(currentPrice) && currentPrice > 0

    if (canCompute) {
      return {
        invested: shares * avgPrice,
        currentValue: shares * currentPrice,
        shares,
        avgPrice,
        currentPrice,
      }
    }

    return {
      invested: parseAmount(investedInput),
      currentValue: parseAmount(currentValueInput),
      shares: Number.isFinite(shares) && shares > 0 ? shares : undefined,
      avgPrice: Number.isFinite(avgPrice) && avgPrice > 0 ? avgPrice : undefined,
      currentPrice: Number.isFinite(currentPrice) && currentPrice > 0 ? currentPrice : undefined,
    }
  }

  const submit = () => {
    if (!entityId || entityId === 'all') return
    if (!type) return
    const cleanedName = (name || '').trim()
    const cleanedSubtype = (subtype || '').trim()
    if (!cleanedName) return
    if (!cleanedSubtype) return

    const { invested, currentValue, shares, avgPrice, currentPrice } = computeValues()
    if (!Number.isFinite(invested) || invested <= 0) return
    if (!Number.isFinite(currentValue) || currentValue <= 0) return

    const profitability = invested > 0 ? ((currentValue / invested) - 1) * 100 : 0

    const monthlyReturn = parseAmount(monthlyReturnInput)
    const monthlyDividend = parseAmount(monthlyDividendInput)

    const payload = {
      entityId,
      type,
      name: cleanedName,
      subtype: cleanedSubtype,
      invested,
      currentValue,
      profitability,
      monthlyReturn: Number.isFinite(monthlyReturn) && monthlyReturn !== 0 ? monthlyReturn : undefined,
      maturity: maturity || undefined,
      shares,
      avgPrice,
      currentPrice,
      monthlyDividend: Number.isFinite(monthlyDividend) && monthlyDividend !== 0 ? monthlyDividend : undefined,
    }

    if (editingId) updateInvestment(editingId, payload)
    else addInvestment(payload)

    closeModal()
  }

  const remove = () => {
    if (!editingId) return
    deleteInvestment(editingId)
    closeModal()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Investimentos</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Carteira completa e rentabilidade</p>
        </div>
        <button
          className="btn-primary flex items-center gap-2 text-sm"
          onClick={() => openModal('investment-form', { mode: 'create', entityId: activeEntity })}
        >
          <Plus size={16} /> Novo investimento
        </button>
      </div>

      {invs.length === 0 && (
        <div className="glass-card">
          <EmptyState
            icon={TrendingUp}
            title="Nenhum investimento cadastrado"
            description="Cadastre seus investimentos para acompanhar patrimônio e rentabilidade."
            action="Cadastrar investimento"
            onAction={() => openModal('investment-form', { mode: 'create', entityId: activeEntity })}
          />
        </div>
      )}

      {/* Portfolio summary */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 stagger-children">
        <div className="glass-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Patrimônio investido</p>
          <p className="text-2xl font-bold number-display mt-2" style={{ color: 'var(--text-primary)' }}>{formatCurrency(totalCurrent)}</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Total aplicado</p>
          <p className="text-2xl font-bold number-display mt-2" style={{ color: 'var(--text-secondary)' }}>{formatCurrency(totalInvested)}</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Lucro total</p>
          <p className="text-2xl font-bold number-display mt-2" style={{ color: isProfitPositive ? '#00D68F' : '#FF4757' }}>
            {isProfitPositive ? '+' : ''}{formatCurrency(totalProfit)}
          </p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Rentabilidade</p>
          <p className="text-2xl font-bold number-display mt-2" style={{ color: isProfitPositive ? '#00D68F' : '#FF4757' }}>
            {isProfitPositive ? '+' : ''}{totalProfitPct.toFixed(1)}%
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Allocation chart */}
        <div className="glass-card p-5">
          <SectionHeader title="Alocação" />
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={allocationData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value" stroke="none">
                  {allocationData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={v => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-col gap-2 mt-2">
            {allocationData.map((item, i) => {
              const pct = totalCurrent > 0 ? ((item.value / totalCurrent) * 100).toFixed(1) : 0
              return (
                <div key={i} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ background: item.color }} />
                    <span style={{ color: 'var(--text-secondary)' }}>{item.name}</span>
                  </div>
                  <span className="font-semibold number-display" style={{ color: 'var(--text-primary)' }}>{pct}%</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Investments list */}
        <div className="glass-card overflow-hidden lg:col-span-2">
          <div className="px-5 py-3 flex items-center gap-2" style={{ borderBottom: '1px solid var(--border-default)' }}>
            <BarChart3 size={16} style={{ color: 'var(--text-muted)' }} />
            <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Meus ativos</span>
            <span className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>{invs.length} ativos</span>
          </div>

          {invs.map(inv => {
            const profit = inv.currentValue - inv.invested
            const isPositive = profit >= 0
            return (
              <div
                key={inv.id}
                className="flex items-center gap-4 px-5 py-4 table-row cursor-pointer"
                onClick={() => openModal('investment-form', { mode: 'edit', investment: inv })}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: `${typeColors[inv.type]}15` }}
                >
                  {inv.type === 'renda_fixa' ? (
                    <Coins size={18} style={{ color: typeColors[inv.type] }} />
                  ) : (
                    <TrendingUp size={18} style={{ color: typeColors[inv.type] }} />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{inv.name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{inv.subtype}</p>
                </div>

                <div className="text-right">
                  <p className="text-sm font-bold number-display" style={{ color: 'var(--text-primary)' }}>{formatCurrency(inv.currentValue)}</p>
                  <p className="text-xs number-display" style={{ color: isPositive ? '#00D68F' : '#FF4757' }}>
                    {isPositive ? '+' : ''}{formatCurrency(profit)} ({inv.profitability.toFixed(1)}%)
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-xl rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {editingId ? 'Editar investimento' : 'Novo investimento'}
              </h2>
              <div className="flex items-center gap-2">
                {editingId && (
                  <button onClick={remove} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                    <Trash2 size={18} style={{ color: '#FF4757' }} />
                  </button>
                )}
                <button onClick={closeModal} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                  <X size={20} style={{ color: 'var(--text-muted)' }} />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {activeEntity === 'all' && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Entidade
                  </label>
                  <select className="input-field" value={entityId} onChange={(e) => setEntityId(e.target.value)}>
                    <option value="">Selecione</option>
                    {entities.filter(ent => ent.personType === 'PJ').map(ent => (
                      <option key={ent.id} value={ent.id}>{ent.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Tipo
                  </label>
                  <select className="input-field" value={type} onChange={(e) => setType(e.target.value)}>
                    {typeOptions.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Subtipo
                  </label>
                  <input className="input-field" value={subtype} onChange={(e) => setSubtype(e.target.value)} placeholder="Ex: Tesouro Direto, FII, CDB" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Nome do ativo
                </label>
                <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Tesouro Selic 2029, IVVB11" />
              </div>

              {type === 'renda_variavel' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Quantidade
                    </label>
                    <input className="input-field" value={sharesInput} onChange={(e) => setSharesInput(e.target.value)} placeholder="0" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Preço médio
                    </label>
                    <input className="input-field font-mono" value={avgPriceInput} onChange={(e) => setAvgPriceInput(e.target.value)} placeholder="R$ 0,00" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Preço atual
                    </label>
                    <input className="input-field font-mono" value={currentPriceInput} onChange={(e) => setCurrentPriceInput(e.target.value)} placeholder="R$ 0,00" />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Total aplicado
                    </label>
                    <input className="input-field font-mono" value={investedInput} onChange={(e) => setInvestedInput(e.target.value)} placeholder="R$ 0,00" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Valor atual
                    </label>
                    <input className="input-field font-mono" value={currentValueInput} onChange={(e) => setCurrentValueInput(e.target.value)} placeholder="R$ 0,00" />
                  </div>
                </div>
              )}

              {type === 'renda_variavel' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Total aplicado
                    </label>
                    <input className="input-field font-mono" value={investedInput} onChange={(e) => setInvestedInput(e.target.value)} placeholder="Opcional" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Valor atual
                    </label>
                    <input className="input-field font-mono" value={currentValueInput} onChange={(e) => setCurrentValueInput(e.target.value)} placeholder="Opcional" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Dividendo mensal
                    </label>
                    <input className="input-field font-mono" value={monthlyDividendInput} onChange={(e) => setMonthlyDividendInput(e.target.value)} placeholder="R$ 0,00" />
                  </div>
                </div>
              )}

              {type !== 'renda_variavel' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Retorno mensal (%)
                    </label>
                    <input className="input-field" value={monthlyReturnInput} onChange={(e) => setMonthlyReturnInput(e.target.value)} placeholder="Ex: 0,85" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Vencimento
                    </label>
                    <input type="date" className="input-field" value={maturity} onChange={(e) => setMaturity(e.target.value)} />
                  </div>
                </div>
              )}

              <button className="btn-primary text-sm" onClick={submit}>
                {editingId ? 'Salvar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
