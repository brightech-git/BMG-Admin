import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { searchOrders } from '../api/orderSearchService';

/** Orders for the given filters, page and size. Keeps the last page on screen while the next one loads. */
export const useOrderSearch = (params, { enabled = true } = {}) =>
    useQuery({
        queryKey: ['orderSearch', params],
        queryFn: () => searchOrders(params),
        placeholderData: keepPreviousData,
        enabled,
    });
