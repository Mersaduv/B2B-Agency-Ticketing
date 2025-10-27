<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Province extends Model
{
    protected $fillable = [
        'name_dari',
        'name_pashto',
        'name_english',
        'code',
        'sort_order',
        'is_active'
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'sort_order' => 'integer'
    ];

    // Scope for active provinces
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    // Scope for ordering
    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('name_dari');
    }

    // روابط
    public function cities(): HasMany
    {
        return $this->hasMany(City::class);
    }

    // متدهای کمکی
    public function getDisplayNameAttribute()
    {
        return $this->name_dari . ' (' . $this->name_english . ')';
    }
}
