import { useEffect, useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { Lock, Mail, Eye, EyeOff, ShieldCheck, ArrowRight } from 'lucide-react'

import { useNavigate } from 'react-router-dom'

export default function Login() {
  const { loginLocal, cloudConfigured, cloudSession, cloudLogin, cloudSignup, cloudUnlock, cloudOnly } = useApp()
  const navigate = useNavigate()
  const [mode, setMode] = useState(() => (cloudConfigured || cloudOnly ? 'cloud' : 'local'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (mode !== 'cloud') return
    const sessionEmail = cloudSession?.user?.email || ''
    if (!email && sessionEmail) setEmail(sessionEmail)
  }, [cloudSession?.user?.email, email, mode])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      if ((mode === 'cloud' || cloudOnly) && cloudConfigured) {
        const res = cloudSession ? await cloudUnlock(password) : await cloudLogin(email, password)
        if (!res?.ok) {
          setError(res?.error || 'Não foi possível entrar.')
          setIsLoading(false)
          return
        }
        navigate('/')
        return
      }

      if (cloudOnly && !cloudConfigured) {
        setError('Cloud não configurado neste ambiente.')
        setIsLoading(false)
        return
      }

      const success = loginLocal(email, password)
      if (!success) {
        setError('E-mail ou senha incorretos.')
        setIsLoading(false)
        return
      }
      navigate('/')
    } catch {
      setError('Falha ao entrar. Tente novamente.')
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-zinc-50 dark:bg-zinc-950">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-brand-500/5 blur-[120px]" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] rounded-full bg-brand-500/10 blur-[120px]" />
      </div>

      <div className="w-full max-w-[420px] animate-scale-in">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-brand-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-brand-500/20 rotate-3 hover:rotate-0 transition-transform duration-300">
            <ShieldCheck size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-900 dark:text-white mb-2">
            FinPro <span className="text-brand-500">.</span>
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium">
            Gestão financeira profissional e segura.
          </p>
        </div>

        <div className="glass-card p-8 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            {cloudConfigured && !cloudOnly && (
              <div className="flex gap-2 p-1 rounded-2xl" style={{ background: 'var(--surface-1)' }}>
                <button
                  type="button"
                  className="flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all"
                  style={{ background: mode === 'cloud' ? 'var(--surface-0)' : 'transparent', color: mode === 'cloud' ? 'var(--text-primary)' : 'var(--text-muted)' }}
                  onClick={() => setMode('cloud')}
                >
                  Cloud (Recomendado)
                </button>
                <button
                  type="button"
                  className="flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all"
                  style={{ background: mode === 'local' ? 'var(--surface-0)' : 'transparent', color: mode === 'local' ? 'var(--text-primary)' : 'var(--text-muted)' }}
                  onClick={() => setMode('local')}
                >
                  Local
                </button>
              </div>
            )}
            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-2 block ml-1">
                E-mail de acesso
              </label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-brand-500 transition-colors">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  required
                  className="w-full h-12 pl-11 pr-4 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border-2 border-transparent focus:border-brand-500 focus:bg-white dark:focus:bg-zinc-800 transition-all outline-none text-sm font-medium"
                  placeholder="exemplo@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-2 block ml-1">
                Senha mestra
              </label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-brand-500 transition-colors">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  className="w-full h-12 pl-11 pr-12 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border-2 border-transparent focus:border-brand-500 focus:bg-white dark:focus:bg-zinc-800 transition-all outline-none text-sm font-medium"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-bold text-center animate-shake">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-13 bg-brand-500 hover:bg-brand-600 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 text-white rounded-2xl font-bold transition-all shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 group"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Entrar no Sistema
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>

            {mode === 'cloud' && cloudConfigured && !cloudSession && (
              <button
                type="button"
                disabled={isLoading}
                className="w-full h-12 rounded-2xl font-bold transition-all border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                style={{ color: 'var(--text-primary)' }}
                onClick={async () => {
                  setError('')
                  setIsLoading(true)
                  const res = await cloudSignup(email, password)
                  if (!res?.ok) {
                    setError(res?.error || 'Não foi possível criar a conta.')
                    setIsLoading(false)
                    return
                  }
                  navigate('/')
                }}
              >
                Criar conta cloud
              </button>
            )}
          </form>

          <div className="mt-8 pt-6 border-t border-zinc-100 dark:border-zinc-800 text-center">
            <p className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-bold">
              Seus dados são protegidos com criptografia ponta-a-ponta
            </p>
          </div>
        </div>
        
        {!cloudConfigured && (
          <p className="mt-8 text-center text-xs text-zinc-400 dark:text-zinc-600">
            Dica: Use <span className="font-bold text-zinc-500">leandro@email.com</span> e senha <span className="font-bold text-zinc-500">123</span>
          </p>
        )}
      </div>
    </div>
  )
}
