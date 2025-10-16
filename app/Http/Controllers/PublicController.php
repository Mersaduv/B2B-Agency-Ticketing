<?php

namespace App\Http\Controllers;

use App\Models\Route;
use App\Models\Trip;
use App\Models\Company;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PublicController extends Controller
{
    public function showRoute(Request $request, $slug)
    {
        $date = $request->get('date');

        // Find the route by slug
        $route = Route::where('slug', $slug)->first();

        if (!$route) {
            abort(404, 'Route not found');
        }

        // Get trips for this route on the specified date
        $trips = Trip::with(['company', 'seats'])
            ->where('route_id', $route->id)
            ->where('departure_date', $date)
            ->where('is_active', true)
            ->get();

        // Get all companies for filtering
        $companies = Company::where('is_active', true)->get();

        return Inertia::render('BusRoute', [
            'route' => $route,
            'trips' => $trips,
            'companies' => $companies,
            'date' => $date,
        ]);
    }
}
