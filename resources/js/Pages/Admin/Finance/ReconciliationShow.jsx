import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import { formatCurrency, formatDateTime, formatNumber } from '@/Utils/formatters';
import {
    ArrowRight,
    FolderPlus,
    RefreshCw,
    Scale,
    FileWarning,
    MessageSquare,
    UserPlus,
    Wallet,
    BookOpen,
    GitCompare,
    Ticket,
    RotateCcw,
} from 'lucide-react';

const severityLabel = {
    critical: 'بحرانی',
    high: 'بالا',
    medium: 'متوسط',
    low: 'کم',
};

const severityPill = {
    critical: 'bg-slate-800 text-white',
    high: 'bg-slate-700 text-white',
    medium: 'bg-slate-200 text-slate-700',
    low: 'bg-slate-100 text-slate-600',
};

const caseStatusLabel = {
    open: 'باز',
    investigating: 'در بررسی',
    resolved: 'حل‌شده',
    written_off: 'بسته‌شده',
};

const eventLabel = {
    detected: 'تشخیص',
    opened: 'باز شدن',
    assigned: 'اختصاص',
    commented: 'یادداشت',
    action_preview: 'پیش‌نمایش',
    action_applied: 'اعمال عملیات',
    status_changed: 'تغییر وضعیت',
    closed: 'بستن',
};

const suggestedLabel = {
    rebuild_or_adjust: 'بازسازی یا اصلاح لجر',
    investigate_unlinked: 'بررسی بلیت‌های بدون لینک',
    investigate_refunds: 'بررسی استردادها',
};

function DualAction({ icon: Icon, fa, en, onClick, disabled, tone = 'neutral' }) {
    const tones = {
        neutral: 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50',
        warn: 'border-amber-200 bg-amber-50 text-amber-950 hover:bg-amber-100/80',
        danger: 'border-rose-200 bg-rose-50 text-rose-950 hover:bg-rose-100/80',
        primary: 'border-sky-200 bg-sky-50 text-sky-950 hover:bg-sky-100/80',
    };

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-right transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${tones[tone] || tones.neutral}`}
        >
            {Icon ? <Icon className="h-4 w-4 shrink-0 opacity-80" /> : null}
            <span className="leading-tight">
                <span className="block text-xs font-semibold">{fa}</span>
                <span className="block text-[10px] font-normal tracking-wide text-slate-500" dir="ltr">{en}</span>
            </span>
        </button>
    );
}

function SectionCard({ title, hint, children, className = '' }) {
    return (
        <section className={`rounded-2xl border border-slate-200 bg-white ${className}`}>
            <div className="border-b border-slate-100 px-5 py-3.5">
                <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                {hint ? <p className="mt-0.5 text-xs text-slate-500">{hint}</p> : null}
            </div>
            <div className="p-5">{children}</div>
        </section>
    );
}

function EmptyNote({ children }) {
    return <p className="text-sm text-slate-500 py-2">{children}</p>;
}

function SimpleTable({ headers, children, empty }) {
    const hasRows = Array.isArray(children) ? children.length > 0 : Boolean(children);
    if (!hasRows) return <EmptyNote>{empty}</EmptyNote>;

    return (
        <div className="overflow-x-auto -mx-1">
            <table className="w-full text-sm min-w-[480px]">
                <thead>
                    <tr className="border-b border-slate-100">
                        {headers.map((h) => (
                            <th key={h} className="pb-2 text-right text-xs font-semibold text-slate-500 whitespace-nowrap">
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">{children}</tbody>
            </table>
        </div>
    );
}

export default function ReconciliationShow({
    agency,
    diagnosis,
    cases = [],
    activeCase = null,
    events = [],
    assignees = [],
    admins = [],
    currentUserId = null,
}) {
    const { flash } = usePage().props;
    const metrics = diagnosis?.metrics || {};
    const sales = metrics.sales_wallet_match || {};
    const exceptions = diagnosis?.exceptions || [];
    const walletGap = Number(metrics.wallet_gap || 0);
    const hasWalletGap = Math.abs(walletGap) >= 0.01;
    const assigneeOptions = (assignees?.length ? assignees : admins) || [];

    const [modal, setModal] = useState(null);

    const commentForm = useForm({ message: '' });
    const assignForm = useForm({ assigned_to: activeCase?.assigned_to || '' });
    const actionForm = useForm({ reason: '' });

    useEffect(() => {
        assignForm.setData('assigned_to', activeCase?.assigned_to || '');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeCase?.id, activeCase?.assigned_to]);

    const preview = useMemo(() => {
        const balance = Number(metrics.wallet_balance || 0);
        const ledger = Number(metrics.ledger_balance || 0);
        if (modal === 'rebuild') {
            return {
                title: 'بازسازی موجودی',
                en: 'Rebuild',
                body: `موجودی از ${formatCurrency(balance)} به ${formatCurrency(ledger)} تغییر می‌کند. لجر تغییر نمی‌کند.`,
            };
        }
        if (modal === 'adjust') {
            const type = walletGap > 0 ? 'Credit' : 'Debit';
            return {
                title: 'اصلاح لجر',
                en: 'Adjustment',
                body: `یک ${type} اصلاحی به مبلغ ${formatCurrency(Math.abs(walletGap))} ثبت می‌شود تا لجر با موجودی فعلی (${formatCurrency(balance)}) یکی شود.`,
            };
        }
        if (modal === 'writeoff') {
            return {
                title: 'بستن پرونده',
                en: 'Write-off',
                body: 'اعداد کیف تغییر نمی‌کنند؛ پرونده با دلیل برای حسابرسی بسته می‌شود.',
            };
        }
        return null;
    }, [modal, metrics, walletGap]);

    const openCase = () => {
        router.post(route('admin.finance.reconciliation.open-case', agency.id), {}, { preserveScroll: true });
    };

    const submitComment = (e) => {
        e.preventDefault();
        if (!activeCase) return;
        commentForm.post(route('admin.finance.reconciliation.comment', activeCase.id), {
            preserveScroll: true,
            onSuccess: () => commentForm.reset('message'),
        });
    };

    const submitAssign = (e) => {
        e.preventDefault();
        if (!activeCase) return;
        assignForm.post(route('admin.finance.reconciliation.assign', activeCase.id), { preserveScroll: true });
    };

    const setStatus = (status) => {
        if (!activeCase) return;
        router.post(route('admin.finance.reconciliation.status', activeCase.id), { status }, { preserveScroll: true });
    };

    const submitAction = (e) => {
        e.preventDefault();
        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                setModal(null);
                actionForm.reset();
            },
        };

        if (modal === 'rebuild') {
            actionForm.post(route('admin.finance.reconciliation.rebuild', agency.id), opts);
        } else if (modal === 'adjust') {
            actionForm.post(route('admin.finance.reconciliation.adjust', agency.id), opts);
        } else if (modal === 'writeoff') {
            actionForm.post(route('admin.finance.reconciliation.write-off', agency.id), opts);
        }
    };

    const unlinked = diagnosis.unlinked_bookings || [];
    const missingRefunds = diagnosis.missing_refund_credits || [];
    const recentTxns = diagnosis.recent_transactions || [];

    return (
        <AdminLayout title={`تطبیق — ${agency.name}`}>
            <Head title={`تطبیق ${agency.name}`} />
            <ListPage>
                <ListPageHeader
                    title={`بررسی تطبیق: ${agency.name}`}
                    description="مقایسه موجودی، لجر و فروش — با پرونده پیگیری و عملیات اصلاحی"
                    actions={(
                        <div className="flex flex-wrap items-center gap-2 justify-end">
                            <RowAction href={route('admin.finance.reconciliation')} icon={ArrowRight} label="بازگشت" />
                            <DualAction
                                icon={FolderPlus}
                                fa="تشخیص مجدد"
                                en="Open case"
                                tone="primary"
                                onClick={openCase}
                            />
                            <DualAction
                                icon={RefreshCw}
                                fa="بازسازی موجودی"
                                en="Rebuild"
                                tone="warn"
                                disabled={!hasWalletGap}
                                onClick={() => { actionForm.setData('reason', ''); setModal('rebuild'); }}
                            />
                            <DualAction
                                icon={Scale}
                                fa="اصلاح لجر"
                                en="Adjustment"
                                tone="danger"
                                disabled={!hasWalletGap}
                                onClick={() => { actionForm.setData('reason', ''); setModal('adjust'); }}
                            />
                            <DualAction
                                icon={FileWarning}
                                fa="بستن پرونده"
                                en="Write-off"
                                onClick={() => { actionForm.setData('reason', ''); setModal('writeoff'); }}
                            />
                        </div>
                    )}
                />

                {(flash?.success || flash?.error) && (
                    <div className={`rounded-xl border px-4 py-3 text-sm ${flash.error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
                        {flash.success || flash.error}
                    </div>
                )}

                <StatsGrid columns={5}>
                    <StatCard title="موجودی کیف" value={formatCurrency(metrics.wallet_balance || 0)} icon={Wallet} color="blue" />
                    <StatCard title="لجر" value={formatCurrency(metrics.ledger_balance || 0)} icon={BookOpen} color="sky" />
                    <StatCard
                        title="اختلاف کیف"
                        value={formatCurrency(walletGap)}
                        icon={GitCompare}
                        color={hasWalletGap ? 'amber' : 'emerald'}
                    />
                    <StatCard title="اختلاف فروش" value={formatCurrency(sales.debit_gap || 0)} icon={Ticket} color="gray" />
                    <StatCard title="اختلاف استرداد" value={formatCurrency(sales.refund_gap || 0)} icon={RotateCcw} color="gray" />
                </StatsGrid>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    <div className="xl:col-span-8 space-y-5">
                        <SectionCard
                            title="یافته‌های تشخیص"
                            hint="علت‌های محاسبه‌شده از مقایسه موجودی، لجر و فروش"
                        >
                            {exceptions.length === 0 ? (
                                <EmptyNote>اختلاف فعالی تشخیص داده نشد.</EmptyNote>
                            ) : (
                                <ul className="space-y-3">
                                    {exceptions.map((ex) => (
                                        <li
                                            key={ex.code}
                                            className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                                <div>
                                                    <div className="text-sm font-semibold text-slate-900">{ex.title}</div>
                                                    <p className="mt-1 text-sm text-slate-600 leading-6">{ex.message}</p>
                                                </div>
                                                <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${severityPill[ex.severity] || severityPill.medium}`}>
                                                    {severityLabel[ex.severity] || ex.severity}
                                                </span>
                                            </div>
                                            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                                <span dir="ltr">مبلغ: {formatCurrency(ex.amount || 0)}</span>
                                                {ex.count != null ? <span>موارد: {formatNumber(ex.count)}</span> : null}
                                                <span>پیشنهاد: {suggestedLabel[ex.suggested_action] || ex.suggested_action || '—'}</span>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </SectionCard>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                            <SectionCard title="بلیت بدون لینک کیف" hint="پرداخت‌شده بدون wallet_transaction_id">
                                <SimpleTable headers={['PNR', 'مبلغ', 'تاریخ']} empty="موردی ثبت نشده است.">
                                    {unlinked.map((b) => (
                                        <tr key={b.id}>
                                            <td className="py-2.5 font-mono text-xs text-slate-700">{b.pnr || b.id}</td>
                                            <td className="py-2.5 tabular-nums text-slate-800 text-right" dir="rtl">{formatCurrency(b.amount)}</td>
                                            <td className="py-2.5 text-slate-600">{b.booking_date || '—'}</td>
                                        </tr>
                                    ))}
                                </SimpleTable>
                            </SectionCard>

                            <SectionCard title="استرداد ناقص" hint="استرداد ثبت‌شده بدون Credit کامل">
                                <SimpleTable headers={['PNR', 'استرداد', 'وضعیت']} empty="موردی ثبت نشده است.">
                                    {missingRefunds.map((b) => (
                                        <tr key={b.id}>
                                            <td className="py-2.5 font-mono text-xs text-slate-700">{b.pnr || b.id}</td>
                                            <td className="py-2.5 tabular-nums text-slate-800 text-right" dir="rtl">{formatCurrency(b.refund_amount)}</td>
                                            <td className="py-2.5 text-slate-600">{b.payment_status}</td>
                                        </tr>
                                    ))}
                                </SimpleTable>
                            </SectionCard>
                        </div>

                        <SectionCard title="آخرین تراکنش‌های کیف" hint="۲۵ تراکنش اخیر completed">
                            <SimpleTable headers={['نوع', 'مبلغ', 'مانده بعد', 'توضیح', 'زمان']} empty="تراکنشی نیست.">
                                {recentTxns.map((t) => (
                                    <tr key={t.id}>
                                        <td className="py-2.5 text-slate-700 whitespace-nowrap">
                                            {t.type === 'credit' ? 'Credit' : 'Debit'}
                                            {t.is_adjustment ? ' · اصلاحی' : ''}
                                        </td>
                                        <td className="py-2.5 tabular-nums text-slate-800 text-right" dir="rtl">{formatCurrency(t.amount)}</td>
                                        <td className="py-2.5 tabular-nums text-slate-800 text-right" dir="rtl">{formatCurrency(t.balance_after)}</td>
                                        <td className="py-2.5 text-xs text-slate-600 max-w-[220px] truncate" title={t.description}>{t.description}</td>
                                        <td className="py-2.5 text-xs text-slate-500 whitespace-nowrap">{formatDateTime(t.created_at)}</td>
                                    </tr>
                                ))}
                            </SimpleTable>
                        </SectionCard>
                    </div>

                    <div className="xl:col-span-4 space-y-5">
                        <SectionCard title="پرونده فعال" hint="رهگیری و پیگیری اختلاف">
                            {!activeCase ? (
                                <div className="space-y-3">
                                    <EmptyNote>پرونده بازی وجود ندارد.</EmptyNote>
                                    <DualAction icon={FolderPlus} fa="باز کردن پرونده" en="Open case" tone="primary" onClick={openCase} />
                                </div>
                            ) : (
                                <div className="space-y-4 text-sm">
                                    <dl className="grid grid-cols-2 gap-3">
                                        <div>
                                            <dt className="text-xs text-slate-500">شناسه</dt>
                                            <dd className="mt-0.5 font-medium text-slate-900">#{activeCase.id}</dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-slate-500">وضعیت</dt>
                                            <dd className="mt-0.5 font-medium text-slate-900">{caseStatusLabel[activeCase.status] || activeCase.status}</dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-slate-500">شدت</dt>
                                            <dd className="mt-0.5 font-medium text-slate-900">{severityLabel[activeCase.severity] || activeCase.severity}</dd>
                                        </div>
                                        <div>
                                            <dt className="text-xs text-slate-500">نوع اصلی</dt>
                                            <dd className="mt-0.5 font-medium text-slate-900 text-xs">{activeCase.primary_gap_type || '—'}</dd>
                                        </div>
                                    </dl>

                                    <TableRowActions>
                                        <RowAction onClick={() => setStatus('investigating')} label="شروع بررسی" variant="primary" />
                                        <RowAction onClick={() => setStatus('resolved')} label="حل‌شده" variant="success" />
                                        <RowAction onClick={() => setStatus('written_off')} label="بستن" variant="default" />
                                    </TableRowActions>

                                    <form onSubmit={submitAssign} className="space-y-2 border-t border-slate-100 pt-4">
                                        <label className="block text-xs font-medium text-slate-600">مسئول پیگیری مالی</label>
                                        {activeCase.assignee?.name && (
                                            <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-xs text-slate-700">
                                                مسئول فعلی: <span className="font-semibold">{activeCase.assignee.name}</span>
                                            </div>
                                        )}
                                        <select
                                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                                            value={assignForm.data.assigned_to || ''}
                                            onChange={(e) => assignForm.setData('assigned_to', e.target.value || '')}
                                        >
                                            <option value="">— بدون مسئول —</option>
                                            {assigneeOptions.map((u) => (
                                                <option key={u.id} value={u.id}>
                                                    {u.name}{u.email ? ` — ${u.email}` : ''}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="flex flex-wrap gap-1.5">
                                            <RowAction type="submit" icon={UserPlus} label="ثبت اختصاص" variant="primary" />
                                            {currentUserId && (
                                                <RowAction
                                                    type="button"
                                                    label="به من بسپار"
                                                    variant="default"
                                                    onClick={() => {
                                                        assignForm.setData('assigned_to', String(currentUserId));
                                                        assignForm.post(route('admin.finance.reconciliation.assign', activeCase.id), {
                                                            preserveScroll: true,
                                                        });
                                                    }}
                                                />
                                            )}
                                        </div>
                                        {assigneeOptions.length === 0 && (
                                            <p className="text-xs text-amber-700">هیچ کاربر پلتفرم واجد شرایطی برای اختصاص یافت نشد.</p>
                                        )}
                                    </form>

                                    <form onSubmit={submitComment} className="space-y-2 border-t border-slate-100 pt-4">
                                        <label className="block text-xs font-medium text-slate-600">یادداشت پیگیری</label>
                                        <textarea
                                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm min-h-[88px] bg-white"
                                            value={commentForm.data.message}
                                            onChange={(e) => commentForm.setData('message', e.target.value)}
                                            placeholder="نتیجه بررسی، تماس با آژانس، ..."
                                        />
                                        <RowAction type="submit" icon={MessageSquare} label="ثبت یادداشت" variant="default" />
                                    </form>
                                </div>
                            )}
                        </SectionCard>

                        <SectionCard title="تایم‌لاین" hint="رویدادهای پرونده فعال">
                            <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                                {events.length === 0 && <EmptyNote>رویدادی نیست. ابتدا پرونده را باز کنید.</EmptyNote>}
                                {events.map((ev) => (
                                    <div key={ev.id} className="relative pr-3 border-r-2 border-slate-200">
                                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                                            <span className="font-medium text-slate-700">{eventLabel[ev.event_type] || ev.event_type}</span>
                                            <span>{formatDateTime(ev.created_at)}</span>
                                        </div>
                                        <p className="mt-1 text-sm text-slate-800 leading-6">{ev.message || '—'}</p>
                                        <p className="mt-0.5 text-[11px] text-slate-500">{ev.actor?.name || 'سیستم'}</p>
                                    </div>
                                ))}
                            </div>
                        </SectionCard>

                        <SectionCard title="تاریخچه پرونده‌ها">
                            <div className="space-y-2.5">
                                {cases.length === 0 && <EmptyNote>پرونده‌ای ثبت نشده.</EmptyNote>}
                                {cases.map((c) => (
                                    <div key={c.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2.5">
                                        <div>
                                            <div className="text-sm font-medium text-slate-900">
                                                #{c.id} — {caseStatusLabel[c.status] || c.status}
                                            </div>
                                            <div className="mt-0.5 text-xs text-slate-500">
                                                {c.primary_gap_type || '—'} · <span dir="rtl" className="tabular-nums">{formatCurrency(c.wallet_gap)}</span>
                                            </div>
                                        </div>
                                        <div className="text-xs text-slate-500 shrink-0">{c.assignee?.name || '—'}</div>
                                    </div>
                                ))}
                            </div>
                        </SectionCard>

                        <SectionCard title="راهنمای تصمیم">
                            <ul className="space-y-2.5 text-sm text-slate-700">
                                <li className="flex gap-2">
                                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />
                                    <span>لجر درست، موجودی منحرف → <strong>بازسازی موجودی</strong> <span className="text-slate-400 text-xs" dir="ltr">(Rebuild)</span></span>
                                </li>
                                <li className="flex gap-2">
                                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />
                                    <span>موجودی واقعی درست، لجر ناقص → <strong>اصلاح لجر</strong> <span className="text-slate-400 text-xs" dir="ltr">(Adjustment)</span></span>
                                </li>
                                <li className="flex gap-2">
                                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />
                                    <span>اختلاف غیرقابل بازیابی → <strong>بستن پرونده</strong> <span className="text-slate-400 text-xs" dir="ltr">(Write-off)</span></span>
                                </li>
                            </ul>
                        </SectionCard>
                    </div>
                </div>
            </ListPage>

            {modal && preview && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5">
                        <div>
                            <h3 className="text-lg font-semibold text-slate-900">{preview.title}</h3>
                            <p className="text-xs text-slate-500 mt-0.5" dir="ltr">{preview.en}</p>
                        </div>
                        <p className="mt-3 text-sm text-slate-600 leading-7">{preview.body}</p>
                        <form onSubmit={submitAction} className="mt-4 space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">
                                    دلیل {modal === 'rebuild' ? '(اختیاری)' : '(الزامی)'}
                                </label>
                                <textarea
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm min-h-[90px]"
                                    value={actionForm.data.reason}
                                    onChange={(e) => actionForm.setData('reason', e.target.value)}
                                    required={modal !== 'rebuild'}
                                    placeholder="مثال: شارژ بانکی دستی ثبت شده؛ Credit لجر جا مانده است"
                                />
                                {actionForm.errors.reason && (
                                    <p className="text-xs text-rose-600 mt-1">{actionForm.errors.reason}</p>
                                )}
                            </div>
                            <div className="flex justify-end gap-2">
                                <RowAction type="button" label="انصراف" onClick={() => setModal(null)} />
                                <RowAction
                                    type="submit"
                                    label="تأیید و اجرا"
                                    variant={modal === 'adjust' ? 'danger' : modal === 'rebuild' ? 'warning' : 'primary'}
                                    disabled={actionForm.processing}
                                />
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
