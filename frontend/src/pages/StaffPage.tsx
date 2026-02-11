import React, { useState, useEffect } from 'react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Users,
  Search,
  Plus,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Shield,
  Phone,
  Hash
} from 'lucide-react'
import { AdminResetPasswordModal } from '@/components/modals/AdminResetPasswordModal'
import { useAuth } from '@/hooks/useAuth'
import { KeyRound } from 'lucide-react'
import { UsuariosService } from '@/services/usuariosService'
import { useToast } from '@/components/ui/use-toast'
import { useUsers } from '@/hooks/useUsers'
import { UserRegisterModal } from '@/components/modals/UserRegisterModal'

const StaffPage: React.FC = () => {
  const { perfil } = useAuth();
  const { toast } = useToast();
  const {
    users,
    loading,
    error,
    totalCount,
    currentPage,
    totalPages,
    fetchUsers
  } = useUsers();

  const [searchTerm, setSearchTerm] = useState('');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<any>(null);

  // Admin password reset state
  const [passwordResetUser, setPasswordResetUser] = useState<any>(null);

  // Override handle open to reset edit state if new
  const handleOpenNew = () => {
    setUserToEdit(null);
    setIsRegisterModalOpen(true);
  };

  const handleOpenEdit = (user: any) => {
    setUserToEdit(user);
    setIsRegisterModalOpen(true);
  };

  const handleOpenPasswordReset = (user: any) => {
    setPasswordResetUser(user);
  };

  // Cargar usuarios al montar o cambiar búsqueda/página
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers(currentPage, { search: searchTerm });
    }, 500);
    return () => clearTimeout(timer);
  }, [fetchUsers, currentPage, searchTerm]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handlePageChange = (page: number) => {
    fetchUsers(page, { search: searchTerm });
  };

  const handleUserCreated = () => {
    // Recargar lista al crear usuario
    fetchUsers(1, { search: searchTerm });
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return <Badge className="bg-cyan-500 text-white">Administrador</Badge>;
      case 'mecanico':
        return <Badge className="bg-slate-500 text-white">Mecánico</Badge>;
      case 'recepcionista':
        return <Badge className="bg-purple-500 text-white">Recepcionista</Badge>;
      case 'almacenero':
        return <Badge className="bg-orange-500 text-white">Almacenero</Badge>;
      default:
        return <Badge variant="secondary">{role}</Badge>;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Users className="h-8 w-8 text-violet-600" />
              Gestión de Personal
            </h1>
            <p className="text-gray-600 mt-1">
              Administra los usuarios, roles y accesos del taller
            </p>
          </div>
          <div className="flex gap-2">

            <Button
              className="bg-violet-600 hover:bg-violet-700"
              onClick={handleOpenNew}
            >
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Personal
            </Button>
          </div>
        </div>

        {/* ... (Search Card and Error Alert remain same) ... */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Buscar por nombre, DNI o email..."
                  value={searchTerm}
                  onChange={handleSearch}
                  className="pl-9"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Table Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-violet-800 flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Lista de Personal
              <span className="ml-2 inline-flex items-center justify-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                {totalCount}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Personal</TableHead>
                    <TableHead>Rol / Cargo</TableHead>
                    <TableHead>Identificación</TableHead>
                    <TableHead>Contacto</TableHead>
                    <TableHead className="text-right">Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600 mx-auto"></div>
                        <p className="text-gray-600 mt-2">Cargando personal...</p>
                      </TableCell>
                    </TableRow>
                  ) : users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10 text-gray-500">
                        <Users className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                        <p className="font-medium">No se encontró personal registrado.</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((user) => (
                      <TableRow key={user.id} className="hover:bg-violet-50/50 transition-colors">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center text-violet-700 dark:text-violet-400 font-bold border border-violet-200 dark:border-violet-800">
                              {user.nombre_completo?.charAt(0) || '?'}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-medium text-gray-900 dark:text-gray-100">{user.nombre_completo}</span>
                              <span className="text-xs text-gray-500 dark:text-gray-400">{user.email || 'Sin email'}</span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getRoleBadge(user.rol)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                            <Hash className="h-3 w-3" />
                            <span className="font-mono text-sm">{user.dni || '-'}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                            <Phone className="h-3 w-3" />
                            <span className="text-sm">{user.telefono || '-'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant={user.activo ? 'default' : 'secondary'} className={user.activo ? "bg-green-600 hover:bg-green-700 dark:bg-green-900/50 dark:text-green-400 dark:border-green-800" : "dark:bg-gray-800 dark:text-gray-400"}>
                            {user.activo ? 'Activo' : 'Inactivo'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {perfil?.rol === 'super_admin' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenPasswordReset(user)}
                                title="Cambiar contraseña (Admin)"
                                className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                              >
                                <KeyRound className="h-4 w-4" />
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(user)}>
                              Editar
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-2 py-4 border-t border-border mt-4">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Página <span className="font-medium">{currentPage}</span> de <span className="font-medium">{totalPages}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1 || loading}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages || loading}
                  >
                    Siguiente
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <UserRegisterModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSuccess={handleUserCreated}
        userToEdit={userToEdit}
      />

      <AdminResetPasswordModal
        isOpen={!!passwordResetUser}
        onClose={() => setPasswordResetUser(null)}
        user={passwordResetUser}
      />
    </DashboardLayout>
  )
}

export default StaffPage
