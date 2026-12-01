// OrderTrackingTimeline.tsx
import HorizontalTimeline from "../../../components/ui/HorizontalTimeline";
import { ORDER_STATUS_MASTER } from "../constants/orderStatusMaster";
import { getStatusIcon } from "./statusIcons";



export default function OrderTrackingWrapper({
    currentStatus,
    loading,
    error,
    onRetry,
}) {
    return (
        <HorizontalTimeline
            statuses={ORDER_STATUS_MASTER}
            currentStatus={currentStatus || "PLACED"}
            loading={loading}
            error={error}
            onRetry={onRetry}
            getIcon={getStatusIcon}
            emptyMessage="Tracking not available"
        />
    );
}
