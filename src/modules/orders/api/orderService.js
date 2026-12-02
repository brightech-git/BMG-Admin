import axiosInstance from "../../../api/axiosInstance";

export const getAllOrders = (page, size) =>{
      try{
            console.log("Fetching all orders...", page, size);
            const res = axiosInstance.get("/order/all-ordersCount", {
                  params: { page, size },
            });
            console.log(res ,'orders');
            return res;
      }
      catch(err){
            console.error("Error fetching all orders:", err);
            throw err;
      }
}

      

// Update order status. Sent as form-data: orderId, newStatus, remarks, and optional images / videos
// (each file appended under the same key). onUploadProgress(0..100) reports the upload.
// An older server that only takes JSON answers 415; then it is sent again as JSON when there is no media.
export const updateStatus = async ({ orderId, newStatus, remarks, images = [], videos = [] }, { onUploadProgress } = {}) => {
      const form = new FormData();
      form.append("orderId", orderId);
      form.append("newStatus", newStatus);
      if (remarks) form.append("remarks", remarks);
      images.forEach((f) => form.append("images", f, f.name));
      videos.forEach((f) => form.append("videos", f, f.name));
      try {
            return await axiosInstance.post("/order/update-status", form, {
                  onUploadProgress: onUploadProgress
                        ? (e) => e.total && onUploadProgress(Math.round((e.loaded / e.total) * 100))
                        : undefined,
            });
      } catch (err) {
            if (err?.response?.status === 415 && !images.length && !videos.length) {
                  return axiosInstance.post("/order/update-status", { orderId, newStatus, remarks });
            }
            const data = err?.response?.data;
            throw new Error(data?.error || data?.message || err.message || "Could Not Update The Status.");
      }
};

            export const getOrdersByStatus =  (status, page, size, searchTerm) =>{
                  try{
                        const res = axiosInstance.get("/order/orders-by-status", {
                              params: { status, page, size, search: searchTerm },
                        });
                        return res;
                  }
                  catch(err){
                        console.error("Error fetching orders by status:", err);
                        throw err;
                  }
            }

export const getOrdersByDateRange = async (startDate, endDate )=> {
      try{
            const res =axiosInstance.get("/order/orders-by-date", {
                  params: { startDate, endDate },
            });
            return res;
      }
      catch(err){
            console.error("Error fetching orders by date range:", err);
            throw err;
      }
}
                 
export const getOrderStatus = async (orderId, trackingId) => {
      if (!orderId || !trackingId) {
            throw new Error("Order ID and Tracking ID are required");
      }

      const { data } = await axiosInstance.post(`/order/${orderId}/status`, {
            params: { orderId, trackingId },
      });

      return data; // return full response; filter in hook/page if needed
};

export const getAllOrderSummary = async() =>{
      try{
            const { data } = await axiosInstance.get('/order/status-summary');
            console.log(data , "order status summary")
            return data;
      }
     
      catch(err){
            console.error('Error fetching order summary:', err);
            throw new Error(`${err},Failed to fetch order summary`);
      }
}

export const trackOrderById = async (orderId) => {
      if (!orderId) throw new Error("Order ID is required");

      const { data } = await axiosInstance.get(`/order/trackingAdmin/${orderId}`);

      // We only need current_status and history
     return data;
};

export const OrderTracking  = async( trackingId) =>{

      console.log("Tracking ID:", trackingId);
      try{
            if (!trackingId) throw new Error("Tracking ID is required");
            const response = await axiosInstance.post('/dtdc/track',{
                  trkType : "cnno",
                  trackingId:trackingId,
                  addtnDtl: "Y"

            } );
            return response.data;
      }
      catch(err){
            console.error('Order tracking error:', err);
            throw err;
      }
     
}