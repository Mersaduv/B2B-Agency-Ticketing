<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\City;
use App\Support\CityDisplay;
use Illuminate\Http\Request;

class CityController extends Controller
{
    public function index()
    {
        $cities = City::query()
            ->active()
            ->with('province:id,name_dari,name_english,code')
            ->orderBy('name')
            ->get()
            ->map(fn (City $city) => CityDisplay::toAutocompleteOption($city));

        return response()->json([
            'success' => true,
            'data' => $cities,
        ]);
    }

    public function search(Request $request)
    {
        $query = trim($request->get('q', ''));

        $citiesQuery = City::query()
            ->active()
            ->with('province:id,name_dari,name_english,code')
            ->orderBy('name');

        if ($query !== '') {
            $citiesQuery->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('name_en', 'like', "%{$query}%")
                    ->orWhere('province', 'like', "%{$query}%")
                    ->orWhere('code', 'like', "%{$query}%")
                    ->orWhereHas('province', function ($pq) use ($query) {
                        $pq->where('name_dari', 'like', "%{$query}%")
                            ->orWhere('name_english', 'like', "%{$query}%");
                    });
            });
        }

        $cities = $citiesQuery
            ->limit($query === '' ? 500 : 30)
            ->get()
            ->map(fn (City $city) => CityDisplay::toAutocompleteOption($city));

        return response()->json([
            'success' => true,
            'data' => $cities,
        ]);
    }
}
