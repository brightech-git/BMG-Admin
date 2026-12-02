// Home page for staff whose role does not include the Dashboard page:
// greeting, live date and clock, their profile, work waiting on them, and every page they can open.
import { cloneElement, isValidElement, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
    ArrowUpRight, BadgeCheck, CalendarDays, ChevronRight, Clock3, Command, Compass, IdCard, Mail,
    Moon, Phone, ShieldCheck, Sparkles, Sun, Sunrise, Sunset, UserRound,
} from 'lucide-react';
import { useAuth } from '../../../context/auth/authContext';
import { MENU_CONFIG, filterMenuByIds } from '../../../components/layout/menuConfig';
import { getAllOrderSummary } from '../../orders/api/orderService';
import { getStatusMeta } from '../../orders/constants/statusMeta';
import { cn } from '../../../utils/cn';
import { initials, toTitleCase } from '../../../utils/format';
import AnalogClock from '../components/AnalogClock';
import { KeyCombo, OPEN_EVENT } from '../../../shortcuts/KeyboardShortcuts';

const pad = (n) => String(n).padStart(2, '0');

const greetingFor = (h) => {
    if (h < 5) return { text: 'Good Night', icon: Moon };
    if (h < 12) return { text: 'Good Morning', icon: Sunrise };
    if (h < 17) return { text: 'Good Afternoon', icon: Sun };
    if (h < 21) return { text: 'Good Evening', icon: Sunset };
    return { text: 'Good Night', icon: Moon };
};

const useNow = () => {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(t);
    }, []);
    return now;
};

/** Work queues an order or refund page owns, from /order/status-summary. */
const QUEUES = [
    { menuId: 'order-placed', key: 'PLACED', source: 'cards', label: 'Orders To Confirm' },
    { menuId: 'order-processing', key: 'IN_PROCESSING', source: 'cards', label: 'In Quality Check' },
    { menuId: 'order-packing', key: 'PACKING', source: 'cards', label: 'Orders To Pack' },
    { menuId: 'order-ready', key: 'READY_TO_SHIP', source: 'cards', label: 'Ready To Ship' },
    { menuId: 'order-pending', key: 'PENDING', source: 'cards', label: 'Payment Pending' },
    { menuId: 'refund-requested', key: 'REQUESTED', source: 'refundSummary', label: 'Refund Requests' },
];

const leaves = (node) => (node.children ? node.children.flatMap(leaves) : node.path ? [node] : []);

const InfoRow = ({ icon: Icon, label, value }) => (
    <div className="flex items-center gap-2.5 py-2">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-secondaryText">
            <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1">
            <span className="block text-[11px] text-mutedText">{label}</span>
            <span className="block truncate text-xs font-medium text-primaryText" title={String(value)}>{value}</span>
        </span>
    </div>
);

const WelcomeDashboard = () => {
    const { user, path } = useAuth() || {};
    const now = useNow();

    const name = user?.name || user?.userName || user?.employeeName || 'There';
    const firstName = String(name).trim().split(/\s+/)[0];
    const role = user?.roleName || user?.role || 'Team Member';
    const greet = greetingFor(now.getHours());
    const GreetIcon = greet.icon;

    const h12 = now.getHours() % 12 || 12;
    const clock = `${pad(h12)}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const ampm = now.getHours() < 12 ? 'AM' : 'PM';
    const dateText = now.toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

    // Modules and pages this user can open (Dashboard itself is not one of them here).
    const modules = useMemo(() => {
        const allowed = filterMenuByIds(Array.isArray(path) ? path : [], MENU_CONFIG).filter((m) => m.id !== 'dashboard');
        return allowed
            .map((m) => ({ id: m.id, title: toTitleCase(m.title), icon: m.icon, pages: leaves(m).map((p) => ({ ...p, title: toTitleCase(p.title) })) }))
            .filter((m) => m.pages.length);
    }, [path]);
    const pageCount = modules.reduce((n, m) => n + m.pages.length, 0);
    const fewPages = pageCount <= 6;

    const hasQueue = useMemo(() => QUEUES.some((q) => (path || []).includes(q.menuId)), [path]);
    const { data: summary } = useQuery({
        queryKey: ['header-order-summary'],
        queryFn: getAllOrderSummary,
        refetchInterval: 60000,
        staleTime: 30000,
        retry: false,
        enabled: hasQueue,
    });
    const queues = useMemo(() => {
        const allowed = new Set(path || []);
        const pageOf = Object.fromEntries(modules.flatMap((m) => m.pages).map((p) => [p.id, p.path]));
        return QUEUES.filter((q) => allowed.has(q.menuId)).map((q) => ({
            ...q,
            href: pageOf[q.menuId],
            count: summary ? Number(summary?.[q.source]?.find((e) => String(e.key).toUpperCase() === q.key)?.count ?? 0) : null,
        }));
    }, [summary, path, modules]);

    const details = [
        user?.employeeId || user?.empId || user?.id ? { icon: IdCard, label: 'Employee ID', value: user.employeeId || user.empId || user.id } : null,
        user?.userName && user.userName !== name ? { icon: UserRound, label: 'User Name', value: user.userName } : null,
        user?.email ? { icon: Mail, label: 'Email', value: user.email } : null,
        user?.mobile || user?.phone || user?.contact ? { icon: Phone, label: 'Mobile', value: user.mobile || user.phone || user.contact } : null,
        { icon: ShieldCheck, label: 'Role', value: toTitleCase(role) },
        { icon: Compass, label: 'Access', value: `${modules.length} ${modules.length === 1 ? 'Module' : 'Modules'} · ${pageCount} ${pageCount === 1 ? 'Page' : 'Pages'}` },
    ].filter(Boolean);

    return (
        <div className="mx-auto w-full max-w-[1200px] px-2 pb-[24px] pt-[16px] sm:px-[16px]">
            {/* Hero */}
            <section
                className="relative overflow-hidden rounded-[22px] px-[20px] py-[22px] text-white shadow-[0_24px_48px_-28px_var(--primary-color)] sm:px-[28px] sm:py-[26px]"
                style={{ background: 'linear-gradient(125deg, var(--primary-color) 0%, color-mix(in srgb, var(--primary-color) 62%, #1a0d07) 100%)' }}
            >
                <span aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-black/10 blur-3xl" />

                <div className="relative flex flex-col gap-[20px] lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium ring-1 ring-inset ring-white/20 backdrop-blur">
                            <GreetIcon className="h-3.5 w-3.5" /> {greet.text}
                        </span>
                        <h1 className="m-0 mt-[12px] text-sm font-semibold leading-snug text-white">
                            Welcome Back, {toTitleCase(firstName)}
                        </h1>
                        <p className="m-0 mt-1 max-w-[520px] text-xs text-white/80">
                            Here Is Everything You Can Work On Today. Pick A Page Below Or Press Ctrl+K To Search.
                        </p>
                    </div>

                    <div className="flex items-center gap-[20px]">
                        <div className="text-right">
                            <p className="m-0 flex items-center justify-end gap-1 text-[11px] uppercase tracking-wider text-white/70">
                                <CalendarDays className="h-3 w-3" /> Today
                            </p>
                            <p className="m-0 mt-1 text-sm font-semibold text-white">{dateText}</p>
                            <p className="m-0 mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-white ring-1 ring-inset ring-white/20 backdrop-blur">
                                <Clock3 className="h-3 w-3" /> {clock} {ampm}
                            </p>
                        </div>
                        <AnalogClock date={now} size={128} />
                    </div>
                </div>
            </section>

            <div className="mt-[16px] grid items-start gap-[16px] lg:grid-cols-[300px_minmax(0,1fr)]">
                {/* Profile */}
                <aside className="space-y-[16px] lg:sticky lg:top-[80px]">
                    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                        <div className="h-14 bg-[linear-gradient(120deg,var(--primary-soft),var(--primary-subtle))]" />
                        <div className="-mt-8 px-[16px] pb-[12px]">
                            <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-solid border-[var(--card-background-color)] bg-[linear-gradient(135deg,var(--primary-color),color-mix(in_srgb,var(--primary-color)_65%,black))] text-sm font-semibold text-white shadow-md">
                                {initials(name) || <UserRound className="h-6 w-6" />}
                            </span>
                            <p className="m-0 mt-2 flex items-center gap-1.5 text-sm font-semibold text-primaryText">
                                {toTitleCase(name)}
                                <BadgeCheck className="h-4 w-4 text-[var(--primary-color)]" />
                            </p>
                            <p className="m-0 text-xs text-mutedText">{toTitleCase(role)}</p>
                        </div>
                        <div className="divide-y divide-[var(--border-color)] border-t border-border px-[16px] py-1">
                            {details.map((d) => <InfoRow key={d.label} {...d} />)}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface px-[16px] py-[14px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                        <p className="m-0 flex items-center gap-1.5 text-xs font-semibold text-primaryText">
                            <Sparkles className="h-3.5 w-3.5 text-[var(--primary-color)]" /> Quick Tips
                        </p>
                        <ul className="m-0 mt-2 list-none space-y-2 p-0 text-xs text-secondaryText">
                            <li className="flex items-center gap-2">
                                <kbd className="inline-flex items-center gap-0.5 rounded border border-solid border-border bg-surface-muted px-1.5 py-px font-sans text-[11px] text-secondaryText"><Command className="h-3 w-3" />K</kbd>
                                Search Any Page
                            </li>
                            <li className="flex items-center gap-2">
                                <kbd className="rounded border border-solid border-border bg-surface-muted px-1.5 py-px font-sans text-[11px] text-secondaryText">Enter</kbd>
                                Moves To The Next Field In Forms
                            </li>
                            <li className="flex items-center gap-2">
                                <kbd className="rounded border border-solid border-border bg-surface-muted px-1.5 py-px font-sans text-[11px] text-secondaryText">Ctrl+S</kbd>
                                Saves The Form You Are On
                            </li>
                            <li>Change The Colour Theme Or Dark Mode From Your Profile Menu.</li>
                        </ul>
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
                            className="mt-[12px] flex w-full items-center justify-between gap-2 rounded-xl border border-solid border-[var(--primary-subtle)] bg-[var(--primary-subtle)] px-[12px] py-2.5 text-left transition hover:border-[var(--primary-color)]"
                        >
                            <span>
                                <span className="block text-xs font-semibold text-primaryText">Your Keyboard Shortcuts</span>
                                <span className="block text-[11px] text-mutedText">See And Change Every Key</span>
                            </span>
                            <KeyCombo combo="F1" size="xs" />
                        </button>
                    </div>
                </aside>

                <div className="min-w-0 space-y-[16px]">
                    {/* Waiting on you */}
                    {queues.length > 0 && (
                        <section className="rounded-2xl border border-border bg-surface p-[16px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                            <div className="mb-[12px] flex items-center justify-between">
                                <h2 className="m-0 text-sm font-semibold text-primaryText">Waiting On You</h2>
                                <span className="text-[11px] text-mutedText">Updates Every Minute</span>
                            </div>
                            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                                {queues.map((q) => {
                                    const m = getStatusMeta(q.key);
                                    const Icon = m.icon;
                                    const busy = q.count > 0;
                                    return (
                                        <Link
                                            key={q.menuId}
                                            to={q.href || '#'}
                                            className={cn(
                                                'group flex items-center gap-[12px] rounded-xl border border-solid px-[12px] py-[12px] no-underline transition',
                                                busy ? 'border-[var(--primary-subtle)] bg-[var(--primary-subtle)] hover:border-[var(--primary-color)]' : 'border-border hover:bg-surface-muted'
                                            )}
                                        >
                                            <span className={cn('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', busy ? 'bg-[var(--primary-color)] text-white' : 'bg-surface-muted text-secondaryText')}>
                                                <Icon className="h-4 w-4" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-xs text-mutedText">{q.label}</span>
                                                <span className="block text-sm font-semibold tabular-nums text-primaryText">{q.count === null ? '…' : q.count}</span>
                                            </span>
                                            <ChevronRight className="h-4 w-4 text-mutedText transition group-hover:translate-x-0.5 group-hover:text-[var(--primary-color)]" />
                                        </Link>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {/* Pages */}
                    <section className="rounded-2xl border border-border bg-surface p-[16px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                        <div className="mb-[12px] flex items-center justify-between">
                            <h2 className="m-0 text-sm font-semibold text-primaryText">Your Pages</h2>
                            <span className="text-[11px] text-mutedText">{pageCount} {pageCount === 1 ? 'Page' : 'Pages'} Assigned</span>
                        </div>

                        {pageCount === 0 ? (
                            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-[16px] py-[32px] text-center">
                                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-muted text-mutedText">
                                    <ShieldCheck className="h-5 w-5" />
                                </span>
                                <p className="m-0 text-sm font-semibold text-primaryText">No Pages Assigned Yet</p>
                                <p className="m-0 text-xs text-mutedText">Ask Your Administrator To Give Your Role Access To The Pages You Need.</p>
                            </div>
                        ) : fewPages ? (
                            // Few pages: big tiles.
                            <div className="grid gap-[12px] sm:grid-cols-2 xl:grid-cols-3">
                                {modules.flatMap((m) => m.pages.map((p) => ({ ...p, module: m }))).map((p) => (
                                    <Link
                                        key={p.id}
                                        to={p.path}
                                        className="group relative flex flex-col gap-[12px] overflow-hidden rounded-2xl border border-solid border-border bg-surface p-[16px] no-underline transition hover:-translate-y-0.5 hover:border-[var(--primary-color)] hover:shadow-[0_16px_32px_-20px_var(--primary-color)]"
                                    >
                                        <span className="flex items-center justify-between">
                                            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-color)] [&>svg]:h-5 [&>svg]:w-5">
                                                {isValidElement(p.module.icon) ? cloneElement(p.module.icon) : <Compass />}
                                            </span>
                                            <ArrowUpRight className="h-4 w-4 text-mutedText transition group-hover:text-[var(--primary-color)]" />
                                        </span>
                                        <span>
                                            <span className="block text-sm font-semibold text-primaryText">{p.title}</span>
                                            <span className="block text-xs text-mutedText">{p.module.title}</span>
                                        </span>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            // Many pages: one card per module.
                            <div className="grid gap-[12px] md:grid-cols-2">
                                {modules.map((m) => (
                                    <div key={m.id} className="rounded-xl border border-solid border-border">
                                        <div className="flex items-center gap-2.5 border-b border-border px-[12px] py-2.5">
                                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary-color)] [&>svg]:h-4 [&>svg]:w-4">
                                                {isValidElement(m.icon) ? cloneElement(m.icon) : <Compass />}
                                            </span>
                                            <span className="text-sm font-semibold text-primaryText">{m.title}</span>
                                            <span className="ml-auto rounded-full bg-surface-muted px-1.5 text-[11px] tabular-nums text-mutedText">{m.pages.length}</span>
                                        </div>
                                        <div className="flex flex-wrap gap-1.5 p-[12px]">
                                            {m.pages.map((p) => (
                                                <Link
                                                    key={p.id}
                                                    to={p.path}
                                                    className="inline-flex items-center gap-1 rounded-full border border-solid border-border bg-surface px-2.5 py-1 text-xs text-secondaryText no-underline transition hover:border-[var(--primary-color)] hover:bg-[var(--primary-subtle)] hover:text-[var(--primary-color)]"
                                                >
                                                    {p.title}
                                                    <ChevronRight className="h-3 w-3 opacity-60" />
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
};

export default WelcomeDashboard;
