import { useQuery } from '@tanstack/react-query';
import { getProducts } from '../../../api/filterService';

export const useFilterItemsQuery = (filters = {}) => {
  
    return useQuery({
        queryKey: ['filter-items', filters],
        queryFn: () => getProducts(filters),
    });
}
