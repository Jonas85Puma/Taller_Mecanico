import { useState, useCallback } from 'react';
import { UsuariosService } from '../services/usuariosService';
import type { Database } from '../types/database';

type Perfil = Database['public']['Tables']['perfiles']['Row'];

interface UsersFilters {
    search?: string;
}

export const useUsers = () => {
    const [users, setUsers] = useState<Perfil[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [totalCount, setTotalCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);

    const fetchUsers = useCallback(async (page: number = 1, filters: UsersFilters = {}) => {
        try {
            setLoading(true);
            setError(null);

            const response = await UsuariosService.getUsers(page, 10, filters.search);

            setUsers(response.data);
            setTotalCount(response.count);
            setCurrentPage(response.page);
            setTotalPages(response.totalPages);
        } catch (err) {
            console.error('Error fetching users:', err);
            setError(err instanceof Error ? err.message : 'Error al cargar usuarios');
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        users,
        loading,
        error,
        totalCount,
        currentPage,
        totalPages,
        fetchUsers
    };
};
