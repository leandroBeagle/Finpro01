import { useApp } from '../contexts/AppContext'
import { Wallet, Plus, Eye, EyeOff, ArrowUpRight, ArrowDownLeft, X, Trash2 } from 'lucide-react'
import { formatCurrency } from '../data/mockData'
import { useEffect, useMemo, useState } from 'react'

const bankColors = {
  nubank: '#820AD1', itau: '#FF6600', caixa: '#005CA9', inter: '#FF7A00', wallet: '#14B8A6'
}

export default function Accounts() {
  const {
    activeEntity,
    accounts,
    entities,
    transactions,
    modalOpen,
    openModal,
    closeModal,
    getEntityAccounts,
    addAccount,
    updateAccount,
    deleteAccount,
    addTransaction,
  } = useApp()
  const [showBalances, setShowBalances] = useState(true)

  const accs = getEntityAccounts(activeEntity)
  const total = accs.reduce((s, a) => s + a.balance, 0)

  const isFormOpen = modalOpen?.id === 'account-form'
  const [editingId, setEditingId] = useState(null)
  const [entityId, setEntityId] = useState('')
  const [name, setName] = useState('')
  const [type, setType] = useState('checking')
  const [bank, setBank] = useState('')
  const [icon, setIcon] = useState('wallet')
  const [color, setColor] = useState('#14B8A6')
  const [initialBalanceInput, setInitialBalanceInput] = useState('')
  const [initialBalanceDate, setInitialBalanceDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [balanceInput, setBalanceInput] = useState('')
  const [balanceDate, setBalanceDate] = useState(() => new Date().toISOString().slice(0, 10))

  const canDelete = useMemo(() => {
    return true
  }, [editingId, transactions])

  useEffect(() => {
    if (!isFormOpen) return

    const mode = modalOpen?.data?.mode
    const acc = modalOpen?.data?.account

    if (mode === 'edit' && acc) {
      setEditingId(acc.id)
      setEntityId(acc.entityId || '')
      setName(acc.name || '')
      setType(acc.type || 'checking')
      setBank(acc.bank || '')
      setIcon(acc.icon || 'wallet')
      setColor(acc.color || bankColors[acc.icon] || '#14B8A6')
      setInitialBalanceInput('')
      setInitialBalanceDate(new Date().toISOString().slice(0, 10))
      setBalanceInput(String(acc.balance ?? ''))
      setBalanceDate(new Date().toISOString().slice(0, 10))
      return
    }

    const defaultEntityId = activeEntity === 'all'
      ? (entities.find(e => e.personType === 'PJ')?.id || entities[0]?.id || '')
      : activeEntity
    setEditingId(null)
    setEntityId(defaultEntityId)
    setName('')
    setType('checking')
    setBank('')
    setIcon('wallet')
    setColor('#14B8A6')
    setInitialBalanceInput('')
    setInitialBalanceDate(new Date().toISOString().slice(0, 10))
    setBalanceInput('')
    setBalanceDate(new Date().toISOString().slice(0, 10))
  }, [activeEntity, entities, isFormOpen, modalOpen])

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

  const submit = () => {
    const trimmedName = name.trim()
    if (!trimmedName) return
    if (!entityId || entityId === 'all') return

    if (editingId) {
      const desiredBalance = balanceInput.trim() !== '' ? parseAmount(balanceInput) : null
      if (desiredBalance != null && (!Number.isFinite(desiredBalance) || desiredBalance < 0)) return
      updateAccount(editingId, {
        name: trimmedName,
        type,
        bank: bank || null,
        icon,
        color,
        balance: desiredBalance != null ? desiredBalance : undefined,
        balanceDate: balanceDate || new Date().toISOString().slice(0, 10),
      })
      closeModal()
      return
    }

    const initialBalance = parseAmount(initialBalanceInput)
    if (!Number.isFinite(initialBalance) || initialBalance < 0) return
    const balanceDate = initialBalanceDate || new Date().toISOString().slice(0, 10)

    const newAccountId = addAccount({
      entityId,
      name: trimmedName,
      type,
      bank: bank || null,
      icon,
      color,
      balance: 0,
    })

    if (newAccountId && initialBalance > 0) {
      addTransaction({
        type: 'income',
        description: 'Saldo inicial',
        amount: initialBalance,
        date: balanceDate,
        accountId: newAccountId,
        categoryId: null,
        entityId,
      })
    }

    closeModal()
  }

  const remove = () => {
    if (!editingId) return
    if (!canDelete) return
    deleteAccount(editingId)
    closeModal()
  }

  const startIncome = (acc) => {
    openModal('new-transaction', {
      type: 'income',
      entityId: acc.entityId,
      accountId: acc.id,
      date: new Date().toISOString().slice(0, 10),
    })
  }

  const startExpense = (acc) => {
    openModal('new-transaction', {
      type: 'expense',
      entityId: acc.entityId,
      accountId: acc.id,
      date: new Date().toISOString().slice(0, 10),
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Contas</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Gerencie suas contas bancárias e carteiras</p>
        </div>
        <button
          className="btn-primary flex items-center gap-2 text-sm"
          onClick={() => openModal('account-form', { mode: 'create' })}
        >
          <Plus size={16} /> Nova conta
        </button>
      </div>

      {/* Total balance card */}
      <div className="glass-card p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-5 -translate-y-16 translate-x-16" style={{ background: 'var(--brand-gradient)' }} />
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>Saldo total em contas</span>
          <button onClick={() => setShowBalances(!showBalances)} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] transition-colors">
            {showBalances ? <Eye size={16} style={{ color: 'var(--text-muted)' }} /> : <EyeOff size={16} style={{ color: 'var(--text-muted)' }} />}
          </button>
        </div>
        <p className="text-3xl font-bold number-display" style={{ color: 'var(--text-primary)' }}>
          {showBalances ? formatCurrency(total) : '•••••••'}
        </p>
        <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
          {accs.length} {accs.length === 1 ? 'conta ativa' : 'contas ativas'}
        </p>
      </div>

      {/* Account cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 stagger-children">
        {accs.map(acc => (
          <div
            key={acc.id}
            className="glass-card p-5 cursor-pointer group"
            onClick={() => openModal('account-form', { mode: 'edit', account: acc })}
          >
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center text-white text-sm font-bold"
                style={{ background: bankColors[acc.icon] || acc.color }}
              >
                {acc.bank ? acc.bank.substring(0, 2).toUpperCase() : <Wallet size={18} />}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{acc.name}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {acc.type === 'checking' ? 'Conta corrente' : acc.type === 'savings' ? 'Poupança' : 'Dinheiro'}
                </p>
              </div>
            </div>

            <p className="text-xl font-bold number-display mb-3" style={{ color: 'var(--text-primary)' }}>
              {showBalances ? formatCurrency(acc.balance) : '•••••'}
            </p>

            {/* Quick actions */}
            <div className="flex gap-2 pt-3" style={{ borderTop: '1px solid var(--border-default)' }}>
              <button
                onClick={(e) => { e.stopPropagation(); startIncome(acc) }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors hover:bg-[var(--surface-2)]"
                style={{ color: '#00D68F' }}
              >
                <ArrowUpRight size={14} /> Entrada
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); startExpense(acc) }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors hover:bg-[var(--surface-2)]"
                style={{ color: '#FF4757' }}
              >
                <ArrowDownLeft size={14} /> Saída
              </button>
            </div>
          </div>
        ))}

        {/* Add new account card */}
        <button
          onClick={() => openModal('account-form', { mode: 'create' })}
          className="flex flex-col items-center justify-center gap-3 p-8 rounded-3xl border-2 border-dashed transition-all duration-200 hover:border-brand-400 hover:bg-[var(--surface-1)] group"
          style={{ borderColor: 'var(--border-default)', minHeight: 180 }}
        >
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-[var(--surface-2)] group-hover:bg-brand-100 transition-colors">
            <Plus size={22} style={{ color: 'var(--text-muted)' }} className="group-hover:text-brand-500 transition-colors" />
          </div>
          <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>Adicionar conta</span>
        </button>
      </div>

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
                {editingId ? 'Editar conta' : 'Nova conta'}
              </h2>
              <div className="flex items-center gap-2">
                {editingId && (
                  <button
                    onClick={remove}
                    className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors"
                  >
                    <Trash2 size={18} style={{ color: '#FF4757' }} />
                  </button>
                )}
                <button onClick={closeModal} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                  <X size={20} style={{ color: 'var(--text-muted)' }} />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {!editingId && activeEntity === 'all' && (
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
                <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} />
              </div>

              {editingId && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Saldo atual
                    </label>
                    <input
                      className="input-field"
                      value={balanceInput}
                      onChange={(e) => setBalanceInput(e.target.value)}
                      inputMode="decimal"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Data
                    </label>
                    <input
                      type="date"
                      className="input-field"
                      value={balanceDate}
                      onChange={(e) => setBalanceDate(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Tipo
                  </label>
                  <select className="input-field" value={type} onChange={(e) => setType(e.target.value)}>
                    <option value="checking">Conta corrente</option>
                    <option value="savings">Poupança</option>
                    <option value="cash">Dinheiro</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Ícone
                  </label>
                  <select
                    className="input-field"
                    value={icon}
                    onChange={(e) => {
                      const nextIcon = e.target.value
                      setIcon(nextIcon)
                      const nextColor = bankColors[nextIcon]
                      if (nextColor) setColor(nextColor)
                    }}
                  >
                    <option value="wallet">Carteira</option>
                    <option value="nubank">Nubank</option>
                    <option value="itau">Itaú</option>
                    <option value="caixa">Caixa</option>
                    <option value="inter">Inter</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Banco
                  </label>
                  <input className="input-field" value={bank} onChange={(e) => setBank(e.target.value)} placeholder="Ex: Nubank" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Cor
                  </label>
                  <input type="color" className="input-field h-11" value={color} onChange={(e) => setColor(e.target.value)} />
                </div>
              </div>

              {!editingId && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Saldo inicial
                    </label>
                    <input className="input-field font-mono text-lg" value={initialBalanceInput} onChange={(e) => setInitialBalanceInput(e.target.value)} placeholder="R$ 0,00" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Data do saldo
                    </label>
                    <input type="date" className="input-field" value={initialBalanceDate} onChange={(e) => setInitialBalanceDate(e.target.value)} />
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
