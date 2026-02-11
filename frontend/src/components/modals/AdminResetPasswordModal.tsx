import React, { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Lock, ShieldAlert } from 'lucide-react';
import { UsuariosService } from '@/services/usuariosService';

interface AdminResetPasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
    user: any;
}

export const AdminResetPasswordModal: React.FC<AdminResetPasswordModalProps> = ({ isOpen, onClose, user }) => {
    const { toast } = useToast();
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    if (!user) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password.length < 6) {
            toast({ title: "Contraseña muy corta", description: "Mínimo 6 caracteres.", variant: "destructive" });
            return;
        }

        setLoading(true);
        try {
            await UsuariosService.adminUpdateUserPassword(user.id, password);
            toast({
                title: "Contraseña actualizada",
                description: `Se ha cambiado la contraseña para ${user.nombre_completo}.`
            });
            onClose();
            setPassword('');
        } catch (error: any) {
            console.error(error);
            toast({
                title: "Error",
                description: error.message || "No se pudo actualizar la contraseña.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-neutral-950 border-neutral-800 text-white">
                <DialogHeader>
                    <DialogTitle className="text-xl font-semibold flex items-center gap-2 text-red-500">
                        <Lock className="h-5 w-5" />
                        Cambio de Contraseña Administrativo
                    </DialogTitle>
                    <DialogDescription className="text-slate-400">
                        Estás cambiando manualmente la contraseña para <span className="text-white font-medium">{user.nombre_completo}</span>.
                        <br /><span className="text-xs text-amber-500">Esta acción es irreversible y el usuario perderá su acceso actual hasta que use la nueva credencial.</span>
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="admin-new-pass">Nueva Contraseña</Label>
                        <Input
                            id="admin-new-pass"
                            type="text"
                            placeholder="Ingrese nueva contraseña"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="bg-neutral-900 border-neutral-800 focus:border-red-500 text-white"
                            required
                        />
                    </div>
                </form>

                <DialogFooter>
                    <Button variant="ghost" onClick={onClose} disabled={loading}>
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        className="bg-red-600 hover:bg-red-700 text-white"
                        disabled={loading}
                    >
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Cambiar Contraseña
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
