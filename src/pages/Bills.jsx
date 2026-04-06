import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { EmptyState, StatusBadge } from '../components/ui/Components'
import { Plus, AlertCircle, CheckCircle2, Clock, Calendar, ChevronLeft, ChevronRight, X, Trash2, Camera, Upload } from 'lucide-react'
import { formatCurrency } from '../data/mockData'

export default function Bills() {
  const {
    activeEntity,
    categories,
    entities,
    costCenters,
    contacts,
    getEntityBills,
    getCategoryById,
    getEntityAccounts,
    modalOpen,
    openModal,
    closeModal,
    addTransaction,
    addBill,
    updateBill,
    deleteBill,
    markBillPaid,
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

  const allBills = typeof getEntityBills === 'function' ? getEntityBills(activeEntity) : []
  const monthBills = useMemo(() => (allBills || []).filter(b => (b.dueDate || '').slice(0, 7) === monthKey), [allBills, monthKey])
  const pending = useMemo(() => monthBills.filter(b => b.status === 'pending').sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [monthBills])
  const paid = useMemo(() => monthBills.filter(b => b.status === 'paid').sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [monthBills])
  const today = new Date()
  const todayKey = today.toISOString().slice(0, 10)
  const overdueBills = useMemo(() => {
    return (allBills || [])
      .filter(b => b.status === 'pending' && b.dueDate && b.dueDate < todayKey)
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
  }, [allBills, todayKey])

  const overduePreviousMonths = useMemo(() => overdueBills.filter(b => (b.dueDate || '').slice(0, 7) < monthKey), [monthKey, overdueBills])
  const overdueTotal = useMemo(() => overdueBills.reduce((s, b) => s + Number(b.amount || 0), 0), [overdueBills])

  const visibleBills = view === 'paid'
    ? paid
    : (view === 'overdue' ? overdueBills : pending)

  const totalPending = pending.reduce((s, b) => s + b.amount, 0)

  const expenseCategories = useMemo(() => categories.filter(c => c.type === 'expense'), [categories])

  const isFormOpen = modalOpen?.id === 'bill-form'
  const [editingId, setEditingId] = useState(null)
  const [formEntityId, setFormEntityId] = useState('')
  const [description, setDescription] = useState('')
  const [contactId, setContactId] = useState('')
  const [amountInput, setAmountInput] = useState('')
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [categoryId, setCategoryId] = useState('')
  const [recurring, setRecurring] = useState(false)
  const [costCenterId, setCostCenterId] = useState('')
  const [invoiceImage, setInvoiceImage] = useState(null)

  const uploadInputRef = useRef(null)
  const cameraInputRef = useRef(null)
  const videoRef = useRef(null)
  const cameraStreamRef = useRef(null)

  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')

  const [payingBill, setPayingBill] = useState(null)
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [payAccountId, setPayAccountId] = useState('')
  const [payCategoryId, setPayCategoryId] = useState('')
  const [payAmountInput, setPayAmountInput] = useState('')
  const [isPartialPayment, setIsPartialPayment] = useState(false)
  const isPayModalOpen = Boolean(payingBill)

  useEffect(() => {
    if (payingBill) {
      setPayAmountInput(String(payingBill.amount))
      setIsPartialPayment(false)
    }
  }, [payingBill])

  useEffect(() => {
    if (!isFormOpen) return

    const mode = modalOpen?.data?.mode
    const bill = modalOpen?.data?.bill
    const presetEntityId = modalOpen?.data?.entityId
    const defaultEntityId = activeEntity === 'all'
      ? (presetEntityId && presetEntityId !== 'all'
        ? presetEntityId
        : (entities.find(e => e.personType === 'PJ')?.id || entities[0]?.id || ''))
      : activeEntity

    if (mode === 'edit' && bill) {
      setEditingId(bill.id)
      setFormEntityId(bill.entityId || defaultEntityId)
      setDescription(bill.description || '')
      setContactId(bill.contactId || '')
      setAmountInput(bill.amount != null ? String(bill.amount) : '')
      setDueDate(bill.dueDate || new Date().toISOString().slice(0, 10))
      setCategoryId(bill.categoryId || expenseCategories[0]?.id || '')
      setRecurring(Boolean(bill.recurring))
      setCostCenterId(bill.costCenterId || '')
      setInvoiceImage(bill.invoiceImage || null)
      return
    }

    setEditingId(null)
    setFormEntityId(defaultEntityId)
    setDescription('')
    setContactId('')
    setAmountInput('')
    setDueDate(new Date().toISOString().slice(0, 10))
    setCategoryId(expenseCategories[0]?.id || '')
    setRecurring(false)
    setCostCenterId('')
    setInvoiceImage(null)
  }, [activeEntity, entities, expenseCategories, isFormOpen, modalOpen])

  const isPJFormEntity = useMemo(() => {
    const ent = (entities || []).find(e => e.id === formEntityId) || null
    return ent?.personType === 'PJ'
  }, [entities, formEntityId])

  const availableCostCenters = useMemo(() => {
    if (!isPJFormEntity) return []
    return (costCenters || []).filter(cc => cc.entityId === formEntityId)
  }, [costCenters, formEntityId, isPJFormEntity])

  useEffect(() => {
    if (!isFormOpen) return
    if (!isPJFormEntity) {
      if (costCenterId) setCostCenterId('')
      return
    }
    if (!costCenterId) return
    if (!availableCostCenters.some(cc => cc.id === costCenterId)) setCostCenterId('')
  }, [availableCostCenters, costCenterId, isFormOpen, isPJFormEntity])

  const stopCameraStream = () => {
    const stream = cameraStreamRef.current
    if (!stream) return
    stream.getTracks().forEach(t => t.stop())
    cameraStreamRef.current = null
  }

  const closeCamera = () => {
    setCameraOpen(false)
    stopCameraStream()
    setCameraError('')
  }

  useEffect(() => {
    if (cameraOpen) return
    stopCameraStream()
  }, [cameraOpen])

  useEffect(() => {
    if (isPayModalOpen) return
    if (isFormOpen) return
    closeCamera()
  }, [isFormOpen, isPayModalOpen])

  const onPickInvoiceFile = async (e) => {
    const file = e.target.files?.[0] || null
    e.target.value = ''
    if (!file) return
    if (!file.type?.startsWith('image/')) return
    if (file.size > 3 * 1024 * 1024) {
      window.alert('Imagem muito grande. Selecione uma imagem menor que 3MB.')
      return
    }

    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = () => reject(new Error('Falha ao ler o arquivo'))
      reader.readAsDataURL(file)
    })
    if (typeof dataUrl === 'string') setInvoiceImage(dataUrl)
  }

  const openCamera = async () => {
    setCameraError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click()
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      cameraStreamRef.current = stream
      setCameraOpen(true)

      queueMicrotask(async () => {
        const el = videoRef.current
        if (!el) return
        el.srcObject = stream
        try {
          await el.play()
        } catch {
        }
      })
    } catch {
      setCameraError('Não foi possível acessar a câmera. Verifique a permissão do navegador.')
      cameraInputRef.current?.click()
    }
  }

  const captureCamera = () => {
    const video = videoRef.current
    if (!video) return
    const w = video.videoWidth || 1280
    const h = video.videoHeight || 720
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, w, h)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
    setInvoiceImage(dataUrl)
    closeCamera()
  }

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

  const submitBill = () => {
    const amount = parseAmount(amountInput)
    const cleanedDescription = (description || '').trim()
    const payload = {
      entityId: formEntityId,
      categoryId,
      description: cleanedDescription,
      amount,
      dueDate,
      recurring,
      costCenterId: isPJFormEntity ? (costCenterId || null) : null,
      contactId: contactId || null,
      invoiceImage,
    }

    if (!formEntityId || formEntityId === 'all') return
    if (!cleanedDescription) return
    if (!Number.isFinite(amount) || amount <= 0) return
    if (!dueDate) return

    if (editingId) updateBill(editingId, payload)
    else addBill(payload)
    closeModal()
  }

  const removeBill = () => {
    if (!editingId) return
    deleteBill(editingId)
    closeModal()
  }

  const payAccounts = useMemo(() => {
    if (!payingBill?.entityId) return []
    return getEntityAccounts(payingBill.entityId)
  }, [getEntityAccounts, payingBill?.entityId])

  const submitPay = () => {
    if (!payingBill) return
    if (!payDate) return
    if (!payAccountId) return
    if (!payCategoryId) return
    const finalAmount = parseAmount(payAmountInput)
    if (!Number.isFinite(finalAmount) || finalAmount <= 0) return

    const txId = `tx-${Date.now()}-${Math.random().toString(16).slice(2)}`
    
    addTransaction({
      id: txId,
      type: 'expense',
      entityId: payingBill.entityId,
      accountId: payAccountId,
      categoryId: payCategoryId,
      costCenterId: payingBill.costCenterId || null,
      description: payingBill.description,
      amount: finalAmount,
      date: payDate,
    })

    markBillPaid(payingBill.id, { 
      transactionId: txId, 
      accountId: payAccountId, 
      date: payDate,
      amount: finalAmount,
      isPartial: isPartialPayment
    })
    
    setPayingBill(null)
  }

  return (
    <div className="space-y-6">
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onPickInvoiceFile}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onPickInvoiceFile}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Contas a pagar</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Gerencie seus compromissos financeiros</p>
        </div>
        <button
          className="btn-primary flex items-center gap-2 text-sm"
          onClick={() => openModal('new-transaction', { type: 'expense', paymentMethod: 'bill' })}
        >
          <Plus size={16} /> Nova conta
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,71,87,0.1)' }}>
            <AlertCircle size={20} style={{ color: '#FF4757' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total a pagar</p>
            <p className="text-lg font-bold number-display" style={{ color: '#FF4757' }}>{formatCurrency(totalPending)}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,214,143,0.1)' }}>
            <CheckCircle2 size={20} style={{ color: '#00D68F' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Pagas este mês</p>
            <p className="text-lg font-bold number-display" style={{ color: '#00D68F' }}>{paid.length}</p>
          </div>
        </div>
      </div>

      {overdueBills.length > 0 && view !== 'overdue' && (
        <div className="glass-card p-4 flex items-center justify-between gap-4" style={{ border: '1px solid rgba(255,71,87,0.25)' }}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(255,71,87,0.12)' }}>
              <AlertCircle size={20} style={{ color: '#FF4757' }} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                Você tem {overdueBills.length} conta{overdueBills.length === 1 ? '' : 's'} em atraso ({formatCurrency(overdueTotal)})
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
              ? <AlertCircle size={16} style={{ color: '#FF4757' }} />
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
                style={{ background: view === 'paid' ? 'var(--surface-0)' : 'transparent', color: view === 'paid' ? 'var(--text-primary)' : 'var(--text-muted)' }}
                onClick={() => setView('paid')}
              >
                Pagas
              </button>
              <button
                className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                style={{ background: view === 'overdue' ? 'var(--surface-0)' : 'transparent', color: view === 'overdue' ? 'var(--text-primary)' : (overdueBills.length > 0 ? '#FF4757' : 'var(--text-muted)') }}
                onClick={() => setView('overdue')}
              >
                Atrasadas{overdueBills.length > 0 ? ` (${overdueBills.length})` : ''}
              </button>
            </div>
          </div>
        </div>

        {visibleBills.length === 0 && (
          <EmptyState
            icon={AlertCircle}
            title={view === 'paid' ? 'Nenhuma conta paga' : (view === 'overdue' ? 'Nenhuma conta em atraso' : 'Nenhuma conta pendente')}
            description={view === 'paid'
              ? 'Não existem contas pagas neste mês.'
              : (view === 'overdue'
                ? 'Não existem contas vencidas em aberto.'
                : 'Não existem contas a pagar neste mês.')}
            action={view === 'paid' ? null : 'Criar conta a pagar'}
            onAction={view === 'paid' ? null : () => openModal('bill-form', { mode: 'create', entityId: activeEntity })}
          />
        )}
        {visibleBills.map(bill => {
          const cat = getCategoryById(bill.categoryId)
          const due = new Date(bill.dueDate + 'T12:00:00')
          const daysLeft = Math.ceil((due - today) / 86400000)
          const isUrgent = daysLeft <= 3
          const isOverdue = daysLeft < 0
          const entityAccounts = getEntityAccounts(bill.entityId)
          const defaultAccountId = entityAccounts[0]?.id || ''
          const fallbackCategoryId = bill.categoryId || expenseCategories[0]?.id || ''
          const canPay = bill.status === 'pending' && Boolean(canEditEntity?.(bill.entityId))
          const badgeStatus = bill.status === 'paid' ? 'paid' : (isOverdue ? 'overdue' : bill.status)

          return (
            <div
              key={bill.id}
              className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-[var(--surface-1)] transition-colors"
              onClick={() => openModal('bill-form', { mode: 'edit', bill })}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-base" style={{ background: 'var(--surface-2)' }}>
                {cat?.icon || '📄'}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{bill.description}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{cat?.name || 'Sem categoria'}</span>
                  {bill.recurring && (
                    <span className="text-xs px-1.5 py-0.5 rounded-md" style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}>
                      Recorrente
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right mr-4">
                <p className="text-xs font-medium" style={{ color: bill.status === 'paid' ? 'var(--text-secondary)' : (isUrgent || isOverdue ? '#FF4757' : 'var(--text-secondary)') }}>
                  {due.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                </p>
                <p className="text-xs" style={{ color: bill.status === 'paid' ? 'var(--text-muted)' : (isUrgent || isOverdue ? '#FF4757' : 'var(--text-muted)') }}>
                  {bill.status === 'paid' ? 'Pago' : isOverdue ? 'Vencida!' : daysLeft === 0 ? 'Hoje' : `em ${daysLeft}d`}
                </p>
              </div>

              <span className="text-sm font-bold number-display min-w-[100px] text-right" style={{ color: '#FF4757' }}>
                {formatCurrency(bill.amount)}
              </span>

              <StatusBadge status={badgeStatus} />

              {bill.status === 'pending' && (
                <button
                  disabled={!canPay}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (!canPay) return
                    setPayingBill(bill)
                    setPayDate(bill.dueDate || new Date().toISOString().slice(0, 10))
                    setPayAccountId(defaultAccountId || '')
                    setPayCategoryId(fallbackCategoryId || '')
                    setInvoiceImage(bill.invoiceImage || null)
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:scale-105"
                  style={{
                    background: 'rgba(0,214,143,0.1)',
                    color: '#00D68F',
                    opacity: canPay ? 1 : 0.5,
                    cursor: canPay ? 'pointer' : 'not-allowed',
                  }}
                >
                  Pagar
                </button>
              )}
            </div>
          )
        })}
      </div>

      {isPayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setPayingBill(null)}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-lg rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                Registrar pagamento
              </h2>
              <button onClick={() => setPayingBill(null)} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                <X size={20} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Data do pagamento
                </label>
                <input type="date" className="input-field" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Conta
                </label>
                <select className="input-field" value={payAccountId} onChange={(e) => setPayAccountId(e.target.value)}>
                  <option value="">Selecione</option>
                  {payAccounts.map(acc => (
                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Categoria
                </label>
                <select className="input-field" value={payCategoryId} onChange={(e) => setPayCategoryId(e.target.value)}>
                  <option value="">Selecione</option>
                  {expenseCategories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Descrição
                  </label>
                  <input className="input-field" value={payingBill?.description || ''} disabled />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Valor Pago
                  </label>
                  <input 
                    className="input-field font-mono text-lg" 
                    value={payAmountInput} 
                    onChange={e => setPayAmountInput(e.target.value)}
                    placeholder="R$ 0,00"
                  />
                </div>
              </div>

              {parseAmount(payAmountInput) < (payingBill?.amount || 0) && (
                <label className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded border-amber-500 text-amber-500 focus:ring-amber-500"
                    checked={isPartialPayment} 
                    onChange={e => setIsPartialPayment(e.target.checked)} 
                  />
                  <div className="flex-1">
                    <p className="text-xs font-bold text-amber-600">Este é um pagamento parcial?</p>
                    <p className="text-[10px] text-amber-600/80">Se marcado, o sistema criará uma nova conta com o saldo restante ({formatCurrency((payingBill?.amount || 0) - parseAmount(payAmountInput))}).</p>
                  </div>
                </label>
              )}

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Nota fiscal
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="px-3 py-2 rounded-xl text-xs font-semibold transition-colors hover:bg-[var(--surface-2)]"
                    style={{ background: 'var(--surface-1)', color: 'var(--text-secondary)' }}
                    onClick={() => uploadInputRef.current?.click()}
                  >
                    <span className="inline-flex items-center gap-2"><Upload size={14} /> Upload</span>
                  </button>
                  <button
                    type="button"
                    className="px-3 py-2 rounded-xl text-xs font-semibold transition-colors hover:bg-[var(--surface-2)]"
                    style={{ background: 'var(--surface-1)', color: 'var(--text-secondary)' }}
                    onClick={openCamera}
                  >
                    <span className="inline-flex items-center gap-2"><Camera size={14} /> Câmera</span>
                  </button>
                  {invoiceImage && (
                    <button
                      type="button"
                      className="px-3 py-2 rounded-xl text-xs font-semibold transition-colors hover:bg-[var(--surface-2)]"
                      style={{ background: 'var(--surface-1)', color: 'var(--text-secondary)' }}
                      onClick={() => setInvoiceImage(null)}
                    >
                      Remover
                    </button>
                  )}
                </div>
                {invoiceImage && (
                  <div className="mt-3 rounded-2xl overflow-hidden" style={{ border: '1px solid var(--border-default)' }}>
                    <img src={invoiceImage} alt="Nota fiscal" className="w-full max-h-64 object-contain" />
                  </div>
                )}
                {cameraError && (
                  <div className="mt-2 text-xs" style={{ color: '#FF4757' }}>
                    {cameraError}
                  </div>
                )}
              </div>

              <button className="btn-primary text-sm" onClick={submitPay} disabled={!payDate || !payAccountId || !payCategoryId}>
                Confirmar pagamento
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
                {editingId ? 'Editar conta a pagar' : 'Nova conta a pagar'}
              </h2>
              <div className="flex items-center gap-2">
                {editingId && (
                  <button onClick={removeBill} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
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
                  placeholder="Ex: Aluguel, Internet, Fornecedor X..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Fornecedor
                </label>
                <select
                  className="input-field"
                  value={contactId}
                  onChange={(e) => setContactId(e.target.value)}
                >
                  <option value="">Selecione um fornecedor (opcional)</option>
                  {contacts
                    .filter(c => (c.type === 'supplier' || c.type === 'both') && (c.entityId === 'all' || c.entityId === formEntityId))
                    .map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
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
                    Vencimento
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
                  {expenseCategories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>

              {isPJFormEntity && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Centro de custo
                  </label>
                  <select className="input-field" value={costCenterId} onChange={(e) => setCostCenterId(e.target.value)}>
                    <option value="">Selecione</option>
                    {availableCostCenters.map(cc => (
                      <option key={cc.id} value={cc.id}>{cc.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <label className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                <input type="checkbox" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} />
                Recorrente
              </label>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Nota fiscal
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="px-3 py-2 rounded-xl text-xs font-semibold transition-colors hover:bg-[var(--surface-2)]"
                    style={{ background: 'var(--surface-1)', color: 'var(--text-secondary)' }}
                    onClick={() => uploadInputRef.current?.click()}
                  >
                    <span className="inline-flex items-center gap-2"><Upload size={14} /> Upload</span>
                  </button>
                  <button
                    type="button"
                    className="px-3 py-2 rounded-xl text-xs font-semibold transition-colors hover:bg-[var(--surface-2)]"
                    style={{ background: 'var(--surface-1)', color: 'var(--text-secondary)' }}
                    onClick={openCamera}
                  >
                    <span className="inline-flex items-center gap-2"><Camera size={14} /> Câmera</span>
                  </button>
                  {invoiceImage && (
                    <button
                      type="button"
                      className="px-3 py-2 rounded-xl text-xs font-semibold transition-colors hover:bg-[var(--surface-2)]"
                      style={{ background: 'var(--surface-1)', color: 'var(--text-secondary)' }}
                      onClick={() => setInvoiceImage(null)}
                    >
                      Remover
                    </button>
                  )}
                </div>
                {invoiceImage && (
                  <div className="mt-3 rounded-2xl overflow-hidden" style={{ border: '1px solid var(--border-default)' }}>
                    <img src={invoiceImage} alt="Nota fiscal" className="w-full max-h-64 object-contain" />
                  </div>
                )}
                {cameraError && (
                  <div className="mt-2 text-xs" style={{ color: '#FF4757' }}>
                    {cameraError}
                  </div>
                )}
              </div>

              <button className="btn-primary text-sm" onClick={submitBill}>
                {editingId ? 'Salvar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {cameraOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" onClick={closeCamera}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-3xl rounded-3xl p-4 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Câmera</h3>
              <button onClick={closeCamera} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                <X size={20} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--surface-1)' }}>
              <video ref={videoRef} playsInline muted autoPlay className="w-full max-h-[60vh] object-contain" />
            </div>

            <div className="flex items-center justify-end gap-2 mt-4">
              <button
                type="button"
                className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors hover:bg-[var(--surface-2)]"
                style={{ background: 'var(--surface-1)', color: 'var(--text-secondary)' }}
                onClick={closeCamera}
              >
                Cancelar
              </button>
              <button type="button" className="btn-primary text-sm" onClick={captureCamera}>
                Capturar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
