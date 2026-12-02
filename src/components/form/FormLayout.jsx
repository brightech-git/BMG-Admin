// Page frame for add / edit forms, so every form has the same header, sections and action bar.
//
//   <FormPage title="Add Banner" subtitle="..." icon={Image} onBack={() => navigate(-1)}>
//     <form onSubmit={save} onKeyDown={enterNav}>
//       <FormSection title="Placement" subtitle="..." icon={LayoutTemplate}> fields… </FormSection>
//       <FormActions> buttons… </FormActions>
//     </form>
//   </FormPage>
import { ArrowLeft, CircleCheck, CornerDownLeft, TriangleAlert, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Drawer } from '../ui/Drawer';

export const FormPage = ({ title, subtitle, icon: Icon, badge, onBack, actions, className, children }) => (
    <div className={cn('mx-auto w-full max-w-[1200px] px-2 pb-[20px] pt-[16px] sm:px-[16px]', className)}>
        <div className="mb-[16px] flex flex-col gap-[12px] rounded-2xl border border-border bg-surface px-[16px] py-[14px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-[12px]">
                {onBack && (
                    <button
                        type="button"
                        onClick={onBack}
                        aria-label="Go Back"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-solid border-border bg-surface text-secondaryText transition hover:bg-surface-muted hover:text-primaryText"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </button>
                )}
                {Icon && (
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-color)]">
                        <Icon className="h-5 w-5" />
                    </span>
                )}
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="m-0 truncate text-sm font-semibold text-primaryText">{title}</h1>
                        {badge}
                    </div>
                    {subtitle && <p className="m-0 mt-0.5 text-xs text-mutedText">{subtitle}</p>}
                </div>
            </div>
            {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {children}
    </div>
);

export const FormSection = ({ title, subtitle, icon: Icon, aside, className, bodyClassName, children }) => (
    <section className={cn('rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]', className)}>
        {title && (
            <header className="flex items-start justify-between gap-[12px] border-b border-border px-[16px] py-[12px]">
                <div className="flex min-w-0 items-center gap-2.5">
                    {Icon && (
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-secondaryText">
                            <Icon className="h-4 w-4" />
                        </span>
                    )}
                    <div className="min-w-0">
                        <h2 className="m-0 text-sm font-semibold text-primaryText">{title}</h2>
                        {subtitle && <p className="m-0 mt-0.5 text-xs text-mutedText">{subtitle}</p>}
                    </div>
                </div>
                {aside}
            </header>
        )}
        <div className={cn('grid gap-[16px] p-[16px]', bodyClassName)}>{children}</div>
    </section>
);

/** Sticky bar at the bottom of the form. Left: secondary buttons; right: the submit button. */
export const FormActions = ({ left, children, showEnterHint = true, className }) => (
    <div
        className={cn(
            'sticky bottom-0 z-10 mt-[16px] flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-[color-mix(in_srgb,var(--card-background-color)_92%,transparent)] px-[16px] py-[12px] shadow-[0_-4px_16px_rgba(16,24,40,0.06)] backdrop-blur',
            className
        )}
    >
        <div className="flex flex-wrap items-center gap-2">
            {left}
            {showEnterHint && (
                <span className="hidden items-center gap-1 text-xs text-mutedText md:inline-flex">
                    <CornerDownLeft className="h-3 w-3" />
                    Enter Moves To The Next Field
                </span>
            )}
        </div>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
);

const ALERT_TONE = {
    error: { cls: 'border-[color-mix(in_srgb,var(--error-color)_30%,transparent)] bg-[color-mix(in_srgb,var(--error-color)_8%,transparent)] text-[var(--error-color)]', icon: TriangleAlert },
    success: { cls: 'border-[color-mix(in_srgb,var(--success-color)_30%,transparent)] bg-[color-mix(in_srgb,var(--success-color)_8%,transparent)] text-[var(--success-color)]', icon: CircleCheck },
};

export const FormAlert = ({ type = 'error', children, onClose, className }) => {
    if (!children) return null;
    const t = ALERT_TONE[type] || ALERT_TONE.error;
    const Icon = t.icon;
    return (
        <div role={type === 'error' ? 'alert' : 'status'} className={cn('flex items-start gap-2 rounded-xl border border-solid px-[12px] py-2.5 text-xs font-medium', t.cls, className)}>
            <Icon className="mt-px h-4 w-4 shrink-0" />
            <span className="min-w-0 flex-1">{children}</span>
            {onClose && (
                <button type="button" onClick={onClose} aria-label="Dismiss" className="-m-1 inline-flex h-6 w-6 items-center justify-center rounded-md border-0 bg-transparent text-current opacity-70 hover:opacity-100">
                    <X className="h-3.5 w-3.5" />
                </button>
            )}
        </div>
    );
};

/** A setting row with a title, a short description and a switch. Space or click toggles; Enter moves on. */
export const ToggleField = ({ label, description, checked, onChange, disabled, className }) => (
    <label
        className={cn(
            'flex cursor-pointer items-center justify-between gap-[12px] rounded-xl border border-solid px-[12px] py-2.5 transition',
            checked ? 'border-[var(--primary-subtle)] bg-[var(--primary-soft)]' : 'border-border bg-surface hover:bg-surface-muted',
            disabled && 'cursor-not-allowed opacity-60',
            className
        )}
    >
        <span className="min-w-0">
            <span className="block text-sm font-medium text-primaryText">{label}</span>
            {description && <span className="mt-0.5 block text-xs text-mutedText">{description}</span>}
        </span>
        <button
            type="button"
            role="switch"
            aria-checked={!!checked}
            data-enter-stop=""
            disabled={disabled}
            onClick={() => onChange?.(!checked)}
            className={cn(
                'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border-0 p-0 transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
                checked ? 'bg-[var(--primary-color)]' : 'bg-[color-mix(in_srgb,var(--muted-text-color)_45%,transparent)]'
            )}
        >
            <span className={cn('inline-block h-4 w-4 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-[18px]' : 'translate-x-0.5')} />
        </button>
    </label>
);

/**
 * One form, shown either as a full page or in a right-side drawer with a header and a footer.
 *   <FormShell variant="drawer" open={open} onClose={close} title="Add Banner" formId="banner-form"
 *     onSubmit={save} onKeyDown={enterNav} left={<Button>Clear</Button>}
 *     submit={<Button type="submit" form="banner-form">Save</Button>}> sections… </FormShell>
 * The submit button must carry form={formId} so it works from the drawer footer.
 */
export const FormShell = ({
    variant = 'page', open = true, onClose, title, subtitle, icon, formId, onSubmit, onKeyDown, left, submit, busy, size = 'xl', children,
}) => {
    const form = (
        <form id={formId} onSubmit={onSubmit} onKeyDown={onKeyDown} noValidate className="space-y-[16px]">
            {children}
            {variant === 'page' && <FormActions left={left}>{submit}</FormActions>}
        </form>
    );
    if (variant === 'drawer') {
        return (
            <Drawer
                open={open}
                onClose={onClose}
                title={title}
                subtitle={subtitle}
                size={size}
                dismissible={!busy}
                footer={
                    <div className="flex w-full flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            {left}
                            <span className="hidden items-center gap-1 text-xs text-mutedText md:inline-flex">
                                <CornerDownLeft className="h-3 w-3" />
                                Enter Moves To The Next Field
                            </span>
                        </div>
                        {submit}
                    </div>
                }
            >
                {form}
            </Drawer>
        );
    }
    return (
        <FormPage title={title} subtitle={subtitle} icon={icon} onBack={onClose}>
            {form}
        </FormPage>
    );
};

export default FormPage;
