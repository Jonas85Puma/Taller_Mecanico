import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Lock, CheckCircle2, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { InteractiveParticles } from '@/components/ui/InteractiveParticles';
import { validatePassword } from '@/utils/validations';
import { Alert, AlertDescription } from '@/components/ui/alert';

export const ResetPasswordPage: React.FC = () => {
    const navigate = useNavigate();
    const { toast } = useToast();

    // Form State
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // UI State
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [checkingSession, setCheckingSession] = useState(true);
    const [sessionError, setSessionError] = useState<string | null>(null);

    // Initial session check and event listener
    useEffect(() => {
        // Detect if this is a recovery link from the URL
        const isRecoveryHash = window.location.hash.includes('type=recovery');

        const checkSession = async () => {
            try {
                // 1. Check if we have an active session
                const { data: { session } } = await supabase.auth.getSession();

                if (session) {
                    // Valid session found
                    setSessionError(null);
                    setCheckingSession(false);
                } else {
                    // 2. If no session, wait a bit for the hash fragment to be processed
                    // If it's a recovery hash, we give it more time/priority
                    const waitTime = isRecoveryHash ? 3000 : 1500;

                    setTimeout(async () => {
                        const { data: { session: delayedSession } } = await supabase.auth.getSession();
                        if (!delayedSession) {
                            if (isRecoveryHash) {
                                setSessionError("El enlace ha expirado o es inválido. Por favor solicita uno nuevo.");
                                // CRITICAL: Clear any stale state so next attempt works
                                await supabase.auth.signOut();
                            } else {
                                setSessionError("No se detectó una sesión válida.");
                            }
                        }
                        setCheckingSession(false);
                    }, waitTime);
                }
            } catch (error) {
                console.error("Session check error:", error);
                setSessionError("Error verificando la sesión.");
                setCheckingSession(false);
                // Ensure clean slate on error
                supabase.auth.signOut();
            }
        };

        checkSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
                setSessionError(null);
                setCheckingSession(false);
            }
            if (event === 'SIGNED_OUT') {
                // If we signed out (e.g. due to error cleanup), don't necessarily show error unless we were expecting a session
                // But usually we just stay in error state if set
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            toast({ title: "Error", description: "Las contraseñas no coinciden.", variant: "destructive" });
            return;
        }

        if (!validatePassword(password)) {
            toast({ title: "Contraseña insegura", description: "Revisa los requisitos mínimos.", variant: "destructive" });
            return;
        }

        setLoading(true);
        try {
            // Re-check session just in case
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                throw new Error("La sesión expiró. Por favor solicita un nuevo enlace.");
            }

            const { error } = await supabase.auth.updateUser({
                password: password
            });

            if (error) throw error;

            setSuccess(true);
            setTimeout(() => {
                navigate('/auth');
            }, 3000);

        } catch (error: any) {
            console.error('Error resetting password:', error);
            const msg = error.message || "Error desconocido";
            toast({
                title: "Error",
                description: msg === "Auth session missing!" ? "Sesión no encontrada. El enlace expiró." : msg,
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    // Helper for password requirements checklist
    const requirements = [
        { label: "Mínimo 8 caracteres", test: (p: string) => p.length >= 8 },
        { label: "Una mayúscula", test: (p: string) => /[A-Z]/.test(p) },
        { label: "Un número", test: (p: string) => /[0-9]/.test(p) },
        { label: "Un carácter especial (!@#$%...)", test: (p: string) => /[!@#$%^&*(),.?":{}|<>]/.test(p) },
    ];

    if (checkingSession) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#0a0a0c]">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
                    <p className="text-slate-400">Verificando enlace...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0c] overflow-hidden p-6 relative">
            <InteractiveParticles />

            <Card className="w-full max-w-md bg-neutral-950/60 backdrop-blur-xl border-neutral-800 z-10 shadow-2xl">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold text-center text-white">Restablecer Contraseña</CardTitle>
                    <CardDescription className="text-center text-slate-400">
                        Ingresa tu nueva contraseña segura
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {sessionError ? (
                        <div className="text-center py-6 space-y-4">
                            <div className="flex justify-center">
                                <AlertTriangle className="h-10 w-10 text-amber-500" />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-lg font-medium text-white">Enlace inválido o expirado</h3>
                                <p className="text-sm text-slate-400">{sessionError}</p>
                            </div>
                            <Button onClick={() => navigate('/auth')} variant="secondary" className="w-full">
                                Volver al Inicio
                            </Button>
                        </div>
                    ) : success ? (
                        <div className="py-8 text-center space-y-4">
                            <div className="flex justify-center">
                                <div className="h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/20 animate-pulse">
                                    <CheckCircle2 className="h-8 w-8 text-green-500" />
                                </div>
                            </div>
                            <h3 className="text-xl font-medium text-white">¡Contraseña Actualizada!</h3>
                            <p className="text-slate-400">
                                Serás redirigido al login en unos segundos...
                            </p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div className="space-y-3">
                                <div className="space-y-2">
                                    <Label htmlFor="new-password">Nueva Contraseña</Label>
                                    <div className="relative group">
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                                        <Input
                                            id="new-password"
                                            type={showPassword ? "text" : "password"}
                                            placeholder="••••••••"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="bg-neutral-900 border-neutral-800 pl-10 pr-10 focus:ring-blue-500/20 focus:border-blue-500 text-white"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                        >
                                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                </div>

                                {/* Password Strength Visualizer */}
                                {password && (
                                    <div className="grid grid-cols-2 gap-2 p-3 bg-neutral-900/50 rounded-lg border border-neutral-800">
                                        {requirements.map((req, i) => {
                                            const met = req.test(password);
                                            return (
                                                <div key={i} className={`flex items-center gap-1.5 text-xs ${met ? 'text-green-400' : 'text-slate-500'}`}>
                                                    <div className={`h-1.5 w-1.5 rounded-full ${met ? 'bg-green-500' : 'bg-slate-600'}`} />
                                                    <span>{req.label}</span>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}

                                <div className="space-y-2 pt-1">
                                    <Label htmlFor="confirm-password">Confirmar Contraseña</Label>
                                    <div className="relative group">
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                                        <Input
                                            id="confirm-password"
                                            type={showConfirmPassword ? "text" : "password"}
                                            placeholder="••••••••"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            className={`bg-neutral-900 border-neutral-800 pl-10 pr-10 focus:ring-blue-500/20 focus:border-blue-500 text-white ${confirmPassword && password !== confirmPassword ? 'border-red-500/50 focus:border-red-500' : ''}`}
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                        >
                                            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                    {confirmPassword && password !== confirmPassword && (
                                        <p className="text-xs text-red-400 pl-1">Las contraseñas no coinciden</p>
                                    )}
                                </div>
                            </div>

                            <Button
                                type="submit"
                                className="w-full bg-blue-600 hover:bg-blue-500 mt-2 h-11 font-medium shadow-lg shadow-blue-600/20"
                                disabled={loading || (password && !validatePassword(password)) || password !== confirmPassword}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Actualizando...
                                    </>
                                ) : (
                                    'Guardar Nueva Contraseña'
                                )}
                            </Button>
                        </form>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};
