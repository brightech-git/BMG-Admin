import { useQuery } from "@tanstack/react-query";
import { useTrackOrderById } from "./useTrackOrder";
import { getOrderInvoice } from "../api/orderDetailService";

/**
 * Everything the order detail page shows, from two APIs:
 * - /order/trackingAdmin/:id  -> status, history, items (with combo info), delivery address, courier id
 * - /order/invoice/:id        -> customer, payment, totals, invoice no, origin address
 */
export const useOrderDetail = (orderId) => {
    const tracking = useTrackOrderById(orderId);
    const invoice = useQuery({
        queryKey: ["orderInvoice", orderId],
        queryFn: () => getOrderInvoice(orderId),
        enabled: !!orderId,
        staleTime: 30 * 1000,
        retry: 1,
    });

    return {
        tracking: tracking.data,
        invoice: invoice.data,
        // Show the page once tracking is in; if the invoice call fails, the page still opens with what tracking has.
        isLoading: tracking.isLoading || (invoice.isLoading && invoice.failureCount === 0),
        isError: tracking.isError && invoice.isError,
        invoiceError: invoice.isError,
        isFetching: tracking.isFetching || invoice.isFetching,
        refetch: () => {
            tracking.refetch();
            invoice.refetch();
        },
    };
};
