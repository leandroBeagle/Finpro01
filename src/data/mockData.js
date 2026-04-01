// FinPro - Mock Data
// All monetary values in BRL (centavos internally, displayed as reais)

export const entities = [
  { id: 'personal', name: 'Pessoal', icon: '👤', color: '#6C3AFF', personType: 'PF' },
  { id: 'sportdata', name: 'SportData', icon: '⚽', color: '#00D68F', personType: 'PJ' },
  { id: 'beagleship', name: 'BeagleShip', icon: '🚀', color: '#3B82F6', personType: 'PJ' },
]

const slugify = (value) => {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const defaultCostCenterNames = [
  'Administração Geral',
  'Diretoria / Presidência',
  'Recursos Humanos',
  'Financeiro / Controladoria',
  'Contabilidade / Fiscal',
  'Tesouraria',
  'Tecnologia da Informação',
  'Jurídico / Compliance',
  'Comercial / Vendas',
  'Marketing e Publicidade',
  'Atendimento ao Cliente',
  'Operações / Produção',
  'Logística',
  'Estoque / Almoxarifado',
  'Manutenção',
  'Qualidade',
  'Compras / Suprimentos',
  'Facilities / Infraestrutura',
  'Pesquisa e Desenvolvimento',
  'Projetos Especiais',
]

export const costCenters = entities
  .filter(e => e.personType === 'PJ')
  .flatMap(e => defaultCostCenterNames.map(name => ({
    id: `cc-${e.id}-${slugify(name)}`,
    entityId: e.id,
    name,
    color: '#6C3AFF',
  })))

export const accounts = [
  { id: 'acc-1', entityId: 'personal', name: 'Nubank', type: 'checking', bank: 'Nubank', balance: 12450.80, color: '#820AD1', icon: 'nubank' },
  { id: 'acc-2', entityId: 'personal', name: 'Itaú', type: 'checking', bank: 'Itaú', balance: 8320.50, color: '#FF6600', icon: 'itau' },
  { id: 'acc-3', entityId: 'personal', name: 'Carteira', type: 'cash', bank: null, balance: 450.00, color: '#14B8A6', icon: 'wallet' },
  { id: 'acc-4', entityId: 'sportdata', name: 'Itaú PJ', type: 'checking', bank: 'Itaú', balance: 34780.25, color: '#FF6600', icon: 'itau' },
  { id: 'acc-5', entityId: 'sportdata', name: 'Caixa PJ', type: 'checking', bank: 'Caixa', balance: 12500.00, color: '#005CA9', icon: 'caixa' },
  { id: 'acc-6', entityId: 'beagleship', name: 'Inter PJ', type: 'checking', bank: 'Inter', balance: 67890.33, color: '#FF7A00', icon: 'inter' },
  { id: 'acc-7', entityId: 'beagleship', name: 'Nubank PJ', type: 'checking', bank: 'Nubank', balance: 23100.00, color: '#820AD1', icon: 'nubank' },
]

export const categories = [
  { id: 'cat-1', name: 'Alimentação', icon: '🍽️', color: '#FF6B6B', type: 'expense' },
  { id: 'cat-2', name: 'Transporte', icon: '🚗', color: '#4ECDC4', type: 'expense' },
  { id: 'cat-3', name: 'Moradia', icon: '🏠', color: '#45B7D1', type: 'expense' },
  { id: 'cat-4', name: 'Saúde', icon: '💊', color: '#96CEB4', type: 'expense' },
  { id: 'cat-5', name: 'Educação', icon: '📚', color: '#FFEAA7', type: 'expense' },
  { id: 'cat-6', name: 'Lazer', icon: '🎮', color: '#DDA0DD', type: 'expense' },
  { id: 'cat-7', name: 'Tecnologia', icon: '💻', color: '#74B9FF', type: 'expense' },
  { id: 'cat-8', name: 'Assinaturas', icon: '📱', color: '#A29BFE', type: 'expense' },
  { id: 'cat-9', name: 'Salário', icon: '💰', color: '#00D68F', type: 'income' },
  { id: 'cat-10', name: 'Freelance', icon: '🎯', color: '#6C3AFF', type: 'income' },
  { id: 'cat-11', name: 'Investimentos', icon: '📈', color: '#FFAA2C', type: 'income' },
  { id: 'cat-12', name: 'Servidor', icon: '🖥️', color: '#636E72', type: 'expense' },
  { id: 'cat-13', name: 'Marketing', icon: '📣', color: '#E17055', type: 'expense' },
  { id: 'cat-14', name: 'Vendas', icon: '💼', color: '#00B894', type: 'income' },
  { id: 'cat-15', name: 'SaaS/MRR', icon: '🔄', color: '#0984E3', type: 'income' },
]

export const transactions = [
  { id: 'tx-1', entityId: 'personal', accountId: 'acc-1', categoryId: 'cat-1', type: 'expense', description: 'iFood - Jantar', amount: 67.90, date: '2026-03-13', status: 'completed' },
  { id: 'tx-2', entityId: 'personal', accountId: 'acc-1', categoryId: 'cat-9', type: 'income', description: 'Salário Março', amount: 15000.00, date: '2026-03-05', status: 'completed' },
  { id: 'tx-3', entityId: 'personal', accountId: 'acc-2', categoryId: 'cat-3', type: 'expense', description: 'Aluguel Março', amount: 2800.00, date: '2026-03-10', status: 'completed' },
  { id: 'tx-4', entityId: 'personal', accountId: 'acc-1', categoryId: 'cat-8', type: 'expense', description: 'Spotify Family', amount: 34.90, date: '2026-03-08', status: 'completed' },
  { id: 'tx-5', entityId: 'personal', accountId: 'acc-1', categoryId: 'cat-7', type: 'expense', description: 'ChatGPT Plus', amount: 104.90, date: '2026-03-07', status: 'completed' },
  { id: 'tx-6', entityId: 'personal', accountId: 'acc-1', categoryId: 'cat-2', type: 'expense', description: 'Uber - Trabalho', amount: 28.50, date: '2026-03-12', status: 'completed' },
  { id: 'tx-7', entityId: 'personal', accountId: 'acc-2', categoryId: 'cat-4', type: 'expense', description: 'Farmácia', amount: 156.00, date: '2026-03-11', status: 'completed' },
  { id: 'tx-8', entityId: 'personal', accountId: 'acc-1', categoryId: 'cat-6', type: 'expense', description: 'Cinema + pipoca', amount: 89.00, date: '2026-03-09', status: 'completed' },
  { id: 'tx-9', entityId: 'personal', accountId: 'acc-1', categoryId: 'cat-10', type: 'income', description: 'Consultoria dev', amount: 3500.00, date: '2026-03-04', status: 'completed' },
  { id: 'tx-10', entityId: 'sportdata', accountId: 'acc-4', categoryId: 'cat-15', type: 'income', description: 'MRR Março - Clientes', amount: 18500.00, date: '2026-03-01', status: 'completed' },
  { id: 'tx-11', entityId: 'sportdata', accountId: 'acc-4', categoryId: 'cat-12', type: 'expense', description: 'AWS - Servidores', amount: 2340.00, date: '2026-03-05', status: 'completed' },
  { id: 'tx-12', entityId: 'sportdata', accountId: 'acc-4', categoryId: 'cat-13', type: 'expense', description: 'Google Ads', amount: 1800.00, date: '2026-03-08', status: 'completed' },
  { id: 'tx-13', entityId: 'sportdata', accountId: 'acc-5', categoryId: 'cat-14', type: 'income', description: 'Setup novo cliente', amount: 5000.00, date: '2026-03-10', status: 'completed' },
  { id: 'tx-14', entityId: 'beagleship', accountId: 'acc-6', categoryId: 'cat-15', type: 'income', description: 'MRR Março - Plataforma', amount: 45200.00, date: '2026-03-01', status: 'completed' },
  { id: 'tx-15', entityId: 'beagleship', accountId: 'acc-6', categoryId: 'cat-12', type: 'expense', description: 'Infraestrutura cloud', amount: 8900.00, date: '2026-03-03', status: 'completed' },
  { id: 'tx-16', entityId: 'beagleship', accountId: 'acc-7', categoryId: 'cat-13', type: 'expense', description: 'Marketing digital', amount: 5600.00, date: '2026-03-06', status: 'completed' },
  { id: 'tx-17', entityId: 'personal', accountId: 'acc-1', categoryId: 'cat-1', type: 'expense', description: 'Supermercado Zaffari', amount: 523.40, date: '2026-03-06', status: 'completed' },
  { id: 'tx-18', entityId: 'personal', accountId: 'acc-1', categoryId: 'cat-1', type: 'expense', description: 'Padaria Bella', amount: 32.00, date: '2026-03-14', status: 'completed' },
]

export const bills = [
  { id: 'bill-1', entityId: 'personal', categoryId: 'cat-3', description: 'Aluguel Abril', amount: 2800.00, dueDate: '2026-04-10', status: 'pending', recurring: true },
  { id: 'bill-2', entityId: 'personal', categoryId: 'cat-7', description: 'Internet Vivo', amount: 149.90, dueDate: '2026-03-20', status: 'pending', recurring: true },
  { id: 'bill-3', entityId: 'personal', categoryId: 'cat-4', description: 'Plano de saúde', amount: 890.00, dueDate: '2026-03-25', status: 'pending', recurring: true },
  { id: 'bill-4', entityId: 'personal', categoryId: 'cat-2', description: 'IPVA 3ª parcela', amount: 680.00, dueDate: '2026-03-18', status: 'pending', recurring: false },
  { id: 'bill-5', entityId: 'sportdata', categoryId: 'cat-12', description: 'AWS Março', amount: 2340.00, dueDate: '2026-03-28', status: 'pending', recurring: true },
  { id: 'bill-6', entityId: 'beagleship', categoryId: 'cat-12', description: 'GCP + Firebase', amount: 4200.00, dueDate: '2026-03-22', status: 'pending', recurring: true },
  { id: 'bill-7', entityId: 'personal', categoryId: 'cat-8', description: 'Netflix', amount: 55.90, dueDate: '2026-03-15', status: 'pending', recurring: true },
  { id: 'bill-8', entityId: 'beagleship', categoryId: 'cat-13', description: 'Figma Team', amount: 450.00, dueDate: '2026-03-20', status: 'pending', recurring: true },
]

export const receivables = [
  { id: 'rec-1', entityId: 'personal', categoryId: 'cat-10', description: 'Consultoria dev - Abril', amount: 3500.00, dueDate: '2026-04-04', status: 'pending', source: 'Freelance' },
  { id: 'rec-2', entityId: 'sportdata', categoryId: 'cat-15', description: 'MRR Abril', amount: 19200.00, dueDate: '2026-04-01', status: 'pending', source: 'Clientes SaaS' },
  { id: 'rec-3', entityId: 'sportdata', categoryId: 'cat-14', description: 'Setup - Academia FitMax', amount: 3000.00, dueDate: '2026-03-25', status: 'pending', source: 'Venda' },
  { id: 'rec-4', entityId: 'beagleship', categoryId: 'cat-15', description: 'MRR Abril', amount: 47500.00, dueDate: '2026-04-01', status: 'pending', source: 'Plataforma' },
  { id: 'rec-5', entityId: 'beagleship', categoryId: 'cat-14', description: 'Implantação Imob. Horizonte', amount: 12000.00, dueDate: '2026-03-30', status: 'pending', source: 'Projeto' },
]

export const creditCards = [
  {
    id: 'cc-1', entityId: 'personal', name: 'Nubank Ultravioleta', brand: 'Mastercard',
    lastDigits: '4829', limit: 25000, used: 8430.50, color: '#820AD1',
    closingDay: 3, dueDay: 10,
    purchases: [
      { id: 'cp-1', description: 'Apple - MacBook Air M3', amount: 1299.00, installments: 12, currentInstallment: 3, date: '2026-01-15', categoryId: 'cat-7' },
      { id: 'cp-2', description: 'Amazon - Monitor 4K', amount: 416.58, installments: 6, currentInstallment: 2, date: '2026-02-10', categoryId: 'cat-7' },
      { id: 'cp-3', description: 'Restaurante Beco', amount: 245.00, installments: 1, currentInstallment: 1, date: '2026-03-08', categoryId: 'cat-1' },
      { id: 'cp-4', description: 'Posto Shell', amount: 320.00, installments: 1, currentInstallment: 1, date: '2026-03-12', categoryId: 'cat-2' },
      { id: 'cp-5', description: 'Nike - Tênis Air Max', amount: 166.60, installments: 3, currentInstallment: 1, date: '2026-03-10', categoryId: 'cat-6' },
    ]
  },
  {
    id: 'cc-2', entityId: 'personal', name: 'Itaú Platinum', brand: 'Visa',
    lastDigits: '7712', limit: 15000, used: 3240.00, color: '#FF6600',
    closingDay: 15, dueDay: 22,
    purchases: [
      { id: 'cp-6', description: 'Viagem Floripa - Hotel', amount: 450.00, installments: 3, currentInstallment: 2, date: '2026-02-20', categoryId: 'cat-6' },
      { id: 'cp-7', description: 'Supermercado BIG', amount: 890.00, installments: 1, currentInstallment: 1, date: '2026-03-05', categoryId: 'cat-1' },
    ]
  },
]

export const investments = [
  { id: 'inv-1', entityId: 'personal', name: 'Tesouro Selic 2029', type: 'renda_fixa', subtype: 'Tesouro Direto', invested: 50000, currentValue: 53420, profitability: 6.84, monthlyReturn: 0.85, maturity: '2029-03-01' },
  { id: 'inv-2', entityId: 'personal', name: 'CDB Nubank 120%', type: 'renda_fixa', subtype: 'CDB', invested: 20000, currentValue: 21800, profitability: 9.0, monthlyReturn: 0.92, maturity: '2027-06-15' },
  { id: 'inv-3', entityId: 'personal', name: 'PETR4', type: 'renda_variavel', subtype: 'Ação', invested: 15000, currentValue: 17250, profitability: 15.0, shares: 500, avgPrice: 30.00, currentPrice: 34.50 },
  { id: 'inv-4', entityId: 'personal', name: 'HGLG11', type: 'renda_variavel', subtype: 'FII', invested: 10000, currentValue: 10800, profitability: 8.0, shares: 60, avgPrice: 166.67, currentPrice: 180.00, monthlyDividend: 108.00 },
  { id: 'inv-5', entityId: 'personal', name: 'IVVB11', type: 'renda_variavel', subtype: 'ETF', invested: 8000, currentValue: 9200, profitability: 15.0, shares: 40, avgPrice: 200.00, currentPrice: 230.00 },
  { id: 'inv-6', entityId: 'sportdata', name: 'CDB Inter 110%', type: 'renda_fixa', subtype: 'CDB', invested: 30000, currentValue: 32100, profitability: 7.0, monthlyReturn: 0.78, maturity: '2027-12-01' },
  { id: 'inv-7', entityId: 'beagleship', name: 'Tesouro IPCA+ 2035', type: 'renda_fixa', subtype: 'Tesouro Direto', invested: 100000, currentValue: 112500, profitability: 12.5, monthlyReturn: 1.02, maturity: '2035-05-15' },
  { id: 'inv-8', entityId: 'beagleship', name: 'LCI Banco do Brasil', type: 'renda_fixa', subtype: 'LCI', invested: 50000, currentValue: 52800, profitability: 5.6, monthlyReturn: 0.72, maturity: '2027-03-01' },
]

export const goals = [
  { id: 'goal-1', entityId: 'personal', name: 'Reserva de emergência', target: 90000, current: 53420, deadline: '2026-12-31', linkedAccountId: 'inv-1', color: '#00D68F', icon: '🛡️' },
  { id: 'goal-2', entityId: 'personal', name: 'Viagem Japão 2027', target: 35000, current: 21800, deadline: '2027-03-01', linkedAccountId: 'inv-2', color: '#6C3AFF', icon: '✈️' },
  { id: 'goal-3', entityId: 'personal', name: 'Carro novo', target: 120000, current: 27250, deadline: '2028-06-01', linkedAccountId: null, color: '#3B82F6', icon: '🚗' },
  { id: 'goal-4', entityId: 'sportdata', name: 'Capital de giro', target: 50000, current: 32100, deadline: '2026-09-01', linkedAccountId: 'inv-6', color: '#FFAA2C', icon: '💰' },
]

// Monthly revenue/expense data for charts
export const monthlyData = {
  personal: [
    { month: 'Out', receitas: 15000, despesas: 8200 },
    { month: 'Nov', receitas: 18500, despesas: 9100 },
    { month: 'Dez', receitas: 22000, despesas: 14500 },
    { month: 'Jan', receitas: 15000, despesas: 7800 },
    { month: 'Fev', receitas: 18500, despesas: 8900 },
    { month: 'Mar', receitas: 18500, despesas: 7610 },
  ],
  sportdata: [
    { month: 'Out', receitas: 16000, despesas: 6200 },
    { month: 'Nov', receitas: 17500, despesas: 5800 },
    { month: 'Dez', receitas: 19000, despesas: 7200 },
    { month: 'Jan', receitas: 20500, despesas: 6500 },
    { month: 'Fev', receitas: 21000, despesas: 5900 },
    { month: 'Mar', receitas: 23500, despesas: 4140 },
  ],
  beagleship: [
    { month: 'Out', receitas: 38000, despesas: 18500 },
    { month: 'Nov', receitas: 40500, despesas: 17200 },
    { month: 'Dez', receitas: 42000, despesas: 19800 },
    { month: 'Jan', receitas: 43500, despesas: 16500 },
    { month: 'Fev', receitas: 44000, despesas: 17800 },
    { month: 'Mar', receitas: 57200, despesas: 14500 },
  ],
}

export const expensesByCategory = {
  personal: [
    { name: 'Alimentação', value: 2450, color: '#FF6B6B' },
    { name: 'Moradia', value: 2800, color: '#45B7D1' },
    { name: 'Transporte', value: 680, color: '#4ECDC4' },
    { name: 'Saúde', value: 890, color: '#96CEB4' },
    { name: 'Assinaturas', value: 390, color: '#A29BFE' },
    { name: 'Lazer', value: 400, color: '#DDA0DD' },
  ],
  sportdata: [
    { name: 'Servidor', value: 2340, color: '#636E72' },
    { name: 'Marketing', value: 1800, color: '#E17055' },
  ],
  beagleship: [
    { name: 'Infraestrutura', value: 8900, color: '#636E72' },
    { name: 'Marketing', value: 5600, color: '#E17055' },
  ],
}

// Helper functions
export const formatCurrency = (value) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export const formatPercent = (value) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value / 100)
}

export const getEntityAccounts = (entityId) => accounts.filter(a => a.entityId === entityId)
export const getEntityBalance = (entityId) => getEntityAccounts(entityId).reduce((sum, a) => sum + a.balance, 0)
export const getEntityTransactions = (entityId) => transactions.filter(t => t.entityId === entityId)
export const getEntityBills = (entityId) => bills.filter(b => b.entityId === entityId)
export const getEntityReceivables = (entityId) => receivables.filter(r => r.entityId === entityId)
export const getEntityCards = (entityId) => creditCards.filter(c => c.entityId === entityId)
export const getEntityInvestments = (entityId) => investments.filter(i => i.entityId === entityId)
export const getEntityGoals = (entityId) => goals.filter(g => g.entityId === entityId)
export const getCategoryById = (id) => categories.find(c => c.id === id)
export const getAccountById = (id) => accounts.find(a => a.id === id)

export const getTotalBalance = (entityId) => {
  const accs = entityId === 'all' ? accounts : getEntityAccounts(entityId)
  return accs.reduce((sum, a) => sum + a.balance, 0)
}

export const getTotalInvested = (entityId) => {
  const invs = entityId === 'all' ? investments : getEntityInvestments(entityId)
  return invs.reduce((sum, i) => sum + i.currentValue, 0)
}

export const getMonthIncome = (entityId) => {
  const txs = entityId === 'all' ? transactions : getEntityTransactions(entityId)
  return txs.filter(t => t.type === 'income' && t.date.startsWith('2026-03')).reduce((sum, t) => sum + t.amount, 0)
}

export const getMonthExpenses = (entityId) => {
  const txs = entityId === 'all' ? transactions : getEntityTransactions(entityId)
  return txs.filter(t => t.type === 'expense' && t.date.startsWith('2026-03')).reduce((sum, t) => sum + t.amount, 0)
}
