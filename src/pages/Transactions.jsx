import { useApp } from '../contexts/AppContext'
import { ArrowUpRight, ArrowDownLeft, ArrowLeftRight, Search, Plus, Calendar } from 'lucide-react'
import { formatCurrency } from '../data/mockData'
import { useState } from 'react'

export default function Transactions() {
  const { activeEntity, openModal, getEntityTransactions, getCategoryById, getAccountById } = useApp()
  const [filterType, setFilterType] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  const txs = getEntityTransactions(activeEntity)
    .filter(t => filterType === 'all' || t.type === filterType)
    .filter(t => (t.description || '').toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date))

  const totalIncome = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const totalExpense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Movimentações</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Todas as entradas e saídas</p>
        </div>
        <button
          onClick={() => openModal('new-transaction', { type: filterType !== 'all' ? filterType : 'expense' })}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Plus size={16} /> Nova movimentação
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,214,143,0.1)' }}>
            <ArrowUpRight size={20} style={{ color: '#00D68F' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Entradas</p>
            <p className="text-lg font-bold number-display" style={{ color: '#00D68F' }}>{formatCurrency(totalIncome)}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,71,87,0.1)' }}>
            <ArrowDownLeft size={20} style={{ color: '#FF4757' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Saídas</p>
            <p className="text-lg font-bold number-display" style={{ color: '#FF4757' }}>{formatCurrency(totalExpense)}</p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(108,58,255,0.1)' }}>
            <Calendar size={20} style={{ color: '#6C3AFF' }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Saldo do período</p>
            <p className="text-lg font-bold number-display" style={{ color: 'var(--text-primary)' }}>{formatCurrency(totalIncome - totalExpense)}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Buscar movimentação..."
              className="input-field pl-9"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Type filter */}
          <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--surface-1)' }}>
            {[
              { id: 'all', label: 'Todas' },
              { id: 'income', label: 'Entradas' },
              { id: 'expense', label: 'Saídas' },
              { id: 'transfer', label: 'Transferências' },
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setFilterType(f.id)}
                className="px-4 py-2 rounded-lg text-xs font-semibold transition-all"
                style={{
                  background: filterType === f.id ? 'var(--surface-0)' : 'transparent',
                  color: filterType === f.id ? 'var(--text-primary)' : 'var(--text-muted)',
                  boxShadow: filterType === f.id ? '0 1px 4px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions list */}
      <div className="glass-card overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-12 gap-4 px-5 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-default)' }}>
          <span className="col-span-5">Descrição</span>
          <span className="col-span-2">Conta</span>
          <span className="col-span-2">Categoria</span>
          <span className="col-span-1">Data</span>
          <span className="col-span-2 text-right">Valor</span>
        </div>

        {/* Rows */}
        {txs.length === 0 && (
          <div className="px-5 py-10 text-sm text-center" style={{ color: 'var(--text-muted)' }}>
            Nenhuma movimentação encontrada.
          </div>
        )}
        {txs.map(tx => {
          const cat = getCategoryById(tx.categoryId)
          const acc = getAccountById(tx.accountId)
          const toAcc = tx.toAccountId ? getAccountById(tx.toAccountId) : null
          const isIncome = tx.type === 'income'
          const isTransfer = tx.type === 'transfer'
          const date = new Date(tx.date + 'T12:00:00')

          return (
            <div
              key={tx.id}
              className="grid grid-cols-12 gap-4 px-5 py-3.5 items-center table-row cursor-pointer"
              onClick={() => openModal('edit-transaction', tx)}
            >
              {/* Description */}
              <div className="col-span-5 flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{
                    background: isTransfer
                      ? 'rgba(59,130,246,0.12)'
                      : isIncome
                        ? 'rgba(0,214,143,0.1)'
                        : 'rgba(255,71,87,0.1)'
                  }}
                >
                  {isTransfer
                    ? <ArrowLeftRight size={16} style={{ color: '#3B82F6' }} />
                    : isIncome
                      ? <ArrowUpRight size={16} style={{ color: '#00D68F' }} />
                      : <ArrowDownLeft size={16} style={{ color: '#FF4757' }} />}
                </div>
                <span className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{tx.description}</span>
              </div>

              {/* Account */}
              <span className="col-span-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {isTransfer ? `${acc?.name || '-'} → ${toAcc?.name || '-'}` : acc?.name || '-'}
              </span>

              {/* Category */}
              <div className="col-span-2 flex items-center gap-1.5">
                {isTransfer ? (
                  <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>Transferência</span>
                ) : (
                  cat ? (
                    <>
                      <span className="text-sm">{cat.icon}</span>
                      <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{cat.name}</span>
                    </>
                  ) : (
                    <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>Sem categoria</span>
                  )
                )}
              </div>

              {/* Date */}
              <span className="col-span-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                {date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
              </span>

              {/* Amount */}
              <span
                className="col-span-2 text-right text-sm font-semibold number-display"
                style={{ color: isTransfer ? '#3B82F6' : isIncome ? '#00D68F' : '#FF4757' }}
              >
                {isTransfer ? formatCurrency(tx.amount) : `${isIncome ? '+' : '-'}${formatCurrency(tx.amount)}`}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
