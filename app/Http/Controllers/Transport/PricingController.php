<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\Trip;
use App\Models\TripSchedule;
use App\Support\PageLoadPolicy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class PricingController extends Controller
{
    public function baseFares()
    {
        return $this->commission();
    }

    public function dynamic()
    {
        return $this->commission();
    }

    public function discounts()
    {
        return $this->commission();
    }

    public function commission(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $company = Company::query()
            ->select(['id', 'default_commission_percent', 'default_hold_minutes'])
            ->findOrFail($companyId);

        $defaultCommission = (float) ($company->default_commission_percent ?? 0);

        $schedules = TripSchedule::query()
            ->select(['id', 'route_id', 'departure_time', 'base_price', 'commission_percent', 'is_active', 'operator_id'])
            ->with([
                'route:id,origin_city_id,destination_city_id',
                'route.originCity:id,name',
                'route.destinationCity:id,name',
            ])
            ->where('operator_id', $companyId)
            ->orderByDesc('id')
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE, ['*'], 'schedules_page')
            ->withQueryString()
            ->through(fn (TripSchedule $s) => [
                'id' => $s->id,
                'route' => ($s->route?->originCity?->name ?? '—').' ← '.($s->route?->destinationCity?->name ?? '—'),
                'departure_time' => $s->departure_time,
                'base_price' => (float) $s->base_price,
                'commission_percent' => (float) ($s->commission_percent ?? $defaultCommission),
                'is_active' => (bool) $s->is_active,
            ]);

        $trips = Trip::query()
            ->select([
                'id', 'route_id', 'departure_date', 'departure_time',
                'base_price', 'agent_commission_percent', 'status', 'company_id',
            ])
            ->with([
                'route:id,origin_city_id,destination_city_id',
                'route.originCity:id,name',
                'route.destinationCity:id,name',
            ])
            ->where('company_id', $companyId)
            ->where('status', '!=', 'cancelled')
            ->whereDate('departure_date', '>=', today())
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE, ['*'], 'trips_page')
            ->withQueryString()
            ->through(fn (Trip $t) => [
                'id' => $t->id,
                'route' => ($t->route?->originCity?->name ?? '—').' ← '.($t->route?->destinationCity?->name ?? '—'),
                'departure_date' => $t->departure_date instanceof \Carbon\Carbon
                    ? $t->departure_date->toDateString()
                    : $t->departure_date,
                'departure_time' => $t->departure_time instanceof \Carbon\Carbon
                    ? $t->departure_time->format('H:i')
                    : (is_string($t->departure_time) ? substr((string) $t->departure_time, 0, 5) : $t->departure_time),
                'base_price' => (float) $t->base_price,
                'agent_commission_percent' => (float) ($t->agent_commission_percent ?? $defaultCommission),
            ]);

        return Inertia::render('Transport/Pricing/Commission', [
            'company' => [
                'default_commission_percent' => $defaultCommission,
                'default_hold_minutes' => $company->defaultHoldMinutes(),
            ],
            'schedules' => $schedules,
            'trips' => $trips,
        ]);
    }

    public function updateDefaultCommission(Request $request)
    {
        $data = $request->validate([
            'default_commission_percent' => 'required|numeric|min:0|max:50',
        ]);

        $company = Company::findOrFail(Auth::user()->company_id);
        $company->update([
            'default_commission_percent' => $data['default_commission_percent'],
        ]);

        return back()->with('success', 'کمیسیون پیش‌فرض شرکت به‌روز شد.');
    }

    public function updateScheduleCommission(Request $request, int $schedule)
    {
        $data = $request->validate([
            'commission_percent' => 'required|numeric|min:0|max:50',
        ]);

        $row = TripSchedule::query()
            ->where('operator_id', Auth::user()->company_id)
            ->findOrFail($schedule);

        $row->update(['commission_percent' => $data['commission_percent']]);

        return back()->with('success', 'کمیسیون زمان‌بندی به‌روز شد.');
    }

    public function updateTripCommission(Request $request, int $trip)
    {
        $data = $request->validate([
            'agent_commission_percent' => 'required|numeric|min:0|max:50',
        ]);

        $row = Trip::query()
            ->where('company_id', Auth::user()->company_id)
            ->findOrFail($trip);

        $row->update(['agent_commission_percent' => $data['agent_commission_percent']]);

        return back()->with('success', 'کمیسیون سفر به‌روز شد.');
    }
}
