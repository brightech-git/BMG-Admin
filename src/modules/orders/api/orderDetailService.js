import axiosInstance from "../../../api/axiosInstance";

/** Order record with customer, payment (PayPhi log), totals, invoice and addresses. */
export const getOrderInvoice = async (orderId) => {
    if (!orderId) throw new Error("Order ID is required");
    const { data } = await axiosInstance.get(`/order/invoice/${orderId}`);
    return data;
};
