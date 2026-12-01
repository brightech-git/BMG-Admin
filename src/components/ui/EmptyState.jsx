import { Inbox } from 'lucide-react';
import { cn } from '../../utils/cn';
import { IconTile } from './IconTile';

/** Shown when a list or table has nothing in it. */
export const EmptyState = ({ icon = Inbox, title = 'Nothing here yet', description, action, className }) => (
    <div className={cn('flex flex-col items-center justify-center gap-2 px-[16px] py-10 text-center', className)}>
        <IconTile icon={icon} tone="neutral" />
        <p className="m-0 mt-1 text-sm font-semibold text-primaryText">{title}</p>
        {description && <p className="m-0 max-w-xs text-xs text-mutedText">{description}</p>}
        {action && <div className="mt-2">{action}</div>}
    </div>
);

export default EmptyState;
