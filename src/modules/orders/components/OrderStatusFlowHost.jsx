// Renders the update progress dialog and the customer notification for useOrderStatusFlow.
import NotificationTemplate from '../../../components/shared/NotificationTemplate';
import { OrderUpdateProgress } from './OrderUpdateProgress';

const OrderStatusFlowHost = ({ flow, notify = () => {} }) => (
    <>
        <OrderUpdateProgress open={flow.showBackdrop} progress={flow.progress} job={flow.job} stage={flow.stage} />
        {flow.notificationPayload && (
            <NotificationTemplate
                key={`${flow.notificationOrderId}-${flow.notificationPayload.tempKey}`}
                payload={flow.notificationPayload}
                trigger={flow.trigger}
                onSuccess={() => notify('Notification Sent To The Customer', 'success')}
                onClose={flow.resetTrigger}
            />
        )}
    </>
);

export default OrderStatusFlowHost;
