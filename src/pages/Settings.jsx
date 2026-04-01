import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { Building2, Bell, Palette, Plus, ChevronRight, Moon, Sun, X, Trash2, Download, Upload, User, Lock, ChevronDown, ShieldCheck } from 'lucide-react'

export default function SettingsPage() {
  const {
    activeEntity,
    isDark,
    toggleTheme,
    entities,
    users,
    currentUser,
    setUserEntityAccess,
    modalOpen,
    openModal,
    closeModal,
    addEntity,
    updateEntity,
    deleteEntity,
    addUser,
    updateUser,
    deleteUser,
    profile,
    updateProfile,
    notifications,
    toggleNotification,
    accounts,
    transactions,
    bills,
    receivables,
    creditCards,
    investments,
    goals,
    costCenters,
    exportAppData,
    importAppData,
    resetAppData,
    addCostCenter,
    updateCostCenter,
    deleteCostCenter,
    lockedMonths,
    lockMonth,
    unlockMonth,
    cloudConfigured,
    cloudEnabled,
    cloudStatus,
    cloudResetCurrentUser,
  } = useApp()

  const fileInputRef = useRef(null)

  const entityUsage = useMemo(() => {
    const used = new Map()
    const inc = (id) => used.set(id, (used.get(id) || 0) + 1)

    ;(accounts || []).forEach(a => { if (a.entityId) inc(a.entityId) })
    ;(transactions || []).forEach(t => { if (t.entityId) inc(t.entityId) })
    ;(bills || []).forEach(b => { if (b.entityId) inc(b.entityId) })
    ;(receivables || []).forEach(r => { if (r.entityId) inc(r.entityId) })
    ;(creditCards || []).forEach(c => { if (c.entityId) inc(c.entityId) })
    ;(investments || []).forEach(i => { if (i.entityId) inc(i.entityId) })
    ;(goals || []).forEach(g => { if (g.entityId) inc(g.entityId) })

    return used
  }, [accounts, bills, creditCards, goals, investments, receivables, transactions])

  const costCenterUsage = useMemo(() => {
    const used = new Map()
    const inc = (id) => used.set(id, (used.get(id) || 0) + 1)
    ;(transactions || []).forEach(t => { if (t.costCenterId) inc(t.costCenterId) })
    return used
  }, [transactions])

  const isProfileOpen = modalOpen?.id === 'settings-profile'
  const isEntityOpen = modalOpen?.id === 'settings-entity'
  const isUserOpen = modalOpen?.id === 'settings-user'
  const isResetOpen = modalOpen?.id === 'settings-reset'
  const isCostCenterOpen = modalOpen?.id === 'settings-cost-center'
  const isCloudResetOpen = modalOpen?.id === 'settings-cloud-reset'

  const [profileName, setProfileName] = useState('')
  const [profileEmail, setProfileEmail] = useState('')
  const [cloudResetBusy, setCloudResetBusy] = useState(false)
  const [cloudResetError, setCloudResetError] = useState('')

  const [editingEntityId, setEditingEntityId] = useState(null)
  const [entityName, setEntityName] = useState('')
  const [entityIcon, setEntityIcon] = useState('🏢')
  const [entityColor, setEntityColor] = useState('#6C3AFF')
  const [entityPersonType, setEntityPersonType] = useState('PJ')

  const [editingCostCenterId, setEditingCostCenterId] = useState(null)
  const [costCenterEntityId, setCostCenterEntityId] = useState('')
  const [costCenterName, setCostCenterName] = useState('')
  const [costCenterColor, setCostCenterColor] = useState('#6C3AFF')
  const [costCentersOpen, setCostCentersOpen] = useState(false)

  const [editingUserId, setEditingUserId] = useState(null)
  const [editingUserRole, setEditingUserRole] = useState(null)
  const [userName, setUserName] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [userAccess, setUserAccess] = useState({})

  const [closingExpanded, setClosingExpanded] = useState(false)
  const [closingMonth, setClosingMonth] = useState(() => new Date().toISOString().slice(0, 7))

  const [passwordExpanded, setPasswordExpanded] = useState(false)
  const [currentPass, setCurrentPass] = useState('')
  const [newPass, setNewPass] = useState('')
  const [passError, setPassError] = useState('')
  const [passSuccess, setPassSuccess] = useState('')

  const handleUpdatePassword = () => {
    setPassError('')
    setPassSuccess('')
    
    if (currentPass !== currentUser?.password) {
      setPassError('Senha atual incorreta.')
      return
    }
    
    if (newPass.length < 3) {
      setPassError('A nova senha deve ter pelo menos 3 caracteres.')
      return
    }

    updateUser(currentUser.id, { password: newPass })
    setPassSuccess('Senha alterada com sucesso!')
    setCurrentPass('')
    setNewPass('')
    setTimeout(() => setPassSuccess(''), 3000)
  }

  useEffect(() => {
    if (!isProfileOpen) return
    setProfileName(profile?.name || '')
    setProfileEmail(profile?.email || '')
  }, [isProfileOpen, profile])

  useEffect(() => {
    if (!isEntityOpen) return

    const mode = modalOpen?.data?.mode
    const entity = modalOpen?.data?.entity
    if (mode === 'edit' && entity) {
      setEditingEntityId(entity.id)
      setEntityName(entity.name || '')
      setEntityIcon((entity.icon || '').trim() || '🏢')
      setEntityColor(entity.color || '#6C3AFF')
      setEntityPersonType(entity.personType === 'PF' ? 'PF' : 'PJ')
      return
    }

    setEditingEntityId(null)
    setEntityName('')
    setEntityIcon('🏢')
    setEntityColor('#6C3AFF')
    setEntityPersonType('PJ')
  }, [isEntityOpen, modalOpen])

  useEffect(() => {
    if (!isCostCenterOpen) return
    const mode = modalOpen?.data?.mode
    const cc = modalOpen?.data?.costCenter
    if (mode === 'edit' && cc) {
      setEditingCostCenterId(cc.id)
      setCostCenterEntityId(cc.entityId || '')
      setCostCenterName(cc.name || '')
      setCostCenterColor(cc.color || '#6C3AFF')
      return
    }

    setEditingCostCenterId(null)
    setCostCenterEntityId(modalOpen?.data?.entityId || '')
    setCostCenterName('')
    setCostCenterColor('#6C3AFF')
  }, [isCostCenterOpen, modalOpen])

  useEffect(() => {
    if (!isUserOpen) return
    const mode = modalOpen?.data?.mode
    const user = modalOpen?.data?.user
    if (mode === 'edit' && user) {
      setEditingUserId(user.id)
      setEditingUserRole(user.role || null)
      setUserName(user.name || '')
      setUserEmail(user.email || '')
      setUserAccess({ ...(user.access || {}) })
      return
    }

    setEditingUserId(null)
    setEditingUserRole(null)
    setUserName('')
    setUserEmail('')
    setUserAccess({})
  }, [isUserOpen, modalOpen])

  const avatarText = (profile?.name || 'U').trim().slice(0, 1).toUpperCase()
  const isOwner = currentUser?.role === 'owner'
  const canManageWorkspace = Boolean(currentUser)
  const hasPfEntity = (entities || []).some(e => e.personType === 'PF')
  const pjEntities = (entities || []).filter(e => e.personType === 'PJ')
  const activeEntityObj = useMemo(() => (entities || []).find(e => e.id === activeEntity) || null, [activeEntity, entities])
  const isActiveEntityPJ = useMemo(() => {
    if (activeEntity === 'all') return true
    return activeEntityObj?.personType === 'PJ'
  }, [activeEntity, activeEntityObj])

  const costCentersInScope = useMemo(() => {
    const all = Array.isArray(costCenters) ? costCenters : []
    if (activeEntity === 'all') return all
    return all.filter(cc => cc.entityId === activeEntity)
  }, [activeEntity, costCenters])

  const submitProfile = () => {
    const name = (profileName || '').trim()
    const email = (profileEmail || '').trim()
    if (!name) return
    if (!email) return
    updateProfile({ name, email })
    closeModal()
  }

  const submitEntity = () => {
    const name = (entityName || '').trim()
    const icon = (entityIcon || '').trim()
    const color = entityColor
    if (!name) return

    const payload = {
      name,
      icon,
      color,
      personType: entityPersonType,
    }

    if (editingEntityId) updateEntity(editingEntityId, payload)
    else addEntity(payload)

    closeModal()
  }

  const removeEntity = () => {
    if (!editingEntityId) return
    if (editingEntityId === 'personal') return
    if ((entityUsage.get(editingEntityId) || 0) > 0) return
    if ((entities || []).length <= 1) return
    deleteEntity(editingEntityId)
    closeModal()
  }

  const submitCostCenter = () => {
    const entityId = (costCenterEntityId || '').trim()
    const name = (costCenterName || '').trim()
    const color = costCenterColor
    if (!entityId) return
    if (!name) return

    if (editingCostCenterId) updateCostCenter(editingCostCenterId, { name, color })
    else addCostCenter({ entityId, name, color })

    closeModal()
  }

  const removeCostCenter = () => {
    if (!editingCostCenterId) return
    if (costCenterUsage.has(editingCostCenterId)) return
    deleteCostCenter(editingCostCenterId)
    closeModal()
  }

  const submitUser = () => {
    const name = (userName || '').trim()
    const email = (userEmail || '').trim()
    if (!name) return
    if (!email) return

    const userId = editingUserId
      ? editingUserId
      : addUser({ name, email })

    if (editingUserId) {
      updateUser(editingUserId, { name, email })
    }

    ;(entities || []).forEach((e) => {
      const level = userAccess?.[e.id] || null
      setUserEntityAccess(userId, e.id, level)
    })

    closeModal()
  }

  const removeUser = () => {
    if (!editingUserId) return
    if (editingUserRole === 'owner') return
    deleteUser(editingUserId)
    closeModal()
  }

  const downloadBackup = () => {
    const json = exportAppData()
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    a.download = `finpro-backup-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()

    URL.revokeObjectURL(url)
  }

  const triggerRestore = () => {
    fileInputRef.current?.click()
  }

  const onRestoreFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const ok = importAppData(parsed)
      if (!ok) {
        window.alert('Falha ao importar o backup. Arquivo incompatível.')
        return
      }
      window.alert('Backup importado com sucesso.')
    } catch {
      window.alert('Falha ao importar o backup. Verifique o arquivo e tente novamente.')
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Configurações</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Gerencie seu perfil e preferências</p>
      </div>

      {/* Profile */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold text-white" style={{ background: 'var(--brand-gradient)' }}>
            {avatarText}
          </div>
          <div>
            <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{profile?.name || 'Usuário'}</p>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{profile?.email || ''}</p>
          </div>
          <button className="ml-auto btn-secondary text-sm" onClick={() => openModal('settings-profile')}>Editar perfil</button>
        </div>
      </div>

      {/* Entities */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Building2 size={18} style={{ color: 'var(--text-muted)' }} />
            <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Entidades</h3>
          </div>
          {canManageWorkspace && (
            <button className="text-sm font-semibold text-brand-500 flex items-center gap-1" onClick={() => openModal('settings-entity', { mode: 'create' })}>
              <Plus size={14} /> Adicionar
            </button>
          )}
        </div>
        <div className="flex flex-col gap-2">
          {entities.map(entity => (
            <div
              key={entity.id}
              className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${canManageWorkspace ? 'hover:bg-[var(--surface-1)] cursor-pointer' : ''}`}
              onClick={() => {
                if (!canManageWorkspace) return
                openModal('settings-entity', { mode: 'edit', entity })
              }}
            >
              <span className="text-xl">{entity.icon}</span>
              <span className="text-sm font-medium flex-1" style={{ color: 'var(--text-primary)' }}>{entity.name}</span>
              <span className="text-xs px-2 py-1 rounded-full" style={{ color: 'var(--text-muted)', background: 'var(--surface-1)' }}>
                {(entityUsage.get(entity.id) || 0) > 0 ? `${entityUsage.get(entity.id)} itens` : 'vazia'}
              </span>
              <div className="w-3 h-3 rounded-full" style={{ background: entity.color }} />
              <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
            </div>
          ))}
        </div>
      </div>

      {canManageWorkspace && isActiveEntityPJ && pjEntities.length > 0 && (
        <div className="glass-card p-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              className="flex items-center gap-2 min-w-0"
              onClick={() => setCostCentersOpen(v => !v)}
            >
              <Building2 size={18} style={{ color: 'var(--text-muted)' }} />
              <h3 className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>Centros de custo (PJ)</h3>
              <span className="text-xs px-2 py-1 rounded-full" style={{ color: 'var(--text-muted)', background: 'var(--surface-1)' }}>
                {costCentersInScope.length}
              </span>
              <ChevronRight
                size={16}
                style={{
                  color: 'var(--text-muted)',
                  transform: costCentersOpen ? 'rotate(90deg)' : 'rotate(0deg)',
                  transition: 'transform 180ms ease',
                }}
              />
            </button>
            <button
              className="text-sm font-semibold text-brand-500 flex items-center gap-1"
              onClick={(e) => {
                e.stopPropagation()
                const entityId = activeEntity !== 'all' ? activeEntity : ''
                openModal('settings-cost-center', { mode: 'create', entityId })
              }}
            >
              <Plus size={14} /> Adicionar
            </button>
          </div>

          {costCentersOpen && (
          <div className="flex flex-col gap-2 mt-4">
            {costCentersInScope.length === 0 && (
              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Nenhum centro de custo cadastrado.</div>
            )}

            {costCentersInScope.map(cc => {
              const entity = (entities || []).find(e => e.id === cc.entityId) || null
              const usedCount = costCenterUsage.get(cc.id) || 0
              return (
                <div
                  key={cc.id}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-[var(--surface-1)] transition-colors cursor-pointer"
                  onClick={() => openModal('settings-cost-center', { mode: 'edit', costCenter: cc })}
                >
                  <div className="w-8 h-8 rounded-xl" style={{ background: `${cc.color || '#6C3AFF'}22` }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{cc.name}</p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{entity?.name || ''}</p>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full" style={{ color: 'var(--text-muted)', background: 'var(--surface-1)' }}>
                    {usedCount > 0 ? `${usedCount} usos` : 'livre'}
                  </span>
                  <div className="w-3 h-3 rounded-full" style={{ background: cc.color || '#6C3AFF' }} />
                  <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
                </div>
              )
            })}
          </div>
          )}
        </div>
      )}

      {/* Appearance */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Palette size={18} style={{ color: 'var(--text-muted)' }} />
          <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Aparência</h3>
        </div>
        <div className="flex items-center justify-between p-3 rounded-xl hover:bg-[var(--surface-1)] transition-colors">
          <div className="flex items-center gap-3">
            {isDark ? <Moon size={18} style={{ color: 'var(--text-secondary)' }} /> : <Sun size={18} style={{ color: 'var(--text-secondary)' }} />}
            <span className="text-sm" style={{ color: 'var(--text-primary)' }}>Tema escuro</span>
          </div>
          <button
            onClick={toggleTheme}
            className="relative w-12 h-7 rounded-full transition-colors duration-300"
            style={{ background: isDark ? '#6C3AFF' : 'var(--border-default)' }}
          >
            <span
              className="absolute top-1 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-300"
              style={{ left: isDark ? 24 : 4 }}
            />
          </button>
        </div>
      </div>

      {/* Notifications */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Bell size={18} style={{ color: 'var(--text-muted)' }} />
          <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Notificações</h3>
        </div>
        {[
          { key: 'dueAlerts', label: 'Alertas de vencimento', desc: 'Alertas antes do vencimento de contas' },
          { key: 'weeklySummary', label: 'Resumo semanal', desc: 'Resumo financeiro toda segunda-feira' },
          { key: 'transactionAlerts', label: 'Movimentações', desc: 'Notificar ao registrar entradas e saídas' },
        ].map((item) => {
          const active = Boolean(notifications?.[item.key])
          return (
          <div key={item.key} className="flex items-center justify-between p-3 rounded-xl hover:bg-[var(--surface-1)] transition-colors">
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{item.label}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.desc}</p>
            </div>
            <button
              type="button"
              onClick={() => toggleNotification(item.key)}
              className="relative w-12 h-7 rounded-full transition-colors"
              style={{ background: active ? '#00D68F' : 'var(--border-default)' }}
            >
              <span
                className="absolute top-1 w-5 h-5 rounded-full bg-white shadow-sm transition-transform"
                style={{ left: active ? 24 : 4 }}
              />
            </button>
          </div>
        )})}
      </div>

      {/* Data */}
      {/* Period Closing */}
      {canManageWorkspace && (
        <div className="glass-card p-6">
          <div
            className="flex items-center justify-between cursor-pointer"
            onClick={() => setClosingExpanded(!closingExpanded)}
          >
            <div className="flex items-center gap-2">
              <Lock size={18} style={{ color: 'var(--text-muted)' }} />
              <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Fechamento de Período</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-1 rounded-full" style={{ color: 'var(--text-muted)', background: 'var(--surface-1)' }}>
                {lockedMonths.length} bloqueados
              </span>
              <ChevronDown
                size={18}
                style={{
                  color: 'var(--text-muted)',
                  transform: closingExpanded ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.2s'
                }}
              />
            </div>
          </div>

          {closingExpanded && (
            <div className="mt-6 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-4 rounded-2xl border border-dashed border-brand-500/30 bg-brand-500/5">
                <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                  Bloqueie meses para impedir qualquer alteração em lançamentos passados.
                </p>
                <div className="flex items-center gap-3">
                  <input
                    type="month"
                    className="input-field flex-1"
                    value={closingMonth}
                    onChange={(e) => setClosingMonth(e.target.value)}
                  />
                  <button
                    onClick={() => {
                      lockMonth(closingMonth)
                    }}
                    disabled={lockedMonths.includes(closingMonth)}
                    className="btn-primary text-sm whitespace-nowrap disabled:opacity-50"
                  >
                    Bloquear Mês
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {lockedMonths.length === 0 ? (
                  <p className="text-sm text-center py-4" style={{ color: 'var(--text-muted)' }}>
                    Nenhum mês bloqueado ainda.
                  </p>
                ) : (
                  lockedMonths.sort().reverse().map(month => {
                    const [year, m] = month.split('-')
                    const date = new Date(Number(year), Number(m) - 1, 1)
                    const label = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
                    return (
                      <div
                        key={month}
                        className="flex items-center justify-between p-3 rounded-xl bg-[var(--surface-1)]"
                      >
                        <div className="flex items-center gap-3">
                          <Lock size={14} style={{ color: '#FF4757' }} />
                          <span className="text-sm font-medium capitalize" style={{ color: 'var(--text-primary)' }}>
                            {label}
                          </span>
                        </div>
                        <button
                          onClick={() => unlockMonth(month)}
                          className="text-xs font-semibold text-brand-500 hover:text-brand-600 transition-colors"
                        >
                          Desbloquear
                        </button>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Security & Password */}
      <div className="glass-card p-6">
        <div
          className="flex items-center justify-between cursor-pointer"
          onClick={() => setPasswordExpanded(!passwordExpanded)}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} style={{ color: 'var(--text-muted)' }} />
            <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Segurança e Senha</h3>
          </div>
          <ChevronDown
            size={18}
            style={{
              color: 'var(--text-muted)',
              transform: passwordExpanded ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.2s'
            }}
          />
        </div>

        {passwordExpanded && (
          <div className="mt-6 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2 block">Senha Atual</label>
                <input
                  type="password"
                  className="input-field"
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2 block">Nova Senha</label>
                <input
                  type="password"
                  className="input-field"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Mínimo 3 caracteres"
                />
              </div>
            </div>

            {passError && (
              <p className="text-xs font-bold text-red-500">{passError}</p>
            )}
            {passSuccess && (
              <p className="text-xs font-bold text-emerald-500">{passSuccess}</p>
            )}

            <button
              onClick={handleUpdatePassword}
              disabled={!currentPass || !newPass}
              className="btn-primary text-sm disabled:opacity-50"
            >
              Atualizar Senha Mestra
            </button>
          </div>
        )}
      </div>

      {/* Users */}
      {isOwner && (
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <User size={18} style={{ color: 'var(--text-muted)' }} />
              <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Usuários</h3>
            </div>
            <button className="text-sm font-semibold text-brand-500 flex items-center gap-1" onClick={() => openModal('settings-user', { mode: 'create' })}>
              <Plus size={14} /> Adicionar
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {(users || []).map(u => {
              const accessCount = Object.keys(u.access || {}).length
              const badge = u.role === 'owner' ? 'admin' : (accessCount > 0 ? `${accessCount} acessos` : 'sem acesso')
              return (
                <div
                  key={u.id}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-[var(--surface-1)] transition-colors cursor-pointer"
                  onClick={() => openModal('settings-user', { mode: 'edit', user: u })}
                >
                  <span className="text-xl">👤</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{u.name}</p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{u.email}</p>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full" style={{ color: 'var(--text-muted)', background: 'var(--surface-1)' }}>
                    {badge}
                  </span>
                  <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <User size={18} style={{ color: 'var(--text-muted)' }} />
          <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Dados</h3>
        </div>

        <div className="flex flex-col gap-2">
          <button className="btn-secondary text-sm flex items-center justify-center gap-2" onClick={downloadBackup}>
            <Download size={16} /> Baixar backup
          </button>
          <button className="btn-secondary text-sm flex items-center justify-center gap-2" onClick={triggerRestore}>
            <Upload size={16} /> Restaurar backup
          </button>
          <button className="text-sm flex items-center justify-center gap-2 px-4 py-2 rounded-xl transition-colors" style={{ background: 'rgba(255,71,87,0.12)', color: '#FF4757' }} onClick={() => openModal('settings-reset')}>
            <Trash2 size={16} /> Restaurar padrão
          </button>
          {cloudConfigured && (
            <button
              className="text-sm flex items-center justify-center gap-2 px-4 py-2 rounded-xl transition-colors disabled:opacity-50"
              style={{ background: 'rgba(255,71,87,0.12)', color: '#FF4757' }}
              onClick={() => {
                setCloudResetError('')
                openModal('settings-cloud-reset')
              }}
              disabled={!cloudEnabled}
              type="button"
            >
              <Trash2 size={16} /> Zerar cofre cloud (usuário atual)
            </button>
          )}
        </div>

        <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={onRestoreFile} />
      </div>

      {isProfileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-xl rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Editar perfil</h2>
              <button onClick={closeModal} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                <X size={20} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Nome
                </label>
                <input className="input-field" value={profileName} onChange={(e) => setProfileName(e.target.value)} placeholder="Seu nome" />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Email
                </label>
                <input className="input-field" value={profileEmail} onChange={(e) => setProfileEmail(e.target.value)} placeholder="seu@email.com" />
              </div>

              <button className="btn-primary text-sm" onClick={submitProfile}>Salvar</button>
            </div>
          </div>
        </div>
      )}

      {isEntityOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-xl rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {editingEntityId ? 'Editar entidade' : 'Nova entidade'}
              </h2>
              <div className="flex items-center gap-2">
                {editingEntityId && (
                  <button
                    onClick={removeEntity}
                    disabled={editingEntityId === 'personal' || (entityUsage.get(editingEntityId) || 0) > 0 || (entities || []).length <= 1}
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
                  Nome
                </label>
                <input className="input-field" value={entityName} onChange={(e) => setEntityName(e.target.value)} placeholder="Ex: Empresa X" />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Tipo
                </label>
                <select
                  className="input-field"
                  value={entityPersonType}
                  onChange={(e) => setEntityPersonType(e.target.value)}
                  disabled={editingEntityId === 'personal'}
                >
                  <option value="PJ">PJ</option>
                  <option value="PF" disabled={hasPfEntity && editingEntityId !== 'personal' && entityPersonType !== 'PF'}>PF</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Cor
                  </label>
                  <input type="color" className="input-field" value={entityColor} onChange={(e) => setEntityColor(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Ícone
                  </label>
                  <input className="input-field" value={entityIcon} onChange={(e) => setEntityIcon(e.target.value)} placeholder="Ex: 🏢" />
                </div>
              </div>

              {editingEntityId && (entityUsage.get(editingEntityId) || 0) > 0 && (
                <div className="text-xs px-3 py-2 rounded-xl" style={{ background: 'var(--surface-1)', color: 'var(--text-muted)' }}>
                  Não é possível excluir uma entidade com dados vinculados.
                </div>
              )}

              <button className="btn-primary text-sm" onClick={submitEntity}>
                {editingEntityId ? 'Salvar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isCostCenterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-xl rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {editingCostCenterId ? 'Editar centro de custo' : 'Novo centro de custo'}
              </h2>
              <div className="flex items-center gap-2">
                {editingCostCenterId && (
                  <button
                    onClick={removeCostCenter}
                    disabled={costCenterUsage.has(editingCostCenterId)}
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
                  Entidade PJ
                </label>
                <select
                  className="input-field"
                  value={costCenterEntityId}
                  onChange={(e) => setCostCenterEntityId(e.target.value)}
                  disabled={Boolean(editingCostCenterId)}
                >
                  <option value="">Selecione</option>
                  {pjEntities.map(ent => (
                    <option key={ent.id} value={ent.id}>{ent.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Nome
                </label>
                <input className="input-field" value={costCenterName} onChange={(e) => setCostCenterName(e.target.value)} placeholder="Ex: Operação" />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Cor
                </label>
                <input type="color" className="input-field" value={costCenterColor} onChange={(e) => setCostCenterColor(e.target.value)} />
              </div>

              {editingCostCenterId && costCenterUsage.has(editingCostCenterId) && (
                <div className="text-xs px-3 py-2 rounded-xl" style={{ background: 'var(--surface-1)', color: 'var(--text-muted)' }}>
                  Não é possível excluir um centro de custo com dados vinculados.
                </div>
              )}

              <button className="btn-primary text-sm" onClick={submitCostCenter}>
                {editingCostCenterId ? 'Salvar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isUserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-xl rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {editingUserId ? 'Editar usuário' : 'Novo usuário'}
              </h2>
              <div className="flex items-center gap-2">
                {editingUserId && (
                  <button
                    onClick={removeUser}
                    disabled={editingUserRole === 'owner'}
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
                  Nome
                </label>
                <input className="input-field" value={userName} onChange={(e) => setUserName(e.target.value)} placeholder="Ex: Sócio" />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Email
                </label>
                <input className="input-field" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} placeholder="socio@email.com" />
              </div>

              <div className="text-sm font-semibold flex items-center justify-between" style={{ color: 'var(--text-primary)' }}>
                <span>Acessos por entidade</span>
                {editingUserRole === 'owner' && (
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-500">
                    Acesso Total (Dono)
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2">
                {(entities || []).map((e) => (
                  <div key={e.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'var(--surface-1)' }}>
                    <span className="text-lg">{e.icon}</span>
                    <span className="text-sm font-medium flex-1" style={{ color: 'var(--text-primary)' }}>{e.name}</span>
                    <select
                      className="input-field text-sm disabled:opacity-50"
                      value={editingUserRole === 'owner' ? 'editor' : (userAccess?.[e.id] || '')}
                      disabled={editingUserRole === 'owner'}
                      onChange={(ev) => {
                        const value = ev.target.value || ''
                        setUserAccess(prev => ({ ...(prev || {}), [e.id]: value }))
                      }}
                    >
                      <option value="">Sem acesso</option>
                      <option value="viewer">Visualizar</option>
                      <option value="editor">Editar</option>
                    </select>
                  </div>
                ))}
              </div>

              <button className="btn-primary text-sm" onClick={submitUser}>
                {editingUserId ? 'Salvar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isCloudResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-xl rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Zerar cofre cloud</h2>
              <button onClick={closeModal} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                <X size={20} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Isso apaga todos os dados do usuário atual no cloud e reinicia do zero. Use apenas se tiver certeza.
            </p>
            {cloudResetError && (
              <div className="mt-4 p-3 rounded-xl" style={{ background: 'rgba(255,71,87,0.12)', color: '#FF4757' }}>
                {cloudResetError}
              </div>
            )}
            <div className="flex gap-3 mt-6">
              <button className="btn-secondary text-sm flex-1" onClick={closeModal} disabled={cloudResetBusy}>Cancelar</button>
              <button
                className="text-sm flex-1 px-4 py-2 rounded-xl transition-colors disabled:opacity-50"
                style={{ background: 'rgba(255,71,87,0.14)', color: '#FF4757' }}
                disabled={cloudResetBusy}
                onClick={async () => {
                  setCloudResetError('')
                  setCloudResetBusy(true)
                  const res = await cloudResetCurrentUser()
                  if (!res?.ok) {
                    setCloudResetError(res?.error || 'Falha ao zerar o cofre cloud.')
                    setCloudResetBusy(false)
                    return
                  }
                  setCloudResetBusy(false)
                  closeModal()
                }}
              >
                {cloudResetBusy ? 'Zerando...' : 'Zerar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-xl rounded-3xl p-6 animate-scale-in shadow-modal"
            style={{ background: 'var(--surface-0)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Restaurar padrão</h2>
              <button onClick={closeModal} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                <X size={20} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Isso vai restaurar os dados iniciais do sistema. Um backup antes é recomendado.
            </p>
            <div className="flex gap-3 mt-6">
              <button className="btn-secondary text-sm flex-1" onClick={closeModal}>Cancelar</button>
              <button
                className="text-sm flex-1 px-4 py-2 rounded-xl transition-colors"
                style={{ background: 'rgba(255,71,87,0.14)', color: '#FF4757' }}
                onClick={() => {
                  resetAppData()
                  closeModal()
                }}
              >
                Restaurar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
