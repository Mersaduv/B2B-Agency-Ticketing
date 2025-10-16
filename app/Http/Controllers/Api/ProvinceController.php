<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Province;
use Illuminate\Http\Request;

class ProvinceController extends Controller
{
    /**
     * Get all active provinces
     */
    public function index()
    {
        $provinces = Province::active()
            ->ordered()
            ->select('id', 'name_dari', 'name_pashto', 'name_english', 'code')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $provinces
        ]);
    }

    /**
     * Search provinces by name
     */
    public function search(Request $request)
    {
        $query = $request->get('q', '');

        $provinces = Province::active()
            ->where(function($q) use ($query) {
                $q->where('name_dari', 'like', "%{$query}%")
                  ->orWhere('name_pashto', 'like', "%{$query}%")
                  ->orWhere('name_english', 'like', "%{$query}%");
            })
            ->ordered()
            ->select('id', 'name_dari', 'name_pashto', 'name_english', 'code')
            ->limit(20)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $provinces
        ]);
    }
}
