import { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef } from 'react'
import {
  entities as seedEntities,
  accounts as seedAccounts,
  categories as seedCategories,
  transactions as seedTransactions,
  bills as seedBills,
  receivables as seedReceivables,
  creditCards as seedCreditCards,
  investments as seedInvestments,
  goals as seedGoals,
  costCenters as seedCostCenters,
} from '../data/mockData'
import { supabase, supabaseConfigured } from '../lib/supabaseClient'
import { decryptJson, encryptJson } from '../lib/cryptoVault'

const AppContext = createContext(null)

const makeId = (prefix) => {
  try {
    return crypto.randomUUID()
  } catch {
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
  }
}

const getEntityPersonType = (entity) => {
  const raw = String(entity?.personType || entity?.entityType || '').trim().toUpperCase()
  if (raw === 'PF' || raw === 'PJ') return raw
  return entity?.id === 'personal' ? 'PF' : 'PJ'
}

const withEntityPersonType = (entity) => ({
  ...entity,
  personType: getEntityPersonType(entity),
})

const getUserById = (data, userId) => {
  const users = Array.isArray(data?.users) ? data.users : []
  return users.find(u => u.id === userId) || null
}

const userCanEditEntity = (user, entityId) => {
  if (!user) return false
  if (user.role === 'owner') return entityId !== null && entityId !== undefined
  const level = user.access?.[entityId]
  return level === 'editor'
}

const userCanViewEntity = (user, entityId) => {
  if (!user) return false
  if (user.role === 'owner') return entityId !== null && entityId !== undefined
  const level = user.access?.[entityId]
  return level === 'editor' || level === 'viewer'
}

const userAllowedEntityIds = (user, entities) => {
  const list = Array.isArray(entities) ? entities : []
  if (!user) return []
  if (user.role === 'owner') return list.map(e => e.id)
  return Object.keys(user.access || {}).filter(id => list.some(e => e.id === id) && userCanViewEntity(user, id))
}

const DEFAULT_WORKSPACE = 'ws-default'
const NO_ENTITY = 'none'
const CLOUD_ONLY = String(import.meta.env.VITE_CLOUD_ONLY || '').trim().toLowerCase() === '1'
  || String(import.meta.env.VITE_CLOUD_ONLY || '').trim().toLowerCase() === 'true'

const getWorkspaceIdForUser = (user) => {
  const raw = String(user?.workspaceId || '').trim()
  return raw || DEFAULT_WORKSPACE
}

const inWorkspace = (item, workspaceId) => {
  return String(item?.workspaceId || DEFAULT_WORKSPACE) === String(workspaceId || DEFAULT_WORKSPACE)
}

const isLockedMonth = (lockedMonths, workspaceId, monthKey) => {
  if (!monthKey) return false
  const entries = Array.isArray(lockedMonths) ? lockedMonths : []
  return entries.some(e =>
    String(e?.workspaceId || DEFAULT_WORKSPACE) === String(workspaceId || DEFAULT_WORKSPACE)
    && String(e?.monthKey || '').slice(0, 7) === String(monthKey).slice(0, 7)
  )
}

const createEmptyCloudState = ({ ownerEmail, ownerName }) => {
  const ownerId = 'user-owner'
  const workspaceId = DEFAULT_WORKSPACE
  const baseCategories = [
    { id: 'cat-expense-moradia', workspaceId, name: 'Moradia', icon: '🏠', color: '#45B7D1', type: 'expense' },
    { id: 'cat-expense-alimentacao', workspaceId, name: 'Alimentação', icon: '🍽️', color: '#FF6B6B', type: 'expense' },
    { id: 'cat-expense-transporte', workspaceId, name: 'Transporte', icon: '🚗', color: '#4ECDC4', type: 'expense' },
    { id: 'cat-expense-saude', workspaceId, name: 'Saúde', icon: '🩺', color: '#96CEB4', type: 'expense' },
    { id: 'cat-expense-educacao', workspaceId, name: 'Educação', icon: '🎓', color: '#FFEAA7', type: 'expense' },
    { id: 'cat-expense-assinaturas', workspaceId, name: 'Assinaturas', icon: '🔁', color: '#A29BFE', type: 'expense' },
    { id: 'cat-expense-impostos', workspaceId, name: 'Impostos', icon: '🧾', color: '#636E72', type: 'expense' },
    { id: 'cat-expense-outros', workspaceId, name: 'Outros', icon: '🏷️', color: '#6C3AFF', type: 'expense' },
    { id: 'cat-income-salario', workspaceId, name: 'Salário', icon: '💼', color: '#00D68F', type: 'income' },
    { id: 'cat-income-vendas', workspaceId, name: 'Vendas', icon: '🧾', color: '#00B894', type: 'income' },
    { id: 'cat-income-servicos', workspaceId, name: 'Serviços', icon: '🧑‍💻', color: '#3B82F6', type: 'income' },
    { id: 'cat-income-rendimentos', workspaceId, name: 'Rendimentos', icon: '💰', color: '#FFAA2C', type: 'income' },
    { id: 'cat-income-outros', workspaceId, name: 'Outras receitas', icon: '🏷️', color: '#6C3AFF', type: 'income' },
  ]
  return {
    ui: {
      activeEntity: NO_ENTITY,
      isDark: false,
      sidebarOpen: true,
      currentUserId: ownerId,
      profile: {
        name: ownerName || 'Usuário',
        email: ownerEmail || '',
      },
      notifications: {
        dueAlerts: true,
        weeklySummary: false,
        transactionAlerts: true,
      },
      notificationRead: {},
      isAuthenticated: false,
    },
    data: {
      users: [{
        id: ownerId,
        name: ownerName || 'Usuário',
        email: ownerEmail || '',
        password: '123',
        role: 'owner',
        workspaceId,
        access: {},
        preferences: {
          notifications: {
            dueAlerts: true,
            weeklySummary: false,
            transactionAlerts: true,
          },
          notificationRead: {},
        },
      }],
      entities: [],
      accounts: [],
      categories: baseCategories,
      transactions: [],
      bills: [],
      receivables: [],
      creditCards: [],
      investments: [],
      goals: [],
      costCenters: [],
      lockedMonths: [],
      budgets: [],
      contacts: [],
    },
  }
}

const entityExists = (entities, entityId) => {
  if (!entityId) return false
  if (entityId === 'all' || entityId === NO_ENTITY) return false
  return Array.isArray(entities) && entities.some(e => e?.id === entityId)
}

const normalizeStateWithUsers = (rawState, defaultState) => {
  const nextUi = {
    ...defaultState.ui,
    ...(rawState?.ui || {}),
    profile: { ...defaultState.ui.profile, ...((rawState?.ui?.profile) || {}) },
    notifications: { ...defaultState.ui.notifications, ...((rawState?.ui?.notifications) || {}) },
    notificationRead: { ...defaultState.ui.notificationRead, ...((rawState?.ui?.notificationRead) || {}) },
  }

  const nextData = {
    ...defaultState.data,
    ...(rawState?.data || {}),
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

  const slugify = (value) => {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  }

  if (!Array.isArray(nextData.costCenters)) nextData.costCenters = []
  if (!Array.isArray(nextData.lockedMonths)) nextData.lockedMonths = []
  if (!Array.isArray(nextData.budgets)) nextData.budgets = []
  if (!Array.isArray(nextData.contacts)) nextData.contacts = []
  if (!Array.isArray(nextData.entities)) nextData.entities = []
  if (!Array.isArray(nextData.accounts)) nextData.accounts = []
  if (!Array.isArray(nextData.categories)) nextData.categories = []
  if (!Array.isArray(nextData.transactions)) nextData.transactions = []
  if (!Array.isArray(nextData.bills)) nextData.bills = []
  if (!Array.isArray(nextData.receivables)) nextData.receivables = []
  if (!Array.isArray(nextData.creditCards)) nextData.creditCards = []
  if (!Array.isArray(nextData.investments)) nextData.investments = []
  if (!Array.isArray(nextData.goals)) nextData.goals = []

  const legacyProfile = nextUi.profile || defaultState.ui.profile
  const legacyPrefs = {
    notifications: nextUi.notifications || defaultState.ui.notifications,
    notificationRead: nextUi.notificationRead || {},
  }

  if (!Array.isArray(nextData.users) || nextData.users.length === 0) {
    const ownerId = 'user-owner'
    nextData.users = [{
      id: ownerId,
      name: legacyProfile?.name || 'Usuário',
      email: legacyProfile?.email || '',
      password: '123',
      role: 'owner',
      workspaceId: DEFAULT_WORKSPACE,
      access: {},
      preferences: legacyPrefs,
    }]
    nextUi.currentUserId = ownerId
  } else {
    // Ensure existing owner has a password if missing
    nextData.users = nextData.users.map(u => {
      if (u.role === 'owner' && !u.password) {
        return { ...u, password: '123' }
      }
      return u
    })
  }

  const ownerUser = nextData.users.find(u => u.role === 'owner') || nextData.users[0] || null
  const baseWorkspaceId = getWorkspaceIdForUser(ownerUser)

  const normalizeLockedMonth = (entry) => {
    if (!entry) return null
    if (typeof entry === 'string') {
      const monthKey = String(entry).slice(0, 7)
      if (!monthKey) return null
      return { workspaceId: baseWorkspaceId, monthKey }
    }
    const monthKey = String(entry?.monthKey || entry?.month || '').slice(0, 7)
    if (!monthKey) return null
    const wsId = String(entry?.workspaceId || '').trim() || baseWorkspaceId
    return { workspaceId: wsId, monthKey }
  }

  nextData.lockedMonths = nextData.lockedMonths.map(normalizeLockedMonth).filter(Boolean)

  nextData.users = nextData.users.map(u => {
    const ws = String(u?.workspaceId || '').trim()
    if (ws) return u
    return { ...u, workspaceId: baseWorkspaceId }
  })

  const ensureWs = (item) => {
    if (!item) return item
    if (String(item.workspaceId || '').trim()) return item
    return { ...item, workspaceId: baseWorkspaceId }
  }

  nextData.entities = nextData.entities.map(ensureWs)
  nextData.accounts = nextData.accounts.map(ensureWs)
  nextData.categories = nextData.categories.map(ensureWs)
  nextData.transactions = nextData.transactions.map(ensureWs)
  nextData.bills = nextData.bills.map(ensureWs)
  nextData.receivables = nextData.receivables.map(ensureWs)
  nextData.creditCards = nextData.creditCards.map(ensureWs)
  nextData.investments = nextData.investments.map(ensureWs)
  nextData.goals = nextData.goals.map(ensureWs)
  nextData.costCenters = nextData.costCenters.map(ensureWs)
  nextData.budgets = nextData.budgets.map(ensureWs)
  nextData.contacts = nextData.contacts.map(ensureWs)

  const pjEntities = nextData.entities.filter(e => getEntityPersonType(e) === 'PJ')

  if (pjEntities.length > 0) {
    const existingKey = new Set(
      nextData.costCenters
        .filter(cc => cc?.entityId && cc?.name)
        .map(cc => `${cc.workspaceId || baseWorkspaceId}::${cc.entityId}::${cc.name}`)
    )

    const seeded = pjEntities.flatMap(ent => defaultCostCenterNames.map(name => {
      const wsId = ent.workspaceId || baseWorkspaceId
      const key = `${wsId}::${ent.id}::${name}`
      if (existingKey.has(key)) return null
      return {
        id: `cc-${ent.id}-${slugify(name)}`,
        workspaceId: wsId,
        entityId: ent.id,
        name,
        color: '#6C3AFF',
      }
    })).filter(Boolean)

    if (seeded.length) nextData.costCenters = [...seeded, ...nextData.costCenters]
  }

  const currentUserId = nextUi.currentUserId || nextData.users[0]?.id
  const currentUser = getUserById(nextData, currentUserId) || nextData.users[0] || null
  if (currentUser) {
    nextUi.currentUserId = currentUser.id
    nextUi.profile = { name: currentUser.name || 'Usuário', email: currentUser.email || '' }
    nextUi.notifications = { ...defaultState.ui.notifications, ...(currentUser.preferences?.notifications || {}) }
    nextUi.notificationRead = { ...(currentUser.preferences?.notificationRead || {}) }
  }

  const currentWorkspaceId = getWorkspaceIdForUser(currentUser)
  const workspaceEntities = nextData.entities.filter(e => inWorkspace(e, currentWorkspaceId))
  const allowedIds = userAllowedEntityIds(currentUser, workspaceEntities)
  const pjIdSet = new Set(workspaceEntities.filter(e => getEntityPersonType(e) === 'PJ').map(e => e.id))
  const allowedPjIds = allowedIds.filter(id => pjIdSet.has(id))
  if (allowedIds.length === 0) {
    nextUi.activeEntity = NO_ENTITY
  } else {
    const activeExists = nextUi.activeEntity === 'all'
      ? allowedPjIds.length > 1
      : allowedIds.includes(nextUi.activeEntity)

    if (!activeExists) {
      const fallbackEntityId = allowedPjIds[0] || allowedIds[0]
      nextUi.activeEntity = allowedPjIds.length > 1 ? 'all' : fallbackEntityId
    }
  }

  return { ui: nextUi, data: nextData }
}

const createDefaultState = () => ({
  ui: {
    activeEntity: 'personal',
    isDark: false,
    sidebarOpen: true,
    currentUserId: 'user-owner',
    profile: {
      name: 'Leandro',
      email: 'leandro@email.com',
    },
    notifications: {
      dueAlerts: true,
      weeklySummary: false,
      transactionAlerts: true,
    },
    notificationRead: {},
    isAuthenticated: false,
  },
  data: {
    users: [{
      id: 'user-owner',
      name: 'Leandro',
      email: 'leandro@email.com',
      password: '123', // Senha padrão para teste
      role: 'owner',
      workspaceId: DEFAULT_WORKSPACE,
      access: {},
      preferences: {
        notifications: {
          dueAlerts: true,
          weeklySummary: false,
          transactionAlerts: true,
        },
        notificationRead: {},
      },
    }],
    entities: (seedEntities || []).map(e => ({ ...e, workspaceId: DEFAULT_WORKSPACE })),
    accounts: (seedAccounts || []).map(a => ({ ...a, workspaceId: DEFAULT_WORKSPACE })),
    categories: (seedCategories || []).map(c => ({ ...c, workspaceId: DEFAULT_WORKSPACE })),
    transactions: (seedTransactions || []).map(t => ({ ...t, workspaceId: DEFAULT_WORKSPACE })),
    bills: (seedBills || []).map(b => ({ ...b, workspaceId: DEFAULT_WORKSPACE })),
    receivables: (seedReceivables || []).map(r => ({ ...r, workspaceId: DEFAULT_WORKSPACE })),
    creditCards: (seedCreditCards || []).map(c => ({ ...c, workspaceId: DEFAULT_WORKSPACE })),
    investments: (seedInvestments || []).map(i => ({ ...i, workspaceId: DEFAULT_WORKSPACE })),
    goals: (seedGoals || []).map(g => ({ ...g, workspaceId: DEFAULT_WORKSPACE })),
    costCenters: (seedCostCenters || []).map(cc => ({ ...cc, workspaceId: DEFAULT_WORKSPACE })),
    lockedMonths: [],
    budgets: [],
    contacts: [],
  },
})

export function AppProvider({ children }) {
  const storageKey = 'finpro:v1'
  const defaultState = useMemo(() => createDefaultState(), [])

  const [state, setState] = useState(() => {
    const fallback = createDefaultState()
    if (CLOUD_ONLY) return fallback
    try {
      const raw = localStorage.getItem(storageKey)
      if (!raw) return fallback
      
      // Decrypt/Deobfuscate
      let decoded = raw
      if (raw && !raw.startsWith('{')) {
        try {
          decoded = decodeURIComponent(escape(atob(raw)))
        } catch {
          // Fallback
        }
      }

      const parsed = JSON.parse(decoded)
      if (!parsed?.ui || !parsed?.data) return fallback
      return normalizeStateWithUsers(parsed, fallback)
    } catch {
      return fallback
    }
  })

  const [modalOpen, setModalOpen] = useState(null)
  const [cloudSession, setCloudSession] = useState(null)
  const [cloudEnabled, setCloudEnabled] = useState(false)
  const [cloudStatus, setCloudStatus] = useState({ phase: 'idle', lastSyncAt: null, error: null })
  const cloudSecretRef = useRef(null)
  const cloudSaveTimerRef = useRef(null)
  const cloudTableRef = useRef(null)
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    if (!supabaseConfigured || !supabase) return
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      setCloudSession(data?.session || null)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setCloudSession(session || null)
    })
    return () => {
      alive = false
      sub?.subscription?.unsubscribe()
    }
  }, [])

  const { activeEntity, isDark, sidebarOpen, currentUserId } = state.ui
  const { data } = state

  const currentUser = useMemo(() => {
    return getUserById(data, currentUserId) || (Array.isArray(data.users) ? data.users[0] : null)
  }, [data, currentUserId])

  const workspaceId = useMemo(() => getWorkspaceIdForUser(currentUser), [currentUser])

  const visibleUsers = useMemo(() => {
    const users = Array.isArray(data.users) ? data.users : []
    if (!currentUser) return []
    return users
  }, [currentUser, data.users])

  const workspaceEntitiesAll = useMemo(() => {
    return (data.entities || []).filter(e => inWorkspace(e, workspaceId))
  }, [data.entities, workspaceId])

  const workspaceAccountsAll = useMemo(() => {
    return (data.accounts || []).filter(a => inWorkspace(a, workspaceId))
  }, [data.accounts, workspaceId])

  const workspaceCategoriesAll = useMemo(() => {
    return (data.categories || []).filter(c => inWorkspace(c, workspaceId))
  }, [data.categories, workspaceId])

  const workspaceTransactionsAll = useMemo(() => {
    return (data.transactions || []).filter(t => inWorkspace(t, workspaceId))
  }, [data.transactions, workspaceId])

  const workspaceBillsAll = useMemo(() => {
    return (data.bills || []).filter(b => inWorkspace(b, workspaceId))
  }, [data.bills, workspaceId])

  const workspaceReceivablesAll = useMemo(() => {
    return (data.receivables || []).filter(r => inWorkspace(r, workspaceId))
  }, [data.receivables, workspaceId])

  const workspaceCreditCardsAll = useMemo(() => {
    return (data.creditCards || []).filter(c => inWorkspace(c, workspaceId))
  }, [data.creditCards, workspaceId])

  const workspaceInvestmentsAll = useMemo(() => {
    return (data.investments || []).filter(i => inWorkspace(i, workspaceId))
  }, [data.investments, workspaceId])

  const workspaceGoalsAll = useMemo(() => {
    return (data.goals || []).filter(g => inWorkspace(g, workspaceId))
  }, [data.goals, workspaceId])

  const workspaceCostCentersAll = useMemo(() => {
    return (data.costCenters || []).filter(cc => inWorkspace(cc, workspaceId))
  }, [data.costCenters, workspaceId])

  const workspaceBudgetsAll = useMemo(() => {
    return (data.budgets || []).filter(b => inWorkspace(b, workspaceId))
  }, [data.budgets, workspaceId])

  const workspaceContactsAll = useMemo(() => {
    return (data.contacts || []).filter(c => inWorkspace(c, workspaceId))
  }, [data.contacts, workspaceId])

  const lockedMonths = useMemo(() => {
    const entries = Array.isArray(data.lockedMonths) ? data.lockedMonths : []
    return entries
      .filter(e => String(e?.workspaceId || DEFAULT_WORKSPACE) === String(workspaceId))
      .map(e => String(e?.monthKey || '').slice(0, 7))
      .filter(Boolean)
      .sort()
  }, [data.lockedMonths, workspaceId])

  const allowedEntityIds = useMemo(() => userAllowedEntityIds(currentUser, workspaceEntitiesAll), [currentUser, workspaceEntitiesAll])

  const hasMultipleEntities = allowedEntityIds.length > 1
  const visibleEntities = useMemo(() => workspaceEntitiesAll.filter(e => allowedEntityIds.includes(e.id)), [allowedEntityIds, workspaceEntitiesAll])
  const typedEntities = useMemo(() => visibleEntities.map(withEntityPersonType), [visibleEntities])
  const pjEntityIdSet = useMemo(() => new Set(typedEntities.filter(e => e.personType === 'PJ').map(e => e.id)), [typedEntities])
  const visibleAccounts = useMemo(() => workspaceAccountsAll.filter(a => allowedEntityIds.includes(a.entityId)), [allowedEntityIds, workspaceAccountsAll])
  const visibleTransactions = useMemo(() => workspaceTransactionsAll.filter(t => allowedEntityIds.includes(t.entityId)), [allowedEntityIds, workspaceTransactionsAll])
  const visibleBills = useMemo(() => workspaceBillsAll.filter(b => allowedEntityIds.includes(b.entityId)), [allowedEntityIds, workspaceBillsAll])
  const visibleReceivables = useMemo(() => workspaceReceivablesAll.filter(r => allowedEntityIds.includes(r.entityId)), [allowedEntityIds, workspaceReceivablesAll])
  const visibleCreditCards = useMemo(() => workspaceCreditCardsAll.filter(c => allowedEntityIds.includes(c.entityId)), [allowedEntityIds, workspaceCreditCardsAll])
  const visibleInvestments = useMemo(() => workspaceInvestmentsAll.filter(i => allowedEntityIds.includes(i.entityId)), [allowedEntityIds, workspaceInvestmentsAll])
  const visibleGoals = useMemo(() => workspaceGoalsAll.filter(g => allowedEntityIds.includes(g.entityId)), [allowedEntityIds, workspaceGoalsAll])
  const visibleCostCenters = useMemo(() => workspaceCostCentersAll.filter(cc => allowedEntityIds.includes(cc.entityId) && pjEntityIdSet.has(cc.entityId)), [allowedEntityIds, workspaceCostCentersAll, pjEntityIdSet])

  const isMonthLocked = useCallback((date) => {
    if (!date) return false
    const monthKey = String(date).slice(0, 7) // YYYY-MM
    return lockedMonths.includes(monthKey)
  }, [lockedMonths])

  const lockMonth = useCallback((monthKey) => {
    if (!monthKey || monthKey.length !== 7) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      if (isLockedMonth(prev.data.lockedMonths, wsId, monthKey)) return prev
      return {
        ...prev,
        data: {
          ...prev.data,
          lockedMonths: [...(prev.data.lockedMonths || []), { workspaceId: wsId, monthKey }].sort((a, b) => String(a.monthKey || '').localeCompare(String(b.monthKey || '')))
        }
      }
    })
  }, [])

  const unlockMonth = useCallback((monthKey) => {
    setState(prev => ({
      ...prev,
      data: {
        ...prev.data,
        lockedMonths: (prev.data.lockedMonths || []).filter(e => {
          const wsId = getWorkspaceIdForUser(getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null)
          return !(String(e?.workspaceId || DEFAULT_WORKSPACE) === String(wsId) && String(e?.monthKey || '').slice(0, 7) === String(monthKey).slice(0, 7))
        })
      }
    }))
  }, [])

  const addBudget = useCallback((payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      const entityId = payload.entityId || 'all'
      const categoryId = payload.categoryId || ''
      const amount = Number(payload.amount || 0)
      const month = payload.month || new Date().toISOString().slice(0, 7)

      if (!categoryId || amount <= 0) return prev

      const id = makeId('bg')
      const budget = {
        id,
        workspaceId: wsId,
        entityId,
        categoryId,
        amount,
        month,
        createdAt: new Date().toISOString(),
        createdBy: user.id
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          budgets: [...(prev.data.budgets || []), budget]
        }
      }
    })
  }, [])

  const updateBudget = useCallback((budgetId, payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      const budgets = prev.data.budgets || []
      const idx = budgets.findIndex(b => b.id === budgetId && inWorkspace(b, wsId))
      if (idx === -1) return prev

      const nextBudgets = [...budgets]
      nextBudgets[idx] = {
        ...nextBudgets[idx],
        ...payload,
        updatedAt: new Date().toISOString(),
        updatedBy: user.id
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          budgets: nextBudgets
        }
      }
    })
  }, [])

  const deleteBudget = useCallback((budgetId) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      return {
        ...prev,
        data: {
          ...prev.data,
          budgets: (prev.data.budgets || []).filter(b => !(b.id === budgetId && inWorkspace(b, wsId)))
        }
      }
    })
  }, [])

  const addContact = useCallback((payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      const name = (payload.name || '').trim()
      if (!name) return prev

      const id = makeId('ct')
      const contact = {
        id,
        workspaceId: wsId,
        name,
        type: payload.type || 'supplier', // supplier, client, both
        document: (payload.document || '').trim(), // CPF/CNPJ
        email: (payload.email || '').trim(),
        phone: (payload.phone || '').trim(),
        entityId: payload.entityId || 'all',
        createdAt: new Date().toISOString(),
        createdBy: user.id
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          contacts: [...(prev.data.contacts || []), contact]
        }
      }
    })
  }, [])

  const updateContact = useCallback((contactId, payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      const idx = (prev.data.contacts || []).findIndex(c => c.id === contactId && inWorkspace(c, wsId))
      if (idx === -1) return prev

      const nextContacts = [...prev.data.contacts]
      nextContacts[idx] = {
        ...nextContacts[idx],
        ...payload,
        updatedAt: new Date().toISOString(),
        updatedBy: user.id
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          contacts: nextContacts
        }
      }
    })
  }, [])

  const deleteContact = useCallback((contactId) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      return {
        ...prev,
        data: {
          ...prev.data,
          contacts: (prev.data.contacts || []).filter(c => !(c.id === contactId && inWorkspace(c, wsId)))
        }
      }
    })
  }, [])

  const canEditEntity = useCallback((entityId) => {
    if (!entityId || entityId === 'all' || entityId === NO_ENTITY) return false
    return userCanEditEntity(currentUser, entityId)
  }, [currentUser])

  const canEditAnyEntity = useMemo(() => {
    if (!currentUser) return false
    if (currentUser.role === 'owner') return true
    return allowedEntityIds.some(id => userCanEditEntity(currentUser, id))
  }, [allowedEntityIds, currentUser])

  const toggleTheme = useCallback(() => {
    setState(prev => ({
      ...prev,
      ui: {
        ...prev.ui,
        isDark: !prev.ui.isDark,
      },
    }))
  }, [])

  const updateProfile = useCallback((payload) => {
    setState(prev => {
      const name = (payload?.name ?? prev.ui.profile?.name ?? '').trim()
      const email = (payload?.email ?? prev.ui.profile?.email ?? '').trim()
      if (!name) return prev
      if (!email) return prev
      const users = Array.isArray(prev.data.users) ? prev.data.users : []
      const idx = users.findIndex(u => u.id === prev.ui.currentUserId)
      const nextUsers = idx >= 0
        ? users.map(u => u.id === prev.ui.currentUserId ? { ...u, name, email } : u)
        : users
      return {
        ...prev,
        ui: {
          ...prev.ui,
          profile: { name, email },
        },
        data: {
          ...prev.data,
          users: nextUsers,
        },
      }
    })
  }, [])

  const toggleNotification = useCallback((key) => {
    setState(prev => {
      const current = Boolean(prev.ui.notifications?.[key])
      const nextNotifications = {
        ...prev.ui.notifications,
        [key]: !current,
      }
      const users = Array.isArray(prev.data.users) ? prev.data.users : []
      const idx = users.findIndex(u => u.id === prev.ui.currentUserId)
      const nextUsers = idx >= 0
        ? users.map(u => u.id === prev.ui.currentUserId ? {
          ...u,
          preferences: {
            ...(u.preferences || {}),
            notifications: nextNotifications,
          },
        } : u)
        : users
      return {
        ...prev,
        ui: {
          ...prev.ui,
          notifications: {
            ...nextNotifications,
          },
        },
        data: {
          ...prev.data,
          users: nextUsers,
        },
      }
    })
  }, [])

  const setCurrentUser = useCallback((userId) => {
    setState(prev => {
      const current = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!current) return prev

      const users = Array.isArray(prev.data.users) ? prev.data.users : []
      const nextUser = users.find(u => u.id === userId) || null
      if (!nextUser) return prev

      const wsId = getWorkspaceIdForUser(nextUser)
      const workspaceEntities = (prev.data.entities || []).filter(e => inWorkspace(e, wsId))
      const allowedIds = userAllowedEntityIds(nextUser, workspaceEntities)
      const pjIdSet = new Set(workspaceEntities.filter(e => getEntityPersonType(e) === 'PJ').map(e => e.id))
      const allowedPjIds = allowedIds.filter(id => pjIdSet.has(id))
      const nextActive = allowedIds.length === 0
        ? NO_ENTITY
        : (prev.ui.activeEntity === 'all'
          ? (allowedPjIds.length > 1 ? 'all' : (allowedPjIds[0] || allowedIds[0]))
          : (allowedIds.includes(prev.ui.activeEntity)
            ? prev.ui.activeEntity
            : (allowedPjIds.length > 1 ? 'all' : (allowedPjIds[0] || allowedIds[0]))))

      return {
        ...prev,
        ui: {
          ...prev.ui,
          currentUserId: nextUser.id,
          profile: { name: nextUser.name || 'Usuário', email: nextUser.email || '' },
          notifications: { ...defaultState.ui.notifications, ...(nextUser.preferences?.notifications || {}) },
          notificationRead: { ...(nextUser.preferences?.notificationRead || {}) },
          activeEntity: nextActive,
        },
      }
    })
  }, [defaultState.ui.notifications])

  const toggleSidebar = useCallback(() => {
    setState(prev => ({
      ...prev,
      ui: {
        ...prev.ui,
        sidebarOpen: !prev.ui.sidebarOpen,
      },
    }))
  }, [])

  const setActiveEntity = useCallback((entityId) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const workspaceEntities = (prev.data.entities || []).filter(e => inWorkspace(e, wsId))
      const allowedIds = userAllowedEntityIds(user, workspaceEntities)
      const pjIdSet = new Set(workspaceEntities.filter(e => getEntityPersonType(e) === 'PJ').map(e => e.id))
      const allowedPjIds = allowedIds.filter(id => pjIdSet.has(id))

      if (entityId === 'all') {
        if (allowedPjIds.length <= 1) return prev
        return {
          ...prev,
          ui: { ...prev.ui, activeEntity: 'all' },
        }
      }

      if (!allowedIds.includes(entityId)) return prev
      return {
        ...prev,
        ui: { ...prev.ui, activeEntity: entityId },
      }
    })
  }, [])

  const addEntity = useCallback((payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      const name = (payload?.name || '').trim()
      const icon = (payload?.icon || '').trim()
      const color = payload?.color ? String(payload.color) : '#6C3AFF'
      const personType = getEntityPersonType({ personType: payload?.personType })

      if (!name) return prev

      const id = makeId('ent')

      const entity = {
        id,
        workspaceId: wsId,
        name,
        icon: icon || (personType === 'PF' ? '👤' : '🏢'),
        color: color || '#6C3AFF',
        personType,
      }

      const nextUsers = (prev.data.users || []).map(u => {
        if (u.id !== user.id) return u
        if (u.role === 'owner') return u
        const nextAccess = { ...(u.access || {}) }
        nextAccess[id] = 'editor'
        return { ...u, access: nextAccess }
      })

      const nextActiveEntity = id

      return {
        ...prev,
        ui: {
          ...prev.ui,
          activeEntity: nextActiveEntity,
        },
        data: {
          ...prev.data,
          entities: [...prev.data.entities, entity],
          users: nextUsers,
        },
      }
    })
  }, [])

  const updateEntity = useCallback((entityId, payload) => {
    if (!entityId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      const existing = prev.data.entities.find(e => e.id === entityId && inWorkspace(e, wsId))
      if (!existing) return prev

      const name = (payload?.name ?? existing.name ?? '').trim()
      const icon = (payload?.icon ?? existing.icon ?? '').trim()
      const color = payload?.color != null ? String(payload.color) : existing.color
      const personType = getEntityPersonType({ ...existing, personType: payload?.personType ?? existing.personType })

      if (!name) return prev

      const nextEntity = {
        ...existing,
        name,
        icon: icon || (personType === 'PF' ? '👤' : '🏢'),
        color: color || '#6C3AFF',
        personType,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          entities: prev.data.entities.map(e => e.id === entityId ? nextEntity : e),
        },
      }
    })
  }, [])

  const deleteEntity = useCallback((entityId) => {
    if (!entityId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const target = prev.data.entities.find(e => e.id === entityId && inWorkspace(e, wsId)) || null
      if (!target) return prev

      if (entityId === 'personal') return prev
      const workspaceEntityCount = prev.data.entities.filter(e => inWorkspace(e, wsId)).length
      if (workspaceEntityCount <= 1) return prev

      const isUsed = prev.data.accounts.some(a => inWorkspace(a, wsId) && a.entityId === entityId)
        || prev.data.transactions.some(t => inWorkspace(t, wsId) && t.entityId === entityId)
        || prev.data.bills.some(b => inWorkspace(b, wsId) && b.entityId === entityId)
        || prev.data.receivables.some(r => inWorkspace(r, wsId) && r.entityId === entityId)
        || prev.data.creditCards.some(c => inWorkspace(c, wsId) && c.entityId === entityId)
        || prev.data.investments.some(i => inWorkspace(i, wsId) && i.entityId === entityId)
        || prev.data.goals.some(g => inWorkspace(g, wsId) && g.entityId === entityId)

      if (isUsed) return prev

      const nextEntities = prev.data.entities.filter(e => !(e.id === entityId && inWorkspace(e, wsId)))
      const nextActive = prev.ui.activeEntity === entityId
        ? (nextEntities.find(e => inWorkspace(e, wsId))?.id || NO_ENTITY)
        : prev.ui.activeEntity
      const nextUsers = (Array.isArray(prev.data.users) ? prev.data.users : []).map(u => {
        if (!u?.access) return u
        if (!(entityId in u.access)) return u
        const nextAccess = { ...(u.access || {}) }
        delete nextAccess[entityId]
        return { ...u, access: nextAccess }
      })

      return {
        ...prev,
        ui: {
          ...prev.ui,
          activeEntity: nextActive,
        },
        data: {
          ...prev.data,
          entities: nextEntities,
          users: nextUsers,
          costCenters: (prev.data.costCenters || []).filter(cc => !(inWorkspace(cc, wsId) && cc.entityId === entityId)),
        },
      }
    })
  }, [])

  const addUser = useCallback((payload) => {
    const id = makeId('user')
    const workspaceId = makeId('ws')
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user || user.role !== 'owner') return prev

      const name = (payload?.name || '').trim()
      const email = (payload?.email || '').trim()
      if (!name) return prev
      if (!email) return prev

      const next = {
        id,
        name,
        email,
        role: 'member',
        workspaceId,
        access: {},
        preferences: {
          notifications: { ...defaultState.ui.notifications },
          notificationRead: {},
        },
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          users: [...(Array.isArray(prev.data.users) ? prev.data.users : []), next],
        },
      }
    })
    return id
  }, [defaultState.ui.notifications])

  const updateUser = useCallback((userId, payload) => {
    if (!userId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user || user.role !== 'owner') return prev

      const users = Array.isArray(prev.data.users) ? prev.data.users : []
      const existing = users.find(u => u.id === userId)
      if (!existing) return prev
      // Allow updating owner's own data (name/email/password) but not role
      
      const name = (payload?.name ?? existing.name ?? '').trim()
      const email = (payload?.email ?? existing.email ?? '').trim()
      const password = payload?.password ?? existing.password
      if (!name) return prev
      if (!email) return prev

      const nextUsers = users.map(u => u.id === userId ? { ...u, name, email, password } : u)
      return {
        ...prev,
        data: {
          ...prev.data,
          users: nextUsers,
        },
      }
    })
  }, [])

  const deleteUser = useCallback((userId) => {
    if (!userId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user || user.role !== 'owner') return prev

      const users = Array.isArray(prev.data.users) ? prev.data.users : []
      const existing = users.find(u => u.id === userId)
      if (!existing) return prev
      if (existing.role === 'owner') return prev
      if (users.length <= 1) return prev

      const nextUsers = users.filter(u => u.id !== userId)
      const nextCurrent = prev.ui.currentUserId === userId ? (nextUsers.find(u => u.role === 'owner')?.id || nextUsers[0]?.id) : prev.ui.currentUserId
      const nextUser = getUserById({ users: nextUsers }, nextCurrent) || null

      return {
        ...prev,
        ui: nextUser ? {
          ...prev.ui,
          currentUserId: nextUser.id,
          profile: { name: nextUser.name || 'Usuário', email: nextUser.email || '' },
          notifications: { ...defaultState.ui.notifications, ...(nextUser.preferences?.notifications || {}) },
          notificationRead: { ...(nextUser.preferences?.notificationRead || {}) },
        } : prev.ui,
        data: {
          ...prev.data,
          users: nextUsers,
        },
      }
    })
  }, [defaultState.ui.notifications])

  const setUserEntityAccess = useCallback((userId, entityId, level) => {
    if (!userId || !entityId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user || user.role !== 'owner') return prev

      const users = Array.isArray(prev.data.users) ? prev.data.users : []
      const existing = users.find(u => u.id === userId)
      if (!existing) return prev
      if (existing.role === 'owner') return prev
      if (!prev.data.entities.some(e => e.id === entityId)) return prev

      const normalized = level === 'editor' || level === 'viewer' ? level : null
      const nextUsers = users.map(u => {
        if (u.id !== userId) return u
        const nextAccess = { ...(u.access || {}) }
        if (!normalized) delete nextAccess[entityId]
        else nextAccess[entityId] = normalized
        return { ...u, access: nextAccess }
      })

      const nextCurrent = prev.ui.currentUserId === userId ? userId : prev.ui.currentUserId
      const current = getUserById({ users: nextUsers }, nextCurrent) || null
      const nextUi = prev.ui.currentUserId === userId && current
        ? {
          ...prev.ui,
          profile: { name: current.name || 'Usuário', email: current.email || '' },
          notifications: { ...defaultState.ui.notifications, ...(current.preferences?.notifications || {}) },
          notificationRead: { ...(current.preferences?.notificationRead || {}) },
        }
        : prev.ui

      const allowedIds = userAllowedEntityIds(current || getUserById(prev.data, prev.ui.currentUserId), prev.data.entities)
      const pjIdSet = new Set((prev.data.entities || []).filter(e => getEntityPersonType(e) === 'PJ').map(e => e.id))
      const allowedPjIds = allowedIds.filter(id => pjIdSet.has(id))
      const fixedUi = allowedIds.length === 0
        ? { ...nextUi, activeEntity: NO_ENTITY }
        : (() => {
          const activeOk = nextUi.activeEntity === 'all'
            ? allowedPjIds.length > 1
            : allowedIds.includes(nextUi.activeEntity)
          if (activeOk) return nextUi
          const fallbackEntityId = allowedPjIds[0] || allowedIds[0]
          return { ...nextUi, activeEntity: allowedPjIds.length > 1 ? 'all' : fallbackEntityId }
        })()

      return {
        ...prev,
        ui: fixedUi,
        data: {
          ...prev.data,
          users: nextUsers,
        },
      }
    })
  }, [defaultState.ui.notifications])

  const exportAppData = useCallback(() => {
    const persistable = { ...state, ui: { ...state.ui, isAuthenticated: false } }
    return JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      state: persistable,
    })
  }, [state])

  const importAppData = useCallback((payload) => {
    const raw = payload?.state && payload?.version ? payload.state : payload
    if (!raw?.ui || !raw?.data) return false

    setState(prev => {
      const nextData = {
        ...defaultState.data,
        ...raw.data,
        users: Array.isArray(raw.data.users) ? raw.data.users : defaultState.data.users,
        entities: Array.isArray(raw.data.entities) ? raw.data.entities : defaultState.data.entities,
        accounts: Array.isArray(raw.data.accounts) ? raw.data.accounts : defaultState.data.accounts,
        categories: Array.isArray(raw.data.categories) ? raw.data.categories : defaultState.data.categories,
        transactions: Array.isArray(raw.data.transactions) ? raw.data.transactions : defaultState.data.transactions,
        bills: Array.isArray(raw.data.bills) ? raw.data.bills : defaultState.data.bills,
        receivables: Array.isArray(raw.data.receivables) ? raw.data.receivables : defaultState.data.receivables,
        creditCards: Array.isArray(raw.data.creditCards) ? raw.data.creditCards : defaultState.data.creditCards,
        investments: Array.isArray(raw.data.investments) ? raw.data.investments : defaultState.data.investments,
        goals: Array.isArray(raw.data.goals) ? raw.data.goals : defaultState.data.goals,
        costCenters: Array.isArray(raw.data.costCenters) ? raw.data.costCenters : defaultState.data.costCenters,
      }
      const normalized = normalizeStateWithUsers({ ui: raw.ui, data: nextData }, defaultState)
      return { ...prev, ...normalized }
    })
    return true
  }, [defaultState])

  const resetAppData = useCallback(() => {
    setState(defaultState)
  }, [defaultState])

  const setSidebarOpen = useCallback((open) => {
    setState(prev => ({
      ...prev,
      ui: {
        ...prev.ui,
        sidebarOpen: typeof open === 'function' ? open(prev.ui.sidebarOpen) : open,
      },
    }))
  }, [])

  const getEntityAccounts = useCallback((entityId) => {
    if (entityId === 'all') return visibleAccounts.filter(a => pjEntityIdSet.has(a.entityId))
    return visibleAccounts.filter(a => a.entityId === entityId)
  }, [pjEntityIdSet, visibleAccounts])

  const getEntityTransactions = useCallback((entityId) => {
    if (entityId === 'all') return visibleTransactions.filter(t => pjEntityIdSet.has(t.entityId))
    return visibleTransactions.filter(t => t.entityId === entityId)
  }, [pjEntityIdSet, visibleTransactions])

  const getEntityBills = useCallback((entityId) => {
    if (entityId === 'all') return visibleBills.filter(b => pjEntityIdSet.has(b.entityId))
    return visibleBills.filter(b => b.entityId === entityId)
  }, [pjEntityIdSet, visibleBills])

  const getEntityReceivables = useCallback((entityId) => {
    if (entityId === 'all') return visibleReceivables.filter(r => pjEntityIdSet.has(r.entityId))
    return visibleReceivables.filter(r => r.entityId === entityId)
  }, [pjEntityIdSet, visibleReceivables])

  const getEntityCostCenters = useCallback((entityId) => {
    if (entityId === 'all') return visibleCostCenters.filter(cc => pjEntityIdSet.has(cc.entityId))
    return visibleCostCenters.filter(cc => cc.entityId === entityId)
  }, [pjEntityIdSet, visibleCostCenters])

  const getEntityCards = useCallback((entityId) => {
    if (entityId === 'all') return visibleCreditCards.filter(c => pjEntityIdSet.has(c.entityId))
    return visibleCreditCards.filter(c => c.entityId === entityId)
  }, [pjEntityIdSet, visibleCreditCards])

  const getEntityInvestments = useCallback((entityId) => {
    if (entityId === 'all') return visibleInvestments.filter(i => pjEntityIdSet.has(i.entityId))
    return visibleInvestments.filter(i => i.entityId === entityId)
  }, [pjEntityIdSet, visibleInvestments])

  const getEntityGoals = useCallback((entityId) => {
    if (entityId === 'all') return visibleGoals.filter(g => pjEntityIdSet.has(g.entityId))
    return visibleGoals.filter(g => g.entityId === entityId)
  }, [pjEntityIdSet, visibleGoals])

  const getCategoryById = useCallback((id) => workspaceCategoriesAll.find(c => c.id === id), [workspaceCategoriesAll])
  const getAccountById = useCallback((id) => visibleAccounts.find(a => a.id === id), [visibleAccounts])

  const applyTransactionToAccounts = useCallback((accounts, tx, direction) => {
    const amount = Number(tx.amount || 0)
    if (!Number.isFinite(amount) || amount <= 0) return accounts

    if (tx.type === 'income') {
      return accounts.map(a => a.id === tx.accountId ? { ...a, balance: a.balance + (amount * direction) } : a)
    }

    if (tx.type === 'expense') {
      return accounts.map(a => a.id === tx.accountId ? { ...a, balance: a.balance - (amount * direction) } : a)
    }

    if (tx.type === 'transfer') {
      return accounts.map(a => {
        if (a.id === tx.accountId) return { ...a, balance: a.balance - (amount * direction) }
        if (a.id === tx.toAccountId) return { ...a, balance: a.balance + (amount * direction) }
        return a
      })
    }

    return accounts
  }, [])

  const addTransaction = useCallback((payload) => {
    const makeId = () => {
      try {
        return crypto.randomUUID()
      } catch {
        return `tx-${Date.now()}-${Math.random().toString(16).slice(2)}`
      }
    }

    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const rawDescription = (payload.description || '').trim()
      const amount = Number(payload.amount || 0)
      if (!Number.isFinite(amount) || amount <= 0) return prev

      const type = payload.type || 'expense'
      const fromId = type === 'transfer' ? payload.fromAccountId : payload.accountId
      const toId = type === 'transfer' ? payload.toAccountId : null

      if (type === 'transfer') {
        if (!fromId || !toId || fromId === toId) return prev
      } else {
        if (!fromId) return prev
      }

      const fromAccount = prev.data.accounts.find(a => a.id === fromId && inWorkspace(a, wsId))
      const entityId = payload.entityId || fromAccount?.entityId || prev.ui.activeEntity
      if (!entityId || entityId === 'all' || entityId === NO_ENTITY) return prev
      if (!entityExists(prev.data.entities.filter(e => inWorkspace(e, wsId)), entityId)) return prev
      const date = payload.date || new Date().toISOString().slice(0, 10)
      if (isLockedMonth(prev.data.lockedMonths, wsId, String(date).slice(0, 7))) return prev

      const description = rawDescription || (type === 'transfer' ? 'Transferência' : '')
      if (!description) return prev

      if (type === 'transfer') {
        const toAccount = prev.data.accounts.find(a => a.id === toId && inWorkspace(a, wsId))
        if (!fromAccount || !toAccount) return prev
        if (!userCanEditEntity(user, fromAccount.entityId)) return prev
        if (!userCanEditEntity(user, toAccount.entityId)) return prev
      } else {
        if (!userCanEditEntity(user, entityId)) return prev
      }

      const id = typeof payload.id === 'string' && payload.id.trim() ? payload.id.trim() : makeId()
      const now = new Date().toISOString()
      let costCenterId = type === 'transfer' ? null : (payload.costCenterId || null)
      if (costCenterId) {
        const cc = (prev.data.costCenters || []).find(x => x.id === costCenterId && inWorkspace(x, wsId)) || null
        if (!cc || cc.entityId !== entityId) costCenterId = null
      }
      const tx = {
        id,
        workspaceId: wsId,
        entityId,
        accountId: fromId,
        categoryId: payload.categoryId || null,
        toAccountId: toId,
        costCenterId,
        type,
        description,
        amount,
        date,
        status: 'completed',
        attachment: payload.attachment || null,
        contactId: payload.contactId || null,
        createdAt: now,
        updatedAt: now,
        createdBy: user.id,
        updatedBy: user.id,
      }

      let accounts = prev.data.accounts
      if (type === 'income' || type === 'expense') {
        const delta = type === 'income' ? amount : -amount
        accounts = prev.data.accounts.map(a => (a.id === fromId && inWorkspace(a, wsId)) ? { ...a, balance: a.balance + delta } : a)
      }

      if (type === 'transfer') {
        accounts = prev.data.accounts.map(a => {
          if (a.id === fromId && inWorkspace(a, wsId)) return { ...a, balance: a.balance - amount }
          if (a.id === toId && inWorkspace(a, wsId)) return { ...a, balance: a.balance + amount }
          return a
        })
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          accounts,
          transactions: [tx, ...prev.data.transactions],
        },
      }
    })
  }, [])

  const updateTransaction = useCallback((id, payload) => {
    if (!id) return

    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const existing = prev.data.transactions.find(t => t.id === id && inWorkspace(t, wsId))
      if (!existing) return prev
      if (isLockedMonth(prev.data.lockedMonths, wsId, existing.date.slice(0, 7))) return prev

      const rawDescription = (payload.description ?? existing.description ?? '').trim()
      const amount = Number(payload.amount ?? existing.amount ?? 0)
      if (!Number.isFinite(amount) || amount <= 0) return prev

      const type = payload.type || existing.type || 'expense'
      const fromId = type === 'transfer'
        ? (payload.fromAccountId || payload.accountId || existing.accountId)
        : (payload.accountId || existing.accountId)
      const toId = type === 'transfer'
        ? (payload.toAccountId || existing.toAccountId)
        : null

      if (type === 'transfer') {
        if (!fromId || !toId || fromId === toId) return prev
      } else {
        if (!fromId) return prev
      }

      const fromAccount = prev.data.accounts.find(a => a.id === fromId && inWorkspace(a, wsId))
      const entityId = payload.entityId || fromAccount?.entityId || existing.entityId || prev.ui.activeEntity
      if (!entityId || entityId === 'all' || entityId === NO_ENTITY) return prev
      if (!entityExists(prev.data.entities.filter(e => inWorkspace(e, wsId)), entityId)) return prev
      const date = payload.date || existing.date || new Date().toISOString().slice(0, 10)
      const description = rawDescription || (type === 'transfer' ? 'Transferência' : '')
      if (!description) return prev

      if (!user) return prev
      if (type === 'transfer') {
        const toAccount = prev.data.accounts.find(a => a.id === toId && inWorkspace(a, wsId))
        if (!fromAccount || !toAccount) return prev
        if (!userCanEditEntity(user, fromAccount.entityId)) return prev
        if (!userCanEditEntity(user, toAccount.entityId)) return prev
      } else {
        if (!userCanEditEntity(user, entityId)) return prev
      }

      let costCenterId = type === 'transfer'
        ? null
        : (payload.costCenterId !== undefined ? payload.costCenterId : existing.costCenterId)
      costCenterId = costCenterId ? String(costCenterId).trim() : null
      if (costCenterId) {
        const cc = (prev.data.costCenters || []).find(x => x.id === costCenterId && inWorkspace(x, wsId)) || null
        if (!cc || cc.entityId !== entityId) costCenterId = null
      }

      const nextTx = {
        ...existing,
        entityId,
        accountId: fromId,
        toAccountId: toId,
        categoryId: type === 'transfer' ? null : (payload.categoryId ?? existing.categoryId ?? null),
        costCenterId,
        type,
        description,
        amount,
        date,
        attachment: payload.attachment !== undefined ? payload.attachment : (existing.attachment || null),
        contactId: payload.contactId !== undefined ? payload.contactId : (existing.contactId || null),
        updatedAt: new Date().toISOString(),
        updatedBy: user.id,
      }

      let accounts = prev.data.accounts
      accounts = applyTransactionToAccounts(accounts, existing, -1)
      accounts = applyTransactionToAccounts(accounts, nextTx, 1)

      return {
        ...prev,
        data: {
          ...prev.data,
          accounts,
          transactions: prev.data.transactions.map(t => t.id === id ? nextTx : t),
        },
      }
    })
  }, [applyTransactionToAccounts])

  const deleteTransaction = useCallback((id) => {
    if (!id) return

    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const existing = prev.data.transactions.find(t => t.id === id && inWorkspace(t, wsId))
      if (!existing) return prev
      if (isLockedMonth(prev.data.lockedMonths, wsId, existing.date.slice(0, 7))) return prev

      if (!existing.entityId || existing.entityId === 'all') return prev
      if (existing.type === 'transfer') {
        const fromAccount = prev.data.accounts.find(a => a.id === existing.accountId && inWorkspace(a, wsId))
        const toAccount = prev.data.accounts.find(a => a.id === existing.toAccountId && inWorkspace(a, wsId))
        if (!fromAccount || !toAccount) return prev
        if (!userCanEditEntity(user, fromAccount.entityId)) return prev
        if (!userCanEditEntity(user, toAccount.entityId)) return prev
      } else {
        if (!userCanEditEntity(user, existing.entityId)) return prev
      }

      const accounts = applyTransactionToAccounts(prev.data.accounts, existing, -1)
      return {
        ...prev,
        data: {
          ...prev.data,
          accounts,
          transactions: prev.data.transactions.filter(t => !(t.id === id && inWorkspace(t, wsId))),
        },
      }
    })
  }, [applyTransactionToAccounts])

  const makeId = useCallback((prefix) => {
    try {
      return crypto.randomUUID()
    } catch {
      return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
    }
  }, [])

  const addCategory = useCallback((payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      const name = (payload.name || '').trim()
      const type = (payload.type || '').trim()
      const icon = (payload.icon || '').trim()
      const color = payload.color ? String(payload.color) : '#6C3AFF'
      const dreGroup = payload?.dreGroup != null ? String(payload.dreGroup).trim() : ''

      if (!name) return prev
      if (type !== 'expense' && type !== 'income') return prev

      const cat = {
        id: makeId('cat'),
        workspaceId: wsId,
        name,
        icon: icon || '🏷️',
        color: color || '#6C3AFF',
        type,
        dreGroup: dreGroup || null,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          categories: [cat, ...prev.data.categories],
        },
      }
    })
  }, [makeId])

  const updateCategory = useCallback((categoryId, payload) => {
    if (!categoryId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      const existing = prev.data.categories.find(c => c.id === categoryId && inWorkspace(c, wsId))
      if (!existing) return prev

      const name = (payload.name ?? existing.name ?? '').trim()
      const type = (payload.type ?? existing.type ?? '').trim()
      const icon = (payload.icon ?? existing.icon ?? '').trim()
      const color = payload.color != null ? String(payload.color) : existing.color
      const dreGroup = payload?.dreGroup !== undefined
        ? (payload.dreGroup != null ? String(payload.dreGroup).trim() : '')
        : existing.dreGroup

      if (!name) return prev
      if (type !== 'expense' && type !== 'income') return prev

      const isUsed = prev.data.transactions.some(t => inWorkspace(t, wsId) && t.categoryId === categoryId)
        || prev.data.bills.some(b => inWorkspace(b, wsId) && b.categoryId === categoryId)
        || prev.data.receivables.some(r => inWorkspace(r, wsId) && r.categoryId === categoryId)
        || prev.data.creditCards.some(card => inWorkspace(card, wsId) && (card.purchases || []).some(p => p.categoryId === categoryId))

      if (isUsed && type !== existing.type) return prev

      const nextCat = {
        ...existing,
        name,
        type,
        icon: icon || '🏷️',
        color: color || '#6C3AFF',
        dreGroup: dreGroup || null,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          categories: prev.data.categories.map(c => c.id === categoryId ? nextCat : c),
        },
      }
    })
  }, [])

  const deleteCategory = useCallback((categoryId) => {
    if (!categoryId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      const isUsed = prev.data.transactions.some(t => inWorkspace(t, wsId) && t.categoryId === categoryId)
        || prev.data.bills.some(b => inWorkspace(b, wsId) && b.categoryId === categoryId)
        || prev.data.receivables.some(r => inWorkspace(r, wsId) && r.categoryId === categoryId)
        || prev.data.creditCards.some(card => inWorkspace(card, wsId) && (card.purchases || []).some(p => p.categoryId === categoryId))

      if (isUsed) return prev

      return {
        ...prev,
        data: {
          ...prev.data,
          categories: prev.data.categories.filter(c => !(c.id === categoryId && inWorkspace(c, wsId))),
        },
      }
    })
  }, [])

  const addCostCenter = useCallback((payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const entityId = (payload?.entityId || prev.ui.activeEntity || '').trim()
      if (!entityId || entityId === 'all' || entityId === NO_ENTITY) return prev
      if (!entityExists(prev.data.entities.filter(e => inWorkspace(e, wsId)), entityId)) return prev
      if (!userCanEditEntity(user, entityId)) return prev

      const ent = (prev.data.entities || []).find(e => e.id === entityId && inWorkspace(e, wsId)) || null
      if (getEntityPersonType(ent) !== 'PJ') return prev

      const name = (payload?.name || '').trim()
      const color = payload?.color ? String(payload.color) : '#6C3AFF'
      if (!name) return prev

      const cc = {
        id: makeId('cc'),
        workspaceId: wsId,
        entityId,
        name,
        color: color || '#6C3AFF',
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          costCenters: [cc, ...(prev.data.costCenters || [])],
        },
      }
    })
  }, [makeId])

  const updateCostCenter = useCallback((costCenterId, payload) => {
    if (!costCenterId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const existing = (prev.data.costCenters || []).find(cc => cc.id === costCenterId && inWorkspace(cc, wsId)) || null
      if (!existing) return prev
      if (!userCanEditEntity(user, existing.entityId)) return prev

      const ent = (prev.data.entities || []).find(e => e.id === existing.entityId && inWorkspace(e, wsId)) || null
      if (getEntityPersonType(ent) !== 'PJ') return prev

      const name = (payload?.name ?? existing.name ?? '').trim()
      const color = payload?.color != null ? String(payload.color) : existing.color
      if (!name) return prev

      const next = {
        ...existing,
        name,
        color: color || '#6C3AFF',
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          costCenters: (prev.data.costCenters || []).map(cc => cc.id === costCenterId ? next : cc),
        },
      }
    })
  }, [])

  const deleteCostCenter = useCallback((costCenterId) => {
    if (!costCenterId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const existing = (prev.data.costCenters || []).find(cc => cc.id === costCenterId && inWorkspace(cc, wsId)) || null
      if (!existing) return prev
      if (!userCanEditEntity(user, existing.entityId)) return prev

      const isUsed = (prev.data.transactions || []).some(t => inWorkspace(t, wsId) && t.costCenterId === costCenterId)
      if (isUsed) return prev

      return {
        ...prev,
        data: {
          ...prev.data,
          costCenters: (prev.data.costCenters || []).filter(cc => !(cc.id === costCenterId && inWorkspace(cc, wsId))),
        },
      }
    })
  }, [])

  const addMonthsToDate = useCallback((isoDate, monthsToAdd) => {
    const base = new Date(`${isoDate}T12:00:00`)
    if (Number.isNaN(base.getTime())) return isoDate
    base.setMonth(base.getMonth() + monthsToAdd)
    return base.toISOString().slice(0, 10)
  }, [])

  const addBill = useCallback((payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const entityId = (payload.entityId || prev.ui.activeEntity || '').trim()
      const categoryId = payload.categoryId || null
      const description = (payload.description || '').trim()
      const amount = Number(payload.amount || 0)
      const dueDate = payload.dueDate || payload.date || new Date().toISOString().slice(0, 10)
      if (isLockedMonth(prev.data.lockedMonths, wsId, String(dueDate).slice(0, 7))) return prev
      const recurring = Boolean(payload.recurring)
      const entity = (prev.data.entities || []).find(e => e.id === entityId && inWorkspace(e, wsId)) || null
      const isPJEntity = getEntityPersonType(entity) === 'PJ'
      let costCenterId = payload.costCenterId || null
      costCenterId = costCenterId ? String(costCenterId).trim() : null
      if (!isPJEntity) costCenterId = null
      if (costCenterId) {
        const cc = (prev.data.costCenters || []).find(x => x.id === costCenterId && inWorkspace(x, wsId)) || null
        if (!cc || cc.entityId !== entityId) costCenterId = null
      }
      const invoiceImage = payload.invoiceImage !== undefined ? payload.invoiceImage : null

      if (!entityId || entityId === 'all' || entityId === NO_ENTITY) return prev
      if (!entityExists(prev.data.entities.filter(e => inWorkspace(e, wsId)), entityId)) return prev
      if (!userCanEditEntity(user, entityId)) return prev
      if (!description || !Number.isFinite(amount) || amount <= 0) return prev
      if (!dueDate) return prev

      const now = new Date().toISOString()
      const bill = {
        id: makeId('bill'),
        workspaceId: wsId,
        entityId,
        categoryId,
        costCenterId,
        contactId: payload.contactId || null,
        description,
        amount,
        dueDate,
        status: 'pending',
        recurring,
        invoiceImage,
        createdAt: now,
        updatedAt: now,
        createdBy: user.id,
        updatedBy: user.id,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          bills: [bill, ...prev.data.bills],
        },
      }
    })
  }, [makeId])

  const updateBill = useCallback((billId, payload) => {
    if (!billId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const existing = prev.data.bills.find(b => b.id === billId && inWorkspace(b, wsId))
      if (!existing) return prev
      if (isLockedMonth(prev.data.lockedMonths, wsId, existing.dueDate.slice(0, 7))) return prev

      const entityId = (payload.entityId || existing.entityId || '').trim()
      const categoryId = payload.categoryId ?? existing.categoryId ?? null
      const entity = (prev.data.entities || []).find(e => e.id === entityId && inWorkspace(e, wsId)) || null
      const isPJEntity = getEntityPersonType(entity) === 'PJ'
      let costCenterId = payload.costCenterId !== undefined ? payload.costCenterId : (existing.costCenterId || null)
      costCenterId = costCenterId ? String(costCenterId).trim() : null
      if (!isPJEntity) costCenterId = null
      if (costCenterId) {
        const cc = (prev.data.costCenters || []).find(x => x.id === costCenterId && inWorkspace(x, wsId)) || null
        if (!cc || cc.entityId !== entityId) costCenterId = null
      }
      const description = (payload.description ?? existing.description ?? '').trim()
      const amount = Number(payload.amount ?? existing.amount ?? 0)
      const dueDate = payload.dueDate || payload.date || existing.dueDate
      const recurring = payload.recurring != null ? Boolean(payload.recurring) : Boolean(existing.recurring)
      const status = payload.status || existing.status || 'pending'
      const invoiceImage = payload.invoiceImage !== undefined ? payload.invoiceImage : (existing.invoiceImage ?? null)

      if (!entityId || entityId === 'all' || entityId === NO_ENTITY) return prev
      if (!entityExists(prev.data.entities.filter(e => inWorkspace(e, wsId)), entityId)) return prev
      if (!userCanEditEntity(user, existing.entityId)) return prev
      if (entityId !== existing.entityId && !userCanEditEntity(user, entityId)) return prev
      if (!description || !Number.isFinite(amount) || amount <= 0) return prev
      if (!dueDate) return prev

      const nextBill = {
        ...existing,
        entityId,
        categoryId,
        costCenterId,
        contactId: payload.contactId !== undefined ? payload.contactId : (existing.contactId || null),
        description,
        amount,
        dueDate,
        recurring,
        status,
        invoiceImage,
        updatedAt: new Date().toISOString(),
        updatedBy: user.id,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          bills: prev.data.bills.map(b => b.id === billId ? nextBill : b),
        },
      }
    })
  }, [])

  const deleteBill = useCallback((billId) => {
    if (!billId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const existing = prev.data.bills.find(b => b.id === billId && inWorkspace(b, wsId))
      if (!existing) return prev
      if (isLockedMonth(prev.data.lockedMonths, wsId, existing.dueDate.slice(0, 7))) return prev
      if (!userCanEditEntity(user, existing.entityId)) return prev
      return {
        ...prev,
        data: {
          ...prev.data,
          bills: prev.data.bills.filter(b => !(b.id === billId && inWorkspace(b, wsId))),
        },
      }
    })
  }, [])

  const addReceivable = useCallback((payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const entityId = (payload.entityId || prev.ui.activeEntity || '').trim()
      const categoryId = payload.categoryId || null
      const description = (payload.description || '').trim()
      const source = (payload.source || '').trim()
      const amount = Number(payload.amount || 0)
      const dueDate = payload.dueDate || payload.date || new Date().toISOString().slice(0, 10)
      if (isLockedMonth(prev.data.lockedMonths, wsId, String(dueDate).slice(0, 7))) return prev

      if (!entityId || entityId === 'all' || entityId === NO_ENTITY) return prev
      if (!entityExists(prev.data.entities.filter(e => inWorkspace(e, wsId)), entityId)) return prev
      if (!userCanEditEntity(user, entityId)) return prev
      if (!description || !Number.isFinite(amount) || amount <= 0) return prev
      if (!dueDate) return prev

      const now = new Date().toISOString()
      const receivable = {
        id: makeId('rec'),
        workspaceId: wsId,
        entityId,
        categoryId,
        contactId: payload.contactId || null,
        description,
        source,
        amount,
        dueDate,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
        createdBy: user.id,
        updatedBy: user.id,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          receivables: [receivable, ...prev.data.receivables],
        },
      }
    })
  }, [makeId])

  const addAccount = useCallback((payload) => {
    const id = makeId('acc')

    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const entityId = (payload.entityId || prev.ui.activeEntity || '').trim()
      const name = (payload.name || '').trim()
      const type = payload.type || 'checking'
      const bank = payload.bank != null ? String(payload.bank).trim() : null
      const icon = payload.icon || null
      const color = payload.color || null
      const balance = Number(payload.balance || 0)

      if (!entityId || entityId === 'all' || entityId === NO_ENTITY) return prev
      if (!entityExists(prev.data.entities.filter(e => inWorkspace(e, wsId)), entityId)) return prev
      if (!userCanEditEntity(user, entityId)) return prev
      if (!name) return prev
      if (!Number.isFinite(balance) || balance < 0) return prev

      const acc = {
        id,
        workspaceId: wsId,
        entityId,
        name,
        type,
        bank: bank || null,
        balance,
        color,
        icon,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          accounts: [acc, ...prev.data.accounts],
        },
      }
    })

    return id
  }, [makeId])

  const updateAccount = useCallback((accountId, payload) => {
    if (!accountId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const existing = prev.data.accounts.find(a => a.id === accountId && inWorkspace(a, wsId))
      if (!existing) return prev
      if (!userCanEditEntity(user, existing.entityId)) return prev

      const name = (payload.name ?? existing.name ?? '').trim()
      const type = payload.type || existing.type || 'checking'
      const bank = payload.bank != null ? String(payload.bank).trim() : existing.bank
      const icon = payload.icon ?? existing.icon ?? null
      const color = payload.color ?? existing.color ?? null
      const desiredBalanceRaw = payload.balance !== undefined ? Number(payload.balance) : null
      const desiredBalance = desiredBalanceRaw == null || !Number.isFinite(desiredBalanceRaw) ? null : desiredBalanceRaw
      const balanceDate = payload.balanceDate || new Date().toISOString().slice(0, 10)

      if (!name) return prev

      const nextAcc = {
        ...existing,
        name,
        type,
        bank: bank || null,
        icon,
        color,
      }

      const nextAccountsBase = prev.data.accounts.map(a => a.id === accountId ? nextAcc : a)

      if (desiredBalance == null || desiredBalance < 0) {
        return {
          ...prev,
          data: {
            ...prev.data,
            accounts: nextAccountsBase,
          },
        }
      }

      if (!balanceDate) {
        return {
          ...prev,
          data: {
            ...prev.data,
            accounts: nextAccountsBase,
          },
        }
      }

      if (isLockedMonth(prev.data.lockedMonths, wsId, String(balanceDate).slice(0, 7))) return prev

      const delta = Number((desiredBalance - Number(existing.balance || 0)).toFixed(2))
      if (delta === 0) {
        return {
          ...prev,
          data: {
            ...prev.data,
            accounts: nextAccountsBase,
          },
        }
      }

      const adjustTx = {
        id: makeId('tx'),
        workspaceId: wsId,
        entityId: existing.entityId,
        accountId: existing.id,
        toAccountId: null,
        categoryId: null,
        costCenterId: null,
        contactId: null,
        type: delta > 0 ? 'income' : 'expense',
        description: 'Ajuste de saldo',
        amount: Math.abs(delta),
        date: balanceDate,
        status: 'completed',
        createdAt: new Date().toISOString(),
        createdBy: user.id,
      }

      const nextAccounts = applyTransactionToAccounts(nextAccountsBase, adjustTx, 1)

      return {
        ...prev,
        data: {
          ...prev.data,
          accounts: nextAccounts,
          transactions: [adjustTx, ...(prev.data.transactions || [])],
        },
      }
    })
  }, [applyTransactionToAccounts, makeId])

  const deleteAccount = useCallback((accountId) => {
    if (!accountId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const existing = prev.data.accounts.find(a => a.id === accountId && inWorkspace(a, wsId))
      if (!existing) return prev
      if (!userCanEditEntity(user, existing.entityId)) return prev

      const relatedTxs = (prev.data.transactions || []).filter(t =>
        inWorkspace(t, wsId) && (t.accountId === accountId || t.toAccountId === accountId)
      )

      const relatedTxIdSet = new Set(relatedTxs.map(t => t.id))
      let accounts = prev.data.accounts
      relatedTxs.forEach(tx => {
        accounts = applyTransactionToAccounts(accounts, tx, -1)
      })

      const nextTransactions = (prev.data.transactions || []).filter(t => !(inWorkspace(t, wsId) && relatedTxIdSet.has(t.id)))
      const nextBills = (prev.data.bills || []).map(b => {
        if (!inWorkspace(b, wsId)) return b
        const next = { ...b }
        if (next.paidAccountId === accountId) next.paidAccountId = null
        if (next.paidTransactionId && relatedTxIdSet.has(next.paidTransactionId)) next.paidTransactionId = null
        return next
      })
      const nextReceivables = (prev.data.receivables || []).map(r => {
        if (!inWorkspace(r, wsId)) return r
        const next = { ...r }
        if (next.receivedAccountId === accountId) next.receivedAccountId = null
        if (next.receivedTransactionId && relatedTxIdSet.has(next.receivedTransactionId)) next.receivedTransactionId = null
        return next
      })

      const nextCreditCards = (prev.data.creditCards || []).map(card => {
        if (!inWorkspace(card, wsId)) return card
        const purchases = (card.purchases || []).map(p => {
          const next = { ...p }
          if (next.accountId === accountId) next.accountId = null
          if (next.transactionId && relatedTxIdSet.has(next.transactionId)) next.transactionId = null
          return next
        })
        return { ...card, purchases }
      })

      return {
        ...prev,
        data: {
          ...prev.data,
          accounts: accounts.filter(a => !(a.id === accountId && inWorkspace(a, wsId))),
          transactions: nextTransactions,
          bills: nextBills,
          receivables: nextReceivables,
          creditCards: nextCreditCards,
        },
      }
    })
  }, [applyTransactionToAccounts])

  const updateReceivable = useCallback((receivableId, payload) => {
    if (!receivableId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const existing = prev.data.receivables.find(r => r.id === receivableId && inWorkspace(r, wsId))
      if (!existing) return prev
      if (isLockedMonth(prev.data.lockedMonths, wsId, existing.dueDate.slice(0, 7))) return prev

      const entityId = (payload.entityId || existing.entityId || '').trim()
      const categoryId = payload.categoryId ?? existing.categoryId ?? null
      const description = (payload.description ?? existing.description ?? '').trim()
      const source = (payload.source ?? existing.source ?? '').trim()
      const amount = Number(payload.amount ?? existing.amount ?? 0)
      const dueDate = payload.dueDate || payload.date || existing.dueDate
      const status = payload.status || existing.status || 'pending'

      if (!entityId || entityId === 'all' || entityId === NO_ENTITY) return prev
      if (!entityExists(prev.data.entities.filter(e => inWorkspace(e, wsId)), entityId)) return prev
      if (!userCanEditEntity(user, existing.entityId)) return prev
      if (entityId !== existing.entityId && !userCanEditEntity(user, entityId)) return prev
      if (!description || !Number.isFinite(amount) || amount <= 0) return prev
      if (!dueDate) return prev

      const nextReceivable = {
        ...existing,
        entityId,
        categoryId,
        contactId: payload.contactId !== undefined ? payload.contactId : (existing.contactId || null),
        description,
        source,
        amount,
        dueDate,
        status,
        updatedAt: new Date().toISOString(),
        updatedBy: user.id,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          receivables: prev.data.receivables.map(r => r.id === receivableId ? nextReceivable : r),
        },
      }
    })
  }, [])

  const deleteReceivable = useCallback((receivableId) => {
    if (!receivableId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)
      const existing = prev.data.receivables.find(r => r.id === receivableId && inWorkspace(r, wsId))
      if (!existing) return prev
      if (isLockedMonth(prev.data.lockedMonths, wsId, existing.dueDate.slice(0, 7))) return prev
      if (!userCanEditEntity(user, existing.entityId)) return prev
      return {
        ...prev,
        data: {
          ...prev.data,
          receivables: prev.data.receivables.filter(r => !(r.id === receivableId && inWorkspace(r, wsId))),
        },
      }
    })
  }, [])

  const addInvestment = useCallback((payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const entityId = (payload.entityId || prev.ui.activeEntity || '').trim()
      const type = (payload.type || '').trim()
      const name = (payload.name || '').trim()
      const subtype = (payload.subtype || '').trim()
      const invested = Number(payload.invested || 0)
      const currentValue = Number(payload.currentValue || 0)

      if (!entityId || entityId === 'all') return prev
      if (!user || !userCanEditEntity(user, entityId)) return prev
      if (!type) return prev
      if (!name) return prev
      if (!subtype) return prev
      if (!Number.isFinite(invested) || invested <= 0) return prev
      if (!Number.isFinite(currentValue) || currentValue <= 0) return prev

      const profitability = Number.isFinite(Number(payload.profitability))
        ? Number(payload.profitability)
        : invested > 0 ? ((currentValue / invested) - 1) * 100 : 0

      const inv = {
        id: makeId('inv'),
        entityId,
        type,
        name,
        subtype,
        invested,
        currentValue,
        profitability,
        monthlyReturn: payload.monthlyReturn != null ? Number(payload.monthlyReturn) : undefined,
        maturity: payload.maturity || undefined,
        shares: payload.shares != null ? Number(payload.shares) : undefined,
        avgPrice: payload.avgPrice != null ? Number(payload.avgPrice) : undefined,
        currentPrice: payload.currentPrice != null ? Number(payload.currentPrice) : undefined,
        monthlyDividend: payload.monthlyDividend != null ? Number(payload.monthlyDividend) : undefined,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          investments: [inv, ...prev.data.investments],
        },
      }
    })
  }, [makeId])

  const updateInvestment = useCallback((investmentId, payload) => {
    if (!investmentId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const existing = prev.data.investments.find(i => i.id === investmentId)
      if (!existing) return prev

      const entityId = (payload.entityId || existing.entityId || '').trim()
      const type = (payload.type || existing.type || '').trim()
      const name = (payload.name ?? existing.name ?? '').trim()
      const subtype = (payload.subtype ?? existing.subtype ?? '').trim()
      const invested = Number(payload.invested ?? existing.invested ?? 0)
      const currentValue = Number(payload.currentValue ?? existing.currentValue ?? 0)

      if (!entityId || entityId === 'all') return prev
      if (!user || !userCanEditEntity(user, existing.entityId)) return prev
      if (entityId !== existing.entityId && !userCanEditEntity(user, entityId)) return prev
      if (!type) return prev
      if (!name) return prev
      if (!subtype) return prev
      if (!Number.isFinite(invested) || invested <= 0) return prev
      if (!Number.isFinite(currentValue) || currentValue <= 0) return prev

      const profitability = Number.isFinite(Number(payload.profitability))
        ? Number(payload.profitability)
        : invested > 0 ? ((currentValue / invested) - 1) * 100 : 0

      const nextInv = {
        ...existing,
        entityId,
        type,
        name,
        subtype,
        invested,
        currentValue,
        profitability,
        monthlyReturn: payload.monthlyReturn != null ? Number(payload.monthlyReturn) : existing.monthlyReturn,
        maturity: payload.maturity != null ? payload.maturity : existing.maturity,
        shares: payload.shares != null ? Number(payload.shares) : existing.shares,
        avgPrice: payload.avgPrice != null ? Number(payload.avgPrice) : existing.avgPrice,
        currentPrice: payload.currentPrice != null ? Number(payload.currentPrice) : existing.currentPrice,
        monthlyDividend: payload.monthlyDividend != null ? Number(payload.monthlyDividend) : existing.monthlyDividend,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          investments: prev.data.investments.map(i => i.id === investmentId ? nextInv : i),
        },
      }
    })
  }, [])

  const deleteInvestment = useCallback((investmentId) => {
    if (!investmentId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const has = prev.data.investments.some(i => i.id === investmentId)
      if (!has) return prev
      const existing = prev.data.investments.find(i => i.id === investmentId)
      if (!existing) return prev
      if (!user || !userCanEditEntity(user, existing.entityId)) return prev

      const goals = prev.data.goals.map(g => g.linkedAccountId === investmentId ? { ...g, linkedAccountId: null } : g)

      return {
        ...prev,
        data: {
          ...prev.data,
          goals,
          investments: prev.data.investments.filter(i => i.id !== investmentId),
        },
      }
    })
  }, [])

  const addGoal = useCallback((payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const entityId = (payload.entityId || prev.ui.activeEntity || '').trim()
      const name = (payload.name || '').trim()
      const target = Number(payload.target || 0)
      const current = Number(payload.current || 0)
      const deadline = payload.deadline || new Date().toISOString().slice(0, 10)
      const linkedAccountId = payload.linkedAccountId ? String(payload.linkedAccountId) : null
      const color = payload.color ? String(payload.color) : '#6C3AFF'
      const icon = (payload.icon || '').trim() || '🎯'

      if (!entityId || entityId === 'all') return prev
      if (!user || !userCanEditEntity(user, entityId)) return prev
      if (!name) return prev
      if (!Number.isFinite(target) || target <= 0) return prev
      if (!Number.isFinite(current) || current < 0) return prev
      if (!deadline) return prev

      const goal = {
        id: makeId('goal'),
        entityId,
        name,
        target,
        current,
        deadline,
        linkedAccountId,
        color,
        icon,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          goals: [goal, ...prev.data.goals],
        },
      }
    })
  }, [makeId])

  const updateGoal = useCallback((goalId, payload) => {
    if (!goalId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const existing = prev.data.goals.find(g => g.id === goalId)
      if (!existing) return prev

      const entityId = (payload.entityId || existing.entityId || '').trim()
      const name = (payload.name ?? existing.name ?? '').trim()
      const target = Number(payload.target ?? existing.target ?? 0)
      const current = Number(payload.current ?? existing.current ?? 0)
      const deadline = payload.deadline || existing.deadline || new Date().toISOString().slice(0, 10)
      const linkedAccountId = payload.linkedAccountId != null
        ? (payload.linkedAccountId ? String(payload.linkedAccountId) : null)
        : (existing.linkedAccountId || null)
      const color = payload.color != null ? String(payload.color) : existing.color
      const icon = (payload.icon ?? existing.icon ?? '').trim() || '🎯'

      if (!entityId || entityId === 'all') return prev
      if (!user || !userCanEditEntity(user, existing.entityId)) return prev
      if (entityId !== existing.entityId && !userCanEditEntity(user, entityId)) return prev
      if (!name) return prev
      if (!Number.isFinite(target) || target <= 0) return prev
      if (!Number.isFinite(current) || current < 0) return prev
      if (!deadline) return prev

      const nextGoal = {
        ...existing,
        entityId,
        name,
        target,
        current,
        deadline,
        linkedAccountId,
        color: color || '#6C3AFF',
        icon,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          goals: prev.data.goals.map(g => g.id === goalId ? nextGoal : g),
        },
      }
    })
  }, [])

  const deleteGoal = useCallback((goalId) => {
    if (!goalId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const existing = prev.data.goals.find(g => g.id === goalId)
      if (!existing) return prev
      if (!user || !userCanEditEntity(user, existing.entityId)) return prev
      return {
        ...prev,
        data: {
          ...prev.data,
          goals: prev.data.goals.filter(g => g.id !== goalId),
        },
      }
    })
  }, [])

  const addCreditCard = useCallback((payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const entityId = (payload.entityId || prev.ui.activeEntity || '').trim()
      const name = (payload.name || '').trim()
      const brand = (payload.brand || '').trim()
      const lastDigits = (payload.lastDigits || '').trim()
      const limit = Number(payload.limit || 0)
      const used = Number(payload.used || 0)
      const closingDay = Number(payload.closingDay || 0)
      const dueDay = Number(payload.dueDay || 0)
      const color = payload.color ? String(payload.color) : null

      if (!entityId || entityId === 'all') return prev
      if (!user || !userCanEditEntity(user, entityId)) return prev
      if (!name) return prev
      if (!Number.isFinite(limit) || limit <= 0) return prev
      if (!Number.isFinite(used) || used < 0) return prev
      if (!Number.isFinite(closingDay) || closingDay < 1 || closingDay > 31) return prev
      if (!Number.isFinite(dueDay) || dueDay < 1 || dueDay > 31) return prev

      const card = {
        id: makeId('cc'),
        entityId,
        name,
        brand: brand || null,
        lastDigits: lastDigits || '0000',
        limit,
        used,
        color: color || null,
        closingDay,
        dueDay,
        purchases: [],
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          creditCards: [card, ...prev.data.creditCards],
        },
      }
    })
  }, [makeId])

  const updateCreditCard = useCallback((cardId, payload) => {
    if (!cardId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const existing = prev.data.creditCards.find(c => c.id === cardId)
      if (!existing) return prev

      const entityId = (payload.entityId || existing.entityId || '').trim()
      const name = (payload.name ?? existing.name ?? '').trim()
      const brand = (payload.brand ?? existing.brand ?? '').trim()
      const lastDigits = (payload.lastDigits ?? existing.lastDigits ?? '').trim()
      const limit = Number(payload.limit ?? existing.limit ?? 0)
      const used = Number(payload.used ?? existing.used ?? 0)
      const closingDay = Number(payload.closingDay ?? existing.closingDay ?? 0)
      const dueDay = Number(payload.dueDay ?? existing.dueDay ?? 0)
      const color = payload.color != null ? String(payload.color) : existing.color

      if (!entityId || entityId === 'all') return prev
      if (!user || !userCanEditEntity(user, existing.entityId)) return prev
      if (entityId !== existing.entityId && !userCanEditEntity(user, entityId)) return prev
      if (!name) return prev
      if (!Number.isFinite(limit) || limit <= 0) return prev
      if (!Number.isFinite(used) || used < 0) return prev
      if (!Number.isFinite(closingDay) || closingDay < 1 || closingDay > 31) return prev
      if (!Number.isFinite(dueDay) || dueDay < 1 || dueDay > 31) return prev

      const nextCard = {
        ...existing,
        entityId,
        name,
        brand: brand || null,
        lastDigits: lastDigits || '0000',
        limit,
        used,
        closingDay,
        dueDay,
        color: color || null,
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          creditCards: prev.data.creditCards.map(c => c.id === cardId ? nextCard : c),
        },
      }
    })
  }, [])

  const deleteCreditCard = useCallback((cardId) => {
    if (!cardId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const card = prev.data.creditCards.find(c => c.id === cardId)
      if (!card) return prev
      if (!user || !userCanEditEntity(user, card.entityId)) return prev

      let accounts = prev.data.accounts
      let transactions = prev.data.transactions

      const txIds = (card.purchases || [])
        .map(p => p?.transactionId)
        .filter(Boolean)

      for (const txId of txIds) {
        const tx = transactions.find(t => t.id === txId)
        if (!tx) continue
        accounts = applyTransactionToAccounts(accounts, tx, -1)
        transactions = transactions.filter(t => t.id !== txId)
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          accounts,
          transactions,
          creditCards: prev.data.creditCards.filter(c => c.id !== cardId),
        },
      }
    })
  }, [applyTransactionToAccounts])

  const addCardPurchase = useCallback((cardId, payload) => {
    if (!cardId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const card = prev.data.creditCards.find(c => c.id === cardId)
      if (!card) return prev
      if (!user || !userCanEditEntity(user, card.entityId)) return prev

      const description = (payload.description || '').trim()
      const amount = Number(payload.amount || 0)
      const date = payload.date || new Date().toISOString().slice(0, 10)
      const categoryId = payload.categoryId || null
      const installments = Number(payload.installments || 1)
      const currentInstallment = Number(payload.currentInstallment || 1)
      const transactionId = payload.transactionId ? String(payload.transactionId) : null
      const accountId = payload.accountId ? String(payload.accountId) : null

      if (!description) return prev
      if (!Number.isFinite(amount) || amount <= 0) return prev
      if (!date) return prev
      if (!categoryId) return prev
      if (!Number.isFinite(installments) || installments < 1) return prev
      if (!Number.isFinite(currentInstallment) || currentInstallment < 1 || currentInstallment > installments) return prev

      const purchase = {
        id: makeId('cp'),
        description,
        amount,
        installments,
        currentInstallment,
        date,
        categoryId,
        transactionId,
        accountId,
      }

      const nextCard = {
        ...card,
        used: Number(card.used || 0) + amount,
        purchases: [purchase, ...(card.purchases || [])],
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          creditCards: prev.data.creditCards.map(c => c.id === cardId ? nextCard : c),
        },
      }
    })
  }, [makeId])

  const updateCardPurchase = useCallback((cardId, purchaseId, payload) => {
    if (!cardId || !purchaseId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const card = prev.data.creditCards.find(c => c.id === cardId)
      if (!card) return prev
      if (!user || !userCanEditEntity(user, card.entityId)) return prev
      const purchases = card.purchases || []
      const existing = purchases.find(p => p.id === purchaseId)
      if (!existing) return prev

      const description = (payload.description ?? existing.description ?? '').trim()
      const amount = Number(payload.amount ?? existing.amount ?? 0)
      const date = payload.date || existing.date || new Date().toISOString().slice(0, 10)
      const categoryId = payload.categoryId ?? existing.categoryId ?? null
      const installments = Number(payload.installments ?? existing.installments ?? 1)
      const currentInstallment = Number(payload.currentInstallment ?? existing.currentInstallment ?? 1)
      const transactionId = payload.transactionId != null ? String(payload.transactionId) : (existing.transactionId || null)
      const accountId = payload.accountId != null ? String(payload.accountId) : (existing.accountId || null)

      if (!description) return prev
      if (!Number.isFinite(amount) || amount <= 0) return prev
      if (!date) return prev
      if (!categoryId) return prev
      if (!Number.isFinite(installments) || installments < 1) return prev
      if (!Number.isFinite(currentInstallment) || currentInstallment < 1 || currentInstallment > installments) return prev

      const nextPurchase = {
        ...existing,
        description,
        amount,
        installments,
        currentInstallment,
        date,
        categoryId,
        transactionId,
        accountId,
      }

      const delta = amount - Number(existing.amount || 0)
      const nextCard = {
        ...card,
        used: Math.max(0, Number(card.used || 0) + delta),
        purchases: purchases.map(p => p.id === purchaseId ? nextPurchase : p),
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          creditCards: prev.data.creditCards.map(c => c.id === cardId ? nextCard : c),
        },
      }
    })
  }, [])

  const deleteCardPurchase = useCallback((cardId, purchaseId) => {
    if (!cardId || !purchaseId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const card = prev.data.creditCards.find(c => c.id === cardId)
      if (!card) return prev
      if (!user || !userCanEditEntity(user, card.entityId)) return prev
      const purchases = card.purchases || []
      const purchase = purchases.find(p => p.id === purchaseId)
      if (!purchase) return prev

      let accounts = prev.data.accounts
      let transactions = prev.data.transactions

      if (purchase.transactionId) {
        const tx = transactions.find(t => t.id === purchase.transactionId)
        if (tx) {
          accounts = applyTransactionToAccounts(accounts, tx, -1)
          transactions = transactions.filter(t => t.id !== purchase.transactionId)
        }
      }

      const nextCard = {
        ...card,
        used: Math.max(0, Number(card.used || 0) - Number(purchase.amount || 0)),
        purchases: purchases.filter(p => p.id !== purchaseId),
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          accounts,
          transactions,
          creditCards: prev.data.creditCards.map(c => c.id === cardId ? nextCard : c),
        },
      }
    })
  }, [applyTransactionToAccounts])

  const markBillPaid = useCallback((billId, meta = null) => {
    if (!billId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const bill = prev.data.bills.find(b => b.id === billId)
      if (!bill) return prev
      if (!user || !userCanEditEntity(user, bill.entityId)) return prev

      const paidAmount = Number(meta?.amount ?? bill.amount)
      const isPartial = meta?.isPartial || false
      const paidAt = meta?.date || meta?.paidAt || new Date().toISOString().slice(0, 10)
      const paidAccountId = meta?.accountId || meta?.paidAccountId || null
      const paidTransactionId = meta?.transactionId || meta?.paidTransactionId || null

      let nextBills = [...prev.data.bills]

      if (isPartial && paidAmount < bill.amount) {
        // Partial payment: update current bill amount to what was paid, mark as paid,
        // and create a new pending bill for the remainder
        const remainingAmount = Number((bill.amount - paidAmount).toFixed(2))
        
        // Update current bill
        nextBills = nextBills.map(b => b.id === billId ? {
          ...b,
          status: 'paid',
          amount: paidAmount, // Store what was actually paid
          paidAt,
          paidAccountId,
          paidTransactionId,
          updatedAt: new Date().toISOString(),
          updatedBy: user.id,
        } : b)

        // Create remainder bill
        nextBills.unshift({
          ...bill,
          id: makeId('bill'),
          description: `${bill.description} (Saldo)`,
          amount: remainingAmount,
          status: 'pending',
          paidAt: null,
          paidAccountId: null,
          paidTransactionId: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: user.id,
          updatedBy: user.id,
        })
      } else {
        // Full payment (or adjusted total)
        nextBills = nextBills.map(b => b.id === billId ? {
          ...b,
          status: 'paid',
          amount: paidAmount, // Store the final adjusted amount
          paidAt,
          paidAccountId,
          paidTransactionId,
          updatedAt: new Date().toISOString(),
          updatedBy: user.id,
        } : b)

        // Recurring logic: generate next month's bill if applicable
        if (bill.recurring) {
          const nextDueDate = addMonthsToDate(bill.dueDate, 1)
          const alreadyHasNext = prev.data.bills.some(b =>
            b.status === 'pending' &&
            b.entityId === bill.entityId &&
            b.categoryId === bill.categoryId &&
            b.description === bill.description &&
            b.dueDate === nextDueDate
          )

          if (!alreadyHasNext) {
            const now = new Date().toISOString()
            nextBills.unshift({
              ...bill,
              id: makeId('bill'),
              dueDate: nextDueDate,
              status: 'pending',
              paidAt: null,
              paidAccountId: null,
              paidTransactionId: null,
              createdAt: now,
              updatedAt: now,
              createdBy: user.id,
              updatedBy: user.id,
            })
          }
        }
      }

      return {
        ...prev,
        data: {
          ...prev.data,
          bills: nextBills,
        },
      }
    })
  }, [addMonthsToDate, makeId])

  const markReceivableReceived = useCallback((receivableId, meta = null) => {
    if (!receivableId) return
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      const rec = prev.data.receivables.find(r => r.id === receivableId)
      if (!rec) return prev
      if (!user || !userCanEditEntity(user, rec.entityId)) return prev
      return {
        ...prev,
        data: {
          ...prev.data,
          receivables: prev.data.receivables.map(r => r.id === receivableId ? {
            ...r,
            status: 'received',
            receivedAt: meta?.date || meta?.receivedAt || new Date().toISOString().slice(0, 10),
            receivedAccountId: meta?.accountId || meta?.receivedAccountId || null,
            receivedTransactionId: meta?.transactionId || meta?.receivedTransactionId || null,
            updatedAt: new Date().toISOString(),
            updatedBy: user.id,
          } : r),
        },
      }
    })
  }, [])

  const addInstallments = useCallback((payload) => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev
      const wsId = getWorkspaceIdForUser(user)

      const {
        type, // expense, income
        description,
        totalAmount,
        installments,
        startDate,
        paymentMethod, // 'account', 'credit_card', 'bill', 'cash'
        accountId,
        cardId,
        categoryId,
        entityId,
        contactId,
        costCenterId,
        attachment,
        recurring
      } = payload

      if (!totalAmount || installments < 1) return prev
      if (!entityId || entityId === 'all' || entityId === NO_ENTITY) return prev
      if (!entityExists(prev.data.entities.filter(e => inWorkspace(e, wsId)), entityId)) return prev
      if (!userCanEditEntity(user, entityId)) return prev
      if ((paymentMethod === 'account' || paymentMethod === 'cash') && !accountId) return prev
      if (paymentMethod === 'credit_card' && !cardId) return prev

      const categoryFallback = categoryId || (
        (prev.data.categories || [])
          .filter(c => inWorkspace(c, wsId) && c.type === (type === 'income' ? 'income' : 'expense'))
          .map(c => c.id)[0] || null
      )
      const installmentAmount = Number((totalAmount / installments).toFixed(2))
      const groupId = makeId('grp')
      
      let nextData = { ...prev.data }

      for (let i = 0; i < installments; i++) {
        const currentInstallment = i + 1
        const date = addMonthsToDate(startDate, i)
        const installmentDesc = installments > 1 ? `${description} (${currentInstallment}/${installments})` : description

        if (paymentMethod === 'credit_card' && cardId) {
          // Add to credit card purchases
          const cardIdx = nextData.creditCards.findIndex(c => c.id === cardId)
          if (cardIdx >= 0) {
            const card = nextData.creditCards[cardIdx]
            const purchase = {
              id: makeId('cp'),
              workspaceId: wsId,
              description: installmentDesc,
              amount: installmentAmount,
              installments,
              currentInstallment,
              date,
              categoryId: categoryFallback,
              groupId,
              createdAt: new Date().toISOString(),
              createdBy: user.id
            }
            const nextCard = {
              ...card,
              used: Number(card.used || 0) + installmentAmount,
              purchases: [purchase, ...(card.purchases || [])]
            }
            nextData.creditCards = nextData.creditCards.map(c => c.id === cardId ? nextCard : c)
          }
        } else if (paymentMethod === 'bill') {
          // Add to bills
          const bill = {
            id: makeId('bill'),
            workspaceId: wsId,
            entityId,
            categoryId: categoryFallback,
            costCenterId,
            contactId,
            description: installmentDesc,
            amount: installmentAmount,
            dueDate: date,
            status: 'pending',
            groupId,
            recurring: installments === 1 ? recurring : false, // Only allow recurrence for single bills
            createdAt: new Date().toISOString(),
            createdBy: user.id
          }
          nextData.bills = [bill, ...(nextData.bills || [])]
        } else {
          // Add to transactions (Account/Cash)
          const tx = {
            id: makeId('tx'),
            workspaceId: wsId,
            entityId,
            accountId,
            categoryId: categoryFallback,
            costCenterId,
            contactId,
            type,
            description: installmentDesc,
            amount: installmentAmount,
            date,
            status: 'completed',
            groupId,
            attachment,
            createdAt: new Date().toISOString(),
            createdBy: user.id
          }
          nextData.transactions = [tx, ...(nextData.transactions || [])]
          nextData.accounts = applyTransactionToAccounts(nextData.accounts, tx, 1)
        }
      }

      return { ...prev, data: nextData }
    })
  }, [addMonthsToDate, applyTransactionToAccounts, makeId])

  const openModal = useCallback((modalId, data = null) => {
    if (!modalId) return
    const currentUser = getUserById(state.data, state.ui.currentUserId) || state.data.users?.[0] || null
    if (!currentUser) return

    if (modalId === 'settings-entity') {
      setModalOpen({ id: modalId, data })
      return
    }

    if (modalId === 'settings-user') {
      if (currentUser.role !== 'owner') return
      setModalOpen({ id: modalId, data })
      return
    }

    if (modalId === 'settings-cost-center') {
      setModalOpen({ id: modalId, data })
      return
    }

    const editorModals = new Set([
      'new-transaction',
      'account-form',
      'bill-form',
      'receivable-form',
      'investment-form',
      'goal-form',
      'credit-card-form',
      'credit-card-purchase-form',
    ])

    if (modalId === 'category-form') {
      setModalOpen({ id: modalId, data })
      return
    }

    if (editorModals.has(modalId)) {
      const fallbackEntityId = state.ui.activeEntity && state.ui.activeEntity !== 'all'
        ? state.ui.activeEntity
        : null

      const entityIdFromData = (() => {
        if (data?.entityId) return data.entityId
        if (modalId === 'bill-form') return data?.bill?.entityId
        if (modalId === 'receivable-form') return data?.receivable?.entityId
        if (modalId === 'account-form') return data?.account?.entityId
        if (modalId === 'investment-form') return data?.investment?.entityId
        if (modalId === 'goal-form') return data?.goal?.entityId
        if (modalId === 'credit-card-form') return data?.card?.entityId
        if (modalId === 'credit-card-purchase-form') return data?.card?.entityId
        if (modalId === 'new-transaction') return data?.transaction?.entityId || data?.tx?.entityId
        return null
      })()

      const entityId = entityIdFromData || fallbackEntityId
      if (!entityId || entityId === 'all') {
        if (state.ui.activeEntity !== 'all') return
        const allowedIds = userAllowedEntityIds(currentUser, state.data.entities)
        const candidateId = allowedIds.find(id => {
          const ent = (state.data.entities || []).find(e => e.id === id)
          return getEntityPersonType(ent) === 'PJ'
        }) || null
        if (!candidateId) return
        if (!userCanEditEntity(currentUser, candidateId)) return
      } else {
        if (!userCanEditEntity(currentUser, entityId)) return
      }
    }

    setModalOpen({ id: modalId, data })
  }, [state])

  const closeModal = useCallback(() => {
    setModalOpen(null)
  }, [])

  const computeNotifications = useCallback((d, ui) => {
    const items = []
    const now = new Date()
    const todayStr = now.toISOString().slice(0, 10)
    const today = new Date(`${todayStr}T00:00:00`)

    const toDate = (iso) => {
      if (!iso) return null
      const dt = new Date(`${iso}T12:00:00`)
      return Number.isNaN(dt.getTime()) ? null : dt
    }

    const daysDiff = (a, b) => {
      const ms = 24 * 60 * 60 * 1000
      return Math.round((a.getTime() - b.getTime()) / ms)
    }

    const entityNameById = new Map((d.entities || []).map(e => [e.id, e.name]))
    const categoryNameById = new Map((d.categories || []).map(c => [c.id, c.name]))

    if (ui.notifications?.dueAlerts) {
      ;(d.bills || []).forEach(b => {
        if (b.status !== 'pending') return
        const due = toDate(b.dueDate)
        if (!due) return
        const diff = daysDiff(due, today)
        const overdue = diff < 0
        const soon = diff >= 0 && diff <= 7
        if (!overdue && !soon) return

        const label = overdue
          ? 'Conta em atraso'
          : (diff === 0 ? 'Vence hoje' : `Vence em ${diff} dias`)

        const entityLabel = entityNameById.get(b.entityId) || 'Entidade'
        const categoryLabel = b.categoryId ? (categoryNameById.get(b.categoryId) || 'Categoria') : null

        items.push({
          id: `bill:${b.id}`,
          kind: 'bill',
          title: `${label}: ${b.description || 'Conta a pagar'}`,
          subtitle: `${entityLabel}${categoryLabel ? ` • ${categoryLabel}` : ''} • R$ ${Number(b.amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          timestamp: due.getTime(),
          dateLabel: b.dueDate,
          entityId: b.entityId || null,
          path: '/pagar',
        })
      })

      ;(d.receivables || []).forEach(r => {
        if (r.status !== 'pending') return
        const due = toDate(r.dueDate)
        if (!due) return
        const diff = daysDiff(due, today)
        const overdue = diff < 0
        const soon = diff >= 0 && diff <= 7
        if (!overdue && !soon) return

        const label = overdue
          ? 'Recebível em atraso'
          : (diff === 0 ? 'Recebe hoje' : `Recebe em ${diff} dias`)

        const entityLabel = entityNameById.get(r.entityId) || 'Entidade'
        const categoryLabel = r.categoryId ? (categoryNameById.get(r.categoryId) || 'Categoria') : null

        items.push({
          id: `rec:${r.id}`,
          kind: 'receivable',
          title: `${label}: ${r.description || 'Conta a receber'}`,
          subtitle: `${entityLabel}${categoryLabel ? ` • ${categoryLabel}` : ''} • R$ ${Number(r.amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          timestamp: due.getTime(),
          dateLabel: r.dueDate,
          entityId: r.entityId || null,
          path: '/receber',
        })
      })
    }

    if (ui.notifications?.transactionAlerts) {
      const recent = (d.transactions || [])
        .filter(t => {
          const dt = toDate(t.date)
          if (!dt) return false
          const diff = daysDiff(new Date(`${t.date}T00:00:00`), today)
          return diff >= -2 && diff <= 0
        })
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .slice(0, 5)

      recent.forEach(t => {
        const entityLabel = entityNameById.get(t.entityId) || 'Entidade'
        const categoryLabel = t.categoryId ? (categoryNameById.get(t.categoryId) || 'Categoria') : null
        const prefix = t.type === 'income' ? 'Receita' : (t.type === 'transfer' ? 'Transferência' : 'Despesa')
        items.push({
          id: `tx:${t.id}`,
          kind: 'transaction',
          title: `${prefix}: ${t.description || 'Movimentação'}`,
          subtitle: `${entityLabel}${categoryLabel ? ` • ${categoryLabel}` : ''} • R$ ${Number(t.amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          timestamp: toDate(t.date)?.getTime() || Date.now(),
          dateLabel: t.date,
          entityId: t.entityId || null,
          path: '/movimentacoes',
        })
      })
    }

    if (ui.notifications?.weeklySummary) {
      const weekStart = new Date(today)
      const day = weekStart.getDay()
      const mondayOffset = ((day + 6) % 7)
      weekStart.setDate(weekStart.getDate() - mondayOffset)
      const startStr = weekStart.toISOString().slice(0, 10)
      const startDt = new Date(`${startStr}T00:00:00`)

      const txs = (d.transactions || []).filter(t => {
        const dt = toDate(t.date)
        if (!dt) return false
        return dt.getTime() >= startDt.getTime()
      })

      const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0)
      const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0)
      const net = income - expense

      items.push({
        id: `weekly:${startStr}`,
        kind: 'weekly',
        title: 'Resumo semanal',
        subtitle: `Receitas R$ ${income.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} • Despesas R$ ${expense.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} • Resultado R$ ${net.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        timestamp: today.getTime(),
        dateLabel: todayStr,
        entityId: null,
        path: '/relatorios',
      })
    }

    return items.sort((a, b) => b.timestamp - a.timestamp)
  }, [])

  const notificationsFeed = useMemo(() => {
    const items = computeNotifications({
      ...data,
      entities: visibleEntities,
      bills: visibleBills,
      receivables: visibleReceivables,
      transactions: visibleTransactions,
    }, state.ui)
    const readMap = state.ui.notificationRead || {}
    return items.map(i => ({
      ...i,
      read: Boolean(readMap[i.id]),
    }))
  }, [computeNotifications, data, state.ui, visibleBills, visibleEntities, visibleReceivables, visibleTransactions])

  const unreadNotificationsCount = useMemo(() => {
    return notificationsFeed.reduce((s, n) => s + (n.read ? 0 : 1), 0)
  }, [notificationsFeed])

  const markNotificationRead = useCallback((notificationId) => {
    if (!notificationId) return
    setState(prev => {
      const nextRead = {
        ...(prev.ui.notificationRead || {}),
        [notificationId]: true,
      }
      const users = Array.isArray(prev.data.users) ? prev.data.users : []
      const idx = users.findIndex(u => u.id === prev.ui.currentUserId)
      const nextUsers = idx >= 0
        ? users.map(u => u.id === prev.ui.currentUserId ? {
          ...u,
          preferences: {
            ...(u.preferences || {}),
            notificationRead: nextRead,
          },
        } : u)
        : users

      return {
        ...prev,
        ui: {
          ...prev.ui,
          notificationRead: nextRead,
        },
        data: {
          ...prev.data,
          users: nextUsers,
        },
      }
    })
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    setState(prev => {
      const user = getUserById(prev.data, prev.ui.currentUserId) || prev.data.users?.[0] || null
      if (!user) return prev

      const wsId = getWorkspaceIdForUser(user)
      const workspaceEntities = (prev.data.entities || []).filter(e => inWorkspace(e, wsId))
      const allowedIds = userAllowedEntityIds(user, workspaceEntities)
      const filtered = {
        ...prev.data,
        entities: (prev.data.entities || []).filter(e => inWorkspace(e, wsId) && allowedIds.includes(e.id)),
        bills: (prev.data.bills || []).filter(b => inWorkspace(b, wsId) && allowedIds.includes(b.entityId)),
        receivables: (prev.data.receivables || []).filter(r => inWorkspace(r, wsId) && allowedIds.includes(r.entityId)),
        transactions: (prev.data.transactions || []).filter(t => inWorkspace(t, wsId) && allowedIds.includes(t.entityId)),
      }
      const items = computeNotifications(filtered, prev.ui)

      const next = { ...(prev.ui.notificationRead || {}) }
      items.forEach(i => { next[i.id] = true })

      const users = Array.isArray(prev.data.users) ? prev.data.users : []
      const idx = users.findIndex(u => u.id === prev.ui.currentUserId)
      const nextUsers = idx >= 0
        ? users.map(u => u.id === prev.ui.currentUserId ? {
          ...u,
          preferences: {
            ...(u.preferences || {}),
            notificationRead: next,
          },
        } : u)
        : users

      return {
        ...prev,
        ui: {
          ...prev.ui,
          notificationRead: next,
        },
        data: {
          ...prev.data,
          users: nextUsers,
        },
      }
    })
  }, [computeNotifications])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    if (CLOUD_ONLY) return
    try {
      const persistable = { ...state, ui: { ...state.ui, isAuthenticated: false } }
      const json = JSON.stringify(persistable)
      const obfuscated = btoa(unescape(encodeURIComponent(json))) // Base64 encoding as a simple first layer
      localStorage.setItem(storageKey, obfuscated)

      // Backup strategy: Save a secondary recovery point if the state is valid
      const hasData = state.data.entities.length > 0
      if (hasData) {
        localStorage.setItem(`${storageKey}:recovery`, obfuscated)

        // Daily snapshot: Keep a backup from the last day
        const now = Date.now()
        const lastSnapshotTime = Number(localStorage.getItem(`${storageKey}:snapshot_time`) || 0)
        const oneDay = 24 * 60 * 60 * 1000
        if (now - lastSnapshotTime > oneDay) {
          localStorage.setItem(`${storageKey}:snapshot`, obfuscated)
          localStorage.setItem(`${storageKey}:snapshot_time`, String(now))
        }
      }
    }
    catch {
    }
  }, [state])

  const [showRecovery, setShowRecovery] = useState(false)
  const [recoverySource, setRecoverySource] = useState(null)

  useEffect(() => {
    if (CLOUD_ONLY) return
    // If the state is initial but there is a recovery point, show the recovery option
    const isInitial = state.data.entities.length <= 1 && state.data.transactions.length === 0
    if (isInitial) {
      const rec = localStorage.getItem(`${storageKey}:recovery`) || localStorage.getItem(`${storageKey}:snapshot`)
      if (rec) {
        setRecoverySource(rec)
        setShowRecovery(true)
      }
    }
  }, [])

  const handleRecovery = () => {
    if (!recoverySource) return
    try {
      const decoded = decodeURIComponent(escape(atob(recoverySource)))
      const parsed = JSON.parse(decoded)
      setState(parsed)
      setShowRecovery(false)
    } catch {
      setShowRecovery(false)
    }
  }

  const loginLocal = useCallback((email, password) => {
    const trimmedEmail = (email || '').trim().toLowerCase()
    const trimmedPass = (password || '').trim()
    
    const user = state.data.users.find(u => 
      (u.email || '').trim().toLowerCase() === trimmedEmail && 
      (u.password || '').trim() === trimmedPass
    )
    
    if (user) {
      setState(prev => {
        const wsId = getWorkspaceIdForUser(user)
        const workspaceEntities = (prev.data.entities || []).filter(e => inWorkspace(e, wsId))
        const allowedIds = userAllowedEntityIds(user, workspaceEntities)
        const pjIdSet = new Set(workspaceEntities.filter(e => getEntityPersonType(e) === 'PJ').map(e => e.id))
        const allowedPjIds = allowedIds.filter(id => pjIdSet.has(id))
        const nextActive = allowedIds.length === 0
          ? NO_ENTITY
          : (prev.ui.activeEntity === 'all'
            ? (allowedPjIds.length > 1 ? 'all' : (allowedPjIds[0] || allowedIds[0]))
            : (allowedIds.includes(prev.ui.activeEntity)
              ? prev.ui.activeEntity
              : (allowedPjIds.length > 1 ? 'all' : (allowedPjIds[0] || allowedIds[0]))))

        return {
          ...prev,
          ui: {
            ...prev.ui,
            isAuthenticated: true,
            currentUserId: user.id,
            profile: { name: user.name || 'Usuário', email: user.email || '' },
            notifications: { ...defaultState.ui.notifications, ...(user.preferences?.notifications || {}) },
            notificationRead: { ...(user.preferences?.notificationRead || {}) },
            activeEntity: nextActive,
          }
        }
      })
      return true
    }
    return false
  }, [defaultState.ui.notifications, state.data.users])

  const cloudUnlock = useCallback(async (password) => {
    if (!supabaseConfigured || !supabase) return { ok: false, error: 'Cloud não configurado' }
    const session = cloudSession || (await supabase.auth.getSession())?.data?.session || null
    if (!session?.user?.id) return { ok: false, error: 'Sessão expirada. Faça login novamente.' }

    setCloudStatus({ phase: 'loading', lastSyncAt: null, error: null })
    try {
      const userId = session.user.id
      const candidates = [
        { table: 'app_state', userCol: 'user_id', encCol: 'encrypted_state', updatedCol: 'updated_at' },
        { table: 'estado_do_aplicativo', userCol: 'id_do_usuario', encCol: 'estado_criptografado', updatedCol: 'atualizado_em' },
      ]

      let row = null
      let used = cloudTableRef.current

      const tryRead = async (c) => {
        const { data: r, error } = await supabase
          .from(c.table)
          .select(`${c.encCol}, ${c.updatedCol}`)
          .eq(c.userCol, userId)
          .maybeSingle()
        if (error) throw error
        return r
      }

      if (used) {
        try {
          row = await tryRead(used)
        } catch {
          used = null
          row = null
        }
      }

      if (!used) {
        for (const c of candidates) {
          try {
            row = await tryRead(c)
            used = c
            break
          } catch (err) {
            const message = String(err?.message || '')
            const code = String(err?.code || err?.error_code || err?.error_code || '')
            if (code.toUpperCase().startsWith('PGRST') || message.toLowerCase().includes('requested path is invalid')) {
              continue
            }
            throw err
          }
        }
      }

      if (!used) {
        throw new Error('requested path is invalid')
      }

      cloudTableRef.current = used

      let nextState = null
      const encryptedState = row?.[used.encCol] || null
      if (encryptedState) {
        nextState = await decryptJson(encryptedState, password)
      } else {
        const cleanPersistable = createEmptyCloudState({
          ownerEmail: String(session?.user?.email || '').trim(),
          ownerName: String(session?.user?.email || '').trim() ? String(session.user.email).split('@')[0] : 'Usuário',
        })
        const encrypted = await encryptJson(cleanPersistable, password)
        const upsertRes = await supabase
          .from(used.table)
          .upsert({ [used.userCol]: userId, [used.encCol]: encrypted, [used.updatedCol]: new Date().toISOString() })
        if (upsertRes.error) throw upsertRes.error
        nextState = cleanPersistable
      }

      const normalized = normalizeStateWithUsers(nextState, defaultState)
      const withAuth = { ...normalized, ui: { ...normalized.ui, isAuthenticated: true } }
      cloudSecretRef.current = password
      setCloudEnabled(true)
      setState(withAuth)
      setCloudStatus({ phase: 'ready', lastSyncAt: row?.[used.updatedCol] || new Date().toISOString(), error: null })
      return { ok: true }
    } catch (err) {
      const message = String(err?.message || '')
      const code = String(err?.code || err?.error_code || '')
      const details = String(err?.details || '')
      const hint = String(err?.hint || '')

      cloudSecretRef.current = null
      setCloudEnabled(false)

      const isMissingTable =
        code === '42P01' ||
        code.toUpperCase().startsWith('PGRST') ||
        message.toLowerCase().includes('requested path is invalid') ||
        message.toLowerCase().includes('relation "app_state" does not exist') ||
        (message.toLowerCase().includes('does not exist') && message.toLowerCase().includes('app_state')) ||
        (details.toLowerCase().includes('app_state') && details.toLowerCase().includes('not found'))

      const isPermission =
        code === '42501' ||
        message.toLowerCase().includes('permission denied') ||
        message.toLowerCase().includes('row level security') ||
        message.toLowerCase().includes('violates row-level security') ||
        hint.toLowerCase().includes('rls') ||
        details.toLowerCase().includes('rls')

      const isBadPassword =
        message.toLowerCase().includes('operationerror') ||
        message.toLowerCase().includes('decrypt') ||
        message.toLowerCase().includes('authentication tag') ||
        message.toLowerCase().includes('invalid encrypted payload')

      const friendly = isMissingTable
        ? 'Cloud ainda não está pronto: crie a tabela de estado no Supabase (SQL Editor) e garanta que o FinPro esteja apontando para ela.'
        : isPermission
          ? 'Cloud bloqueado por segurança (RLS). Rode o schema.sql para criar as policies.'
          : isBadPassword
            ? 'Senha incorreta para abrir seus dados no cloud.'
            : 'Falha ao conectar no cloud. Verifique se a URL/Key do Supabase estão corretas.'

      setCloudStatus({ phase: 'error', lastSyncAt: null, error: friendly })
      return { ok: false, error: friendly }
    }
  }, [cloudSession, defaultState])

  const cloudLogin = useCallback(async (email, password) => {
    if (!supabaseConfigured || !supabase) return { ok: false, error: 'Cloud não configurado' }
    setCloudStatus({ phase: 'auth', lastSyncAt: null, error: null })
    const res = await supabase.auth.signInWithPassword({ email: String(email || '').trim(), password: String(password || '') })
    if (res.error) {
      const msg = res.error.message || 'Não foi possível entrar.'
      const friendly = msg.toLowerCase().includes('invalid login credentials')
        ? 'E-mail ou senha incorretos.'
        : msg
      setCloudStatus({ phase: 'error', lastSyncAt: null, error: friendly })
      return { ok: false, error: friendly }
    }
    setCloudSession(res.data.session || null)
    return cloudUnlock(password)
  }, [cloudUnlock])

  const cloudSignup = useCallback(async (email, password) => {
    if (!supabaseConfigured || !supabase) return { ok: false, error: 'Cloud não configurado' }
    setCloudStatus({ phase: 'auth', lastSyncAt: null, error: null })
    const res = await supabase.auth.signUp({ email: String(email || '').trim(), password: String(password || '') })
    if (res.error) {
      setCloudStatus({ phase: 'error', lastSyncAt: null, error: res.error.message })
      return { ok: false, error: res.error.message }
    }
    setCloudSession(res.data.session || null)
    if (!res.data.session) {
      setCloudStatus({ phase: 'error', lastSyncAt: null, error: 'Confirme seu e-mail no Supabase antes de entrar.' })
      return { ok: false, error: 'Confirme seu e-mail no Supabase antes de entrar.' }
    }
    return cloudUnlock(password)
  }, [cloudUnlock])

  const logout = useCallback(async () => {
    cloudSecretRef.current = null
    setCloudEnabled(false)
    setCloudStatus({ phase: 'idle', lastSyncAt: null, error: null })
    if (supabaseConfigured && supabase) {
      await supabase.auth.signOut()
    }
    setState(prev => ({
      ...prev,
      ui: { ...prev.ui, isAuthenticated: false }
    }))
  }, [])

  const cloudResetCurrentUser = useCallback(async () => {
    if (!supabaseConfigured || !supabase) return { ok: false, error: 'Cloud não configurado' }
    const session = cloudSession || (await supabase.auth.getSession())?.data?.session || null
    if (!session?.user?.id) return { ok: false, error: 'Sessão expirada. Faça login novamente.' }

    setCloudStatus(prev => ({ ...prev, phase: 'loading', error: null }))
    try {
      const target = cloudTableRef.current || { table: 'app_state', userCol: 'user_id', encCol: 'encrypted_state', updatedCol: 'updated_at' }
      const userId = session.user.id

      const delRes = await supabase
        .from(target.table)
        .delete()
        .eq(target.userCol, userId)
      if (delRes.error) throw delRes.error

      try {
        localStorage.removeItem(storageKey)
        localStorage.removeItem(`${storageKey}:recovery`)
        localStorage.removeItem(`${storageKey}:snapshot`)
        localStorage.removeItem(`${storageKey}:snapshot_time`)
      } catch {
      }

      const cleanPersistable = createEmptyCloudState({
        ownerEmail: String(session?.user?.email || '').trim(),
        ownerName: String(session?.user?.email || '').trim() ? String(session.user.email).split('@')[0] : 'Usuário',
      })
      const normalized = normalizeStateWithUsers(cleanPersistable, defaultState)
      const withAuth = { ...normalized, ui: { ...normalized.ui, isAuthenticated: true } }
      setCloudEnabled(true)
      setState(withAuth)
      setCloudStatus({ phase: 'ready', lastSyncAt: new Date().toISOString(), error: null })
      return { ok: true }
    } catch {
      setCloudStatus(prev => ({ ...prev, phase: 'error', error: 'Falha ao zerar o cofre cloud.' }))
      return { ok: false, error: 'Falha ao zerar o cofre cloud.' }
    }
  }, [cloudSession, defaultState])

  useEffect(() => {
    if (!cloudEnabled) return
    if (!supabaseConfigured || !supabase) return
    if (!cloudSession?.user?.id) return
    if (!cloudSecretRef.current) return

    if (cloudSaveTimerRef.current) {
      clearTimeout(cloudSaveTimerRef.current)
      cloudSaveTimerRef.current = null
    }

    cloudSaveTimerRef.current = setTimeout(async () => {
      try {
        const target = cloudTableRef.current || { table: 'app_state', userCol: 'user_id', encCol: 'encrypted_state', updatedCol: 'updated_at' }
        const persistable = { ...stateRef.current, ui: { ...stateRef.current.ui, isAuthenticated: false } }
        const encrypted = await encryptJson(persistable, cloudSecretRef.current)
        const res = await supabase
          .from(target.table)
          .upsert({ [target.userCol]: cloudSession.user.id, [target.encCol]: encrypted, [target.updatedCol]: new Date().toISOString() })
        if (res.error) throw res.error
        setCloudStatus(prev => ({ ...prev, phase: 'ready', lastSyncAt: new Date().toISOString(), error: null }))
      } catch {
        setCloudStatus(prev => ({ ...prev, phase: 'error', error: 'Falha ao sincronizar. Seus dados seguem seguros no dispositivo.' }))
      }
    }, 600)

    return () => {
      if (cloudSaveTimerRef.current) {
        clearTimeout(cloudSaveTimerRef.current)
        cloudSaveTimerRef.current = null
      }
    }
  }, [cloudEnabled, cloudSession, state])

  return (
    <AppContext.Provider value={{
      activeEntity, setActiveEntity,
      isDark, toggleTheme,
      isAuthenticated: state.ui.isAuthenticated,
      login: loginLocal,
      loginLocal,
      cloudConfigured: supabaseConfigured,
      cloudSession,
      cloudEnabled,
      cloudStatus,
      cloudLogin,
      cloudSignup,
      cloudUnlock,
      cloudResetCurrentUser,
      cloudOnly: CLOUD_ONLY,
      logout,
      users: visibleUsers,
      currentUser,
      setCurrentUser,
      addUser,
      updateUser,
      deleteUser,
      setUserEntityAccess,
      canEditEntity,
      canEditAnyEntity,
      profile: state.ui.profile,
      updateProfile,
      notifications: state.ui.notifications,
      toggleNotification,
      notificationsFeed,
      unreadNotificationsCount,
      markNotificationRead,
      markAllNotificationsRead,
      sidebarOpen, toggleSidebar, setSidebarOpen,
      modalOpen, openModal, closeModal,
      lockedMonths,
      lockMonth,
      unlockMonth,
      isMonthLocked,
      budgets: workspaceBudgetsAll,
      addBudget,
      updateBudget,
      deleteBudget,
      contacts: workspaceContactsAll,
      addContact,
      updateContact,
      deleteContact,
      entities: typedEntities,
      addEntity,
      updateEntity,
      deleteEntity,
      accounts: visibleAccounts,
      categories: workspaceCategoriesAll,
      transactions: visibleTransactions,
      bills: visibleBills,
      receivables: visibleReceivables,
      creditCards: visibleCreditCards,
      investments: visibleInvestments,
      goals: visibleGoals,
      costCenters: visibleCostCenters,
      exportAppData,
      importAppData,
      resetAppData,
      getEntityAccounts,
      getEntityTransactions,
      getEntityBills,
      getEntityReceivables,
      getEntityCostCenters,
      getEntityCards,
      getEntityInvestments,
      getEntityGoals,
      getCategoryById,
      getAccountById,
      addCategory,
      updateCategory,
      deleteCategory,
      addCostCenter,
      updateCostCenter,
      deleteCostCenter,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addBill,
      updateBill,
      deleteBill,
      addReceivable,
      updateReceivable,
      deleteReceivable,
      addAccount,
      updateAccount,
      deleteAccount,
      addInvestment,
      updateInvestment,
      deleteInvestment,
      addGoal,
      updateGoal,
      deleteGoal,
      addCreditCard,
      updateCreditCard,
      deleteCreditCard,
      addCardPurchase,
      updateCardPurchase,
      deleteCardPurchase,
      addInstallments,
      markBillPaid,
      markReceivableReceived,
    }}>
      {children}
      {showRecovery && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" />
          <div className="relative w-full max-w-md rounded-3xl p-8 bg-white dark:bg-zinc-900 shadow-2xl animate-scale-in text-center">
            <div className="w-16 h-16 bg-brand-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-3xl">🛡️</span>
            </div>
            <h2 className="text-2xl font-bold mb-3 text-zinc-900 dark:text-white">Recuperar Dados?</h2>
            <p className="text-zinc-500 dark:text-zinc-400 mb-8">
              Encontramos um ponto de recuperação de dados. Deseja restaurar sua gestão financeira agora?
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={handleRecovery}
                className="w-full py-3.5 bg-brand-500 hover:bg-brand-600 text-white rounded-2xl font-bold transition-all shadow-lg shadow-brand-500/25"
              >
                Restaurar Backup Local
              </button>
              <button
                onClick={() => setShowRecovery(false)}
                className="w-full py-3.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 rounded-2xl font-semibold transition-all"
              >
                Ignorar
              </button>
            </div>
          </div>
        </div>
      )}
    </AppContext.Provider>
  )
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be inside AppProvider')
  return ctx
}
