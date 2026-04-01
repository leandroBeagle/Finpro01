import { useState, useMemo } from 'react'
import { useApp } from '../contexts/AppContext'
import { 
  Users, Plus, Search, Filter, Mail, Phone, 
  FileText, Trash2, Edit2, Building2, User,
  ArrowUpRight, ArrowDownLeft, MoreVertical, X
} from 'lucide-react'
import { EmptyState, SectionHeader } from '../components/ui/Components'
import { formatCurrency } from '../data/mockData'

export default function Contacts() {
  const { 
    activeEntity, 
    entities, 
    contacts, 
    addContact, 
    updateContact, 
    deleteContact,
    transactions,
    bills,
    receivables
  } = useApp()

  const [searchTerm, setSearchSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [editingContact, setEditingBudget] = useState(null)

  // Modal form state
  const [modalName, setModalName] = useState('')
  const [modalType, setModalType] = useState('supplier')
  const [modalDocument, setModalDocument] = useState('')
  const [modalEmail, setModalEmail] = useState('')
  const [modalPhone, setModalPhone] = useState('')
  const [modalEntityId, setModalEntityId] = useState('all')

  const isPJContext = useMemo(() => {
    if (activeEntity === 'all') return true
    const ent = entities.find(e => e.id === activeEntity)
    return ent?.personType === 'PJ'
  }, [activeEntity, entities])

  const filteredContacts = useMemo(() => {
    return contacts.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           c.document.includes(searchTerm) ||
                           c.email.toLowerCase().includes(searchTerm.toLowerCase())
      
      const matchesType = filterType === 'all' || c.type === filterType || c.type === 'both'
      
      const matchesEntity = activeEntity === 'all' || c.entityId === activeEntity || c.entityId === 'all'
      
      return matchesSearch && matchesType && matchesEntity
    })
  }, [contacts, searchTerm, filterType, activeEntity])

  const handleOpenModal = (contact = null) => {
    if (contact) {
      setEditingBudget(contact)
      setModalName(contact.name)
      setModalType(contact.type)
      setModalDocument(contact.document)
      setModalEmail(contact.email)
      setModalPhone(contact.phone)
      setModalEntityId(contact.entityId)
    } else {
      setEditingBudget(null)
      setModalName('')
      setModalType('supplier')
      setModalDocument('')
      setModalEmail('')
      setModalPhone('')
      setModalEntityId(activeEntity)
    }
    setShowModal(true)
  }

  const handleSaveContact = () => {
    const payload = {
      name: modalName,
      type: modalType,
      document: modalDocument,
      email: modalEmail,
      phone: modalPhone,
      entityId: modalEntityId
    }

    if (editingContact) {
      updateContact(editingContact.id, payload)
    } else {
      addContact(payload)
    }
    setShowModal(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Contatos</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Gestão de clientes e fornecedores para sua empresa e vida pessoal.
          </p>
        </div>

        <button className="btn-primary flex items-center gap-2" onClick={() => handleOpenModal()}>
          <Plus size={18} /> Novo Contato
        </button>
      </div>

      <div className="glass-card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2" size={18} style={{ color: 'var(--text-muted)' }} />
            <input 
              type="text"
              placeholder="Buscar por nome, documento ou e-mail..."
              className="input-field pl-10"
              value={searchTerm}
              onChange={(e) => setSearchSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={18} style={{ color: 'var(--text-muted)' }} />
            <select 
              className="input-field min-w-[150px]"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">Todos os tipos</option>
              <option value="supplier">Fornecedores</option>
              <option value="client">Clientes</option>
              <option value="both">Ambos</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredContacts.length === 0 ? (
          <div className="col-span-full py-12 glass-card">
            <EmptyState 
              icon={Users}
              title="Nenhum contato encontrado"
              description="Tente ajustar sua busca ou crie um novo contato."
            />
          </div>
        ) : (
          filteredContacts.map(contact => (
            <div key={contact.id} className="glass-card p-5 hover:shadow-lg transition-all group">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl" style={{ background: 'var(--surface-2)' }}>
                    {contact.type === 'client' ? '🤝' : (contact.type === 'supplier' ? '📦' : '🏢')}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{contact.name}</h3>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        contact.type === 'client' ? 'bg-emerald-500/10 text-emerald-500' : 
                        (contact.type === 'supplier' ? 'bg-amber-500/10 text-amber-500' : 'bg-brand-500/10 text-brand-500')
                      }`}>
                        {contact.type === 'client' ? 'Cliente' : (contact.type === 'supplier' ? 'Fornecedor' : 'Ambos')}
                      </span>
                      {contact.document && (
                        <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                          {contact.document}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleOpenModal(contact)} className="p-2 hover:bg-[var(--surface-2)] rounded-xl text-brand-500">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={() => deleteContact(contact.id)} className="p-2 hover:bg-[var(--surface-2)] rounded-xl text-[#FF4757]">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                {contact.email && (
                  <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <Mail size={14} style={{ color: 'var(--text-muted)' }} />
                    {contact.email}
                  </div>
                )}
                {contact.phone && (
                  <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <Phone size={14} style={{ color: 'var(--text-muted)' }} />
                    {contact.phone}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[var(--border-default)] flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <Building2 size={12} style={{ color: 'var(--text-muted)' }} />
                  <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                    {contact.entityId === 'all' ? 'Todas as entidades' : entities.find(e => e.id === contact.entityId)?.name || 'Entidade'}
                  </span>
                </div>
                {/* Future: Quick links to filtered transactions */}
                <button className="text-[10px] font-bold text-brand-500 hover:underline flex items-center gap-1 uppercase">
                  Ver Histórico <MoreVertical size={10} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-fade-in" onClick={() => setShowModal(false)} />
          <div className="relative w-full max-w-md rounded-3xl p-8 bg-[var(--surface-0)] shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {editingContact ? 'Editar Contato' : 'Novo Contato'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl hover:bg-[var(--surface-2)] transition-colors">
                <X size={20} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Nome / Razão Social
                </label>
                <input 
                  type="text"
                  className="input-field"
                  placeholder="Nome do contato"
                  value={modalName}
                  onChange={(e) => setModalName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Tipo
                  </label>
                  <select 
                    className="input-field"
                    value={modalType}
                    onChange={(e) => setModalType(e.target.value)}
                  >
                    <option value="supplier">Fornecedor</option>
                    <option value="client">Cliente</option>
                    <option value="both">Ambos</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    CPF / CNPJ
                  </label>
                  <input 
                    type="text"
                    className="input-field font-mono"
                    placeholder="00.000.000/0000-00"
                    value={modalDocument}
                    onChange={(e) => setModalDocument(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  E-mail
                </label>
                <input 
                  type="email"
                  className="input-field"
                  placeholder="email@exemplo.com"
                  value={modalEmail}
                  onChange={(e) => setModalEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                  Telefone / WhatsApp
                </label>
                <input 
                  type="text"
                  className="input-field"
                  placeholder="(00) 00000-0000"
                  value={modalPhone}
                  onChange={(e) => setModalPhone(e.target.value)}
                />
              </div>

              {activeEntity === 'all' && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                    Vincular a
                  </label>
                  <select 
                    className="input-field"
                    value={modalEntityId}
                    onChange={(e) => setModalEntityId(e.target.value)}
                  >
                    <option value="all">Todas as Entidades</option>
                    {entities.map(e => (
                      <option key={e.id} value={e.id}>{e.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <button 
                className="btn-primary w-full py-3.5 mt-4"
                disabled={!modalName}
                onClick={handleSaveContact}
              >
                {editingContact ? 'Salvar Alterações' : 'Criar Contato'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
