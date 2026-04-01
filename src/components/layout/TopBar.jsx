import { useApp } from '../../contexts/AppContext'
import { Search, Bell, Sun, Moon, Plus, ChevronDown, Check, User, Settings, LogOut } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export default function TopBar() {
  const {
    activeEntity,
    setActiveEntity,
    isDark,
    toggleTheme,
    sidebarOpen,
    openModal,
    entities,
    users,
    currentUser,
    setCurrentUser,
    profile,
    notificationsFeed,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
  } = useApp()
  const [entityDropdown, setEntityDropdown] = useState(false)
  const dropdownRef = useRef(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const notificationsRef = useRef(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef(null)
  const navigate = useNavigate()

  const hasEntities = (entities || []).length > 0
  const pjEntities = (entities || []).filter(e => e.personType === 'PJ')
  const canSelectAll = pjEntities.length > 1
  const fallbackEntityId = pjEntities[0]?.id || entities[0]?.id || 'none'
  const safeActiveEntity = !hasEntities
    ? 'none'
    : (activeEntity === 'all' && !canSelectAll
      ? fallbackEntityId
      : (activeEntity || fallbackEntityId))

  const currentEntity = safeActiveEntity === 'all'
    ? { id: 'all', name: 'Consolidado', icon: '🌐', color: '#6C3AFF' }
    : (entities.find(e => e.id === safeActiveEntity) || entities[0] || { id: 'none', name: 'Sem entidades', icon: '➕', color: '#6C3AFF' })

  const avatarText = (profile?.name || 'U').trim().slice(0, 1).toUpperCase()

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setEntityDropdown(false)
      }
      if (notificationsRef.current && !notificationsRef.current.contains(e.target)) {
        setNotificationsOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const visibleNotifications = (notificationsFeed || []).slice(0, 10)
  const hasUnread = (unreadNotificationsCount || 0) > 0

  return (
    <header
      className="fixed top-0 right-0 h-16 z-30 flex items-center justify-between px-6 transition-all duration-300"
      style={{
        left: sidebarOpen ? 260 : 72,
        background: 'var(--surface-0)',
        borderBottom: '1px solid var(--border-default)',
      }}
    >
      {/* Left: Entity Selector */}
      <div className="flex items-center gap-4">
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => {
              if (!hasEntities) {
                navigate('/configuracoes')
                openModal('settings-entity', { mode: 'create' })
                return
              }
              setEntityDropdown(!entityDropdown)
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all duration-200 hover:bg-[var(--surface-2)]"
          >
            <span className="text-lg">{currentEntity.icon}</span>
            <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
              {currentEntity.name}
            </span>
            {hasEntities && (
              <ChevronDown size={16} style={{ color: 'var(--text-muted)' }} />
            )}
          </button>

          {entityDropdown && hasEntities && (
            <div
              className="absolute top-full left-0 mt-2 py-2 rounded-2xl shadow-modal min-w-[220px] animate-scale-in"
              style={{ background: 'var(--surface-0)', border: '1px solid var(--border-default)' }}
            >
              {/* All entities option */}
              {canSelectAll && (
                <>
                  <button
                    onClick={() => { setActiveEntity('all'); setEntityDropdown(false) }}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${activeEntity === 'all' ? 'bg-[var(--surface-2)]' : 'hover:bg-[var(--surface-1)]'}`}
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span className="text-lg">🌐</span>
                    <div className="text-left">
                      <p className="font-medium">Consolidado</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Todas as empresas</p>
                    </div>
                  </button>

                  <div className="mx-3 my-1 h-px" style={{ background: 'var(--border-default)' }} />
                </>
              )}

              {entities.map(entity => (
                <button
                  key={entity.id}
                  onClick={() => { setActiveEntity(entity.id); setEntityDropdown(false) }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${activeEntity === entity.id ? 'bg-[var(--surface-2)]' : 'hover:bg-[var(--surface-1)]'}`}
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span className="text-lg">{entity.icon}</span>
                  <span className="font-medium">{entity.name}</span>
                  {activeEntity === entity.id && (
                    <div className="ml-auto w-2 h-2 rounded-full" style={{ background: entity.color }} />
                  )}
                </button>
              ))}

              <div className="mx-3 my-1 h-px" style={{ background: 'var(--border-default)' }} />

              <button
                onClick={() => {
                  setEntityDropdown(false)
                  navigate('/configuracoes')
                  openModal('settings-entity', { mode: 'create' })
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-[var(--surface-1)]"
                style={{ color: 'var(--text-muted)' }}
              >
                <Plus size={18} />
                <span>Nova entidade</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right: Search, Notifications, Theme */}
      <div className="flex items-center gap-2">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Buscar..."
            className="input-field pl-9 pr-4 py-2 w-56 text-sm"
          />
        </div>

        {/* Notifications */}
        <div className="relative" ref={notificationsRef}>
          <button
            onClick={() => setNotificationsOpen(v => !v)}
            className="relative p-2.5 rounded-xl transition-colors hover:bg-[var(--surface-2)]"
          >
            <Bell size={20} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} />
            {hasUnread && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-accent-red rounded-full border-2" style={{ borderColor: 'var(--surface-0)' }} />
            )}
          </button>

          {notificationsOpen && (
            <div
              className="absolute top-full right-0 mt-2 rounded-2xl shadow-modal w-[360px] animate-scale-in overflow-hidden"
              style={{ background: 'var(--surface-0)', border: '1px solid var(--border-default)' }}
            >
              <div className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Notificações</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {hasUnread ? `${unreadNotificationsCount} não lidas` : 'Tudo em dia'}
                  </p>
                </div>
                {hasUnread && (
                  <button
                    onClick={() => markAllNotificationsRead()}
                    className="text-xs font-semibold px-2 py-1 rounded-lg transition-colors hover:bg-[var(--surface-2)]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Marcar tudo
                  </button>
                )}
              </div>

              <div className="max-h-[380px] overflow-y-auto">
                {visibleNotifications.length === 0 ? (
                  <div className="px-4 py-6 text-sm" style={{ color: 'var(--text-muted)' }}>
                    Nenhuma notificação no momento.
                  </div>
                ) : (
                  visibleNotifications.map((n) => (
                    <button
                      key={n.id}
                      className="w-full text-left px-4 py-3 transition-colors hover:bg-[var(--surface-1)]"
                      style={{ opacity: n.read ? 0.72 : 1 }}
                      onClick={() => {
                        markNotificationRead(n.id)
                        setNotificationsOpen(false)
                        if (n.entityId && n.entityId !== 'all') setActiveEntity(n.entityId)
                        if (n.path) navigate(n.path)
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ background: n.read ? 'var(--surface-1)' : 'rgba(108,58,255,0.12)' }}
                        >
                          <Check size={16} style={{ color: n.read ? 'var(--text-muted)' : '#6C3AFF' }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{n.title}</p>
                          <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--text-muted)' }}>{n.subtitle}</p>
                          <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                            {n.dateLabel}
                          </p>
                        </div>
                        {!n.read && (
                          <div className="w-2 h-2 rounded-full flex-shrink-0 mt-2" style={{ background: '#6C3AFF' }} />
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-xl transition-colors hover:bg-[var(--surface-2)]"
        >
          {isDark ? (
            <Sun size={20} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} />
          ) : (
            <Moon size={20} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} />
          )}
        </button>

        {/* Avatar */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setProfileOpen(v => !v)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white ml-1"
            style={{ background: 'var(--brand-gradient)' }}
          >
            {avatarText}
          </button>

          {profileOpen && (
            <div
              className="absolute top-full right-0 mt-2 rounded-2xl shadow-modal w-[260px] animate-scale-in overflow-hidden"
              style={{ background: 'var(--surface-0)', border: '1px solid var(--border-default)' }}
            >
              <div className="px-4 py-3">
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {profile?.name || 'Usuário'}
                </p>
                <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                  {profile?.email || ''}
                </p>
              </div>

              <div className="mx-3 h-px" style={{ background: 'var(--border-default)' }} />

              <button
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-[var(--surface-1)]"
                style={{ color: 'var(--text-primary)' }}
                onClick={() => {
                  setProfileOpen(false)
                  openModal('settings-profile')
                  navigate('/configuracoes')
                }}
              >
                <User size={18} style={{ color: 'var(--text-muted)' }} />
                <span>Meu perfil</span>
              </button>

              <button
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-[var(--surface-1)]"
                style={{ color: 'var(--text-primary)' }}
                onClick={() => {
                  setProfileOpen(false)
                  navigate('/configuracoes')
                }}
              >
                <Settings size={18} style={{ color: 'var(--text-muted)' }} />
                <span>Configurações</span>
              </button>

              {(users || []).length > 1 && (
                <>
                  <div className="mx-3 h-px" style={{ background: 'var(--border-default)' }} />
                  <div className="px-4 pt-3 pb-1">
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      Trocar usuário
                    </p>
                  </div>
                  {(users || []).map(u => (
                    <button
                      key={u.id}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${u.id === currentUser?.id ? 'bg-[var(--surface-2)]' : 'hover:bg-[var(--surface-1)]'}`}
                      style={{ color: 'var(--text-primary)' }}
                      onClick={() => {
                        setCurrentUser(u.id)
                        setProfileOpen(false)
                      }}
                    >
                      <span className="text-lg">👤</span>
                      <div className="text-left min-w-0 flex-1">
                        <p className="font-medium truncate">{u.name}</p>
                        <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{u.email}</p>
                      </div>
                      {u.id === currentUser?.id && (
                        <Check size={16} style={{ color: 'var(--text-muted)' }} />
                      )}
                    </button>
                  ))}
                </>
              )}

              <div className="mx-3 h-px" style={{ background: 'var(--border-default)' }} />
              
              <button
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-red-500/10 text-red-500"
                onClick={() => {
                  setProfileOpen(false)
                  logout()
                }}
              >
                <LogOut size={18} />
                <span>Sair do sistema</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
