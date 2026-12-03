<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\City;
use App\Models\Province;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CityController extends Controller
{
    /**
     * Display a listing of the cities.
     */
    public function index(Request $request): Response
    {
        $query = City::query()
            ->with('province')
            ->withCount(['originRoutes', 'destinationRoutes']);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('name_en', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%")
                    ->orWhere('province', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('is_active', $request->status === 'active');
        }

        $query->orderBy('province')->orderBy('name');

        $cities = $query->paginate(15)->withQueryString()->through(function (City $city) {
            return [
                'id' => $city->id,
                'name' => $city->name,
                'name_en' => $city->name_en,
                'code' => $city->code,
                'province' => $city->province,
                'province_id' => $city->province_id,
                'country' => $city->country,
                'is_active' => (bool) $city->is_active,
                'origin_routes_count' => (int) $city->origin_routes_count,
                'destination_routes_count' => (int) $city->destination_routes_count,
                'created_at' => optional($city->created_at)->format('Y-m-d H:i'),
                'updated_at' => optional($city->updated_at)->format('Y-m-d H:i'),
            ];
        });

        $stats = [
            'total' => City::count(),
            'active' => City::where('is_active', true)->count(),
            'inactive' => City::where('is_active', false)->count(),
        ];

        $provinces = Province::query()
            ->orderBy('name_dari')
            ->get()
            ->map(function (Province $province) {
                return [
                    'id' => $province->id,
                    'name' => $province->name_dari,
                    'english_name' => $province->name_english,
                    'code' => $province->code,
                ];
            });

        return Inertia::render('Admin/Cities/Index', [
            'cities' => $cities,
            'provinces' => $provinces,
            'stats' => $stats,
            'filters' => [
                'search' => $request->input('search', ''),
                'status' => $request->input('status', 'all'),
            ],
        ]);
    }

    /**
     * Store a newly created city.
     */
    public function store(Request $request)
    {
        $data = $this->validateCity($request);

        City::create($data);

        return redirect()->route('admin.cities.index')
            ->with('success', 'شهر جدید با موفقیت ثبت شد.');
    }

    /**
     * Update the specified city.
     */
    public function update(Request $request, City $city)
    {
        $data = $this->validateCity($request, $city);

        $city->update($data);

        return redirect()->route('admin.cities.index', $request->only('page', 'search', 'status'))
            ->with('success', 'اطلاعات شهر با موفقیت به‌روزرسانی شد.');
    }

    /**
     * Remove the specified city.
     */
    public function destroy(Request $request, City $city)
    {
        try {
            $city->delete();

            return redirect()->route('admin.cities.index', $request->only('page', 'search', 'status'))
                ->with('success', 'شهر با موفقیت حذف شد.');
        } catch (\Throwable $e) {
            return redirect()->route('admin.cities.index', $request->only('page', 'search', 'status'))
                ->with('error', 'حذف شهر به دلیل وجود وابستگی امکان‌پذیر نیست.');
        }
    }

    /**
     * Validate incoming city data.
     */
    private function validateCity(Request $request, City $city = null): array
    {
        $cityId = $city?->id;

        $codeRules = [
            'required',
            'string',
            'size:3',
            'regex:/^[A-Za-z]{3}$/',
        ];

        if (Schema::hasColumn('cities', 'code')) {
            $codeRules[] = Rule::unique('cities', 'code')->ignore($cityId);
        }

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:191',
                Rule::unique('cities', 'name')->ignore($cityId),
            ],
            'name_en' => [
                'nullable',
                'string',
                'max:191',
                Rule::unique('cities', 'name_en')->ignore($cityId),
            ],
            'province_id' => [
                'required',
                'exists:provinces,id',
            ],
            'province' => [
                'nullable',
                'string',
                'max:191',
            ],
            'country' => [
                'nullable',
                'string',
                'max:191',
            ],
            'is_active' => [
                'boolean',
            ],
            'code' => $codeRules,
        ], [
            'name.required' => 'نام شهر الزامی است.',
            'name.unique' => 'این نام شهر قبلاً ثبت شده است.',
            'name.max' => 'طول نام شهر نباید بیش از 191 کاراکتر باشد.',
            'name_en.unique' => 'نام انگلیسی شهر تکراری است.',
            'name_en.max' => 'نام انگلیسی شهر نباید بیش از 191 کاراکتر باشد.',
            'code.required' => 'کد شهر الزامی است.',
            'code.size' => 'کد شهر باید دقیقاً ۳ کاراکتر باشد.',
            'code.regex' => 'کد شهر باید فقط شامل حروف لاتین باشد.',
            'code.unique' => 'این کد قبلاً برای شهر دیگری ثبت شده است.',
            'province_id.required' => 'انتخاب ولایت الزامی است.',
            'province_id.exists' => 'ولایت انتخاب شده معتبر نیست.',
            'province.max' => 'طول نام ولایت نباید بیش از 191 کاراکتر باشد.',
            'country.max' => 'طول نام کشور نباید بیش از 191 کاراکتر باشد.',
        ]);

        if (array_key_exists('province_id', $validated) && $validated['province_id'] === '') {
            $validated['province_id'] = null;
        }

        if (!empty($validated['province_id'])) {
            $province = Province::find($validated['province_id']);
            if ($province) {
                $validated['province'] = $province->name_dari ?? $province->name_english ?? $province->name_pashto ?? $province->code ?? $validated['province'] ?? null;
            }
        } elseif ($city) {
            $validated['province_id'] = null;
            if (!array_key_exists('province', $validated)) {
                $validated['province'] = $city->province;
            }
        }

        $validated['country'] = $city->country ?? 'Afghanistan';
        $validated['is_active'] = $request->boolean('is_active', true);

        if (!empty($validated['code'])) {
            $validated['code'] = strtoupper($validated['code']);
        }

        if (!Schema::hasColumn('cities', 'code')) {
            unset($validated['code']);
        }

        return $validated;
    }
}

