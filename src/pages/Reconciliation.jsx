import { useState, useMemo, useRef } from 'react'
import { useApp } from '../contexts/AppContext'
import { 
  FileCheck, Upload, AlertCircle, CheckCircle2, 
  Search, Filter, Plus, Trash2, ArrowRight,
  Info, Calendar, Wallet, Tag, Building2, X
} from 'lucide-react'
import { EmptyState, SectionHeader } from '../components/ui/Components'
import { formatCurrency } from '../data/mockData'

export default function Reconciliation() {
  const { 
    activeEntity, 
    entities, 
    accounts, 
    transactions, 
    categories, 
    costCenters,
    addTransaction,
    getAccountById,
    getCategoryById
  } = useApp()

  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [fileData, setFileData] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const fileInputRef = useRef(null)

  const activeAccounts = useMemo(() => {
    return accounts.filter(a => activeEntity === 'all' || a.entityId === activeEntity)
  }, [accounts, activeEntity])

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target.result
      // Simple mock parser for now to test UI
      parseStatement(file.name, content)
    }
    reader.readAsText(file)
  }

  const parseStatement = (fileName, content) => {
    setIsProcessing(true)
    
    // Simulate parsing delay
    setTimeout(() => {
      const isOfx = fileName.toLowerCase().endsWith('.ofx')
      const items = []
      
      if (isOfx) {
        // Regex-based OFX parsing
        const transactions = content.match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/g) || []
        
        const unescape = (str) => {
          return str
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
        }

        transactions.forEach((tx, index) => {
          const dateMatch = tx.match(/<DTPOSTED>(\d{8})/)
          const amountMatch = tx.match(/<TRNAMT>([\d.-]+)/)
          const nameMatch = tx.match(/<NAME>([^<]+)/)
          const memoMatch = tx.match(/<MEMO>([^<]+)/)
          
          if (dateMatch && amountMatch) {
            const rawDate = dateMatch[1] // YYYYMMDD
            const formattedDate = `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
            const amount = parseFloat(amountMatch[1])
            let description = (nameMatch ? nameMatch[1] : (memoMatch ? memoMatch[1] : 'Sem descrição')).trim()
            description = unescape(description)
            
            items.push({
              id: `ofx-${index}-${Date.now()}`,
              date: formattedDate,
              description,
              amount,
              type: amount < 0 ? 'expense' : 'income'
            })
          }
        })
      } else {
        // CSV parsing (comma or semicolon)
        const lines = content.split(/\r?\n/).filter(line => line.trim())
        if (lines.length > 1) {
          const separator = lines[0].includes(';') ? ';' : ','
          const rows = lines.slice(1) // Skip header
          
          rows.forEach((row, index) => {
            const cols = row.split(separator).map(c => c.replace(/"/g, '').trim())
            if (cols.length >= 3) {
              // Assuming: Date, Description, Amount
              // Try to parse date (DD/MM/YYYY or YYYY-MM-DD)
              let date = cols[0]
              if (date.includes('/')) {
                const parts = date.split('/')
                if (parts[0].length === 4) date = `${parts[0]}-${parts[1]}-${parts[2]}`
                else date = `${parts[2]}-${parts[1]}-${parts[0]}`
              }
              
              const amount = parseFloat(cols[2].replace(',', '.'))
              const description = cols[1]
              
              if (date && !isNaN(amount)) {
                items.push({
                  id: `csv-${index}-${Date.now()}`,
                  date,
                  description,
                  amount,
                  type: amount < 0 ? 'expense' : 'income'
                })
              }
            }
          })
        }
      }

      setFileData({
        fileName,
        items: items.map(item => ({
          ...item,
          match: findMatch(item, selectedAccountId)
        }))
      })
      setIsProcessing(false)
    }, 1000)
  }

  const findMatch = (item, accountId) => {
    if (!accountId) return null
    
    // Logic to find matching transaction in the system
    const systemTxs = transactions.filter(t => t.accountId === accountId)

    // Look for exact amount and close date (+/- 3 days)
    const itemDate = new Date(item.date)
    
    return systemTxs.find(tx => {
      const txDate = new Date(tx.date)
      const diffDays = Math.abs((itemDate - txDate) / (1000 * 60 * 60 * 24))
      const sameAmount = Math.abs(tx.amount - Math.abs(item.amount)) < 0.01
      const sameType = tx.type === item.type
      return sameAmount && sameType && diffDays <= 3
    }) || null
  }

  const [confirmedItems, setConfirmedItems] = useState(new Set())

  const handleConfirmMatch = (itemId) => {
    setConfirmedItems(prev => new Set([...prev, itemId]))
  }

  const [quickCreateItem, setQuickCreateItem] = useState(null)
  const [qcCategoryId, setQcCategoryId] = useState('')
  const [qcCostCenterId, setQcCostCenterId] = useState('')

  const handleQuickCreate = () => {
    if (!quickCreateItem || !qcCategoryId) return

    const account = getAccountById(selectedAccountId)
    
    addTransaction({
      type: quickCreateItem.type,
      description: quickCreateItem.description,
      amount: Math.abs(quickCreateItem.amount),
      date: quickCreateItem.date,
      accountId: selectedAccountId,
      categoryId: qcCategoryId,
      costCenterId: qcCostCenterId || undefined,
      entityId: account?.entityId
    })

    setConfirmedItems(prev => new Set([...prev, quickCreateItem.id]))
    setQuickCreateItem(null)
    setQcCategoryId('')
    setQcCostCenterId('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Conciliação Bancária</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Importe seu extrato bancário para conferir seus lançamentos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sidebar Controls */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card p-6">
            <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>1. Selecione a Conta</h3>
            <select 
              className="input-field mb-6"
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
            >
              <option value="">Selecione uma conta bancária</option>
              {activeAccounts.map(acc => (
                <option key={acc.id} value={acc.id}>{acc.name} ({acc.bank || 'Dinheiro'})</option>
              ))}
            </select>

            <h3 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>2. Importar Extrato</h3>
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".ofx,.csv"
              className="hidden"
            />
            <button 
              className="btn-primary w-full flex items-center justify-center gap-2"
              disabled={!selectedAccountId || isProcessing}
              onClick={() => fileInputRef.current.click()}
            >
              <Upload size={18} />
              {isProcessing ? 'Processando...' : 'Carregar OFX ou CSV'}
            </button>
            <p className="text-[10px] mt-2 text-center" style={{ color: 'var(--text-muted)' }}>
              Formatos aceitos: OFX (padrão bancário) ou CSV simples.
            </p>
          </div>

          {fileData && (
            <div className="glass-card p-6">
              <h3 className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Resumo do Arquivo</h3>
              <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>{fileData.fileName}</p>
              
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span style={{ color: 'var(--text-secondary)' }}>Total de itens:</span>
                  <span className="font-bold">{fileData.items.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span style={{ color: 'var(--text-secondary)' }}>Conciliados:</span>
                  <span className="font-bold text-emerald-500">
                    {fileData.items.filter(i => i.match).length}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span style={{ color: 'var(--text-secondary)' }}>Pendentes:</span>
                  <span className="font-bold text-amber-500">
                    {fileData.items.filter(i => !i.match).length}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Main Content - Items List */}
        <div className="lg:col-span-2">
          {!fileData ? (
            <div className="glass-card min-h-[400px] flex items-center justify-center">
              <EmptyState 
                icon={FileCheck}
                title="Aguardando extrato"
                description="Selecione uma conta e carregue um arquivo para iniciar a conciliação."
              />
            </div>
          ) : (
            <div className="glass-card overflow-hidden">
              <div className="p-4 border-b border-[var(--border-default)] bg-[var(--surface-1)]">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Itens do Extrato</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-1 rounded-full bg-amber-500/10 text-amber-500 font-medium">
                      {fileData.items.filter(i => !i.match).length} pendentes
                    </span>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-[var(--border-default)]">
                {fileData.items.map((item) => {
                  const isConfirmed = confirmedItems.has(item.id)
                  
                  return (
                    <div key={item.id} className={`p-4 transition-colors ${isConfirmed ? 'opacity-50 grayscale bg-[var(--surface-2)]' : 'hover:bg-[var(--surface-1)]'}`}>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Left: Statement Item */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            <Calendar size={12} />
                            {new Date(item.date).toLocaleDateString('pt-BR')}
                          </div>
                          <p className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>{item.description}</p>
                          <p className="font-mono font-bold text-base" style={{ color: item.amount < 0 ? '#FF4757' : '#00D68F' }}>
                            {formatCurrency(Math.abs(item.amount))}
                          </p>
                        </div>

                        {/* Right: Match or Action */}
                        <div className="flex flex-col justify-center">
                          {isConfirmed ? (
                            <div className="flex items-center gap-2 text-emerald-500 font-bold text-sm">
                              <CheckCircle2 size={18} />
                              Conciliado
                            </div>
                          ) : item.match ? (
                            <div className="p-3 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                                <CheckCircle2 size={18} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-emerald-600">Match Encontrado</p>
                                <p className="text-[10px] truncate text-emerald-600/80">{item.match.description}</p>
                              </div>
                              <button 
                                onClick={() => handleConfirmMatch(item.id)}
                                className="text-[10px] font-bold text-emerald-600 uppercase hover:underline"
                              >
                                Confirmar
                              </button>
                            </div>
                          ) : (
                            <div className="p-3 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500">
                                <AlertCircle size={18} />
                              </div>
                              <div className="flex-1">
                                <p className="text-xs font-bold text-amber-600">Não Lançado</p>
                                <p className="text-[10px] text-amber-600/80">Este item não foi encontrado no sistema.</p>
                              </div>
                              <button 
                                onClick={() => setQuickCreateItem(item)}
                                className="flex items-center gap-1 text-[10px] font-bold text-amber-600 uppercase hover:underline"
                              >
                                <Plus size={12} /> Lançar
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Create Modal */}
      {quickCreateItem && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-fade-in" onClick={() => setQuickCreateItem(null)} />
          <div className="relative w-full max-w-md rounded-3xl p-8 bg-[var(--surface-0)] shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Lançar do Extrato</h2>
              <button onClick={() => setQuickCreateItem(null)} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                <X size={20} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--surface-1)] mb-6">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Item do Extrato</span>
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{quickCreateItem.date}</span>
              </div>
              <p className="font-bold text-sm mb-1" style={{ color: 'var(--text-primary)' }}>{quickCreateItem.description}</p>
              <p className="font-mono font-bold text-lg" style={{ color: quickCreateItem.amount < 0 ? '#FF4757' : '#00D68F' }}>
                {formatCurrency(Math.abs(quickCreateItem.amount))}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Categoria
                </label>
                <select 
                  className="input-field"
                  value={qcCategoryId}
                  onChange={(e) => setQcCategoryId(e.target.value)}
                >
                  <option value="">Selecione uma categoria</option>
                  {categories.filter(c => c.type === quickCreateItem.type).map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>

              {/* Show cost center only for PJ entities */}
              {entities.find(e => e.id === getAccountById(selectedAccountId)?.entityId)?.personType === 'PJ' && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Centro de Custo
                  </label>
                  <select 
                    className="input-field"
                    value={qcCostCenterId}
                    onChange={(e) => setQcCostCenterId(e.target.value)}
                  >
                    <option value="">Selecione (opcional)</option>
                    {costCenters.filter(cc => cc.entityId === getAccountById(selectedAccountId)?.entityId).map(cc => (
                      <option key={cc.id} value={cc.id}>{cc.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <button 
                className="btn-primary w-full py-3.5 mt-4 flex items-center justify-center gap-2"
                disabled={!qcCategoryId}
                onClick={handleQuickCreate}
              >
                <Plus size={18} />
                Confirmar Lançamento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
