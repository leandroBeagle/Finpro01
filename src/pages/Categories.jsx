import { useEffect, useMemo, useState } from 'react'
import { Plus, Pencil, X, Trash2 } from 'lucide-react'
import { useApp } from '../contexts/AppContext'

const normalizeText = (value) => {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

const guessIconForCategory = (name, type) => {
  const n = normalizeText(name)
  if (!n) return null

  const has = (...parts) => parts.some(p => n.includes(p))

  if (type === 'income') {
    if (has('salario', 'salário', 'pro-labore', 'prolabore')) return '💼'
    if (has('venda', 'vendas', 'faturamento', 'receita')) return '🧾'
    if (has('freela', 'freelance', 'consultoria')) return '🧑‍💻'
    if (has('juros', 'rendimentos', 'rendimento', 'dividendo', 'dividendos')) return '💰'
    if (has('aluguel', 'alugueis', 'aluguéis')) return '🏠'
    if (has('reembolso')) return '🧷'
    return null
  }

  if (has('moradia', 'aluguel', 'condominio', 'condomínio', 'imovel', 'imóvel')) return '🏠'
  if (has('alimentacao', 'alimentação', 'mercado', 'supermercado', 'restaurante', 'ifood', 'i-food', 'padaria')) return '🍽️'
  if (has('transporte', 'uber', '99', 'gasolina', 'combustivel', 'combustível', 'estacionamento')) return '🚗'
  if (has('saude', 'saúde', 'farmacia', 'farmácia', 'medico', 'médico', 'hospital', 'dentista')) return '🩺'
  if (has('educacao', 'educação', 'escola', 'curso', 'faculdade')) return '🎓'
  if (has('lazer', 'cinema', 'show', 'streaming', 'spotify', 'netflix', 'prime video', 'prime', 'hbo', 'disney')) return '🎬'
  if (has('internet', 'telefone', 'celular')) return '📶'
  if (has('energia', 'luz', 'agua', 'água', 'gas', 'gás')) return '💡'
  if (has('imposto', 'impostos', 'taxa', 'taxas', 'darf', 'das', 'mei')) return '🧾'
  if (has('assinatura', 'assinaturas', 'mensalidade')) return '🔁'
  if (has('shopping', 'compras', 'roupa', 'roupas', 'calcado', 'calçado', 'amazon', 'mercadolivre', 'mercado livre')) return '🛍️'
  if (has('pet', 'pets', 'cachorro', 'gato')) return '🐾'
  if (has('viagem', 'passagem', 'hotel')) return '✈️'
  if (has('investimento', 'investimentos', 'aporte')) return '📈'
  if (has('presente', 'doacao', 'doação')) return '🎁'
  return null
}

const iconPresets = {
  expense: [
    { label: 'Moradia', icon: '🏠' },
    { label: 'Alimentação', icon: '🍽️' },
    { label: 'Mercado', icon: '🛒' },
    { label: 'Transporte', icon: '🚗' },
    { label: 'Saúde', icon: '🩺' },
    { label: 'Educação', icon: '🎓' },
    { label: 'Lazer', icon: '🎬' },
    { label: 'Assinaturas', icon: '🔁' },
    { label: 'Internet', icon: '📶' },
    { label: 'Contas', icon: '💡' },
    { label: 'Impostos', icon: '🧾' },
    { label: 'Compras', icon: '🛍️' },
    { label: 'Viagem', icon: '✈️' },
    { label: 'Pets', icon: '🐾' },
    { label: 'Presentes', icon: '🎁' },
  ],
  income: [
    { label: 'Salário', icon: '💼' },
    { label: 'Vendas', icon: '🧾' },
    { label: 'Consultoria', icon: '🧑‍💻' },
    { label: 'Rendimentos', icon: '💰' },
    { label: 'Aluguel', icon: '🏠' },
    { label: 'Reembolso', icon: '🧷' },
  ],
}

export default function Categories() {
  const {
    activeEntity,
    categories,
    entities,
    modalOpen,
    openModal,
    closeModal,
    addCategory,
    updateCategory,
    deleteCategory,
    transactions,
    bills,
    receivables,
    creditCards,
  } = useApp()
  const expenseCats = categories.filter(c => c.type === 'expense')
  const incomeCats = categories.filter(c => c.type === 'income')

  const isFormOpen = modalOpen?.id === 'category-form'

  const isPJContext = useMemo(() => {
    if (activeEntity === 'all') return true
    const ent = (entities || []).find(e => e.id === activeEntity) || null
    return ent?.personType === 'PJ'
  }, [activeEntity, entities])

  const dreGroupsIncome = useMemo(() => ([
    'Receita operacional',
    'Receita financeira',
    'Outras receitas',
  ]), [])

  const dreGroupsExpense = useMemo(() => ([
    'Custo',
    'Despesas administrativas',
    'Despesas comerciais',
    'Despesas financeiras',
    'Impostos',
    'Outras despesas',
  ]), [])

  const categoryUsage = useMemo(() => {
    const used = new Map()
    const inc = (id) => used.set(id, (used.get(id) || 0) + 1)

    ;(transactions || []).forEach(t => { if (t.categoryId) inc(t.categoryId) })
    ;(bills || []).forEach(b => { if (b.categoryId) inc(b.categoryId) })
    ;(receivables || []).forEach(r => { if (r.categoryId) inc(r.categoryId) })
    ;(creditCards || []).forEach(card => (card.purchases || []).forEach(p => { if (p.categoryId) inc(p.categoryId) }))

    return used
  }, [bills, creditCards, receivables, transactions])

  const [editingId, setEditingId] = useState(null)
  const [type, setType] = useState('expense')
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('🏷️')
  const [color, setColor] = useState('#6C3AFF')
  const [lockedType, setLockedType] = useState(false)
  const [dreGroup, setDreGroup] = useState('')
  const [iconDirty, setIconDirty] = useState(false)

  useEffect(() => {
    if (!isFormOpen) return

    const mode = modalOpen?.data?.mode
    const cat = modalOpen?.data?.category
    const presetType = modalOpen?.data?.type

    if (mode === 'edit' && cat) {
      setEditingId(cat.id)
      setType(cat.type || 'expense')
      setName(cat.name || '')
      setIcon((cat.icon || '').trim() || '🏷️')
      setColor(cat.color || '#6C3AFF')
      setLockedType(categoryUsage.has(cat.id))
      const rawDre = String(cat.dreGroup || '').trim()
      if (rawDre) setDreGroup(rawDre)
      else setDreGroup((cat.type || 'expense') === 'income' ? 'Receita operacional' : 'Despesas administrativas')
      setIconDirty(true)
      return
    }

    setEditingId(null)
    setType(presetType === 'income' ? 'income' : 'expense')
    setName('')
    setIcon('🏷️')
    setColor('#6C3AFF')
    setLockedType(false)
    setDreGroup((presetType === 'income' ? 'income' : 'expense') === 'income' ? 'Receita operacional' : 'Despesas administrativas')
    setIconDirty(false)
  }, [categoryUsage, isFormOpen, modalOpen])

  useEffect(() => {
    if (!isFormOpen) return
    if (editingId) return
    if (iconDirty) return
    const next = guessIconForCategory(name, type)
    if (!next) return
    if ((icon || '').trim() && (icon || '').trim() !== '🏷️') return
    setIcon(next)
  }, [editingId, icon, iconDirty, isFormOpen, name, type])

  const submit = () => {
    const cleanedName = (name || '').trim()
    const cleanedIcon = (icon || '').trim()
    const cleanedType = (type || '').trim()

    if (!cleanedName) return
    if (cleanedType !== 'expense' && cleanedType !== 'income') return

    const payload = {
      name: cleanedName,
      type: cleanedType,
      icon: cleanedIcon || '🏷️',
      color,
      dreGroup: isPJContext ? (String(dreGroup || '').trim() || null) : undefined,
    }

    if (editingId) updateCategory(editingId, payload)
    else addCategory(payload)
    closeModal()
  }

  const remove = () => {
    if (!editingId) return
    if (categoryUsage.has(editingId)) return
    deleteCategory(editingId)
    closeModal()
  }

  const Section = ({ title, cats, type }) => (
    <div>
      <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>{title}</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {cats.map(cat => (
          <div
            key={cat.id}
            className="glass-card p-4 flex flex-col items-center gap-2 cursor-pointer group relative"
            onClick={() => openModal('category-form', { mode: 'edit', category: cat })}
          >
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-transform group-hover:scale-110"
              style={{ background: `${cat.color}18` }}
            >
              {cat.icon}
            </div>
            <span className="text-sm font-medium text-center" style={{ color: 'var(--text-primary)' }}>{cat.name}</span>
            <div
              className="w-full h-1 rounded-full mt-1"
              style={{ background: cat.color, opacity: 0.6 }}
            />
            <button
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-[var(--surface-2)] transition-all"
              onClick={(e) => {
                e.stopPropagation()
                openModal('category-form', { mode: 'edit', category: cat })
              }}
            >
              <Pencil size={12} style={{ color: 'var(--text-muted)' }} />
            </button>
          </div>
        ))}
        <button
          className="flex flex-col items-center justify-center gap-2 p-4 rounded-3xl border-2 border-dashed transition-all hover:border-brand-400 hover:bg-[var(--surface-1)]"
          style={{ borderColor: 'var(--border-default)', minHeight: 120 }}
          onClick={() => openModal('category-form', { mode: 'create', type })}
        >
          <Plus size={20} style={{ color: 'var(--text-muted)' }} />
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Nova</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Categorias e tags</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Personalize como organiza suas finanças</p>
      </div>
      <Section title="Despesas" cats={expenseCats} type="expense" />
      <Section title="Receitas" cats={incomeCats} type="income" />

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
                {editingId ? 'Editar categoria' : 'Nova categoria'}
              </h2>
              <div className="flex items-center gap-2">
                {editingId && (
                  <button
                    onClick={remove}
                    disabled={categoryUsage.has(editingId)}
                    className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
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
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Tipo
                </label>
                <select
                  className="input-field"
                  value={type}
                  onChange={(e) => {
                    const nextType = e.target.value
                    setType(nextType)
                    setDreGroup(nextType === 'income' ? 'Receita operacional' : 'Despesas administrativas')
                  }}
                  disabled={lockedType}
                >
                  <option value="expense">Despesa</option>
                  <option value="income">Receita</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Nome
                </label>
                <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Alimentação" />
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
                  <input
                    className="input-field"
                    value={icon}
                    onChange={(e) => {
                      setIcon(e.target.value)
                      setIconDirty(true)
                    }}
                    placeholder="Ex: 🍽️"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(type === 'income' ? iconPresets.income : iconPresets.expense).map(p => (
                  <button
                    key={`${type}-${p.label}`}
                    onClick={() => {
                      setIcon(p.icon)
                      setIconDirty(true)
                    }}
                    className="px-3 py-2 rounded-xl text-sm flex items-center gap-2 transition-colors hover:bg-[var(--surface-2)]"
                    style={{ border: '1px solid var(--border-default)', color: 'var(--text-primary)' }}
                    type="button"
                  >
                    <span className="text-base">{p.icon}</span>
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>

              {isPJContext && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Grupo DRE
                  </label>
                  <select className="input-field" value={dreGroup} onChange={(e) => setDreGroup(e.target.value)}>
                    {(type === 'income' ? dreGroupsIncome : dreGroupsExpense).map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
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
