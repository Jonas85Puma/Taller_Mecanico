
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarTrigger } from '@/components/ui/sidebar'
import { SidebarProvider } from '@/components/ui/sidebar-context'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Settings, Wrench, LogOut, Moon, Sun, Building2 } from 'lucide-react'
import { menuItems } from '@/utils/menu-items'
import type { MenuItem } from '@/utils/menu-items'
import { useTheme } from '@/hooks/useTheme'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { NotificationsDropdown } from './NotificationsDropdown'

import { TermsAndConditionsModal, TERMS_VERSION } from '@/components/modals/TermsAndConditionsModal'
import { useEffect, useState, useRef } from 'react'

interface DashboardLayoutProps {
  children: ReactNode
}


export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, signOut, perfil } = useAuth(); // Use global perfil from context
  const location = useLocation();
  const [showTerms, setShowTerms] = useState(false);
  const termsCheckedRef = useRef(false); // Guard to check only once

  useEffect(() => {
    // Only check terms ONCE and only when we have the profile from context
    if (termsCheckedRef.current || !perfil) {
      return;
    }

    termsCheckedRef.current = true;

    // Use the global profile directly - no fetch needed
    const meta = perfil.metadata as any;
    if (!meta?.terms_accepted || meta.terms_accepted.version !== TERMS_VERSION) {
      setShowTerms(true);
    }
  }, [perfil]);

  return (
    <SidebarProvider>
      <TermsAndConditionsModal isOpen={showTerms} onAccept={() => setShowTerms(false)} />
      <div className={cn(
        "flex min-h-screen w-full transition-colors duration-300",
        theme === 'dark' ? "bg-[#000000] text-slate-200" : "bg-slate-50 text-slate-900"
      )}>
        <Sidebar className={cn(
          "border-r transition-colors duration-300 dashboard-sidebar",
          theme === 'dark' ? "border-neutral-800/50 bg-[#0a0a0a]" : "border-slate-200 bg-white"
        )}>
          <SidebarHeader className="px-6 py-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-600 shadow-lg shadow-blue-600/20">
                <Wrench className="h-5 w-5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className={cn(
                  "text-lg font-bold tracking-tight",
                  theme === 'dark' ? "text-white" : "text-slate-900"
                )}>TallerPro</span>
                <span className="text-[10px] text-violet-400 font-bold uppercase tracking-widest">Enterprise</span>
              </div>
            </div>
          </SidebarHeader>

          <SidebarContent className="px-3">
            <SidebarGroup>
              <SidebarGroupLabel className="text-slate-500 text-[10px] uppercase tracking-widest font-bold mb-2 px-4">Navegación</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  {menuItems
                    .filter(item => {
                      if (!item.roles) return true; // Visible to all if no roles defined
                      return perfil?.rol && item.roles.includes(perfil.rol);
                    })
                    .map((item: MenuItem) => {
                      const isActive = location.pathname === item.href

                      return (
                        <SidebarMenuItem key={item.href}>
                          <SidebarMenuButton asChild>
                            <Link
                              to={item.href}
                              className={cn(
                                "flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-all duration-200 rounded-xl group whitespace-nowrap overflow-hidden",
                                isActive
                                  ? (theme === 'dark' ? "bg-violet-600/10 text-violet-400 border border-violet-500/20 shadow-sm" : "bg-violet-50 text-violet-700 border border-violet-100 shadow-sm")
                                  : (theme === 'dark' ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40" : "text-slate-600 hover:text-violet-900 hover:bg-violet-50/50")
                              )}
                            >
                              <item.icon className={cn(
                                "h-5 w-5 flex-shrink-0 transition-colors",
                                isActive
                                  ? (theme === 'dark' ? "text-violet-400" : "text-violet-600")
                                  : (theme === 'dark' ? "text-slate-500 group-hover:text-slate-300" : "text-slate-400 group-hover:text-violet-600")
                              )} />
                              <span className="flex-1 truncate">{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      )
                    })}</SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <div className="my-6 px-4">
              <Separator className={theme === 'dark' ? "bg-slate-800/50" : "bg-slate-200"} />
            </div>

            <SidebarGroup>
              <SidebarGroupLabel className="text-slate-500 text-[10px] uppercase tracking-widest font-bold mb-2 px-4">Sistema</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {perfil?.rol === 'super_admin' && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link
                          to="/organizaciones"
                          className={cn(
                            "flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-all duration-200 rounded-xl group",
                            location.pathname === '/organizaciones'
                              ? (theme === 'dark' ? "bg-violet-600/10 text-violet-400 border border-violet-500/20 shadow-sm" : "bg-violet-50 text-violet-700 border border-violet-100 shadow-sm")
                              : (theme === 'dark' ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40" : "text-slate-600 hover:text-violet-900 hover:bg-violet-50/50")
                          )}
                        >
                          <Building2 className={cn(
                            "h-5 w-5 transition-colors",
                            location.pathname === '/organizaciones'
                              ? (theme === 'dark' ? "text-violet-400" : "text-violet-600")
                              : (theme === 'dark' ? "text-slate-500 group-hover:text-slate-300" : "text-slate-400 group-hover:text-violet-600")
                          )} />
                          <span>Organizaciones</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link
                        to="/configuracion"
                        className={cn(
                          "flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-all duration-200 rounded-xl group",
                          location.pathname === '/configuracion'
                            ? (theme === 'dark' ? "bg-violet-600/10 text-violet-400 border border-violet-500/20 shadow-sm" : "bg-violet-50 text-violet-700 border border-violet-100 shadow-sm")
                            : (theme === 'dark' ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40" : "text-slate-600 hover:text-violet-900 hover:bg-violet-50/50")
                        )}
                      >
                        <Settings className={cn(
                          "h-5 w-5 transition-colors",
                          location.pathname === '/configuracion'
                            ? (theme === 'dark' ? "text-violet-400" : "text-violet-600")
                            : (theme === 'dark' ? "text-slate-500 group-hover:text-slate-300" : "text-slate-400 group-hover:text-violet-600")
                        )} />
                        <span>Configuración</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="p-4 mt-auto">
            <div className={cn(
              "p-4 rounded-2xl border transition-colors duration-300 flex items-center gap-3",
              theme === 'dark' ? "bg-neutral-900/50 border-neutral-800/50" : "bg-slate-50 border-slate-200"
            )}>
              <Avatar className={cn(
                "h-10 w-10 border-2",
                theme === 'dark' ? "border-neutral-900" : "border-white shadow-sm"
              )}>
                <AvatarFallback className="bg-blue-600 text-white font-bold text-xs">
                  {user?.user_metadata?.nombre ?
                    `${user.user_metadata.nombre.charAt(0)}${user.user_metadata.apellido?.charAt(0) || ''}`.toUpperCase() :
                    'JP'
                  }
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className={cn(
                  "text-xs font-bold truncate",
                  theme === 'dark' ? "text-white" : "text-slate-900"
                )}>
                  {user?.user_metadata?.nombre && user?.user_metadata?.apellido ?
                    `${user.user_metadata.nombre} ${user.user_metadata.apellido}` :
                    'Jonathan Puma'
                  }
                </p>
                <p className="text-[10px] text-slate-500 truncate font-medium">
                  {user?.email || 'pumajonathan@gmail.com'}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  "h-8 w-8 transition-all rounded-lg",
                  theme === 'dark' ? "text-slate-500 hover:text-red-400 hover:bg-red-400/10" : "text-slate-400 hover:text-red-600 hover:bg-red-50"
                )}
                onClick={signOut}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </SidebarFooter>
        </Sidebar>

        <div className={cn(
          "flex-1 flex flex-col h-screen overflow-hidden transition-colors duration-300",
          theme === 'dark' ? "bg-[#000000]" : "bg-slate-50"
        )}>
          <header className={cn(
            "h-14 flex-shrink-0 flex items-center justify-between px-4 md:px-6 border-b transition-colors duration-300",
            theme === 'dark' ? "border-neutral-800/50 bg-[#000000]" : "border-slate-200 bg-white"
          )}>
            <div className="flex items-center gap-4">
              <SidebarTrigger className={theme === 'dark' ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"} />
              <div className={cn("hidden md:block h-4 w-[1px]", theme === 'dark' ? "bg-neutral-900" : "bg-slate-200")} />
              <h2 className={cn(
                "text-sm font-semibold hidden md:block",
                theme === 'dark' ? "text-slate-200" : "text-slate-700"
              )}>
                {menuItems.find(item => item.href === location.pathname)?.title || 'Panel'}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className={cn(
                "flex items-center gap-1 p-1 rounded-lg border transition-colors",
                theme === 'dark' ? "bg-neutral-950/50 border-neutral-900" : "bg-slate-50 border-slate-200"
              )}>
                <Button variant="ghost" size="icon" onClick={toggleTheme} className={cn(
                  "h-8 w-8 rounded-md transition-colors",
                  theme === 'dark' ? "text-slate-400 hover:text-blue-400" : "text-slate-500 hover:text-blue-600"
                )}>
                  {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                </Button>
                <NotificationsDropdown />
              </div>

              <div className={cn(
                "hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg border transition-colors",
                theme === 'dark' ? "bg-green-500/10 border-green-500/20 text-green-500" : "bg-green-50 border-green-100 text-green-600"
              )}>
                <span className={cn("h-1.5 w-1.5 rounded-full animate-pulse", theme === 'dark' ? "bg-green-500" : "bg-green-600")} />
                <span className="text-[10px] font-bold uppercase tracking-widest">En línea</span>
              </div>
            </div>
          </header>

          <main className="flex-1 relative overflow-y-auto p-4 md:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}