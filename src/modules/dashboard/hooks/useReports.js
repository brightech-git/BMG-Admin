import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getCustomerReport, getDashboardReport, getProductReport } from '../api/dashboardReportService';

const retry = (count, err) => !err?.notAvailable && count < 1;

/** /order/dashboard-report for a date range. */
export const useDashboardReport = ({ fromDate, toDate, top = 10 }) =>
    useQuery({
        queryKey: ['dashboardReport', fromDate, toDate, top],
        queryFn: () => getDashboardReport({ fromDate, toDate, top }),
        placeholderData: keepPreviousData,
        staleTime: 60_000,
        retry,
    });

export const useCustomerReport = (params, { enabled = true } = {}) =>
    useQuery({
        queryKey: ['customerReport', params],
        queryFn: () => getCustomerReport(params),
        placeholderData: keepPreviousData,
        staleTime: 60_000,
        enabled,
        retry,
    });

export const useProductReport = (params, { enabled = true } = {}) =>
    useQuery({
        queryKey: ['productReport', params],
        queryFn: () => getProductReport(params),
        placeholderData: keepPreviousData,
        staleTime: 60_000,
        enabled,
        retry,
    });
