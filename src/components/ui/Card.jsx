import { cn } from '../../utils/cn';

/** White (or dark) panel with a soft border. */
export const Card = ({ className, children, ...props }) => (
    <div className={cn('rounded-xl border border-border bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]', className)} {...props}>
        {children}
    </div>
);

/** Card title row: title, optional subtitle, optional actions on the right. */
export const CardHeader = ({ title, subtitle, icon, actions, className }) => (
    <div className={cn('flex flex-wrap items-start justify-between gap-[12px] border-b border-border px-[16px] py-[12px]', className)}>
        <div className="flex min-w-0 items-center gap-2.5">
            {icon}
            <div className="min-w-0">
                <h3 className="m-0 truncate text-sm font-semibold text-primaryText">{title}</h3>
                {subtitle && <p className="m-0 mt-0.5 truncate text-xs text-mutedText">{subtitle}</p>}
            </div>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
);

export const CardBody = ({ className, children }) => <div className={cn('p-[16px]', className)}>{children}</div>;

export const CardFooter = ({ className, children }) => (
    <div className={cn('flex items-center justify-end gap-2 border-t border-border px-[16px] py-[12px]', className)}>{children}</div>
);

export default Card;
