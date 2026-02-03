import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LoginForm } from '@/components/auth/LoginForm'
import { useAuth } from '@/hooks/useAuth'
import { Wrench, Shield, CheckCircle2 } from 'lucide-react'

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
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0c] overflow-hidden p-4 md:p-8">
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] bg-cyan-600/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-[1200px] mx-auto flex flex-col md:flex-row items-center justify-center gap-12 lg:gap-20 relative z-10">
        
        {/* Left Side: Branding & Info */}
        <div className="hidden md:flex md:w-1/2 flex-col justify-center space-y-8 max-w-[500px]">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium w-fit">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            Plataforma SaaS v2.0
          </div>
          
          <div className="space-y-4">
            <h1 className="text-5xl lg:text-7xl font-extrabold text-white tracking-tight leading-tight">
              Gestiona tu taller <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">
                al siguiente nivel.
              </span>
            </h1>
            <p className="text-xl text-slate-400 max-w-lg leading-relaxed">
              La solución definitiva para el control de órdenes, inventario y facturación de talleres mecánicos profesionales.
            </p>
          </div>

          <div className="space-y-4 pt-4">
            {[
              'Multi-taller y Gestión de Personal',
              'Control de Órdenes en Tiempo Real',
              'Inventario Inteligente de Repuestos',
              'Reportes Financieros Avanzados'
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-3 text-slate-300">
                <div className="flex-shrink-0 h-6 w-6 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <CheckCircle2 className="h-4 w-4 text-blue-400" />
                </div>
                <span className="text-lg">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="w-full md:w-[440px] flex flex-col items-center justify-center relative">
          <div className="md:hidden text-center mb-10">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-blue-600 p-3 rounded-2xl shadow-xl shadow-blue-600/20">
                <Wrench className="h-8 w-8 text-white" />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight">Taller Mecánico</h2>
          </div>

          <div className="w-full bg-slate-900/40 backdrop-blur-xl rounded-3xl border border-slate-800/50 p-1 shadow-2xl">
            <LoginForm onSuccess={handleAuthSuccess} />
          </div>

          {/* Security Footer */}
          <div className="mt-8">
            <div className="flex items-center justify-center gap-2 text-slate-500 mb-2">
              <Shield className="h-4 w-4" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Seguridad de Nivel Empresarial</span>
            </div>
            <p className="text-[9px] text-slate-600 text-center uppercase tracking-widest leading-relaxed max-w-[300px] mx-auto">
              Conexión cifrada de 256 bits · Respaldos automáticos · Protección de datos biométrica
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}

export default AuthPage
