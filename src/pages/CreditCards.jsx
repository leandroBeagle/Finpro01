import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { EmptyState, ProgressBar } from '../components/ui/Components'
import { CreditCard, Plus, ShoppingBag, X, Trash2 } from 'lucide-react'
import { formatCurrency } from '../data/mockData'

export default function CreditCards() {
  const {
    activeEntity,
    creditCards,
    categories,
    entities,
    getEntityCards,
    getCategoryById,
    getEntityAccounts,
    modalOpen,
    openModal,
    closeModal,
    addCreditCard,
    updateCreditCard,
    deleteCreditCard,
    addCardPurchase,
    updateCardPurchase,
    deleteCardPurchase,
    addTransaction,
    updateTransaction,
  } = useApp()

  const cards = getEntityCards(activeEntity)
  const expenseCategories = useMemo(() => categories.filter(c => c.type === 'expense'), [categories])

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

  const makeId = (prefix) => {
    try {
      return crypto.randomUUID()
    } catch {
      return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
    }
  }

  const isCardFormOpen = modalOpen?.id === 'credit-card-form'
  const isPurchaseFormOpen = modalOpen?.id === 'credit-card-purchase-form'
  const isStatementOpen = modalOpen?.id === 'credit-card-statement'

  const [editingCardId, setEditingCardId] = useState(null)
  const [cardEntityId, setCardEntityId] = useState('')
  const [cardName, setCardName] = useState('')
  const [cardBrand, setCardBrand] = useState('')
  const [cardLastDigits, setCardLastDigits] = useState('')
  const [cardLimitInput, setCardLimitInput] = useState('')
  const [cardClosingDayInput, setCardClosingDayInput] = useState('3')
  const [cardDueDayInput, setCardDueDayInput] = useState('10')
  const [cardColor, setCardColor] = useState('#6C3AFF')

  const [currentMonth, setCurrentMonth] = useState(() => new Date().toISOString().slice(0, 7))

  const [purchaseCardId, setPurchaseCardId] = useState('')
  const [editingPurchaseId, setEditingPurchaseId] = useState(null)
  const [purchaseDescription, setPurchaseDescription] = useState('')
  const [purchaseAmountInput, setPurchaseAmountInput] = useState('')
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [purchaseCategoryId, setPurchaseCategoryId] = useState('')
  const [purchaseAccountId, setPurchaseAccountId] = useState('')
  const [purchaseInstallmentsInput, setPurchaseInstallmentsInput] = useState('1')
  const [purchaseCurrentInstallmentInput, setPurchaseCurrentInstallmentInput] = useState('1')

  useEffect(() => {
    if (!isCardFormOpen) return
    const mode = modalOpen?.data?.mode
    const card = modalOpen?.data?.card
    const presetEntityId = modalOpen?.data?.entityId
    const defaultEntityId = activeEntity === 'all'
      ? (presetEntityId && presetEntityId !== 'all'
        ? presetEntityId
        : (entities.find(e => e.personType === 'PJ')?.id || entities[0]?.id || ''))
      : activeEntity

    if (mode === 'edit' && card) {
      setEditingCardId(card.id)
      setCardEntityId(card.entityId || defaultEntityId)
      setCardName(card.name || '')
      setCardBrand(card.brand || '')
      setCardLastDigits(card.lastDigits || '')
      setCardLimitInput(card.limit != null ? String(card.limit) : '')
      setCardClosingDayInput(card.closingDay != null ? String(card.closingDay) : '3')
      setCardDueDayInput(card.dueDay != null ? String(card.dueDay) : '10')
      setCardColor(card.color || '#6C3AFF')
      return
    }

    setEditingCardId(null)
    setCardEntityId(defaultEntityId)
    setCardName('')
    setCardBrand('')
    setCardLastDigits('')
    setCardLimitInput('')
    setCardClosingDayInput('3')
    setCardDueDayInput('10')
    setCardColor('#6C3AFF')
  }, [activeEntity, entities, isCardFormOpen, modalOpen])

  useEffect(() => {
    if (!isPurchaseFormOpen) return
    const mode = modalOpen?.data?.mode
    const cardId = modalOpen?.data?.cardId
    const purchase = modalOpen?.data?.purchase
    setPurchaseCardId(cardId || '')

    const card = creditCards.find(c => c.id === cardId)
    const entityAccounts = card ? getEntityAccounts(card.entityId) : []
    const defaultAccountId = entityAccounts[0]?.id || ''
    const defaultCategoryId = expenseCategories[0]?.id || ''

    if (mode === 'edit' && purchase) {
      setEditingPurchaseId(purchase.id)
      setPurchaseDescription(purchase.description || '')
      setPurchaseAmountInput(purchase.amount != null ? String(purchase.amount) : '')
      setPurchaseDate(purchase.date || new Date().toISOString().slice(0, 10))
      setPurchaseCategoryId(purchase.categoryId || defaultCategoryId)
      setPurchaseAccountId(purchase.accountId || defaultAccountId)
      setPurchaseInstallmentsInput(purchase.installments != null ? String(purchase.installments) : '1')
      setPurchaseCurrentInstallmentInput(purchase.currentInstallment != null ? String(purchase.currentInstallment) : '1')
      return
    }

    setEditingPurchaseId(null)
    setPurchaseDescription('')
    setPurchaseAmountInput('')
    setPurchaseDate(new Date().toISOString().slice(0, 10))
    setPurchaseCategoryId(defaultCategoryId)
    setPurchaseAccountId(defaultAccountId)
    setPurchaseInstallmentsInput('1')
    setPurchaseCurrentInstallmentInput('1')
  }, [creditCards, expenseCategories, getEntityAccounts, isPurchaseFormOpen, modalOpen])

  const submitCard = () => {
    const cleanedName = (cardName || '').trim()
    const cleanedBrand = (cardBrand || '').trim()
    const digits = (cardLastDigits || '').trim()
    const limit = parseAmount(cardLimitInput)
    const closingDay = Number(cardClosingDayInput)
    const dueDay = Number(cardDueDayInput)

    if (!cardEntityId || cardEntityId === 'all') return
    if (!cleanedName) return
    if (!Number.isFinite(limit) || limit <= 0) return
    if (!Number.isFinite(closingDay) || closingDay < 1 || closingDay > 31) return
    if (!Number.isFinite(dueDay) || dueDay < 1 || dueDay > 31) return

    const payload = {
      entityId: cardEntityId,
      name: cleanedName,
      brand: cleanedBrand,
      lastDigits: digits,
      limit,
      closingDay,
      dueDay,
      color: cardColor,
    }

    if (editingCardId) updateCreditCard(editingCardId, payload)
    else addCreditCard(payload)
    closeModal()
  }

  const removeCard = () => {
    if (!editingCardId) return
    deleteCreditCard(editingCardId)
    closeModal()
  }

  const submitPurchase = () => {
    const card = creditCards.find(c => c.id === purchaseCardId)
    if (!card) return

    const cleanedDescription = (purchaseDescription || '').trim()
    const amount = parseAmount(purchaseAmountInput)
    const installments = Number(purchaseInstallmentsInput)
    const currentInstallment = Number(purchaseCurrentInstallmentInput)

    if (!cleanedDescription) return
    if (!Number.isFinite(amount) || amount <= 0) return
    if (!purchaseDate) return
    if (!purchaseCategoryId) return
    if (!purchaseAccountId) return
    if (!Number.isFinite(installments) || installments < 1) return
    if (!Number.isFinite(currentInstallment) || currentInstallment < 1 || currentInstallment > installments) return

    const txId = (isPurchaseFormOpen && editingPurchaseId)
      ? (modalOpen?.data?.purchase?.transactionId || makeId('tx'))
      : makeId('tx')

    const txPayload = {
      id: txId,
      type: 'expense',
      entityId: card.entityId,
      accountId: purchaseAccountId,
      categoryId: purchaseCategoryId,
      description: `${card.name} • ${cleanedDescription}`,
      amount,
      date: purchaseDate,
    }

    const purchasePayload = {
      description: cleanedDescription,
      amount,
      installments,
      currentInstallment,
      date: purchaseDate,
      categoryId: purchaseCategoryId,
      transactionId: txId,
      accountId: purchaseAccountId,
    }

    if (editingPurchaseId) {
      if (modalOpen?.data?.purchase?.transactionId) updateTransaction(txId, txPayload)
      else addTransaction(txPayload)
      updateCardPurchase(purchaseCardId, editingPurchaseId, purchasePayload)
    } else {
      addTransaction(txPayload)
      addCardPurchase(purchaseCardId, purchasePayload)
    }

    closeModal()
  }

  const removePurchase = () => {
    if (!purchaseCardId || !editingPurchaseId) return
    deleteCardPurchase(purchaseCardId, editingPurchaseId)
    closeModal()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Cartões de crédito</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Controle faturas, parcelas e limites</p>
        </div>
        <div className="flex items-center gap-3">
          <input 
            type="month" 
            className="input-field py-2 text-sm" 
            value={currentMonth} 
            onChange={(e) => setCurrentMonth(e.target.value)} 
          />
          <button
            className="btn-primary flex items-center gap-2 text-sm whitespace-nowrap"
            onClick={() => openModal('credit-card-form', { mode: 'create', entityId: activeEntity })}
          >
            <Plus size={16} /> Novo cartão
          </button>
        </div>
      </div>

      {cards.length === 0 && (
        <div className="glass-card">
          <EmptyState
            icon={CreditCard}
            title="Nenhum cartão cadastrado"
            description="Crie um cartão para controlar compras e limites."
            action="Criar cartão"
            onAction={() => openModal('credit-card-form', { mode: 'create', entityId: activeEntity })}
          />
        </div>
      )}

      {cards.map(card => {
        const limit = Number(card.limit || 0)
        const purchases = (card.purchases || []).filter(p => p.date && p.date.startsWith(currentMonth))
        const used = purchases.reduce((s, p) => s + p.amount, 0)
        const usedPct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0
        const available = Math.max(0, limit - used)
        const totalUsed = (card.purchases || []).reduce((s, p) => s + p.amount, 0) // Actual debt
        const cardColorValue = card.color || '#6C3AFF'
        const hasValidAccount = getEntityAccounts(card.entityId).length > 0
        const hasValidCategory = expenseCategories.length > 0
        const canLaunchPurchase = hasValidAccount && hasValidCategory

        return (
          <div key={card.id} className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Visual Card */}
              <div
                className="credit-card-visual flex flex-col justify-between text-white cursor-pointer"
                style={{
                  background: `linear-gradient(135deg, #1A1033 0%, #2D1F5E 40%, ${cardColorValue} 100%)`,
                  boxShadow: `0 20px 40px ${cardColorValue}33`,
                }}
                onClick={() => openModal('credit-card-form', { mode: 'edit', card })}
              >
                <div className="flex justify-between items-start relative z-10">
                  <div>
                    <p className="text-xs font-medium opacity-70">{card.brand}</p>
                    <p className="text-lg font-bold mt-1">{card.name}</p>
                  </div>
                  <CreditCard size={28} className="opacity-50" />
                </div>
                <div className="relative z-10">
                  <p className="text-xl font-mono tracking-[0.25em] mb-4 opacity-90">
                    •••• •••• •••• {card.lastDigits}
                  </p>
                  <div className="flex justify-between text-xs opacity-70">
                    <span>Fecha dia {card.closingDay}</span>
                    <span>Vence dia {card.dueDay}</span>
                  </div>
                </div>
              </div>

              {/* Limit info */}
              <div className="glass-card p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Fatura {new Date(currentMonth + '-01T12:00:00').toLocaleDateString('pt-BR', { month: 'long' })}</p>
                  <p className="text-3xl font-bold number-display mt-2" style={{ color: 'var(--text-primary)' }}>
                    {formatCurrency(used)}
                  </p>
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
                    <span>{usedPct}% do limite</span>
                    <span>Dívida total: {formatCurrency(totalUsed)}</span>
                  </div>
                  <ProgressBar
                    value={totalUsed}
                    max={limit || 1}
                    color={usedPct > 80 ? '#FF4757' : usedPct > 60 ? '#FFAA2C' : '#00D68F'}
                    height={10}
                  />
                </div>
              </div>

              {/* Available */}
              <div className="glass-card p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Disponível</p>
                  <p className="text-3xl font-bold number-display mt-2" style={{ color: '#00D68F' }}>
                    {formatCurrency(limit - totalUsed)}
                  </p>
                </div>
                <div className="flex gap-2 mt-4">
                  <button
                    className={`btn-primary flex-1 text-xs py-2 ${!canLaunchPurchase ? 'opacity-50 cursor-not-allowed' : ''}`}
                    disabled={!canLaunchPurchase}
                    onClick={() => {
                      if (!canLaunchPurchase) return
                      openModal('credit-card-purchase-form', { mode: 'create', cardId: card.id })
                    }}
                  >
                    Lançar compra
                  </button>
                  <button
                    className="btn-secondary flex-1 text-xs py-2"
                    onClick={() => openModal('credit-card-statement', { cardId: card.id })}
                  >
                    Ver detalhes
                  </button>
                </div>
              </div>
            </div>

            {/* Purchases */}
            <div className="glass-card overflow-hidden">
              <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border-default)' }}>
                <div className="flex items-center gap-2">
                  <ShoppingBag size={16} style={{ color: 'var(--text-muted)' }} />
                  <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Compras da fatura</span>
                </div>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{purchases.length} lançamentos</span>
              </div>

              {purchases.length === 0 && (
                <div className="px-5 py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  Nenhuma compra lançada neste cartão.
                </div>
              )}

              {purchases.map(purchase => {
                const cat = getCategoryById(purchase.categoryId)
                const date = new Date(purchase.date + 'T12:00:00')
                const hasInstallments = purchase.installments > 1

                return (
                  <div
                    key={purchase.id}
                    className="flex items-center gap-4 px-5 py-3.5 table-row cursor-pointer"
                    onClick={() => openModal('credit-card-purchase-form', { mode: 'edit', cardId: card.id, purchase })}
                  >
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm" style={{ background: 'var(--surface-2)' }}>
                      {cat?.icon || '🛒'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{purchase.description}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                        </span>
                        {hasInstallments && (
                          <span
                            className="text-xs font-semibold px-1.5 py-0.5 rounded-md"
                            style={{ background: 'rgba(108,58,255,0.08)', color: '#6C3AFF' }}
                          >
                            {purchase.currentInstallment}/{purchase.installments}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-sm font-semibold number-display" style={{ color: 'var(--text-primary)' }}>
                      {formatCurrency(purchase.amount)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {isCardFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-lg rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {editingCardId ? 'Editar cartão' : 'Novo cartão'}
              </h2>
              <div className="flex items-center gap-2">
                {editingCardId && (
                  <button onClick={removeCard} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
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
                  <select className="input-field" value={cardEntityId} onChange={(e) => setCardEntityId(e.target.value)}>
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
                <input className="input-field" value={cardName} onChange={(e) => setCardName(e.target.value)} placeholder="Ex: Nubank Ultravioleta" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Bandeira
                  </label>
                  <input className="input-field" value={cardBrand} onChange={(e) => setCardBrand(e.target.value)} placeholder="Ex: Visa" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Final
                  </label>
                  <input className="input-field" value={cardLastDigits} onChange={(e) => setCardLastDigits(e.target.value)} placeholder="Ex: 1234" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Limite
                  </label>
                  <input className="input-field font-mono" value={cardLimitInput} onChange={(e) => setCardLimitInput(e.target.value)} placeholder="R$ 0,00" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Cor
                  </label>
                  <input type="color" className="input-field" value={cardColor} onChange={(e) => setCardColor(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Fecha dia
                  </label>
                  <input className="input-field" value={cardClosingDayInput} onChange={(e) => setCardClosingDayInput(e.target.value)} placeholder="1-31" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Vence dia
                  </label>
                  <input className="input-field" value={cardDueDayInput} onChange={(e) => setCardDueDayInput(e.target.value)} placeholder="1-31" />
                </div>
              </div>

              <button className="btn-primary text-sm" onClick={submitCard}>
                {editingCardId ? 'Salvar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isPurchaseFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-lg rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {editingPurchaseId ? 'Editar compra' : 'Lançar compra'}
              </h2>
              <div className="flex items-center gap-2">
                {editingPurchaseId && (
                  <button onClick={removePurchase} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                    <Trash2 size={18} style={{ color: '#FF4757' }} />
                  </button>
                )}
                <button onClick={closeModal} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                  <X size={20} style={{ color: 'var(--text-muted)' }} />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Descrição
                </label>
                <input className="input-field" value={purchaseDescription} onChange={(e) => setPurchaseDescription(e.target.value)} placeholder="Ex: Mercado, Uber, Compra online" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Valor
                  </label>
                  <input className="input-field font-mono" value={purchaseAmountInput} onChange={(e) => setPurchaseAmountInput(e.target.value)} placeholder="R$ 0,00" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Data
                  </label>
                  <input type="date" className="input-field" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Conta de pagamento
                </label>
                <select className="input-field" value={purchaseAccountId} onChange={(e) => setPurchaseAccountId(e.target.value)}>
                  <option value="">Selecione</option>
                  {(() => {
                    const card = creditCards.find(c => c.id === purchaseCardId)
                    const accs = card ? getEntityAccounts(card.entityId) : []
                    return accs.map(a => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))
                  })()}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Categoria
                </label>
                <select className="input-field" value={purchaseCategoryId} onChange={(e) => setPurchaseCategoryId(e.target.value)}>
                  <option value="">Selecione</option>
                  {expenseCategories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Parcelas
                  </label>
                  <input className="input-field" value={purchaseInstallmentsInput} onChange={(e) => setPurchaseInstallmentsInput(e.target.value)} placeholder="1" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Parcela atual
                  </label>
                  <input className="input-field" value={purchaseCurrentInstallmentInput} onChange={(e) => setPurchaseCurrentInstallmentInput(e.target.value)} placeholder="1" />
                </div>
              </div>

              <button className="btn-primary text-sm" onClick={submitPurchase}>
                {editingPurchaseId ? 'Salvar' : 'Lançar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isStatementOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-2xl rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Fatura</h2>
              <button onClick={closeModal} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                <X size={20} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            {(() => {
              const cardId = modalOpen?.data?.cardId
              const card = creditCards.find(c => c.id === cardId)
              if (!card) return null
              const limit = Number(card.limit || 0)
              const purchases = (card.purchases || []).filter(p => p.date && p.date.startsWith(currentMonth))
              const used = purchases.reduce((s, p) => s + p.amount, 0)
              const totalUsed = (card.purchases || []).reduce((s, p) => s + p.amount, 0)
              const available = limit - totalUsed

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="glass-card p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Cartão</p>
                      <p className="text-sm font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>{card.name}</p>
                      <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                        Fecha dia {card.closingDay} • Vence dia {card.dueDay}
                      </p>
                    </div>
                    <div className="glass-card p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Fatura {new Date(currentMonth + '-01T12:00:00').toLocaleDateString('pt-BR', { month: 'long' })}</p>
                      <p className="text-lg font-bold number-display mt-1" style={{ color: 'var(--text-primary)' }}>{formatCurrency(used)}</p>
                      <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Dívida total: {formatCurrency(totalUsed)}</p>
                    </div>
                    <div className="glass-card p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Disponível</p>
                      <p className="text-lg font-bold number-display mt-1" style={{ color: '#00D68F' }}>{formatCurrency(available)}</p>
                      <button
                        className={`btn-secondary text-xs mt-3 w-full py-2 ${getEntityAccounts(card.entityId).length === 0 || expenseCategories.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                        disabled={getEntityAccounts(card.entityId).length === 0 || expenseCategories.length === 0}
                        onClick={() => {
                          if (getEntityAccounts(card.entityId).length === 0 || expenseCategories.length === 0) return
                          openModal('credit-card-purchase-form', { mode: 'create', cardId: card.id })
                        }}
                      >
                        Lançar compra
                      </button>
                    </div>
                  </div>

                  <div className="glass-card overflow-hidden">
                    <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border-default)' }}>
                      <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Lançamentos do mês</span>
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{purchases.length} itens</span>
                    </div>
                    {purchases.length === 0 && (
                      <div className="px-5 py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                        Nenhuma compra lançada neste cartão.
                      </div>
                    )}
                    {purchases.map(purchase => {
                      const cat = getCategoryById(purchase.categoryId)
                      const date = new Date(purchase.date + 'T12:00:00')
                      const hasInstallments = purchase.installments > 1
                      return (
                        <div
                          key={purchase.id}
                          className="flex items-center gap-4 px-5 py-3.5 table-row cursor-pointer"
                          onClick={() => openModal('credit-card-purchase-form', { mode: 'edit', cardId: card.id, purchase })}
                        >
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm" style={{ background: 'var(--surface-2)' }}>
                            {cat?.icon || '🛒'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{purchase.description}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                {date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                              </span>
                              {hasInstallments && (
                                <span
                                  className="text-xs font-semibold px-1.5 py-0.5 rounded-md"
                                  style={{ background: 'rgba(108,58,255,0.08)', color: '#6C3AFF' }}
                                >
                                  {purchase.currentInstallment}/{purchase.installments}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="text-sm font-semibold number-display" style={{ color: 'var(--text-primary)' }}>
                            {formatCurrency(purchase.amount)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })()}
          </div>
        </div>
      )}
    </div>
  )
}
