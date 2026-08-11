<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Company;
use App\Models\Trip;
use App\Services\ManifestFormatter;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ManifestController extends Controller
{
    public function index(Request $request)
    {
        $filters = [
            'search' => trim((string) $request->input('search', '')),
            'status' => $request->input('status', 'all'),
            'payment_status' => $request->input('payment_status', 'all'),
            'company_id' => $request->input('company_id', 'all'),
            'date_from' => $request->input('date_from'),
            'date_to' => $request->input('date_to'),
        ];

        $perPage = (int) $request->input('per_page', 25);
        $perPage = max(10, min(100, $perPage));
        $filters['per_page'] = $perPage;

        $baseQuery = Booking::query()
            ->join('trips', 'bookings.trip_id', '=', 'trips.id')
            ->leftJoin('routes', 'trips.route_id', '=', 'routes.id')
            ->leftJoin('cities as origin_cities', 'routes.origin_city_id', '=', 'origin_cities.id')
            ->leftJoin('cities as destination_cities', 'routes.destination_city_id', '=', 'destination_cities.id');

        $this->applyFilters($baseQuery, $filters);

        $summary = (clone $baseQuery)
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN bookings.status = 'confirmed' THEN 1 ELSE 0 END) as confirmed")
            ->selectRaw("SUM(CASE WHEN bookings.status = 'pending' THEN 1 ELSE 0 END) as pending")
            ->selectRaw("SUM(CASE WHEN bookings.status = 'cancelled' THEN 1 ELSE 0 END) as cancelled")
            ->selectRaw("SUM(CASE WHEN bookings.status = 'completed' THEN 1 ELSE 0 END) as completed")
            ->selectRaw("SUM(CASE WHEN bookings.payment_status = 'paid' THEN 1 ELSE 0 END) as paid")
            ->selectRaw("SUM(CASE WHEN bookings.status IN ('confirmed','completed') THEN COALESCE(bookings.final_amount,0) ELSE 0 END) as revenue")
            ->selectRaw("SUM(COALESCE(NULLIF(bookings.group_size, 0), 1)) as passenger_count")
            ->first();

        $manifests = (clone $baseQuery)
            ->select('bookings.*')
            ->with([
                'trip.route.originCity',
                'trip.route.destinationCity',
                'trip.company',
                'trip.vehicle',
                'trip.driver',
                'agency',
                'tripSeat',
                'seat',
            ])
            ->orderByDesc('trips.departure_date')
            ->orderByDesc('trips.departure_time')
            ->orderByDesc('bookings.created_at')
            ->paginate($perPage)
            ->withQueryString();

        $manifests->getCollection()->transform(function (Booking $booking) {
            $booking->manifest_passengers = ManifestFormatter::buildPassengerEntriesForBooking($booking);
            $booking->manifest_seat_numbers = ManifestFormatter::resolveSeatNumbersForBooking($booking);
            $booking->manifest_passenger_count = count($booking->manifest_passengers);

            return $booking;
        });

        $stats = [
            'total' => (int) ($summary->total ?? 0),
            'confirmed' => (int) ($summary->confirmed ?? 0),
            'pending' => (int) ($summary->pending ?? 0),
            'cancelled' => (int) ($summary->cancelled ?? 0),
            'completed' => (int) ($summary->completed ?? 0),
            'paid' => (int) ($summary->paid ?? 0),
            'revenue' => (float) ($summary->revenue ?? 0),
            'passengers' => (int) ($summary->passenger_count ?? 0),
        ];

        $companyOptions = Company::query()
            ->whereHas('trips')
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($company) => [
                'value' => (string) $company->id,
                'label' => $company->name,
            ]);

        $statusOptions = [
            ['value' => 'all', 'label' => 'همه وضعیت‌ها'],
            ['value' => 'pending', 'label' => 'در انتظار'],
            ['value' => 'confirmed', 'label' => 'تایید شده'],
            ['value' => 'completed', 'label' => 'تکمیل شده'],
            ['value' => 'cancelled', 'label' => 'لغو شده'],
        ];

        $paymentStatusOptions = [
            ['value' => 'all', 'label' => 'همه وضعیت‌های پرداخت'],
            ['value' => 'paid', 'label' => 'پرداخت شده'],
            ['value' => 'pending', 'label' => 'در انتظار'],
            ['value' => 'failed', 'label' => 'ناموفق'],
            ['value' => 'refunded', 'label' => 'بازگشت داده شده'],
        ];

        return Inertia::render('Admin/Manifests/Index', [
            'manifests' => $manifests,
            'stats' => $stats,
            'filters' => $filters,
            'statusOptions' => $statusOptions,
            'paymentStatusOptions' => $paymentStatusOptions,
            'companyOptions' => $companyOptions,
        ]);
    }

    public function show(Trip $trip)
    {
        $context = ManifestFormatter::buildTripContext($trip);

        return Inertia::render('Admin/Manifests/Show', [
            'trip' => $context['trip'],
            'stats' => $context['stats'],
            'seatSummary' => $context['seat_summary'],
            'generatedAt' => $context['generated_at'],
            'meta' => $context['meta'],
        ]);
    }

    private function applyFilters($query, array $filters): void
    {
        $query->whereIn('bookings.status', ['pending', 'confirmed', 'completed', 'cancelled']);

        if ($filters['search'] !== '') {
            $search = '%' . $filters['search'] . '%';
            $query->where(function ($q) use ($search) {
                $q->where('bookings.pnr_code', 'like', $search)
                    ->orWhere('bookings.pnr', 'like', $search)
                    ->orWhere('bookings.passenger_name', 'like', $search)
                    ->orWhere('bookings.passenger_phone', 'like', $search)
                    ->orWhere('trips.trip_code', 'like', $search)
                    ->orWhere('trips.bus_number', 'like', $search)
                    ->orWhere('origin_cities.name', 'like', $search)
                    ->orWhere('destination_cities.name', 'like', $search);
            });
        }

        if ($filters['status'] !== 'all') {
            $query->where('bookings.status', $filters['status']);
        }

        if ($filters['payment_status'] !== 'all') {
            $query->where('bookings.payment_status', $filters['payment_status']);
        }

        if ($filters['company_id'] !== 'all' && $filters['company_id'] !== null && $filters['company_id'] !== '') {
            $query->where('trips.company_id', $filters['company_id']);
        }

        if (!empty($filters['date_from'])) {
            $query->whereDate('trips.departure_date', '>=', $filters['date_from']);
        }

        if (!empty($filters['date_to'])) {
            $query->whereDate('trips.departure_date', '<=', $filters['date_to']);
        }
    }
}


