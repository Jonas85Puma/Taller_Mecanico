import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertCircle, ShieldCheck, FileText, Building2, UserCircle2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { UsuariosService } from '@/services/usuariosService';
import { OrganizacionesService } from '@/services/organizacionesService';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import { useTheme } from '@/hooks/useTheme';

export const TERMS_VERSION = "2026.1.0";
const SAAS_PROVIDER_NAME = "TallerPro Enterprise"; // Nombre de TU empresa (Dueño del Software)

interface TermsAndConditionsModalProps {
    isOpen: boolean;
    onAccept: () => void;
}

export const TermsAndConditionsModal: React.FC<TermsAndConditionsModalProps> = ({
    isOpen,
    onAccept
}) => {
    const { user } = useAuth();
    const { theme } = useTheme();
    const { toast } = useToast();
    const [scrolledToBottom, setScrolledToBottom] = useState(false);
    const [accepted, setAccepted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [orgData, setOrgData] = useState<{ nombre: string, logo_url: string | null } | null>(null);
    const [userData, setUserData] = useState<{ nombre_completo: string, rol: string } | null>(null);

    // Fetch dynamic data when modal opens
    useEffect(() => {
        if (isOpen && user) {
            const fetchData = async () => {
                try {
                    // Fetch User Profile
                    const profile = await UsuariosService.getProfile(user.id);
                    setUserData(profile);

                    // Fetch Organization
                    if (profile?.organizacion_id) {
                        const org = await OrganizacionesService.getById(profile.organizacion_id);
                        setOrgData(org);
                    }
                } catch (error) {
                    console.error("Error fetching terms data", error);
                }
            };
            fetchData();
        }
    }, [isOpen, user]);

    // Detectar scroll al final
    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
        if (scrollHeight - scrollTop <= clientHeight + 10) {
            setScrolledToBottom(true);
        }
    };

    const handleAccept = async () => {
        if (!user) return;

        try {
            setSubmitting(true);

            // Actualizar perfil con la aceptación en metadata
            await UsuariosService.updateCurrentUserProfile({
                metadata: {
                    terms_accepted: {
                        version: TERMS_VERSION,
                        date: new Date().toISOString(),
                        ip: "recorded",
                        organization_name_at_time: orgData?.nombre || "Unknown"
                    }
                }
            });

            toast({
                title: "Términos Aceptados",
                description: `Bienvenido${userData ? `, ${userData.nombre_completo.split(' ')[0]}` : ''}.`
            });

            onAccept();
        } catch (error) {
            console.error(error);
            toast({
                title: "Error",
                description: "No se pudo registrar la aceptación. Intente nuevamente.",
                variant: "destructive"
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={() => { }}>
            {/* Prevent closing by clicking outside or escape */}
            <DialogContent className={cn(
                "max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0",
                theme === 'dark' ? "bg-neutral-950 border-neutral-900 text-slate-100" : "bg-white"
            )}>
                <DialogHeader className="p-6 pb-4 border-b bg-gray-50/50 dark:bg-neutral-950/50">
                    <div className="flex items-center justify-between mb-2">
                        {orgData?.logo_url ? (
                            <img src={orgData.logo_url} alt="Logo" className="h-10 object-contain" />
                        ) : (
                            <div className="flex items-center gap-2 text-slate-500">
                                <Building2 className="h-5 w-5" />
                                <span className="font-semibold">{orgData?.nombre || "Cargando Empresa..."}</span>
                            </div>
                        )}
                        <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-100 dark:bg-neutral-900 px-3 py-1 rounded-full">
                            <UserCircle2 className="h-3 w-3" />
                            <span>{userData?.nombre_completo} ({userData?.rol})</span>
                        </div>
                    </div>
                    <DialogTitle className="text-2xl flex items-center gap-2">
                        <ShieldCheck className="h-6 w-6 text-violet-600" />
                        Contrato de Servicios SaaS
                    </DialogTitle>
                    <p className="text-sm text-gray-500 mt-1">
                        Acuerdo legal entre <strong>{orgData?.nombre || "su Organización"}</strong> y el Proveedor del Sistema.
                    </p>
                </DialogHeader>

                <div
                    className="flex-1 overflow-y-auto p-6 space-y-6 text-sm leading-relaxed"
                    onScroll={handleScroll}
                >
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg flex items-start gap-3 text-blue-800 dark:text-blue-300 border border-blue-100 dark:border-blue-900/50">
                        <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                        <div>
                            <p className="font-bold text-sm mb-1">Aviso de Infraestructura & Privacidad</p>
                            <p>
                                Usted está operando bajo el tenant <strong>{orgData?.nombre}</strong>.
                                Todos los datos ingresados son privados y visibles únicamente para usuarios autorizados de esta organización.
                                El sistema garantiza el aislamiento lógico de sus registros.
                            </p>
                        </div>
                    </div>



                    // ...

                    <section className="space-y-3">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <FileText className="h-4 w-4" /> 1. Propiedad y Licencia
                        </h3>
                        <p>
                            El "Sistema Taller Mecánico SaaS" (en adelante, EL SISTEMA) es propiedad exclusiva de <strong>{SAAS_PROVIDER_NAME}</strong>. Se le otorga una licencia de uso no exclusiva, intransferible y revocable para operar el sistema en su taller. Usted no adquiere la propiedad del código fuente.
                        </p>
                    </section>

                    <section className="space-y-3">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <FileText className="h-4 w-4" /> 2. Responsabilidad de Datos
                        </h3>
                        <p>
                            Usted es el único responsable de la veracidad de los datos ingresados (clientes, vehículos, facturación). EL SISTEMA actúa como procesador de datos. Recomendamos mantener respaldos periódicos de su información crítica, aunque el proveedor realiza copias de seguridad de infraestructura.
                        </p>
                    </section>

                    <section className="space-y-3">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <FileText className="h-4 w-4" /> 3. Arquitectura Compartida
                        </h3>
                        <p>
                            Este es un servicio "Software as a Service" (SaaS). Acepta que:
                        </p>
                        <ul className="list-disc pl-5 space-y-1">
                            <li>Las actualizaciones y mejoras se aplican automáticamente a todos los usuarios.</li>
                            <li>No se realizarán modificaciones personalizadas al esquema de base de datos exclusivas para un solo cliente, salvo en planes Enterprise.</li>
                            <li>El sistema utiliza una base de datos unificada con aislamiento lógico estricto.</li>
                        </ul>
                    </section>

                    <section className="space-y-3">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <FileText className="h-4 w-4" /> 4. Privacidad y Seguridad
                        </h3>
                        <p>
                            Nos comprometemos a no compartir, vender ni exponer sus datos comerciales a terceros. El personal técnico del proveedor puede tener acceso a los datos únicamente con fines de soporte técnico, mantenimiento o auditoría de seguridad, bajo estrictos acuerdos de confidencialidad.
                        </p>
                    </section>

                    <section className="space-y-3">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <FileText className="h-4 w-4" /> 5. Pagos y Suspensión
                        </h3>
                        <p>
                            El acceso al sistema está condicionado al pago puntual de la suscripción acordada. El proveedor se reserva el derecho de suspender el acceso tras 5 días de impago, manteniendo los datos resguardados por un periodo de 30 días antes de su eliminación definitiva.
                        </p>
                    </section>

                    <div className="pt-8 text-center text-gray-500 font-mono text-xs">
                        Versión del Acuerdo: {TERMS_VERSION} | Última actualización: 04/02/2026
                    </div>
                </div>

                <div className="p-6 border-t bg-gray-50 dark:bg-neutral-950">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="accept-terms"
                                checked={accepted}
                                onCheckedChange={(c) => setAccepted(!!c)}
                                disabled={!scrolledToBottom}
                            />
                            <label
                                htmlFor="accept-terms"
                                className={cn(
                                    "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
                                    !scrolledToBottom && "opacity-50"
                                )}
                            >
                                He leído y acepto los términos y condiciones del servicio.
                                {!scrolledToBottom && <span className="text-xs text-red-500 block mt-1">(Por favor lea hasta el final para aceptar)</span>}
                            </label>
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button
                                onClick={handleAccept}
                                disabled={!accepted || submitting}
                                className={cn(
                                    "w-full sm:w-auto font-bold bg-violet-600 hover:bg-violet-700 text-white",
                                    theme === 'dark' ? "text-white" : ""
                                )}
                            >
                                {submitting ? "Registrando..." : "Aceptar y Continuar a mi Dashboard"}
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
