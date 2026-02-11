import { useState, useCallback } from 'react';
import { VehiculosService } from '../services/vehiculosService';
import type { Database } from '../types/database';

type Vehiculo = Database['public']['Tables']['vehiculos']['Row'] & {
    cliente?: {
        id: string;
        nombre_completo: string;
        numero_documento: string;
        tipo_documento: string;
    } | null;
};

interface VehiculosFilters {
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

export const useVehiculos = () => {
    const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [totalCount, setTotalCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);

    const fetchVehiculos = useCallback(async (page: number = 1, filters: VehiculosFilters = {}) => {
        try {
            setLoading(true);
            setError(null);

            const response = await VehiculosService.getVehiculos(page, 10, filters);

            setVehiculos(response.data);
            setTotalCount(response.count);
            setCurrentPage(response.page);
            setTotalPages(response.totalPages);
        } catch (err) {
            console.error('Error fetching vehiculos:', err);
            setError(err instanceof Error ? err.message : 'Error al cargar vehículos');
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        vehiculos,
        loading,
        error,
        totalCount,
        currentPage,
        totalPages,
        fetchVehiculos
    };
};
