import React, { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';
import { Loader2, Mail, CheckCircle2 } from 'lucide-react';
import { validateEmail } from '@/utils/validations';

interface ForgotPasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({ isOpen, onClose }) => {
    const { toast } = useToast();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateEmail(email)) {
            toast({ title: "Email inválido", description: "Ingrese un correo válido.", variant: "destructive" });
            return;
        }

        setLoading(true);
        try {
            // Determine redirect URL based on environment
            // In dev: local url. In prod: production url.
            // window.location.origin typically works well for SPA
            const redirectTo = `${window.location.origin}/reset-password`;

            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo,
            });

            if (error) throw error;

            setSent(true);
            toast({
                title: "Correo enviado",
                description: "Si el correo existe, recibirás instrucciones."
            });

        } catch (error: any) {
            console.error(error);
            const msg = error.message || "Error desconocido";

            // For debugging: show the actual error to the user
            toast({
                title: "Error al enviar correo",
                description: msg,
                variant: "destructive"
            });
            // Do NOT set sent=true if there was an error, so they can retry
            // setSent(true); 
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setSent(false);
        setEmail('');
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-md bg-neutral-950 border-neutral-800 text-white">
                <DialogHeader>
                    <DialogTitle className="text-xl font-semibold flex items-center gap-2">
                        <Mail className="h-5 w-5 text-blue-500" />
                        Recuperar Contraseña
                    </DialogTitle>
                    <DialogDescription className="text-slate-400">
                        Ingresa tu correo electrónico para recibir un enlace de restablecimiento.
                    </DialogDescription>
                </DialogHeader>

                {sent ? (
                    <div className="py-6 text-center space-y-4">
                        <div className="flex justify-center">
                            <div className="h-12 w-12 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/20">
                                <CheckCircle2 className="h-6 w-6 text-green-500" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <h3 className="font-medium text-white">¡Correo Enviado!</h3>
                            <p className="text-sm text-slate-400 max-w-xs mx-auto">
                                Revisa tu bandeja de entrada (y spam). El enlace expirará pronto.
                            </p>
                        </div>
                        <Button onClick={handleClose} variant="secondary" className="w-full mt-4">
                            Volver al Login
                        </Button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label htmlFor="reset-email">Correo Electrónico</Label>
                            <Input
                                id="reset-email"
                                type="email"
                                placeholder="tu@email.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={loading}
                                className="bg-neutral-900 border-neutral-800 focus:border-blue-500"
                                required
                            />
                        </div>
                        <div className="flex justify-end pt-2">
                            <Button
                                type="submit"
                                className="w-full bg-blue-600 hover:bg-blue-500"
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Enviando...
                                    </>
                                ) : (
                                    'Enviar Enlace'
                                )}
                            </Button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
};
