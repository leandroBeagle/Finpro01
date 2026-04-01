import { useApp } from '../../contexts/AppContext'
import { X, Trash2, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Camera, Upload } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

const makeId = (prefix) => {
  try {
    return crypto.randomUUID()
  } catch {
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
  }
}

export default function NewTransactionModal() {
  const { 
    modalOpen, closeModal, activeEntity, entities, categories, contacts, 
    getEntityAccounts, getEntityCostCenters, getEntityCards, getAccountById, 
    addTransaction, updateTransaction, deleteTransaction, addInstallments 
  } = useApp()
  const [txType, setTxType] = useState('expense')
  const [description, setDescription] = useState('')
  const [contactId, setContactId] = useState('')
  const [amountInput, setAmountInput] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [accountId, setAccountId] = useState('')
  const [toAccountId, setToAccountId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [costCenterId, setCostCenterId] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [attachment, setAttachment] = useState(null)

  // Payment method and installments
  const [paymentMethod, setPaymentMethod] = useState('account')
  const [installments, setInstallments] = useState(1)
  const [cardId, setCardId] = useState('')
  const [recurring, setRecurring] = useState(false)

  const uploadInputRef = useRef(null)
  const cameraInputRef = useRef(null)
  const videoRef = useRef(null)
  const cameraStreamRef = useRef(null)

  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')

  const isEditing = modalOpen?.id === 'edit-transaction'
  const isCreating = modalOpen?.id === 'new-transaction'

  const modalEntityId = modalOpen?.data?.entityId
  const effectiveEntityId = modalEntityId && modalEntityId !== 'all'
    ? modalEntityId
    : (activeEntity === 'all' ? null : activeEntity)

  const accountScopeEntity = isCreating && modalEntityId && modalEntityId !== 'all'
    ? modalEntityId
    : activeEntity

  const filteredAccounts = useMemo(() => {
    if (typeof getEntityAccounts !== 'function') return []
    const all = getEntityAccounts(accountScopeEntity) || []
    if (txType === 'transfer') return all
    if (paymentMethod === 'cash') return all.filter(a => a.type === 'cash')
    if (paymentMethod === 'account') return all.filter(a => a.type !== 'cash')
    return all
  }, [accountScopeEntity, getEntityAccounts, paymentMethod, txType])

  const filteredCards = useMemo(() => {
    if (typeof getEntityCards !== 'function') return []
    return getEntityCards(accountScopeEntity) || []
  }, [accountScopeEntity, getEntityCards])

  const filteredCategories = useMemo(() => {
    if (!Array.isArray(categories)) return []
    return categories.filter(c => {
      if (txType === 'income') return c.type === 'income'
      if (txType === 'expense') return c.type === 'expense'
      return false
    })
  }, [categories, txType])

  const selectedEntityId = useMemo(() => {
    if (txType === 'transfer') return null
    if (typeof getAccountById !== 'function') return effectiveEntityId || null
    const acc = accountId ? getAccountById(accountId) : null
    return acc?.entityId || effectiveEntityId || null
  }, [accountId, effectiveEntityId, getAccountById, txType])

  const isPJEntity = useMemo(() => {
    if (!selectedEntityId || !Array.isArray(entities)) return false
    const ent = entities.find(e => e.id === selectedEntityId) || null
    return ent?.personType === 'PJ'
  }, [entities, selectedEntityId])

  const availableCostCenters = useMemo(() => {
    if (!selectedEntityId || typeof getEntityCostCenters !== 'function') return []
    return getEntityCostCenters(selectedEntityId) || []
  }, [getEntityCostCenters, selectedEntityId])

  const filteredContacts = useMemo(() => {
    if (!Array.isArray(contacts)) return []
    return contacts.filter(c => {
      const matchesType = txType === 'income' ? (c.type === 'client' || c.type === 'both') : (c.type === 'supplier' || c.type === 'both')
      const matchesEntity = c.entityId === 'all' || c.entityId === selectedEntityId
      return matchesType && matchesEntity
    })
  }, [contacts, txType, selectedEntityId])

  const types = [
    { id: 'expense', label: 'Despesa', icon: ArrowDownLeft, color: '#FF4757' },
    { id: 'income', label: 'Receita', icon: ArrowUpRight, color: '#00D68F' },
    { id: 'transfer', label: 'Transferência', icon: ArrowLeftRight, color: '#3B82F6' },
  ]

  useEffect(() => {
    if (!modalOpen) return

    if (modalOpen.id === 'edit-transaction') {
      const tx = modalOpen.data
      setEditingId(tx?.id || null)
      setTxType(tx?.type || 'expense')
      setDescription(tx?.description || '')
      setContactId(tx?.contactId || '')
      setAmountInput(tx?.amount != null ? String(tx.amount) : '')
      setDate(tx?.date || new Date().toISOString().slice(0, 10))
      setAccountId(tx?.accountId || '')
      setToAccountId(tx?.toAccountId || '')
      setCategoryId(tx?.categoryId || '')
      setCostCenterId(tx?.costCenterId || '')
      setAttachment(tx?.attachment || null)
      setPaymentMethod('account')
      setInstallments(1)
      setCardId('')
      setRecurring(false)
      return
    }

    if (modalOpen.id === 'new-transaction') {
      const preset = modalOpen.data || {}
      setEditingId(null)
      setTxType(preset.type || 'expense')
      setDescription(preset.description || '')
      setContactId(preset.contactId || '')
      setAmountInput(preset.amount != null ? String(preset.amount) : '')
      setDate(preset.date || new Date().toISOString().slice(0, 10))
      setAccountId(preset.accountId || preset.fromAccountId || '')
      setToAccountId(preset.toAccountId || '')
      setCategoryId(preset.categoryId || '')
      setCostCenterId(preset.costCenterId || '')
      setAttachment(preset.attachment || null)
      setPaymentMethod(preset.paymentMethod || 'account')
      setInstallments(1)
      setCardId('')
      setRecurring(false)
    }
  }, [modalOpen])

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
    if (modalOpen) return
    closeCamera()
  }, [modalOpen])

  const onPickFile = async (e) => {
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
    if (typeof dataUrl === 'string') setAttachment(dataUrl)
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
    setAttachment(dataUrl)
    closeCamera()
  }

  useEffect(() => {
    if (txType === 'transfer') setCostCenterId('')
  }, [txType])

  useEffect(() => {
    if (!isPJEntity) {
      setCostCenterId('')
      return
    }
    if (!costCenterId) return
    if (!availableCostCenters.some(cc => cc.id === costCenterId)) setCostCenterId('')
  }, [availableCostCenters, costCenterId, isPJEntity])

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
    const amount = parseAmount(amountInput)
    if (!Number.isFinite(amount) || amount <= 0) return
    const cleanedDescription = (description || '').trim()
    
    if (txType === 'transfer') {
      if (!accountId || !toAccountId || accountId === toAccountId) return
      const payload = {
        id: isEditing ? editingId : makeId('tx'),
        type: 'transfer',
        description: cleanedDescription,
        amount,
        date,
        fromAccountId: accountId,
        toAccountId,
        entityId: effectiveEntityId || undefined,
        attachment,
      }

      if (isEditing) updateTransaction(editingId, payload)
      else addTransaction(payload)
      closeModal()
      return
    }

    if (!cleanedDescription) return
    
    // Check if we should use addInstallments
    const useInstallments = !isEditing && (installments > 1 || paymentMethod === 'credit_card' || paymentMethod === 'bill')

    if (useInstallments) {
      addInstallments({
        type: txType,
        description: cleanedDescription,
        totalAmount: amount,
        installments: Number(installments),
        startDate: date,
        paymentMethod,
        accountId: (paymentMethod === 'account' || paymentMethod === 'cash') ? accountId : undefined,
        cardId: paymentMethod === 'credit_card' ? cardId : undefined,
        categoryId,
        entityId: selectedEntityId,
        contactId,
        costCenterId,
        attachment,
        recurring
      })
      closeModal()
      return
    }

    if (!accountId) return
    if (!categoryId && cleanedDescription.toLowerCase() !== 'saldo inicial') return
    const payload = {
      id: isEditing ? editingId : makeId('tx'),
      type: txType,
      description: cleanedDescription,
      amount,
      date,
      accountId,
      categoryId,
      costCenterId: isPJEntity ? (costCenterId || null) : undefined,
      entityId: effectiveEntityId || undefined,
      attachment,
      contactId: contactId || null,
    }

    if (isEditing) updateTransaction(editingId, payload)
    else addTransaction(payload)
    closeModal()
  }

  const remove = () => {
    if (!editingId) return
    deleteTransaction(editingId)
    closeModal()
  }

  if (!modalOpen || (!isCreating && !isEditing)) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6" onClick={closeModal}>
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onPickFile}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onPickFile}
      />

      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in" />

      {/* Modal Container */}
      <div
        className="relative w-full max-w-lg flex flex-col max-h-[90vh] rounded-3xl animate-scale-in shadow-modal overflow-hidden"
        style={{ background: 'var(--surface-0)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Fixed Header */}
        <div className="flex items-center justify-between p-6 pb-4 border-b border-transparent">
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {isEditing ? 'Editar movimentação' : 'Nova movimentação'}
          </h2>
          <div className="flex items-center gap-2">
            {isEditing && (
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

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 pt-2 custom-scrollbar">
          {/* Type Selector */}
          <div className="flex gap-2 mb-6 p-1 rounded-xl sticky top-0 z-10" style={{ background: 'var(--surface-1)' }}>
            {types.map(t => {
              const Icon = t.icon
              const active = txType === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => setTxType(t.id)}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200"
                  style={{
                    background: active ? 'var(--surface-0)' : 'transparent',
                    color: active ? t.color : 'var(--text-muted)',
                    boxShadow: active ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                  }}
                >
                  <Icon size={16} />
                  {t.label}
                </button>
              )
            })}
          </div>

          <div className="flex flex-col gap-5">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                Descrição
              </label>
              <input
                type="text"
                className="input-field"
                placeholder={txType === 'transfer' ? 'Ex: Transferência entre contas' : 'Ex: Supermercado Zaffari'}
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            {txType !== 'transfer' && filteredContacts.length > 0 && (
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  {txType === 'income' ? 'Cliente' : 'Fornecedor'}
                </label>
                <select
                  className="input-field"
                  value={contactId}
                  onChange={e => setContactId(e.target.value)}
                >
                  <option value="">Selecione um contato (opcional)</option>
                  {filteredContacts.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Valor
                </label>
                <input
                  type="text"
                  className="input-field font-mono text-lg"
                  placeholder="R$ 0,00"
                  value={amountInput}
                  onChange={e => setAmountInput(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Data
                </label>
                <input type="date" className="input-field" value={date} onChange={e => setDate(e.target.value)} />
              </div>
            </div>

            {!isEditing && txType !== 'transfer' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Forma de Pagamento
                  </label>
                  <select 
                    className="input-field"
                    value={paymentMethod}
                    onChange={e => {
                      setPaymentMethod(e.target.value)
                      setAccountId('')
                      setCardId('')
                    }}
                  >
                    <option value="account">Conta / Débito</option>
                    <option value="cash">Dinheiro (Espécie)</option>
                    <option value="credit_card">Cartão de Crédito</option>
                    <option value="bill">Boleto (A pagar)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Parcelamento
                  </label>
                  <select 
                  className="input-field"
                  value={installments}
                  disabled={recurring}
                  onChange={e => setInstallments(Number(e.target.value))}
                >
                  <option value={1}>À vista (1x)</option>
                  {[2,3,4,5,6,7,8,9,10,11,12].map(n => (
                    <option key={n} value={n}>{n}x</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {!isEditing && paymentMethod === 'bill' && (
            <label className="flex items-center gap-2 p-3 rounded-xl bg-brand-500/5 border border-brand-500/10 cursor-pointer">
              <input 
                type="checkbox" 
                className="w-4 h-4 rounded border-brand-500 text-brand-500 focus:ring-brand-500"
                checked={recurring} 
                onChange={e => {
                  setRecurring(e.target.checked)
                  if (e.target.checked) setInstallments(1)
                }} 
              />
              <div className="flex-1">
                <p className="text-xs font-bold text-brand-600">Repetir mensalmente (Recorrência)</p>
                <p className="text-[10px] text-brand-600/80">Marque para contas fixas. O sistema criará a conta do próximo mês automaticamente ao pagar esta.</p>
              </div>
            </label>
          )}

            {txType === 'transfer' ? (
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Conta origem
                </label>
                <select className="input-field" value={accountId} onChange={e => setAccountId(e.target.value)}>
                  <option value="">Selecione a conta</option>
                  {filteredAccounts.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                {(paymentMethod === 'account' || paymentMethod === 'cash') && (
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      {paymentMethod === 'cash' ? 'Carteira / Caixa' : 'Conta Bancária'}
                    </label>
                    <select className="input-field" value={accountId} onChange={e => setAccountId(e.target.value)}>
                      <option value="">Selecione</option>
                      {filteredAccounts.map(a => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {paymentMethod === 'credit_card' && (
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                      Selecione o Cartão
                    </label>
                    <select className="input-field" value={cardId} onChange={e => setCardId(e.target.value)}>
                      <option value="">Selecione o cartão</option>
                      {filteredCards.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}

            {txType === 'transfer' ? (
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Conta destino
                </label>
                <select className="input-field" value={toAccountId} onChange={e => setToAccountId(e.target.value)}>
                  <option value="">Selecione a conta</option>
                  {filteredAccounts.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Categoria
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {filteredCategories.map(cat => {
                    const selected = categoryId === cat.id
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setCategoryId(cat.id)}
                        className="flex flex-col items-center gap-1 p-2.5 rounded-xl text-xs transition-all duration-150 hover:scale-105"
                        style={{
                          background: selected ? 'var(--surface-2)' : 'var(--surface-1)',
                          color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                          border: selected ? '1px solid var(--border-hover)' : '1px solid transparent',
                        }}
                      >
                        <span className="text-lg">{cat.icon}</span>
                        <span className="truncate w-full text-center" style={{ fontSize: '10px' }}>{cat.name}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {txType !== 'transfer' && isPJEntity && (
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Centro de custo
                </label>
                <select className="input-field" value={costCenterId} onChange={e => setCostCenterId(e.target.value)}>
                  <option value="">Sem centro de custo</option>
                  {availableCostCenters.map(cc => (
                    <option key={cc.id} value={cc.id}>{cc.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                Comprovante / Anexo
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
                {attachment && (
                  <button
                    type="button"
                    className="px-3 py-2 rounded-xl text-xs font-semibold transition-colors hover:bg-[var(--surface-2)]"
                    style={{ background: 'var(--surface-1)', color: 'var(--text-secondary)' }}
                    onClick={() => setAttachment(null)}
                  >
                    Remover
                  </button>
                )}
              </div>
              {attachment && (
                <div className="mt-3 rounded-2xl overflow-hidden" style={{ border: '1px solid var(--border-default)' }}>
                  <img src={attachment} alt="Anexo" className="w-full max-h-48 object-contain" />
                </div>
              )}
              {cameraError && (
                <div className="mt-2 text-xs" style={{ color: '#FF4757' }}>
                  {cameraError}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="p-6 border-t border-[var(--border-default)]">
          <button className="btn-primary w-full py-4 font-bold text-base shadow-lg shadow-brand-500/20" onClick={submit}>
            {isEditing ? 'Salvar alterações' : 'Confirmar lançamento'}
          </button>
        </div>
      </div>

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
