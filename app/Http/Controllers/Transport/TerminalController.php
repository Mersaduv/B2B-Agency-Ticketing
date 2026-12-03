<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\City;
use App\Models\Terminal;
use App\Models\Trip;
use App\Models\TripSchedule;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class TerminalController extends Controller
{
    public function index(Request $request)
    {
        $companyId = Auth::user()->company_id;

        $query = Terminal::with('city')
            ->where('company_id', $companyId);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('name_en', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%")
                    ->orWhere('contact_number', 'like', "%{$search}%")
                    ->orWhereHas('city', function ($cityQuery) use ($search) {
                        $cityQuery->where('name', 'like', "%{$search}%")
                            ->orWhere('name_en', 'like', "%{$search}%");
                    });
            });
        }

        if ($request->filled('status')) {
            if ($request->status === 'active') {
                $query->where('is_active', true);
            } elseif ($request->status === 'inactive') {
                $query->where('is_active', false);
            }
        }

        if ($request->filled('city_id')) {
            $query->where('city_id', $request->city_id);
        }

        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $allowedSorts = ['created_at', 'name', 'city_id', 'is_active'];

        if (! in_array($sortBy, $allowedSorts, true)) {
            $sortBy = 'created_at';
        }

        $terminals = $query
            ->orderBy($sortBy, $sortOrder === 'asc' ? 'asc' : 'desc')
            ->paginate(\App\Support\PageLoadPolicy::LIST_PAGE_SIZE)
            ->withQueryString();

        $cities = City::forAutocomplete();

        return Inertia::render('Transport/Terminals/Index', [
            'terminals' => $terminals,
            'cities' => $cities,
            'filters' => $request->only(['search', 'status', 'city_id', 'sort_by', 'sort_order']),
            'stats' => [
                'total' => Terminal::where('company_id', $companyId)->count(),
                'active' => Terminal::where('company_id', $companyId)->where('is_active', true)->count(),
                'inactive' => Terminal::where('company_id', $companyId)->where('is_active', false)->count(),
                'cities_covered' => Terminal::where('company_id', $companyId)
                    ->distinct()
                    ->count('city_id'),
            ],
        ]);
    }

    public function create()
    {
        return Inertia::render('Transport/Terminals/Create', [
            'cities' => City::forAutocomplete(),
            'facilityOptions' => $this->facilityOptions(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validateTerminal($request);
        $companyId = Auth::user()->company_id;

        Terminal::create([
            ...$validated,
            'company_id' => $companyId,
            'facilities' => $this->normalizeFacilities($request->input('facilities', [])),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return redirect()->route('transport.terminals.index')
            ->with('success', 'ترمینال با موفقیت ایجاد شد.');
    }

    public function edit(Terminal $terminal)
    {
        $this->authorizeCompany($terminal);

        $terminal->load('city');

        return Inertia::render('Transport/Terminals/Edit', [
            'terminal' => $terminal,
            'cities' => City::forAutocomplete(),
            'facilityOptions' => $this->facilityOptions(),
        ]);
    }

    public function update(Request $request, Terminal $terminal)
    {
        $this->authorizeCompany($terminal);

        $validated = $this->validateTerminal($request);

        $terminal->update([
            ...$validated,
            'facilities' => $this->normalizeFacilities($request->input('facilities', [])),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return redirect()->route('transport.terminals.index')
            ->with('success', 'ترمینال با موفقیت به‌روزرسانی شد.');
    }

    public function destroy(Terminal $terminal)
    {
        $this->authorizeCompany($terminal);

        $inUse = Trip::where('departure_terminal_id', $terminal->id)
            ->orWhere('arrival_terminal_id', $terminal->id)
            ->exists()
            || TripSchedule::where('departure_terminal_id', $terminal->id)
                ->orWhere('arrival_terminal_id', $terminal->id)
                ->exists();

        if ($inUse) {
            return redirect()->route('transport.terminals.index')
                ->with('error', 'این ترمینال در سفر یا برنامه زمانی استفاده شده و قابل حذف نیست. می‌توانید آن را غیرفعال کنید.');
        }

        $terminal->delete();

        return redirect()->route('transport.terminals.index')
            ->with('success', 'ترمینال با موفقیت حذف شد.');
    }

    private function validateTerminal(Request $request): array
    {
        $request->merge([
            'latitude' => $request->filled('latitude') ? $request->latitude : null,
            'longitude' => $request->filled('longitude') ? $request->longitude : null,
            'name_en' => $request->filled('name_en') ? $request->name_en : null,
            'address' => $request->filled('address') ? $request->address : null,
            'contact_number' => $request->filled('contact_number') ? $request->contact_number : null,
            'contact_email' => $request->filled('contact_email') ? $request->contact_email : null,
        ]);

        $validated = $request->validate([
            'city_id' => 'required|exists:cities,id',
            'name' => 'required|string|max:255',
            'name_en' => 'nullable|string|max:255',
            'address' => 'nullable|string|max:1000',
            'contact_number' => 'nullable|string|max:30',
            'contact_email' => 'nullable|email|max:255',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'facilities' => 'nullable|array',
            'facilities.*' => 'string|max:50',
            'is_active' => 'boolean',
        ], [
            'city_id.required' => 'انتخاب شهر الزامی است',
            'city_id.exists' => 'شهر انتخاب‌شده معتبر نیست',
            'name.required' => 'نام ترمینال الزامی است',
            'contact_email.email' => 'ایمیل معتبر نیست',
            'latitude.between' => 'عرض جغرافیایی باید بین ۹۰- و ۹۰ باشد',
            'longitude.between' => 'طول جغرافیایی باید بین ۱۸۰- و ۱۸۰ باشد',
        ]);

        unset($validated['facilities'], $validated['is_active']);

        return $validated;
    }

    private function normalizeFacilities(array $facilities): array
    {
        $allowed = collect($this->facilityOptions())->pluck('key')->all();
        $selected = array_values(array_intersect($facilities, $allowed));

        $result = [];
        foreach ($allowed as $key) {
            $result[$key] = in_array($key, $selected, true);
        }

        return $result;
    }

    private function facilityOptions(): array
    {
        return [
            ['key' => 'parking', 'label' => 'پارکینگ'],
            ['key' => 'waiting_area', 'label' => 'سالن انتظار'],
            ['key' => 'ticket_office', 'label' => 'باجه بلیت'],
            ['key' => 'security', 'label' => 'حفاظت / بازرسی'],
            ['key' => 'wifi', 'label' => 'وای‌فای'],
            ['key' => 'restroom', 'label' => 'سرویس بهداشتی'],
            ['key' => 'restaurant', 'label' => 'رستوران'],
            ['key' => 'cafe', 'label' => 'کافه'],
            ['key' => 'atm', 'label' => 'خودپرداز'],
            ['key' => 'prayer_room', 'label' => 'نمازخانه'],
            ['key' => 'luggage_storage', 'label' => 'انبار بار'],
            ['key' => 'medical', 'label' => 'خدمات پزشکی'],
        ];
    }

    private function authorizeCompany(Terminal $terminal): void
    {
        if ((int) $terminal->company_id !== (int) Auth::user()->company_id) {
            abort(403, 'دسترسی به این ترمینال مجاز نیست.');
        }
    }
}
