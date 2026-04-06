import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { EmptyState, StatusBadge } from '../components/ui/Components'
import { Plus, ArrowUpRight, Clock, Calendar, ChevronLeft, ChevronRight, X, Trash2 } from 'lucide-react'
import { formatCurrency } from '../data/mockData'

export default function Receivables() {
  const {
    activeEntity,
    categories,
    entities,
    contacts,
    getEntityReceivables,
    getCategoryById,
    getEntityAccounts,
    modalOpen,
    openModal,
    closeModal,
    addTransaction,
    addReceivable,
    updateReceivable,
    deleteReceivable,
    markReceivableReceived,
    canEditEntity,
  } = useApp()

  const [monthKey, setMonthKey] = useState(() => new Date().toISOString().slice(0, 7))
  const [view, setView] = useState('pending')

  const monthDate = useMemo(() => new Date(`${monthKey}-01T12:00:00`), [monthKey])
  const monthLabel = useMemo(() => monthDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }), [monthDate])

  const shiftMonth = useMemo(() => (delta) => {
    const base = new Date(`${monthKey}-01T12:00:00`)
    base.setMonth(base.getMonth() + delta)
    setMonthKey(base.toISOString().slice(0, 7))
  }, [monthKey])

  const allRecs = getEntityReceivables(activeEntity)
  const monthRecs = useMemo(() => allRecs.filter(r => (r.dueDate || '').slice(0, 7) === monthKey), [allRecs, monthKey])
  const pending = useMemo(() => monthRecs.filter(r => r.status === 'pending').sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [monthRecs])
  const received = useMemo(() => monthRecs.filter(r => r.status === 'received').sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [monthRecs])
  const today = new Date()
  const todayKey = today.toISOString().slice(0, 10)
  const overdueRecs = useMemo(() => {
    return (allRecs || [])
      .filter(r => r.status === 'pending' && r.dueDate && r.dueDate < todayKey)
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
  }, [allRecs, todayKey])

  const overduePreviousMonths = useMemo(() => overdueRecs.filter(r => (r.dueDate || '').slice(0, 7) < monthKey), [monthKey, overdueRecs])
  const overdueTotal = useMemo(() => overdueRecs.reduce((s, r) => s + Number(r.amount || 0), 0), [overdueRecs])

  const visibleRecs = view === 'received'
    ? received
    : (view === 'overdue' ? overdueRecs : pending)

  const totalPending = pending.reduce((s, r) => s + r.amount, 0)

  const incomeCategories = useMemo(() => categories.filter(c => c.type === 'income'), [categories])

  const isFormOpen = modalOpen?.id === 'receivable-form'
  const [editingId, setEditingId] = useState(null)
  const [formEntityId, setFormEntityId] = useState('')
  const [description, setDescription] = useState('')
  const [contactId, setContactId] = useState('')
  const [source, setSource] = useState('')
  const [amountInput, setAmountInput] = useState('')
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [categoryId, setCategoryId] = useState('')

  const [receivingRec, setReceivingRec] = useState(null)
  const [receiveDate, setReceiveDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [receiveAccountId, setReceiveAccountId] = useState('')
  const [receiveCategoryId, setReceiveCategoryId] = useState('')

  useEffect(() => {
    if (!isFormOpen) return

    const mode = modalOpen?.data?.mode
    const rec = modalOpen?.data?.receivable
    const presetEntityId = modalOpen?.data?.entityId
    const defaultEntityId = activeEntity === 'all'
      ? (presetEntityId && presetEntityId !== 'all'
        ? presetEntityId
        : (entities.find(e => e.personType === 'PJ')?.id || entities[0]?.id || ''))
      : activeEntity

    if (mode === 'edit' && rec) {
      setEditingId(rec.id)
      setFormEntityId(rec.entityId || defaultEntityId)
      setDescription(rec.description || '')
      setContactId(rec.contactId || '')
      setSource(rec.source || '')
      setAmountInput(rec.amount != null ? String(rec.amount) : '')
      setDueDate(rec.dueDate || new Date().toISOString().slice(0, 10))
      setCategoryId(rec.categoryId || incomeCategories[0]?.id || '')
      return
    }

    setEditingId(null)
    setFormEntityId(defaultEntityId)
    setDescription('')
    setContactId('')
    setSource('')
    setAmountInput('')
    setDueDate(new Date().toISOString().slice(0, 10))
    setCategoryId(incomeCategories[0]?.id || '')
  }, [activeEntity, entities, incomeCategories, isFormOpen, modalOpen])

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

  const submitReceivable = () => {
    const amount = parseAmount(amountInput)
    const cleanedDescription = (description || '').trim()
    const cleanedSource = (source || '').trim()
    const payload = {
      entityId: formEntityId,
      categoryId,
      description: cleanedDescription,
      source: cleanedSource,
      amount,
      dueDate,
      contactId: contactId || null,
    }

    if (!formEntityId || formEntityId === 'all') return
    if (!cleanedDescription) return
    if (!Number.isFinite(amount) || amount <= 0) return
    if (!dueDate) return

    if (editingId) updateReceivable(editingId, payload)
    else addReceivable(payload)
    closeModal()
  }

  const removeReceivable = () => {
    if (!editingId) return
    deleteReceivable(editingId)
    closeModal()
  }

  const isReceiveModalOpen = Boolean(receivingRec)
  const receiveAccounts = useMemo(() => {
    if (!receivingRec?.entityId) return []
    return getEntityAccounts(receivingRec.entityId)
  }, [getEntityAccounts, receivingRec?.entityId])

  const submitReceive = () => {
    if (!receivingRec) return
    if (!receiveDate) return
    if (!receiveAccountId) return
    if (!receiveCategoryId) return

    const txId = `tx-${Date.now()}-${Math.random().toString(16).slice(2)}`
    addTransaction({
      id: txId,
      type: 'income',
      entityId: receivingRec.entityId,
      accountId: receiveAccountId,
      categoryId: receiveCategoryId,
      description: receivingRec.description,
      amount: receivingRec.amount,
      date: receiveDate,
    })
    markReceivableReceived(receivingRec.id, { transactionId: txId, accountId: receiveAccountId, date: receiveDate })
    setReceivingRec(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Contas a receber</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Receitas previstas e pendentes</p>
        </div>
        <button
          className="btn-primary flex items-center gap-2 text-sm"
          onClick={() => openModal('receivable-form', { mode: 'create', entityId: activeEntity })}
        >
          <Plus size={16} /> Novo recebível
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,214,143,0.1)' }}>
            <ArrowUpRight size={20} style={{ color: '#00D68F' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total a receber</p>
            <p className="text-lg font-bold number-display" style={{ color: '#00D68F' }}>{formatCurrency(totalPending)}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,170,44,0.1)' }}>
            <Clock size={20} style={{ color: '#FFAA2C' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Pendentes</p>
            <p className="text-lg font-bold number-display" style={{ color: '#FFAA2C' }}>{pending.length}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,214,143,0.1)' }}>
            <ArrowUpRight size={20} style={{ color: '#00D68F' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Recebidos</p>
            <p className="text-lg font-bold number-display" style={{ color: '#00D68F' }}>{received.length}</p>
          </div>
        </div>
      </div>

      {overdueRecs.length > 0 && view !== 'overdue' && (
        <div className="glass-card p-4 flex items-center justify-between gap-4" style={{ border: '1px solid rgba(255,71,87,0.25)' }}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(255,71,87,0.12)' }}>
              <Clock size={20} style={{ color: '#FF4757' }} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                Você tem {overdueRecs.length} recebível{overdueRecs.length === 1 ? '' : 'eis'} em atraso ({formatCurrency(overdueTotal)})
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {overduePreviousMonths.length > 0
                  ? `${overduePreviousMonths.length} de meses anteriores`
                  : 'Atrasos no mês atual'}
              </p>
            </div>
          </div>
          <button
            className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
            style={{ background: 'rgba(255,71,87,0.14)', color: '#FF4757' }}
            onClick={() => setView('overdue')}
          >
            Ver atrasadas
          </button>
        </div>
      )}

      <div className="glass-card overflow-hidden">
        <div className="px-5 py-3 flex items-center justify-between gap-3" style={{ borderBottom: '1px solid var(--border-default)' }}>
          <div className="flex items-center gap-2">
            {view === 'overdue'
              ? <Clock size={16} style={{ color: '#FF4757' }} />
              : <Calendar size={16} style={{ color: 'var(--text-muted)' }} />}
            <span className="text-sm font-semibold capitalize" style={{ color: 'var(--text-primary)' }}>
              {view === 'overdue' ? 'Atrasadas' : monthLabel}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {view !== 'overdue' && (
              <>
                <button className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors" onClick={() => shiftMonth(-1)}>
                  <ChevronLeft size={16} style={{ color: 'var(--text-muted)' }} />
                </button>
                <input
                  type="month"
                  className="input-field text-sm"
                  value={monthKey}
                  onChange={(e) => setMonthKey(e.target.value)}
                  style={{ width: 160 }}
                />
                <button className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors" onClick={() => shiftMonth(1)}>
                  <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
                </button>
              </>
            )}
            <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--surface-1)' }}>
              <button
                className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                style={{ background: view === 'pending' ? 'var(--surface-0)' : 'transparent', color: view === 'pending' ? 'var(--text-primary)' : 'var(--text-muted)' }}
                onClick={() => setView('pending')}
              >
                Pendentes
              </button>
              <button
                className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                style={{ background: view === 'received' ? 'var(--surface-0)' : 'transparent', color: view === 'received' ? 'var(--text-primary)' : 'var(--text-muted)' }}
                onClick={() => setView('received')}
              >
                Recebidos
              </button>
              <button
                className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                style={{ background: view === 'overdue' ? 'var(--surface-0)' : 'transparent', color: view === 'overdue' ? 'var(--text-primary)' : (overdueRecs.length > 0 ? '#FF4757' : 'var(--text-muted)') }}
                onClick={() => setView('overdue')}
              >
                Atrasadas{overdueRecs.length > 0 ? ` (${overdueRecs.length})` : ''}
              </button>
            </div>
          </div>
        </div>

        {visibleRecs.length === 0 && (
          <EmptyState
            icon={ArrowUpRight}
            title={view === 'received'
              ? 'Nenhum recebível recebido'
              : (view === 'overdue' ? 'Nenhum recebível em atraso' : 'Nenhum recebível pendente')}
            description={view === 'received'
              ? 'Não existem recebíveis recebidos neste mês.'
              : (view === 'overdue'
                ? 'Não existem recebíveis vencidos em aberto.'
                : 'Não existem recebíveis a receber neste mês.')}
            action={view === 'received' ? null : 'Criar recebível'}
            onAction={view === 'received' ? null : () => openModal('receivable-form', { mode: 'create', entityId: activeEntity })}
          />
        )}
        {visibleRecs.map(rec => {
          const cat = getCategoryById(rec.categoryId)
          const due = new Date(rec.dueDate + 'T12:00:00')
          const daysLeft = Math.ceil((due - today) / 86400000)
          const isOverdue = rec.status !== 'received' && daysLeft < 0
          const isUrgent = rec.status !== 'received' && daysLeft <= 3
          const entityAccounts = getEntityAccounts(rec.entityId)
          const defaultAccountId = entityAccounts[0]?.id || ''
          const fallbackCategoryId = rec.categoryId || incomeCategories[0]?.id || ''
          const canReceive = rec.status === 'pending' && Boolean(canEditEntity?.(rec.entityId))
          const badgeStatus = rec.status === 'received' ? 'received' : (isOverdue ? 'overdue' : rec.status)

          return (
            <div
              key={rec.id}
              className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-[var(--surface-1)] transition-colors"
              onClick={() => openModal('receivable-form', { mode: 'edit', receivable: rec })}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-base" style={{ background: 'var(--surface-2)' }}>
                {cat?.icon || '💰'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{rec.description}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{rec.source}</p>
              </div>
              <div className="text-right mr-4">
                <p className="text-xs font-medium" style={{ color: rec.status === 'received' ? 'var(--text-secondary)' : (isOverdue || isUrgent ? '#FF4757' : 'var(--text-secondary)') }}>
                  {due.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                </p>
                <p className="text-xs" style={{ color: rec.status === 'received' ? 'var(--text-muted)' : (isOverdue || isUrgent ? '#FF4757' : 'var(--text-muted)') }}>
                  {rec.status === 'received'
                    ? 'Recebido'
                    : isOverdue
                      ? 'Atrasado'
                      : daysLeft === 0
                        ? 'Hoje'
                        : `em ${daysLeft}d`}
                </p>
              </div>
              <span className="text-sm font-bold number-display min-w-[120px] text-right" style={{ color: '#00D68F' }}>
                +{formatCurrency(rec.amount)}
              </span>
              <StatusBadge status={badgeStatus} />
              {rec.status === 'pending' && (
                <button
                  disabled={!canReceive}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (!canReceive) return
                    setReceivingRec(rec)
                    setReceiveDate(rec.dueDate || new Date().toISOString().slice(0, 10))
                    setReceiveAccountId(defaultAccountId || '')
                    setReceiveCategoryId(fallbackCategoryId || '')
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:scale-105"
                  style={{
                    background: 'rgba(0,214,143,0.1)',
                    color: '#00D68F',
                    opacity: canReceive ? 1 : 0.5,
                    cursor: canReceive ? 'pointer' : 'not-allowed',
                  }}
                >
                  Receber
                </button>
              )}
            </div>
          )
        })}
      </div>

      {isReceiveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setReceivingRec(null)}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-lg rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Registrar recebimento
              </h2>
              <button onClick={() => setReceivingRec(null)} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                <X size={20} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Data do recebimento
                </label>
                <input type="date" className="input-field" value={receiveDate} onChange={(e) => setReceiveDate(e.target.value)} />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Conta
                </label>
                <select className="input-field" value={receiveAccountId} onChange={(e) => setReceiveAccountId(e.target.value)}>
                  <option value="">Selecione</option>
                  {receiveAccounts.map(acc => (
                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Categoria
                </label>
                <select className="input-field" value={receiveCategoryId} onChange={(e) => setReceiveCategoryId(e.target.value)}>
                  <option value="">Selecione</option>
                  {incomeCategories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Descrição
                  </label>
                  <input className="input-field" value={receivingRec?.description || ''} disabled />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Valor
                  </label>
                  <input className="input-field font-mono text-lg" value={receivingRec ? formatCurrency(receivingRec.amount) : ''} disabled />
                </div>
              </div>

              <button className="btn-primary text-sm" onClick={submitReceive} disabled={!receiveDate || !receiveAccountId || !receiveCategoryId}>
                Confirmar recebimento
              </button>
            </div>
          </div>
        </div>
      )}

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-lg rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {editingId ? 'Editar recebível' : 'Novo recebível'}
              </h2>
              <div className="flex items-center gap-2">
                {editingId && (
                  <button onClick={removeReceivable} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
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
                  <select className="input-field" value={formEntityId} onChange={(e) => setFormEntityId(e.target.value)}>
                    <option value="">Selecione</option>
                    {entities.filter(ent => ent.personType === 'PJ').map(ent => (
                      <option key={ent.id} value={ent.id}>{ent.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Descrição
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Ex: Consultoria, Venda de Produto..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Cliente
                </label>
                <select
                  className="input-field"
                  value={contactId}
                  onChange={(e) => setContactId(e.target.value)}
                >
                  <option value="">Selecione um cliente (opcional)</option>
                  {contacts
                    .filter(c => (c.type === 'client' || c.type === 'both') && (c.entityId === 'all' || c.entityId === formEntityId))
                    .map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Fonte
                </label>
                <input className="input-field" value={source} onChange={(e) => setSource(e.target.value)} placeholder="Ex: Cliente, Empresa, Projeto" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Valor
                  </label>
                  <input className="input-field font-mono text-lg" value={amountInput} onChange={(e) => setAmountInput(e.target.value)} placeholder="R$ 0,00" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Data
                  </label>
                  <input type="date" className="input-field" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Categoria
                </label>
                <select className="input-field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">Selecione</option>
                  {incomeCategories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>

              <button className="btn-primary text-sm" onClick={submitReceivable}>
                {editingId ? 'Salvar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
