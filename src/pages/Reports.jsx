import { useMemo, useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { EmptyState, KPICard, SectionHeader } from '../components/ui/Components'
import {
  Calendar, Download, PieChart as PieIcon, Printer,
  ArrowUpRight, ArrowDownLeft, CreditCard, TrendingUp, Wallet
} from 'lucide-react'
import { formatCurrency } from '../data/mockData'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card px-3 py-2 text-xs shadow-card" style={{ border: '1px solid var(--border-default)' }}>
      <p className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {formatCurrency(p.value)}</p>
      ))}
    </div>
  )
}

export default function Reports() {
  const {
    activeEntity,
    entities,
    costCenters,
    getEntityAccounts,
    getEntityInvestments,
    getEntityTransactions,
    getEntityBills,
    getEntityReceivables,
    getEntityCards,
    getCategoryById,
  } = useApp()

  const toDate = (iso) => {
    const d = new Date(`${(iso || '').slice(0, 10)}T12:00:00`)
    return Number.isNaN(d.getTime()) ? null : d
  }

  const toISO = (d) => {
    if (!d || Number.isNaN(d.getTime())) return ''
    return d.toISOString().slice(0, 10)
  }

  const startOfMonth = (y, m1) => new Date(y, m1 - 1, 1, 12)
  const endOfMonth = (y, m1) => new Date(y, m1, 0, 12)

  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1

  const [period, setPeriod] = useState('monthly')
  const [year, setYear] = useState(currentYear)
  const [month, setMonth] = useState(currentMonth)
  const [quarter, setQuarter] = useState(Math.floor((currentMonth - 1) / 3) + 1)
  const [semester, setSemester] = useState(currentMonth <= 6 ? 1 : 2)
  const [customStart, setCustomStart] = useState(toISO(startOfMonth(currentYear, currentMonth)))
  const [customEnd, setCustomEnd] = useState(toISO(endOfMonth(currentYear, currentMonth)))

  const range = useMemo(() => {
    if (period === 'monthly') {
      const start = startOfMonth(year, month)
      const end = endOfMonth(year, month)
      return { start, end }
    }

    if (period === 'quarterly') {
      const startMonth = (quarter - 1) * 3 + 1
      const start = startOfMonth(year, startMonth)
      const end = endOfMonth(year, startMonth + 2)
      return { start, end }
    }

    if (period === 'semiannual') {
      const startMonth = semester === 1 ? 1 : 7
      const start = startOfMonth(year, startMonth)
      const end = endOfMonth(year, startMonth + 5)
      return { start, end }
    }

    if (period === 'annual') {
      const start = startOfMonth(year, 1)
      const end = endOfMonth(year, 12)
      return { start, end }
    }

    const start = toDate(customStart) || startOfMonth(currentYear, currentMonth)
    const end = toDate(customEnd) || endOfMonth(currentYear, currentMonth)
    return start <= end ? { start, end } : { start: end, end: start }
  }, [currentMonth, currentYear, customEnd, customStart, month, period, quarter, semester, year])

  const rangeDays = Math.max(1, Math.ceil((range.end - range.start) / 86400000) + 1)

  const periodLabel = useMemo(() => {
    if (period === 'monthly') return startOfMonth(year, month).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    if (period === 'quarterly') return `${quarter}º trimestre — ${year}`
    if (period === 'semiannual') return `${semester}º semestre — ${year}`
    if (period === 'annual') return `Ano — ${year}`
    return `${toISO(range.start)} até ${toISO(range.end)}`
  }, [month, period, quarter, range.end, range.start, semester, year])

  const activeAccounts = getEntityAccounts(activeEntity)
  const activeInvestments = getEntityInvestments(activeEntity)
  const activeTransactions = getEntityTransactions(activeEntity)
  const activeBills = getEntityBills(activeEntity)
  const activeReceivables = getEntityReceivables(activeEntity)
  const activeCards = getEntityCards(activeEntity)

  const inRange = (iso) => {
    const d = toDate(iso)
    if (!d) return false
    return d >= range.start && d <= range.end
  }

  const txInRange = useMemo(() => (
    (activeTransactions || []).filter(t => inRange(t.date))
  ), [activeTransactions, range.end, range.start])

  const cardPurchasesPending = useMemo(() => {
    const all = (activeCards || [])
      .flatMap(card => (card.purchases || []).map(p => ({ ...p, cardId: card.id, cardName: card.name })))
    return all.filter(p => !p.transactionId && inRange(p.date))
  }, [activeCards, range.end, range.start])

  const kpis = useMemo(() => {
    const income = txInRange.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount || 0), 0)
    const expense = txInRange.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount || 0), 0)
    const cardPending = cardPurchasesPending.reduce((sum, p) => sum + Number(p.amount || 0), 0)
    const result = income - expense - cardPending
    const balance = (activeAccounts || []).reduce((sum, a) => sum + Number(a.balance || 0), 0)
    const invested = (activeInvestments || []).reduce((sum, i) => sum + Number(i.currentValue || 0), 0)
    const patrimony = balance + invested

    const billsPending = (activeBills || []).filter(b => b.status === 'pending' && inRange(b.dueDate)).reduce((sum, b) => sum + Number(b.amount || 0), 0)
    const receivablesPending = (activeReceivables || []).filter(r => r.status === 'pending' && inRange(r.dueDate)).reduce((sum, r) => sum + Number(r.amount || 0), 0)

    return {
      income,
      expense,
      cardPending,
      result,
      patrimony,
      billsPending,
      receivablesPending,
    }
  }, [activeAccounts, activeBills, activeInvestments, activeReceivables, cardPurchasesPending, txInRange])

  const isPJContext = useMemo(() => {
    if (activeEntity === 'all') return true
    const ent = (entities || []).find(e => e.id === activeEntity) || null
    return ent?.personType === 'PJ'
  }, [activeEntity, entities])

  const dre = useMemo(() => {
    if (!isPJContext) return null

    const incomeMap = new Map()
    const expenseMap = new Map()
    const costCenterMap = new Map()
    const costCenterNameById = new Map((costCenters || []).map(cc => [cc.id, cc.name]))

    const add = (map, key, value) => {
      if (!key) return
      map.set(key, (map.get(key) || 0) + value)
    }

    const txs = (txInRange || []).filter(t => t.type === 'income' || t.type === 'expense')

    txs.forEach(t => {
      const amount = Number(t.amount || 0)
      if (!Number.isFinite(amount) || amount <= 0) return
      const cat = t.categoryId ? getCategoryById(t.categoryId) : null
      const groupRaw = String(cat?.dreGroup || '').trim()
      const group = groupRaw || (t.type === 'income' ? 'Receitas' : 'Despesas')
      if (t.type === 'income') add(incomeMap, group, amount)
      if (t.type === 'expense') add(expenseMap, group, amount)

      const ccId = t.costCenterId ? String(t.costCenterId).trim() : ''
      const ccKey = ccId || 'none'
      const ccName = ccKey === 'none' ? 'Sem centro de custo' : (costCenterNameById.get(ccKey) || 'Centro de custo removido')
      if (!costCenterMap.has(ccKey)) costCenterMap.set(ccKey, { id: ccKey, name: ccName, income: 0, expense: 0, result: 0 })
      const row = costCenterMap.get(ccKey)
      if (t.type === 'income') row.income += amount
      if (t.type === 'expense') row.expense += amount
      row.result = row.income - row.expense
    })

    const incomes = [...incomeMap.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
    const expenses = [...expenseMap.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)

    const totalIncome = incomes.reduce((s, i) => s + i.value, 0)
    const totalExpense = expenses.reduce((s, i) => s + i.value, 0)
    const result = totalIncome - totalExpense
    const byCostCenter = [...costCenterMap.values()].sort((a, b) => b.result - a.result)

    return {
      totalIncome,
      totalExpense,
      result,
      incomes,
      expenses,
      byCostCenter,
    }
  }, [costCenters, getCategoryById, isPJContext, txInRange])

  const breakEven = useMemo(() => {
    if (!isPJContext || activeEntity === 'all') return null

    // Calculate average monthly expense over the last 3 months (excluding current)
    const today = new Date()
    const currentMonth = today.toISOString().slice(0, 7)
    
    const last3Months = []
    for (let i = 1; i <= 3; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1)
      last3Months.push(d.toISOString().slice(0, 7))
    }

    const pastTxs = (activeTransactions || []).filter(t => t.type === 'expense' && t.date && last3Months.includes(t.date.slice(0, 7)))
    const totalPastExpense = pastTxs.reduce((s, t) => s + Number(t.amount || 0), 0)
    const avgMonthlyExpense = totalPastExpense / 3

    // Also consider pending bills for the current month as a baseline for "Fixed" costs if past data is low
    const currentBills = (activeBills || []).filter(b => b.status === 'pending' && b.dueDate.startsWith(currentMonth))
    const currentBillsTotal = currentBills.reduce((s, b) => s + b.amount, 0)

    const target = Math.max(avgMonthlyExpense, currentBillsTotal)

    return {
      target,
      currentIncome: dre?.totalIncome || 0,
      progress: target > 0 ? ((dre?.totalIncome || 0) / target) * 100 : 0,
      remaining: Math.max(0, target - (dre?.totalIncome || 0))
    }
  }, [activeEntity, activeTransactions, activeBills, dre?.totalIncome, isPJContext])

  const categorySlices = useMemo(() => {
    const expenseMap = new Map()
    const incomeMap = new Map()

    const add = (map, categoryId, amount) => {
      const id = categoryId || 'uncat'
      map.set(id, (map.get(id) || 0) + amount)
    }

    txInRange.forEach(t => {
      const amount = Number(t.amount || 0)
      if (t.type === 'expense') add(expenseMap, t.categoryId, amount)
      if (t.type === 'income') add(incomeMap, t.categoryId, amount)
    })

    cardPurchasesPending.forEach(p => add(expenseMap, p.categoryId, Number(p.amount || 0)))

    const toSlice = ([id, value]) => {
      const cat = id === 'uncat' ? null : getCategoryById(id)
      const name = cat?.name || 'Sem categoria'
      const color = cat?.color || '#9CA3AF'
      const icon = cat?.icon || '🏷️'
      return { id, name, value, color, icon }
    }

    const expenses = [...expenseMap.entries()].map(toSlice).sort((a, b) => b.value - a.value)
    const incomes = [...incomeMap.entries()].map(toSlice).sort((a, b) => b.value - a.value)

    return { expenses, incomes }
  }, [cardPurchasesPending, getCategoryById, txInRange])

  const projectedCashFlow = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const thirtyDaysLater = new Date(today)
    thirtyDaysLater.setDate(today.getDate() + 30)

    const initialBalance = (activeAccounts || []).reduce((sum, a) => sum + Number(a.balance || 0), 0)
    const dataPoints = []
    let currentBalance = initialBalance

    const bills = (activeBills || []).filter(b => b.status === 'pending')
    const recs = (activeReceivables || []).filter(r => r.status === 'pending')

    for (let i = 0; i <= 30; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)
      const dateStr = date.toISOString().slice(0, 10)

      const dayBills = bills.filter(b => b.dueDate === dateStr).reduce((s, b) => s + b.amount, 0)
      const dayRecs = recs.filter(r => r.dueDate === dateStr).reduce((s, r) => s + r.amount, 0)

      currentBalance = currentBalance + dayRecs - dayBills

      dataPoints.push({
        date: dateStr,
        label: date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        balance: currentBalance,
        bills: dayBills,
        receivables: dayRecs
      })
    }

    return dataPoints
  }, [activeAccounts, activeBills, activeReceivables])

  const series = useMemo(() => {
    const buckets = new Map()
    const byDay = rangeDays <= 62

    const bucketKey = (iso) => {
      if (!iso) return ''
      return byDay ? iso.slice(0, 10) : iso.slice(0, 7)
    }

    const labelFor = (key) => {
      if (byDay) {
        const d = toDate(key)
        return d ? d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : key
      }
      const d = new Date(`${key}-01T12:00:00`)
      return Number.isNaN(d.getTime()) ? key : d.toLocaleDateString('pt-BR', { month: 'short' })
    }

    const ensure = (key) => {
      if (!key) return null
      if (!buckets.has(key)) buckets.set(key, { key, label: labelFor(key), receitas: 0, despesas: 0, cartao: 0, resultado: 0, acumulado: 0 })
      return buckets.get(key)
    }

    txInRange.forEach(t => {
      const b = ensure(bucketKey(t.date))
      if (!b) return
      const amount = Number(t.amount || 0)
      if (t.type === 'income') b.receitas += amount
      if (t.type === 'expense') b.despesas += amount
    })

    cardPurchasesPending.forEach(p => {
      const b = ensure(bucketKey(p.date))
      if (!b) return
      b.cartao += Number(p.amount || 0)
    })

    const ordered = [...buckets.values()].sort((a, b) => a.key.localeCompare(b.key))
    let acc = 0
    ordered.forEach(d => {
      d.resultado = d.receitas - d.despesas - d.cartao
      acc += d.resultado
      d.acumulado = acc
    })
    return ordered
  }, [cardPurchasesPending, rangeDays, txInRange])

  const accountsBars = useMemo(() => (
    (activeAccounts || [])
      .map(a => ({ name: a.name, value: Number(a.balance || 0), color: a.color || '#6C3AFF' }))
      .sort((a, b) => b.value - a.value)
  ), [activeAccounts])

  const investmentBars = useMemo(() => (
    (activeInvestments || [])
      .map(i => ({ name: i.name, value: Number(i.currentValue || 0), color: '#FFAA2C' }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10)
  ), [activeInvestments])

  const cardUtilization = useMemo(() => {
    const items = (activeCards || []).map(c => {
      const limit = Number(c.limit || 0)
      const used = Number(c.used || 0)
      const pct = limit > 0 ? Math.min(100, Math.max(0, (used / limit) * 100)) : 0
      return { name: c.name, value: pct, used, limit, color: c.color || '#6C3AFF' }
    })
    const avg = items.length ? items.reduce((sum, i) => sum + i.value, 0) / items.length : 0
    return { avg, items }
  }, [activeCards])

  const exportCSV = () => {
    const header = [
      'data',
      'tipo',
      'descricao',
      'categoria',
      'origem',
      'valor',
      'entidade',
    ].join(';')

    const entityLabelById = (id) => entities.find(e => e.id === id)?.name || ''

    const txRows = txInRange.map(t => {
      const cat = getCategoryById(t.categoryId)
      const catLabel = cat ? `${cat.icon || ''} ${cat.name}`.trim() : ''
      const origin = t.type === 'transfer' ? 'Transferência' : t.type === 'income' ? 'Receita' : 'Despesa'
      const ent = entityLabelById(t.entityId)
      return [
        t.date || '',
        t.type || '',
        (t.description || '').replaceAll(';', ','),
        catLabel.replaceAll(';', ','),
        origin,
        Number(t.amount || 0),
        ent.replaceAll(';', ','),
      ].join(';')
    })

    const cardRows = cardPurchasesPending.map(p => {
      const cat = getCategoryById(p.categoryId)
      const catLabel = cat ? `${cat.icon || ''} ${cat.name}`.trim() : ''
      const ent = activeEntity === 'all' ? '' : entityLabelById(activeEntity)
      return [
        p.date || '',
        'card_pending',
        (p.description || '').replaceAll(';', ','),
        catLabel.replaceAll(';', ','),
        `Cartão: ${(p.cardName || '').replaceAll(';', ',')}`,
        Number(p.amount || 0),
        ent.replaceAll(';', ','),
      ].join(';')
    })

    const billsRows = (activeBills || [])
      .filter(b => inRange(b.dueDate))
      .map(b => {
        const cat = getCategoryById(b.categoryId)
        const catLabel = cat ? `${cat.icon || ''} ${cat.name}`.trim() : ''
        const ent = entityLabelById(b.entityId)
        return [
          b.dueDate || '',
          `bill_${b.status || ''}`,
          (b.description || '').replaceAll(';', ','),
          catLabel.replaceAll(';', ','),
          'Conta a pagar',
          Number(b.amount || 0),
          ent.replaceAll(';', ','),
        ].join(';')
      })

    const receivableRows = (activeReceivables || [])
      .filter(r => inRange(r.dueDate))
      .map(r => {
        const cat = getCategoryById(r.categoryId)
        const catLabel = cat ? `${cat.icon || ''} ${cat.name}`.trim() : ''
        const ent = entityLabelById(r.entityId)
        return [
          r.dueDate || '',
          `receivable_${r.status || ''}`,
          (r.description || '').replaceAll(';', ','),
          catLabel.replaceAll(';', ','),
          (r.source || '').replaceAll(';', ','),
          Number(r.amount || 0),
          ent.replaceAll(';', ','),
        ].join(';')
      })

    const content = [header, ...txRows, ...cardRows, ...billsRows, ...receivableRows].join('\n')
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio-${period}-${String(year)}-${String(month).padStart(2, '0')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const printReport = () => {
    const entityName = activeEntity === 'all'
      ? 'Consolidado'
      : entities.find(e => e.id === activeEntity)?.name || ''

    const fmt = (v) => formatCurrency(Number(v || 0))
    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Relatório</title>
          <style>
            body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,Cantarell,Noto Sans,sans-serif;margin:24px;color:#111}
            h1{margin:0 0 6px 0;font-size:20px}
            .muted{color:#555;font-size:12px;margin-bottom:16px}
            .grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:16px 0}
            .card{border:1px solid #ddd;border-radius:12px;padding:12px}
            .k{font-size:11px;color:#555;text-transform:uppercase;letter-spacing:.05em}
            .v{font-size:18px;font-weight:700;margin-top:6px}
            table{width:100%;border-collapse:collapse;margin-top:16px;font-size:12px}
            th,td{border-bottom:1px solid #eee;padding:8px;text-align:left;vertical-align:top}
            th{background:#fafafa}
          </style>
        </head>
        <body>
          <h1>Relatório — ${entityName}</h1>
          <div class="muted">Período: ${periodLabel} • Gerado em ${new Date().toLocaleString('pt-BR')}</div>
          <div class="grid">
            <div class="card"><div class="k">Receitas</div><div class="v">${fmt(kpis.income)}</div></div>
            <div class="card"><div class="k">Despesas</div><div class="v">${fmt(kpis.expense)}</div></div>
            <div class="card"><div class="k">Cartão pendente</div><div class="v">${fmt(kpis.cardPending)}</div></div>
            <div class="card"><div class="k">Resultado</div><div class="v">${fmt(kpis.result)}</div></div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Tipo</th>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Valor</th>
              </tr>
            </thead>
            <tbody>
              ${txInRange
                .slice()
                .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))
                .map(t => {
                  const cat = getCategoryById(t.categoryId)
                  const catLabel = cat ? `${cat.icon || ''} ${cat.name}`.trim() : '—'
                  return `
                    <tr>
                      <td>${t.date || ''}</td>
                      <td>${t.type || ''}</td>
                      <td>${String(t.description || '').replaceAll('<','&lt;').replaceAll('>','&gt;')}</td>
                      <td>${String(catLabel).replaceAll('<','&lt;').replaceAll('>','&gt;')}</td>
                      <td>${fmt(t.amount)}</td>
                    </tr>
                  `
                }).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `
    const w = window.open('', '_blank')
    if (!w) return
    w.document.open()
    w.document.write(html)
    w.document.close()
    w.focus()
  }

  const exportDREExcel = () => {
    if (!dre) return
    const header = ['Grupo', 'Valor'].join(';')
    const rows = [
      ['RECEITAS', Number(dre.totalIncome || 0)].join(';'),
      ...dre.incomes.map(r => [r.name, Number(r.value || 0)].join(';')),
      ['DESPESAS', Number(dre.totalExpense || 0)].join(';'),
      ...dre.expenses.map(r => [r.name, Number(r.value || 0)].join(';')),
      ['RESULTADO', Number(dre.result || 0)].join(';')
    ]
    const content = [header, ...rows].join('\n')
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dre-${periodLabel.replaceAll(' ', '-')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const printDRE = () => {
    if (!dre) return
    const entityName = activeEntity === 'all' ? 'Consolidado' : entities.find(e => e.id === activeEntity)?.name || ''
    const fmt = (v) => formatCurrency(Number(v || 0))
    
    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <title>DRE - ${entityName}</title>
          <style>
            body{font-family:system-ui,sans-serif;margin:40px;color:#111}
            h1{margin:0 0 5px 0;font-size:22px}
            .meta{color:#666;font-size:13px;margin-bottom:30px;border-bottom:1px solid #eee;padding-bottom:10px}
            table{width:100%;border-collapse:collapse}
            td{padding:10px;border-bottom:1px solid #f5f5f5;font-size:14px}
            .group-header{background:#f9f9f9;font-weight:700;font-size:15px}
            .total-row{font-weight:800;font-size:16px;border-top:2px solid #eee}
            .text-right{text-align:right}
            .pos{color:#00A86B}
            .neg{color:#E53E3E}
          </style>
        </head>
        <body>
          <h1>Demonstrativo de Resultados (DRE)</h1>
          <div class="meta">Entidade: ${entityName} • Período: ${periodLabel} • Gerado em ${new Date().toLocaleString('pt-BR')}</div>
          <table>
            <tr class="group-header">
              <td>RECEITAS</td>
              <td class="text-right">${fmt(dre.totalIncome)}</td>
            </tr>
            ${dre.incomes.map(r => `
              <tr>
                <td style="padding-left:30px">${r.name}</td>
                <td class="text-right">${fmt(r.value)}</td>
              </tr>
            `).join('')}
            <tr class="group-header">
              <td>DESPESAS</td>
              <td class="text-right">${fmt(dre.totalExpense)}</td>
            </tr>
            ${dre.expenses.map(r => `
              <tr>
                <td style="padding-left:30px">${r.name}</td>
                <td class="text-right">${fmt(r.value)}</td>
              </tr>
            `).join('')}
            <tr class="total-row">
              <td>RESULTADO LÍQUIDO</td>
              <td class="text-right ${dre.result >= 0 ? 'pos' : 'neg'}">${fmt(dre.result)}</td>
            </tr>
          </table>
        </body>
      </html>
    `
    const w = window.open('', '_blank')
    if (!w) return
    w.document.open()
    w.document.write(html)
    w.document.close()
    w.focus()
    setTimeout(() => { w.print(); w.close(); }, 500)
  }

  const printCashFlow = () => {
    const entityName = activeEntity === 'all' ? 'Consolidado' : entities.find(e => e.id === activeEntity)?.name || ''
    const fmt = (v) => formatCurrency(Number(v || 0))
    
    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Fluxo de Caixa - ${entityName}</title>
          <style>
            body{font-family:system-ui,sans-serif;margin:40px;color:#111}
            h1{margin:0 0 5px 0;font-size:22px}
            .meta{color:#666;font-size:13px;margin-bottom:30px;border-bottom:1px solid #eee;padding-bottom:10px}
            table{width:100%;border-collapse:collapse;font-size:12px}
            th{background:#f9f9f9;padding:10px;text-align:left;border-bottom:2px solid #eee}
            td{padding:8px 10px;border-bottom:1px solid #eee}
            .text-right{text-align:right}
            .pos{color:#00A86B}
            .neg{color:#E53E3E}
          </style>
        </head>
        <body>
          <h1>Projeção de Fluxo de Caixa (30 dias)</h1>
          <div class="meta">Entidade: ${entityName} • Gerado em ${new Date().toLocaleString('pt-BR')}</div>
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th class="text-right">A Receber (+)</th>
                <th class="text-right">A Pagar (-)</th>
                <th class="text-right">Saldo Projetado</th>
              </tr>
            </thead>
            <tbody>
              ${projectedCashFlow.map(d => `
                <tr>
                  <td>${new Date(d.date).toLocaleDateString('pt-BR')}</td>
                  <td class="text-right ${d.receivables > 0 ? 'pos' : ''}">${d.receivables > 0 ? fmt(d.receivables) : '—'}</td>
                  <td class="text-right ${d.bills > 0 ? 'neg' : ''}">${d.bills > 0 ? fmt(d.bills) : '—'}</td>
                  <td class="text-right font-bold ${d.balance >= 0 ? 'pos' : 'neg'}" style="font-weight:700">${fmt(d.balance)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `
    const w = window.open('', '_blank')
    if (!w) return
    w.document.open()
    w.document.write(html)
    w.document.close()
    w.focus()
    setTimeout(() => { w.print(); w.close(); }, 500)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Relatórios</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Análises visuais e exportações — {periodLabel}</p>
      </div>

      <div className="glass-card p-5">
        <SectionHeader title="Período" subtitle="Mensal, trimestral, semestral, anual ou personalizado" />
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mt-3">
          <div className="md:col-span-2">
            <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
              Tipo
            </label>
            <select className="input-field" value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="monthly">Mensal</option>
              <option value="quarterly">Trimestral</option>
              <option value="semiannual">Semestral</option>
              <option value="annual">Anual</option>
              <option value="custom">Personalizado</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
              Ano
            </label>
            <select className="input-field" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {Array.from({ length: 7 }).map((_, i) => {
                const y = currentYear - 3 + i
                return <option key={y} value={y}>{y}</option>
              })}
            </select>
          </div>

          {period === 'monthly' && (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                Mês
              </label>
              <select className="input-field" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {Array.from({ length: 12 }).map((_, i) => {
                  const m = i + 1
                  const label = new Date(2000, i, 1).toLocaleDateString('pt-BR', { month: 'long' })
                  return <option key={m} value={m}>{label}</option>
                })}
              </select>
            </div>
          )}

          {period === 'quarterly' && (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                Trimestre
              </label>
              <select className="input-field" value={quarter} onChange={(e) => setQuarter(Number(e.target.value))}>
                <option value={1}>1º</option>
                <option value={2}>2º</option>
                <option value={3}>3º</option>
                <option value={4}>4º</option>
              </select>
            </div>
          )}

          {period === 'semiannual' && (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                Semestre
              </label>
              <select className="input-field" value={semester} onChange={(e) => setSemester(Number(e.target.value))}>
                <option value={1}>1º</option>
                <option value={2}>2º</option>
              </select>
            </div>
          )}

          {period === 'annual' && (
            <div className="hidden md:block" />
          )}
        </div>

        {period === 'custom' && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mt-3">
            <div className="md:col-span-2">
              <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                Início
              </label>
              <input type="date" className="input-field" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                Fim
              </label>
              <input type="date" className="input-field" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
            </div>
            <div className="flex items-end">
              <div className="w-full flex items-center gap-2 p-3 rounded-2xl" style={{ background: 'var(--surface-2)' }}>
                <Calendar size={16} style={{ color: 'var(--text-muted)' }} />
                <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {rangeDays} dias
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        <KPICard title="Receitas" value={formatCurrency(kpis.income)} icon={ArrowUpRight} color="#00D68F" trend={kpis.income > 0 ? 'up' : 'neutral'} trendValue={kpis.income > 0 ? '+' : ''} subtitle="no período" />
        <KPICard title="Despesas" value={formatCurrency(kpis.expense)} icon={ArrowDownLeft} color="#FF4757" trend={kpis.expense > 0 ? 'down' : 'neutral'} trendValue={kpis.expense > 0 ? '-' : ''} subtitle="movimentações" delay={60} />
        <KPICard title="Cartão pendente" value={formatCurrency(kpis.cardPending)} icon={CreditCard} color="#6C3AFF" trend={kpis.cardPending > 0 ? 'down' : 'neutral'} trendValue={kpis.cardPending > 0 ? '-' : ''} subtitle="não lançado" delay={120} />
        <KPICard title="Resultado" value={formatCurrency(kpis.result)} icon={TrendingUp} color="#FFAA2C" trend={kpis.result >= 0 ? 'up' : 'down'} trendValue={kpis.result >= 0 ? '+' : ''} subtitle="receitas - despesas" delay={180} />
      </div>

      <div className="glass-card p-5">
        <SectionHeader
          title="Fluxo de Caixa Projetado (30 dias)"
          subtitle="Projeção de saldo futuro baseada em contas a pagar e receber pendentes"
          action="Imprimir PDF"
          onAction={printCashFlow}
        />
        <div className="h-64 mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={projectedCashFlow}>
              <defs>
                <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-default)" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                interval={4}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                tickFormatter={(v) => `R$ ${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload
                    return (
                      <div className="glass-card p-3 shadow-xl border border-[var(--border-default)] min-w-[160px]">
                        <p className="text-xs font-bold mb-2" style={{ color: 'var(--text-muted)' }}>{data.date}</p>
                        <div className="space-y-1">
                          <div className="flex justify-between gap-4">
                            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Saldo:</span>
                            <span className="text-xs font-mono font-bold" style={{ color: data.balance >= 0 ? '#00D68F' : '#FF4757' }}>
                              {formatCurrency(data.balance)}
                            </span>
                          </div>
                          {data.receivables > 0 && (
                            <div className="flex justify-between gap-4">
                              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>A receber:</span>
                              <span className="text-xs font-mono font-bold" style={{ color: '#00D68F' }}>
                                + {formatCurrency(data.receivables)}
                              </span>
                            </div>
                          )}
                          {data.bills > 0 && (
                            <div className="flex justify-between gap-4">
                              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>A pagar:</span>
                              <span className="text-xs font-mono font-bold" style={{ color: '#FF4757' }}>
                                - {formatCurrency(data.bills)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  }
                  return null
                }}
              />
              <Area
                type="monotone"
                dataKey="balance"
                stroke="#3B82F6"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorBalance)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {dre && (
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>DRE (caixa)</h2>
              <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Agrupado por Grupo DRE nas categorias (somente PJ)</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={exportDREExcel}
                className="text-sm font-semibold text-brand-500 hover:text-brand-600 transition-colors flex items-center gap-1"
              >
                <Download size={14} /> CSV
              </button>
              <button
                onClick={printDRE}
                className="text-sm font-semibold text-brand-500 hover:text-brand-600 transition-colors flex items-center gap-1"
              >
                <Printer size={14} /> PDF
              </button>
            </div>
          </div>
          
          {breakEven && (
            <div className="mt-4 p-4 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-default)]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Ponto de Equilíbrio</span>
                <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Meta: {formatCurrency(breakEven.target)} / mês</span>
              </div>
              <div className="h-2.5 w-full bg-[var(--surface-2)] rounded-full overflow-hidden mb-2">
                <div
                  className="h-full bg-brand-500 transition-all duration-500"
                  style={{ width: `${Math.min(100, breakEven.progress)}%` }}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {breakEven.progress >= 100 ? '✅ Custos cobertos' : `${breakEven.progress.toFixed(1)}% atingido`}
                </span>
                {breakEven.remaining > 0 && (
                  <span className="text-xs font-medium" style={{ color: '#FF4757' }}>
                    Faltam {formatCurrency(breakEven.remaining)} para o break-even
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-sm" style={{ color: 'var(--text-secondary)' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                  <th className="text-left pb-2 font-semibold" style={{ color: 'var(--text-muted)' }}>Grupo</th>
                  <th className="text-right pb-2 font-semibold" style={{ color: 'var(--text-muted)' }}>Valor</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                  <td className="py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>Receitas</td>
                  <td className="py-2 text-right font-semibold number-display" style={{ color: '#00D68F' }}>{formatCurrency(dre.totalIncome)}</td>
                </tr>
                {dre.incomes.map(row => (
                  <tr key={`inc:${row.name}`} style={{ borderBottom: '1px solid var(--border-default)' }}>
                    <td className="py-2">{row.name}</td>
                    <td className="py-2 text-right number-display" style={{ color: 'var(--text-primary)' }}>{formatCurrency(row.value)}</td>
                  </tr>
                ))}
                <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                  <td className="py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>Despesas</td>
                  <td className="py-2 text-right font-semibold number-display" style={{ color: '#FF4757' }}>{formatCurrency(dre.totalExpense)}</td>
                </tr>
                {dre.expenses.map(row => (
                  <tr key={`exp:${row.name}`} style={{ borderBottom: '1px solid var(--border-default)' }}>
                    <td className="py-2">{row.name}</td>
                    <td className="py-2 text-right number-display" style={{ color: 'var(--text-primary)' }}>{formatCurrency(row.value)}</td>
                  </tr>
                ))}
                <tr>
                  <td className="pt-3 font-bold" style={{ color: 'var(--text-primary)' }}>Resultado</td>
                  <td
                    className="pt-3 text-right font-bold number-display"
                    style={{ color: dre.result >= 0 ? '#00D68F' : '#FF4757' }}
                  >
                    {formatCurrency(dre.result)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-6">
            <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Por centro de custo</div>
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-sm" style={{ color: 'var(--text-secondary)' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                    <th className="text-left pb-2 font-semibold" style={{ color: 'var(--text-muted)' }}>Centro</th>
                    <th className="text-right pb-2 font-semibold" style={{ color: 'var(--text-muted)' }}>Receitas</th>
                    <th className="text-right pb-2 font-semibold" style={{ color: 'var(--text-muted)' }}>Despesas</th>
                    <th className="text-right pb-2 font-semibold" style={{ color: 'var(--text-muted)' }}>Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {(dre.byCostCenter || []).map(row => (
                    <tr key={`cc:${row.id}`} style={{ borderBottom: '1px solid var(--border-default)' }}>
                      <td className="py-2">{row.name}</td>
                      <td className="py-2 text-right number-display" style={{ color: 'var(--text-primary)' }}>{formatCurrency(row.income)}</td>
                      <td className="py-2 text-right number-display" style={{ color: 'var(--text-primary)' }}>{formatCurrency(row.expense)}</td>
                      <td className="py-2 text-right font-semibold number-display" style={{ color: row.result >= 0 ? '#00D68F' : '#FF4757' }}>
                        {formatCurrency(row.result)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {txInRange.length === 0 && cardPurchasesPending.length === 0 && (
        <div className="glass-card">
          <EmptyState
            icon={PieIcon}
            title="Sem dados no período"
            description="Selecione outro período ou registre movimentações para visualizar os relatórios."
          />
        </div>
      )}

      {(txInRange.length > 0 || cardPurchasesPending.length > 0) && (
        <>
          <div className="glass-card p-5">
            <SectionHeader title="Receitas, despesas e resultado" subtitle={rangeDays <= 62 ? 'Visão diária' : 'Visão mensal'} />
            <div className="h-80 mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={series}>
                  <CartesianGrid stroke="var(--border-default)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
                  <Bar dataKey="receitas" name="Receitas" fill="#00D68F" radius={[6, 6, 0, 0]} barSize={18} />
                  <Bar dataKey="despesas" name="Despesas" fill="#FF4757" opacity={0.85} radius={[6, 6, 0, 0]} barSize={18} stackId="out" />
                  <Bar dataKey="cartao" name="Cartão pendente" fill="#6C3AFF" opacity={0.75} radius={[6, 6, 0, 0]} barSize={18} stackId="out" />
                  <Line type="monotone" dataKey="resultado" name="Resultado" stroke="#FFAA2C" strokeWidth={2.5} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-card p-5">
              <SectionHeader title="Despesas por categoria" subtitle="Inclui cartão pendente" />
              <div className="h-60 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categorySlices.expenses.slice(0, 10)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {categorySlices.expenses.slice(0, 10).map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2">
                {categorySlices.expenses.slice(0, 10).map((cat) => (
                  <div key={cat.id} className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: cat.color }} />
                    <span className="font-semibold">{cat.icon}</span>
                    {cat.name}
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card p-5">
              <SectionHeader title="Receitas por categoria" subtitle="Somente movimentações" />
              <div className="h-60 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categorySlices.incomes.slice(0, 10)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {categorySlices.incomes.slice(0, 10).map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2">
                {categorySlices.incomes.slice(0, 10).map((cat) => (
                  <div key={cat.id} className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: cat.color }} />
                    <span className="font-semibold">{cat.icon}</span>
                    {cat.name}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="glass-card p-5 lg:col-span-2">
              <SectionHeader title="Resultado acumulado" subtitle="Evolução no período" />
              <div className="h-56 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series}>
                    <defs>
                      <linearGradient id="resultGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FFAA2C" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#FFAA2C" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--border-default)" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="acumulado" name="Acumulado" stroke="#FFAA2C" fill="url(#resultGrad)" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-5">
              <SectionHeader title="Patrimônio" subtitle="Contas + investimentos" />
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,170,44,0.12)' }}>
                  <Wallet size={20} style={{ color: '#FFAA2C' }} />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Total atual</p>
                  <p className="text-lg font-bold number-display" style={{ color: 'var(--text-primary)' }}>{formatCurrency(kpis.patrimony)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl" style={{ background: 'var(--surface-2)' }}>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>A pagar no período</p>
                  <p className="text-sm font-bold number-display" style={{ color: '#FF4757' }}>{formatCurrency(kpis.billsPending)}</p>
                </div>
                <div className="p-3 rounded-2xl" style={{ background: 'var(--surface-2)' }}>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>A receber no período</p>
                  <p className="text-sm font-bold number-display" style={{ color: '#00D68F' }}>{formatCurrency(kpis.receivablesPending)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-card p-5">
              <SectionHeader title="Saldos por conta" subtitle="Distribuição atual" />
              <div className="h-64 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={accountsBars} layout="vertical" barSize={16}>
                    <CartesianGrid stroke="var(--border-default)" strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                    <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} width={120} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Bar dataKey="value" name="Saldo">
                      {accountsBars.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-5">
              <SectionHeader title="Uso de cartões" subtitle="Média e detalhamento" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart innerRadius="70%" outerRadius="95%" data={[{ name: 'Uso médio', value: cardUtilization.avg, fill: '#6C3AFF' }]} startAngle={90} endAngle={-270}>
                      <RadialBar background dataKey="value" cornerRadius={10} />
                      <Tooltip formatter={(v) => `${Number(v).toFixed(0)}%`} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-col gap-3 justify-center">
                  {cardUtilization.items.slice(0, 4).map(c => (
                    <div key={c.name} className="p-3 rounded-2xl" style={{ background: 'var(--surface-2)' }}>
                      <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{c.name}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {formatCurrency(c.used)} / {formatCurrency(c.limit)} • {Math.round(c.value)}%
                      </p>
                    </div>
                  ))}
                  {cardUtilization.items.length === 0 && (
                    <div className="p-3 rounded-2xl" style={{ background: 'var(--surface-2)' }}>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Nenhum cartão cadastrado</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {investmentBars.length > 0 && (
            <div className="glass-card p-5">
              <SectionHeader title="Investimentos (top 10)" subtitle="Valor atual" />
              <div className="h-72 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={investmentBars} barGap={8} barSize={26}>
                    <CartesianGrid stroke="var(--border-default)" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} interval={0} angle={-18} height={55} textAnchor="end" />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Bar dataKey="value" name="Valor" fill="#FFAA2C" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="glass-card p-5">
            <SectionHeader title="Exportar" subtitle="Impressão (PDF) e CSV (Excel)" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-3xl" style={{ background: 'var(--surface-1)' }}>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Relatório do período</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{periodLabel}</p>
                <div className="flex gap-2 mt-4">
                  <button
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors"
                    style={{ background: 'rgba(255,71,87,0.08)', color: '#FF4757' }}
                    onClick={printReport}
                  >
                    <Printer size={14} /> PDF
                  </button>
                  <button
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors"
                    style={{ background: 'rgba(0,214,143,0.08)', color: '#00D68F' }}
                    onClick={exportCSV}
                  >
                    <Download size={14} /> Excel
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-3xl" style={{ background: 'var(--surface-1)' }}>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>O que entra no relatório</p>
                <ul className="text-xs mt-2 space-y-1" style={{ color: 'var(--text-muted)' }}>
                  <li>Movimentações (receitas, despesas e transferências)</li>
                  <li>Compras no cartão pendentes</li>
                  <li>Contas a pagar/receber no período</li>
                </ul>
              </div>

              <div className="p-4 rounded-3xl" style={{ background: 'var(--surface-1)' }}>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Contexto</p>
                <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                  {activeEntity === 'all' ? 'Consolidado' : (entities.find(e => e.id === activeEntity)?.name || '')}
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  {txInRange.length} movimentações • {cardPurchasesPending.length} compras pendentes
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
