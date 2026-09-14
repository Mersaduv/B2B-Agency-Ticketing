<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Driver;
use App\Models\Trip;
use App\Services\Excel\RtlExcelExporter;
use App\Support\AfghanDateFormatter;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class ReportController extends Controller
{
    public function occupancy(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->toDateString());
        $dateTo = $request->input('date_to', today()->addDays(7)->toDateString());

        $trips = Trip::with(['route.originCity', 'route.destinationCity', 'driver', 'vehicle', 'tripSeats'])
            ->where('company_id', $companyId)
            ->where('status', '!=', 'cancelled')
            ->whereDate('departure_date', '>=', $dateFrom)
            ->whereDate('departure_date', '<=', $dateTo)
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->limit(200)
            ->get()
            ->map(function ($trip) {
                $seats = $trip->tripSeats;
                $total = $trip->total_seats ?: $seats->count();
                $sold = $seats->whereIn('status', ['paid', 'booked'])->count();
                $hold = $seats->where('status', 'hold')->count();
                $blocked = $seats->where('status', 'blocked')->count();
                $free = $seats->where('status', 'free')->count();
                $booked = $sold + $hold;

                return [
                    'id' => $trip->id,
                    'route' => [
                        'origin' => $trip->route?->originCity?->name,
                        'destination' => $trip->route?->destinationCity?->name,
                    ],
                    'departure_date' => $trip->departure_date,
                    'departure_time' => $trip->departure_time,
                    'status' => $trip->status,
                    'driver' => $trip->driver?->name,
                    'vehicle' => $trip->vehicle?->plate_number ?? $trip->vehicle?->registration_number,
                    'total_seats' => $total,
                    'free_seats' => $free,
                    'sold_seats' => $sold,
                    'hold_seats' => $hold,
                    'blocked_seats' => $blocked,
                    'booked_seats' => $booked,
                    'occupancy' => $total > 0 ? round($booked / $total * 100, 1) : 0,
                ];
            });

        $stats = [
            'avg_occupancy' => round($trips->avg('occupancy') ?: 0, 1),
            'total_trips' => $trips->count(),
            'total_capacity' => $trips->sum('total_seats'),
            'total_booked' => $trips->sum('booked_seats'),
            'total_blocked' => $trips->sum('blocked_seats'),
        ];

        return Inertia::render('Transport/Reports/Occupancy', [
            'trips' => $trips,
            'stats' => $stats,
            'filters' => ['date_from' => $dateFrom, 'date_to' => $dateTo],
        ]);
    }

    public function revenue(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->subDays(13)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());

        $daily = [];
        $start = Carbon::parse($dateFrom);
        $end = Carbon::parse($dateTo);
        for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
            $dayBookings = Booking::whereHas('trip', fn ($q) => $q->where('company_id', $companyId))
                ->whereDate('booking_date', $date)
                ->where('status', '!=', 'cancelled');

            $daily[] = [
                'date' => $date->toDateString(),
                'amount' => (float) (clone $dayBookings)->sum('final_amount'),
                'count' => (clone $dayBookings)->count(),
            ];
        }

        $stats = [
            'total_revenue' => collect($daily)->sum('amount'),
            'total_bookings' => collect($daily)->sum('count'),
            'avg_daily' => count($daily) > 0 ? collect($daily)->avg('amount') : 0,
        ];

        return Inertia::render('Transport/Reports/Revenue', [
            'daily' => $daily,
            'stats' => $stats,
            'filters' => ['date_from' => $dateFrom, 'date_to' => $dateTo],
        ]);
    }

    public function driverPerformance(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->subDays(30)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());

        $drivers = Driver::where('company_id', $companyId)
            ->get()
            ->map(function ($driver) use ($dateFrom, $dateTo) {
                $trips = Trip::where('driver_id', $driver->id)
                    ->where('status', '!=', 'cancelled')
                    ->whereDate('departure_date', '>=', $dateFrom)
                    ->whereDate('departure_date', '<=', $dateTo)
                    ->get();

                $tripIds = $trips->pluck('id');
                $revenue = Booking::whereIn('trip_id', $tripIds)
                    ->where('status', '!=', 'cancelled')
                    ->sum('final_amount');

                $tickets = Booking::whereIn('trip_id', $tripIds)
                    ->where('status', '!=', 'cancelled')
                    ->count();

                $completed = $trips->where('status', 'completed')->count();
                $cancelled = $trips->where('status', 'cancelled')->count();

                return [
                    'id' => $driver->id,
                    'name' => $driver->name,
                    'phone' => $driver->phone,
                    'status' => $driver->status,
                    'experience_years' => $driver->experience_years,
                    'trips_count' => $trips->count(),
                    'completed_trips' => $completed,
                    'cancelled_trips' => $cancelled,
                    'tickets_sold' => $tickets,
                    'revenue' => (float) $revenue,
                ];
            })
            ->sortByDesc('revenue')
            ->values();

        $stats = [
            'total_drivers' => $drivers->count(),
            'active_drivers' => $drivers->where('status', 'active')->count(),
            'total_revenue' => $drivers->sum('revenue'),
            'total_trips' => $drivers->sum('trips_count'),
        ];

        return Inertia::render('Transport/Reports/DriverPerformance', [
            'drivers' => $drivers,
            'stats' => $stats,
            'filters' => ['date_from' => $dateFrom, 'date_to' => $dateTo],
        ]);
    }

    public function export(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->subDays(13)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());

        $bookings = Booking::with(['trip.route.originCity', 'trip.route.destinationCity', 'agency'])
            ->whereHas('trip', fn ($q) => $q->where('company_id', $companyId))
            ->whereDate('booking_date', '>=', $dateFrom)
            ->whereDate('booking_date', '<=', $dateTo)
            ->where('status', '!=', 'cancelled')
            ->orderByDesc('booking_date')
            ->limit(3000)
            ->get();

        $headers = ['PNR', 'مسافر', 'آژانس', 'مبدا', 'مقصد', 'تاریخ سفر', 'مبلغ', 'وضعیت', 'تاریخ رزرو'];
        $rows = $bookings->map(fn ($b) => [
            $b->pnr_code ?? '—',
            $b->passenger_name ?? '—',
            $b->agency?->name ?? '—',
            $b->trip?->route?->originCity?->name ?? '—',
            $b->trip?->route?->destinationCity?->name ?? '—',
            AfghanDateFormatter::formatDate($b->trip?->departure_date),
            AfghanDateFormatter::formatCurrency($b->final_amount ?? 0),
            $b->status,
            AfghanDateFormatter::formatDateTime($b->booking_date ?? $b->created_at),
        ])->all();

        $title = 'گزارش فروش شرکت — '.AfghanDateFormatter::formatDateTime(now());

        return (new RtlExcelExporter())
            ->addSheet($title, $headers, $rows, [14, 20, 18, 14, 14, 16, 16, 12, 20])
            ->streamResponse('transport-sales-'.now()->format('Y-m-d').'.xlsx');
    }
}
