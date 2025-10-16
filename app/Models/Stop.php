<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Stop extends Model
{
    use HasFactory;

    protected $fillable = [
        'company_id',
        'name',
        'address',
        'city',
        'province',
        'coordinates',
        'is_terminal',
        'facilities',
    ];

    protected $casts = [
        'is_terminal' => 'boolean',
        'facilities' => 'array',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class);
    }
}
