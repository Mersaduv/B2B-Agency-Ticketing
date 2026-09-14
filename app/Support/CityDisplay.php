<?php

namespace App\Support;

use App\Models\City;

class CityDisplay
{
    /**
     * Build a human-readable city label.
     * Provincial capitals (name === province) show only the city name.
     */
    public static function label(?string $name, ?string $province, ?string $nameEn = null): string
    {
        if (! $name) {
            return '';
        }

        if ($province && $name === $province) {
            return $name;
        }

        if ($province) {
            return "{$name} ({$province})";
        }

        return $name;
    }

    public static function fromCity(City $city): string
    {
        $provinceName = $city->getAttributes()['province'] ?? null;

        if (! $provinceName && $city->relationLoaded('province')) {
            $provinceName = $city->getRelation('province')?->name_dari;
        }

        return self::label($city->name, $provinceName, $city->name_en);
    }

    /**
     * @return array{id: int, name: string, name_en: string|null, province: string|null, province_id: int|null, display_label: string}
     */
    public static function toAutocompleteOption(City $city): array
    {
        $provinceName = $city->getAttributes()['province'] ?? null;

        if (! $provinceName && $city->relationLoaded('province')) {
            $provinceName = $city->getRelation('province')?->name_dari;
        }

        return [
            'id' => $city->id,
            'name' => $city->name,
            'name_en' => $city->name_en,
            'province' => $provinceName,
            'province_id' => $city->province_id,
            'display_label' => self::label($city->name, $provinceName, $city->name_en),
        ];
    }
}
