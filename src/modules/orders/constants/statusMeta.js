// One place for how each order / refund status looks: label, badge tone and icon.
import {
    BadgeCheck, Ban, CircleDollarSign, Clock, Cog, Hourglass, MapPin, Package, PackageCheck,
    PackageOpen, RotateCcw, ShoppingBag, Truck, Undo2, XCircle, Inbox, CheckCircle2,
} from 'lucide-react';
import { formatLabel } from '../../../utils/format/string';

const META = {
    PENDING: { tone: 'neutral', icon: Hourglass },
    PLACED: { tone: 'primary', icon: ShoppingBag },
    IN_PROCESSING: { tone: 'info', icon: Cog },
    PROCESSING: { tone: 'info', icon: Cog },
    PACKING: { tone: 'info', icon: PackageOpen },
    PACKED: { tone: 'info', icon: Package },
    READY_TO_SHIP: { tone: 'warning', icon: PackageCheck },
    SHIPPED: { tone: 'info', icon: Truck },
    IN_TRANSIT: { tone: 'info', icon: Truck },
    OUT_FOR_DELIVERY: { tone: 'warning', icon: MapPin },
    DELIVERED: { tone: 'success', icon: BadgeCheck },
    NOT_DELIVERED: { tone: 'danger', icon: XCircle },
    CANCELLED: { tone: 'danger', icon: Ban },
    RETURNED: { tone: 'danger', icon: RotateCcw },
    PARTIALLY_RETURNED: { tone: 'warning', icon: RotateCcw },
    REFUNDED: { tone: 'success', icon: CircleDollarSign },
    // refund flow
    REQUESTED: { tone: 'warning', icon: Clock },
    APPROVED: { tone: 'success', icon: CheckCircle2 },
    REJECTED: { tone: 'danger', icon: XCircle },
    RECEIVED: { tone: 'info', icon: Undo2 },
    // payment
    ONLINE: { tone: 'success', icon: CircleDollarSign },
    COD: { tone: 'warning', icon: CircleDollarSign },
};

const norm = (s) => String(s || '').trim().replace(/\s+/g, '_').toUpperCase();

/** { key, label, tone, icon } for any order, refund or payment status. */
export const getStatusMeta = (status, label) => {
    const key = norm(status);
    const m = META[key] || { tone: 'neutral', icon: Inbox };
    return { key, label: key === 'COD' ? 'COD' : formatLabel(label || key), ...m };
};
