import { useState, useCallback } from 'react';
import { ServiciosService } from '../services/serviciosService';
import type { Database } from '../types/database';

type Servicio = Database['public']['Tables']['servicios']['Row'];

interface ServiciosFilters {
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

export const useServicios = () => {
    const [servicios, setServicios] = useState<Servicio[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [totalCount, setTotalCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);

    const fetchServicios = useCallback(async (page: number = 1, filters: ServiciosFilters = {}) => {
        try {
            setLoading(true);
            setError(null);

            const response = await ServiciosService.getServicios(page, 10, filters);

            setServicios(response.data);
            setTotalCount(response.count);
            setCurrentPage(response.page);
            setTotalPages(response.totalPages);
        } catch (err) {
            console.error('Error fetching servicios:', err);
            setError(err instanceof Error ? err.message : 'Error al cargar servicios');
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        servicios,
        loading,
        error,
        totalCount,
        currentPage,
        totalPages,
        fetchServicios
    };
};
