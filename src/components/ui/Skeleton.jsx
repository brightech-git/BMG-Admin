import { cn } from '../../utils/cn';

/** Grey shimmer block for loading states. <Skeleton className="h-4 w-24" /> */
export const Skeleton = ({ className }) => <span className={cn('block animate-pulse rounded-md bg-surface-muted', className)} />;

export default Skeleton;
