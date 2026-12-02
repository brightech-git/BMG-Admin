// const label = useOrderLabel();  label.open(order) or label.open([o1, o2]);  render {label.element}
import { useCallback, useState } from 'react';
import { OrderLabelModal } from '../components/OrderLabelModal';

export const useOrderLabel = () => {
    const [orders, setOrders] = useState(null);
    const open = useCallback((o) => setOrders((Array.isArray(o) ? o : [o]).filter(Boolean)), []);
    const close = useCallback(() => setOrders(null), []);
    return {
        open,
        close,
        element: <OrderLabelModal open={!!orders?.length} orders={orders || []} onClose={close} />,
    };
};

export default useOrderLabel;
