// Drop-in status drawer for any order list: const sd = useOrderStatusDrawer({ onDone: refetch });
// sd.open(order, 'update' | 'cancel') and render {sd.element} once on the page.
import { useState } from 'react';
import Snackbar from '../../../components/ui/Snackbar';
import UpdateStatusDrawer from '../components/UpdateStatusDrawer';
import OrderStatusFlowHost from '../components/OrderStatusFlowHost';
import { normalizeOrder, useOrderStatusFlow } from './useOrderStatusFlow';

export const useOrderStatusDrawer = ({ onDone } = {}) => {
    const [state, setState] = useState({ open: false, mode: 'update', order: null });
    const [snackbar, setSnackbar] = useState({ open: false, message: '', type: 'info' });
    const notify = (message, type = 'info') => setSnackbar({ open: true, message, type });
    const close = () => setState((s) => ({ ...s, open: false }));

    const flow = useOrderStatusFlow({
        notify,
        onDone: (...args) => {
            close();
            onDone?.(...args);
        },
    });

    const open = (order, mode = 'update') => {
        flow.clearError();
        setState({ open: true, mode, order: order?.order_id ? order : normalizeOrder(order) });
    };

    const element = (
        <>
            <UpdateStatusDrawer
                open={state.open && !!state.order}
                onClose={close}
                order={state.order}
                mode={state.mode}
                onSubmit={(next, remarks, media) => flow.submit(state.order, { status: next, remarks, ...media })}
                submitting={flow.submitting}
                error={flow.error}
            />
            <OrderStatusFlowHost flow={flow} notify={notify} />
            <Snackbar open={snackbar.open} message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar((p) => ({ ...p, open: false }))} />
        </>
    );

    return { open, element, sendNotification: flow.sendNotification };
};
