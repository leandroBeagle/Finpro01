import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { EmptyState, ProgressBar } from '../components/ui/Components'
import { Target, Plus, Calendar, X, Trash2 } from 'lucide-react'
import { formatCurrency } from '../data/mockData'

export default function Goals() {
  const {
    activeEntity,
    goals,
    entities,
    investments,
    modalOpen,
    openModal,
    closeModal,
    getEntityGoals,
    getEntityInvestments,
    addGoal,
    updateGoal,
    deleteGoal,
  } = useApp()
  const activeGoals = getEntityGoals(activeEntity)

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

  const isFormOpen = modalOpen?.id === 'goal-form'

  const [editingId, setEditingId] = useState(null)
  const [entityId, setEntityId] = useState('')
  const [name, setName] = useState('')
  const [targetInput, setTargetInput] = useState('')
  const [currentInput, setCurrentInput] = useState('')
  const [deadline, setDeadline] = useState(() => new Date().toISOString().slice(0, 10))
  const [linkedInvestmentId, setLinkedInvestmentId] = useState('')
  const [color, setColor] = useState('#6C3AFF')
  const [icon, setIcon] = useState('🎯')

  const availableInvestments = useMemo(() => {
    const eid = activeEntity === 'all' ? entityId : activeEntity
    if (!eid || eid === 'all') return []
    return getEntityInvestments(eid) || []
  }, [activeEntity, entityId, getEntityInvestments])

  useEffect(() => {
    if (!isFormOpen) return
    const mode = modalOpen?.data?.mode
    const goal = modalOpen?.data?.goal
    const presetEntityId = modalOpen?.data?.entityId
    const defaultEntityId = activeEntity === 'all'
      ? (presetEntityId && presetEntityId !== 'all'
        ? presetEntityId
        : (entities.find(e => e.personType === 'PJ')?.id || entities[0]?.id || ''))
      : activeEntity

    if (mode === 'edit' && goal) {
      setEditingId(goal.id)
      setEntityId(goal.entityId || defaultEntityId)
      setName(goal.name || '')
      setTargetInput(goal.target != null ? String(goal.target) : '')
      setCurrentInput(goal.current != null ? String(goal.current) : '')
      setDeadline(goal.deadline || new Date().toISOString().slice(0, 10))
      setLinkedInvestmentId(goal.linkedAccountId || '')
      setColor(goal.color || '#6C3AFF')
      setIcon((goal.icon || '').trim() || '🎯')
      return
    }

    setEditingId(null)
    setEntityId(defaultEntityId)
    setName('')
    setTargetInput('')
    setCurrentInput('')
    setDeadline(new Date().toISOString().slice(0, 10))
    setLinkedInvestmentId('')
    setColor('#6C3AFF')
    setIcon('🎯')
  }, [activeEntity, entities, isFormOpen, modalOpen])

  const submit = () => {
    const eid = activeEntity === 'all' ? entityId : activeEntity
    if (!eid || eid === 'all') return

    const cleanedName = (name || '').trim()
    const target = parseAmount(targetInput)
    const current = parseAmount(currentInput)
    const trimmedIcon = (icon || '').trim() || '🎯'

    if (!cleanedName) return
    if (!Number.isFinite(target) || target <= 0) return
    if (!Number.isFinite(current) || current < 0) return
    if (!deadline) return

    const payload = {
      entityId: eid,
      name: cleanedName,
      target,
      current,
      deadline,
      linkedAccountId: linkedInvestmentId || null,
      color,
      icon: trimmedIcon,
    }

    if (editingId) updateGoal(editingId, payload)
    else addGoal(payload)
    closeModal()
  }

  const remove = () => {
    if (!editingId) return
    deleteGoal(editingId)
    closeModal()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Metas financeiras</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Acompanhe seus objetivos</p>
        </div>
        <button
          className="btn-primary flex items-center gap-2 text-sm"
          onClick={() => openModal('goal-form', { mode: 'create', entityId: activeEntity })}
        >
          <Plus size={16} /> Nova meta
        </button>
      </div>

      {activeGoals.length === 0 && (
        <div className="glass-card">
          <EmptyState
            icon={Target}
            title="Nenhuma meta cadastrada"
            description="Crie uma meta para acompanhar evolução e aporte sugerido."
            action="Criar meta"
            onAction={() => openModal('goal-form', { mode: 'create', entityId: activeEntity })}
          />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
        {activeGoals.map(goal => {
          const safeTarget = Number(goal.target || 0)
          const safeCurrent = Number(goal.current || 0)
          const pct = safeTarget > 0 ? Math.min(100, Math.round((safeCurrent / safeTarget) * 100)) : 0
          const remaining = Math.max(0, safeTarget - safeCurrent)
          const deadline = new Date((goal.deadline || '').slice(0, 10) + 'T12:00:00')
          const today = new Date()
          const monthsLeft = Number.isNaN(deadline.getTime())
            ? 0
            : Math.max(0, Math.ceil((deadline - today) / (30 * 86400000)))

          return (
            <div
              key={goal.id}
              className="glass-card p-6 cursor-pointer group"
              onClick={() => openModal('goal-form', { mode: 'edit', goal })}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl"
                    style={{ background: `${goal.color}15` }}
                  >
                    {goal.icon}
                  </div>
                  <div>
                    <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>{goal.name}</h3>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Calendar size={12} style={{ color: 'var(--text-muted)' }} />
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {!Number.isNaN(deadline.getTime())
                          ? deadline.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
                          : 'Sem data'} · {monthsLeft} meses
                      </span>
                    </div>
                  </div>
                </div>
                <span
                  className="text-2xl font-bold number-display"
                  style={{ color: goal.color }}
                >
                  {pct}%
                </span>
              </div>

              <ProgressBar value={goal.current} max={goal.target} color={goal.color} height={12} />

              <div className="flex justify-between mt-3">
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Acumulado</p>
                  <p className="text-sm font-bold number-display" style={{ color: 'var(--text-primary)' }}>{formatCurrency(goal.current)}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Falta</p>
                  <p className="text-sm font-bold number-display" style={{ color: goal.color }}>{formatCurrency(remaining)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Meta</p>
                  <p className="text-sm font-bold number-display" style={{ color: 'var(--text-primary)' }}>{formatCurrency(goal.target)}</p>
                </div>
              </div>

              {monthsLeft > 0 && (
                <div className="mt-4 pt-3 text-center" style={{ borderTop: '1px solid var(--border-default)' }}>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Aporte mensal sugerido: <span className="font-semibold" style={{ color: goal.color }}>{formatCurrency(remaining / monthsLeft)}</span>/mês
                  </p>
                </div>
              )}
            </div>
          )
        })}

        {/* Add goal card */}
        <button
          className="flex flex-col items-center justify-center gap-3 p-8 rounded-3xl border-2 border-dashed transition-all duration-200 hover:border-brand-400 hover:bg-[var(--surface-1)]"
          style={{ borderColor: 'var(--border-default)', minHeight: 220 }}
          onClick={() => openModal('goal-form', { mode: 'create', entityId: activeEntity })}
        >
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: 'var(--surface-2)' }}>
            <Target size={24} style={{ color: 'var(--text-muted)' }} />
          </div>
          <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>Criar nova meta</span>
        </button>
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
                {editingId ? 'Editar meta' : 'Nova meta'}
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

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Nome
                </label>
                <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Reserva de emergência" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Meta
                  </label>
                  <input className="input-field font-mono" value={targetInput} onChange={(e) => setTargetInput(e.target.value)} placeholder="R$ 0,00" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Acumulado
                  </label>
                  <input className="input-field font-mono" value={currentInput} onChange={(e) => setCurrentInput(e.target.value)} placeholder="R$ 0,00" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Prazo
                </label>
                <input type="date" className="input-field" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Vincular investimento (opcional)
                </label>
                <select className="input-field" value={linkedInvestmentId} onChange={(e) => setLinkedInvestmentId(e.target.value)}>
                  <option value="">Nenhum</option>
                  {availableInvestments.map(inv => (
                    <option key={inv.id} value={inv.id}>{inv.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Cor
                  </label>
                  <input type="color" className="input-field" value={color} onChange={(e) => setColor(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Ícone
                  </label>
                  <input className="input-field" value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="Ex: 🛡️" />
                </div>
              </div>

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
