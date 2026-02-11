import { useState, useCallback } from 'react';
import { RepuestosService } from '../services/repuestosService';
import type { Database } from '../types/database';

type Repuesto = Database['public']['Tables']['repuestos']['Row'] & {
    proveedores?: {
        id: string;
        razon_social: string;
    } | null;
};

interface RepuestosFilters {
    search?: string;
    stockBajo?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

export const useRepuestos = () => {
    const [repuestos, setRepuestos] = useState<Repuesto[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [totalCount, setTotalCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);

    const fetchRepuestos = useCallback(async (page: number = 1, filters: RepuestosFilters = {}) => {
        try {
            setLoading(true);
            setError(null);

            const response = await RepuestosService.getRepuestos(page, 10, filters);

            setRepuestos(response.data as unknown as Repuesto[]);
            setTotalCount(response.count);
            setCurrentPage(response.page);
            setTotalPages(response.totalPages);
        } catch (err) {
            console.error('Error fetching repuestos:', err);
            setError(err instanceof Error ? err.message : 'Error al cargar inventario');
        } finally {
            setLoading(false);
        }
    }, []);

    const createRepuesto = async (data: any) => {
        try {
            setLoading(true);
            await RepuestosService.create(data);
            // Recargar página actual
            fetchRepuestos(currentPage);
            return true;
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error al crear repuesto');
            return false;
        } finally {
            setLoading(false);
        }
    };

    const updateRepuesto = async (id: string, data: any) => {
        try {
            setLoading(true);
            await RepuestosService.update(id, data);
            // Recargar página actual
            fetchRepuestos(currentPage);
            return true;
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error al actualizar repuesto');
            return false;
        } finally {
            setLoading(false);
        }
    };

    const deleteRepuesto = async (id: string) => {
        try {
            setLoading(true);
            await RepuestosService.delete(id);
            // Recargar página actual
            fetchRepuestos(currentPage);
            return true;
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error al eliminar repuesto');
            return false;
        } finally {
            setLoading(false);
        }
    };

    return {
        repuestos,
        loading,
        error,
        totalCount,
        currentPage,
        totalPages,
        fetchRepuestos,
        createRepuesto,
        updateRepuesto,
        deleteRepuesto
    };
};
