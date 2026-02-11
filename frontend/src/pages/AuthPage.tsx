import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LoginForm } from '@/components/auth/LoginForm'
import { useAuth } from '@/hooks/useAuth'
import { Wrench, Shield, CheckCircle2 } from 'lucide-react'
import { InteractiveParticles } from '@/components/ui/InteractiveParticles'

export const AuthPage: React.FC = () => {
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user && !loading) {
      navigate('/dashboard')
    }
  }, [user, loading, navigate])

  const handleAuthSuccess = () => {
    navigate('/dashboard')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0c]">
        <div className="text-center">
          <div className="relative">
            <div className="h-16 w-16 rounded-full border-t-2 border-blue-500 animate-spin mx-auto mb-4"></div>
            <Wrench className="h-6 w-6 text-blue-500 absolute top-5 left-1/2 -translate-x-1/2 animate-pulse" />
          </div>
          <p className="text-slate-400 font-medium tracking-wide">Iniciando plataforma...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0c] overflow-hidden p-6 md:p-12 relative">
      <InteractiveParticles />

      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] bg-cyan-600/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Main Container - Balanced for large screens (not too wide) */}
      <div className="w-full max-w-[1400px] mx-auto flex flex-col lg:flex-row items-center justify-between gap-16 lg:gap-32 relative z-10">

        {/* Left Side: Branding & Info */}
        <div className="hidden lg:flex lg:w-3/5 flex-col justify-center space-y-10 pl-4 lg:pl-0">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-semibold tracking-wide w-fit">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
            </span>
            Plataforma SaaS v2.0
          </div>

          <div className="space-y-6">
            <h1 className="text-5xl lg:text-7xl font-extrabold text-white tracking-tight leading-tight">
              Gestiona tu taller <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-blue-300 to-cyan-300">
                al siguiente nivel.
              </span>
            </h1>
            <p className="text-xl lg:text-2xl text-slate-400 max-w-2xl leading-relaxed font-light">
              La solución definitiva para el control de órdenes, inventario y facturación de talleres mecánicos profesionales.
            </p>
          </div>

          <div className="space-y-5 pt-6">
            {[
              'Multi-taller y Gestión de Personal',
              'Control de Órdenes en Tiempo Real',
              'Inventario Inteligente de Repuestos',
              'Reportes Financieros Avanzados'
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-4 text-slate-300 group">
                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-500/10 border border-blue-500/20 group-hover:bg-blue-500/20 group-hover:border-blue-400/40 transition-colors flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-blue-400 group-hover:text-blue-300" />
                </div>
                <span className="text-xl font-medium tracking-wide text-slate-300 group-hover:text-white transition-colors">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: Login Form - Restored standard width */}
        <div className="w-full lg:w-[460px] flex flex-col items-center justify-center relative">
          <div className="lg:hidden text-center mb-10">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-blue-600 p-3 rounded-2xl shadow-xl shadow-blue-600/20">
                <Wrench className="h-8 w-8 text-white" />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight">Taller Mecánico</h2>
          </div>

          <div className="w-full bg-neutral-950/60 backdrop-blur-2xl rounded-[2.5rem] border border-neutral-900/60 p-2 shadow-2xl lg:shadow-[0_0_80px_-20px_rgba(37,99,235,0.25)]">
            <LoginForm onSuccess={handleAuthSuccess} />
          </div>

          {/* Security Footer */}
          <div className="mt-10">
            <div className="flex items-center justify-center gap-2 text-slate-500 mb-3 hover:text-blue-400 transition-colors cursor-help">
              <Shield className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-[0.25em]">Seguridad de Nivel Empresarial</span>
            </div>
            <p className="text-[10px] text-slate-600 text-center uppercase tracking-widest leading-relaxed max-w-[320px] mx-auto opacity-70">
              Conexión cifrada de 256 bits · Respaldos automáticos · Protección biométrica
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}

export default AuthPage
