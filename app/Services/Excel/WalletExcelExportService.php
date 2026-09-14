<?php

namespace App\Services\Excel;

use App\Models\WalletTransaction;
use App\Support\AfghanDateFormatter;
use Illuminate\Http\Request;

class WalletExcelExportService
{
    private const TYPE_LABELS = [
        'credit' => 'واریز',
        'debit' => 'برداشت',
    ];

    private const STATUS_LABELS = [
        'pending' => 'در انتظار',
        'completed' => 'تکمیل شده',
        'failed' => 'ناموفق',
        'cancelled' => 'لغو شده',
        'reversed' => 'برگشت داده شده',
    ];

    public function exportAgency(Request $request, int $agencyId)
    {
        $query = WalletTransaction::query()
            ->where('agency_id', $agencyId)
            ->orderByDesc('created_at');

        $this->applyFilters($request, $query);

        return $this->stream($query->limit(5000)->get(), 'agency-wallet-transactions');
    }

    public function exportAdmin(Request $request)
    {
        $query = WalletTransaction::with(['agency:id,name,city'])
            ->orderByDesc('created_at');

        $this->applyFilters($request, $query, true);

        return $this->stream($query->limit(5000)->get(), 'admin-wallet-transactions');
    }

    private function stream($transactions, string $prefix)
    {
        $headers = [
            'شناسه',
            'آژانس',
            'شهر',
            'نوع',
            'مبلغ (افغانی)',
            'موجودی پس از تراکنش',
            'وضعیت',
            'شرح',
            'مرجع',
            'تاریخ و ساعت',
        ];

        $rows = $transactions->map(function (WalletTransaction $tx) {
            return [
                $tx->id,
                $tx->agency?->name ?? '—',
                $tx->agency?->city ?? '—',
                self::TYPE_LABELS[$tx->type] ?? $tx->type,
                AfghanDateFormatter::formatCurrency($tx->amount ?? 0),
                AfghanDateFormatter::formatCurrency($tx->balance_after ?? 0),
                self::STATUS_LABELS[$tx->status] ?? $tx->status,
                $tx->description ?? '—',
                $tx->reference ?? '—',
                AfghanDateFormatter::formatDateTime($tx->created_at),
            ];
        })->all();

        $title = 'گزارش تراکنش‌های کیف پول — '.AfghanDateFormatter::formatDateTime(now());

        return (new RtlExcelExporter())
            ->addSheet($title, $headers, $rows, [10, 22, 14, 12, 18, 20, 14, 28, 18, 22])
            ->streamResponse($prefix.'-'.now()->format('Y-m-d').'.xlsx');
    }

    private function applyFilters(Request $request, $query, bool $includeAgency = false): void
    {
        if ($includeAgency && $request->filled('agency_id')) {
            $query->where('agency_id', $request->agency_id);
        }

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search, $includeAgency) {
                $q->where('description', 'like', "%{$search}%")
                    ->orWhere('reference', 'like', "%{$search}%")
                    ->orWhere('id', 'like', "%{$search}%");

                if ($includeAgency) {
                    $q->orWhereHas('agency', fn ($aq) => $aq->where('name', 'like', "%{$search}%"));
                }
            });
        }

        if ($request->filled('date_range')) {
            $now = now();
            match ($request->date_range) {
                'today' => $query->whereDate('created_at', $now->toDateString()),
                'week' => $query->whereBetween('created_at', [$now->copy()->startOfWeek(), $now->copy()->endOfWeek()]),
                'month' => $query->whereMonth('created_at', $now->month)->whereYear('created_at', $now->year),
                'quarter' => $query->whereBetween('created_at', [$now->copy()->startOfQuarter(), $now->copy()->endOfQuarter()]),
                'year' => $query->whereYear('created_at', $now->year),
                default => null,
            };
        }
    }
}
