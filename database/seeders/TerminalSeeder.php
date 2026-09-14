<?php

namespace Database\Seeders;

use App\Models\City;
use App\Models\Company;
use App\Models\Terminal;
use App\Models\User;
use Illuminate\Database\Seeder;

class TerminalSeeder extends Seeder
{
    public function run(): void
    {
        $companies = Company::query()->get();

        if ($companies->isEmpty()) {
            $testUser = User::where('email', 'transport@test.com')->first();
            if ($testUser?->company_id) {
                $companies = Company::where('id', $testUser->company_id)->get();
            }
        }

        if ($companies->isEmpty()) {
            $this->command->warn('هیچ شرکتی یافت نشد. ابتدا شرکت حمل‌ونقل را seed کنید.');

            return;
        }

        if (City::count() === 0) {
            $this->command->warn('شهری یافت نشد. ابتدا CitySeeder را اجرا کنید.');

            return;
        }

        $catalog = $this->terminalCatalog();
        $created = 0;

        foreach ($companies as $company) {
            foreach ($catalog as $item) {
                $city = City::where('code', $item['city_code'])->first();
                if (! $city) {
                    continue;
                }

                $terminal = Terminal::updateOrCreate(
                    [
                        'company_id' => $company->id,
                        'city_id' => $city->id,
                        'name' => $item['name'],
                    ],
                    [
                        'name_en' => $item['name_en'],
                        'latitude' => $item['latitude'] ?? ($city->latitude ? (float) $city->latitude + ($item['lat_offset'] ?? 0) : null),
                        'longitude' => $item['longitude'] ?? ($city->longitude ? (float) $city->longitude + ($item['lng_offset'] ?? 0) : null),
                        'address' => $item['address'],
                        'contact_number' => $item['contact_number'],
                        'contact_email' => $item['contact_email'] ?? null,
                        'facilities' => $item['facilities'],
                        'is_active' => $item['is_active'] ?? true,
                    ]
                );

                if ($terminal->wasRecentlyCreated || $terminal->wasChanged()) {
                    $created++;
                }
            }
        }

        $this->command->info("ترمینال‌ها seed شدند ({$created} ایجاد/به‌روزرسانی برای {$companies->count()} شرکت).");
    }

    /**
     * ترمینال‌های واقعی‌نما برای شهرهای اصلی مسیرهای افغانستان
     */
    private function terminalCatalog(): array
    {
        $full = [
            'parking' => true,
            'waiting_area' => true,
            'ticket_office' => true,
            'security' => true,
            'wifi' => true,
            'restroom' => true,
            'restaurant' => true,
            'cafe' => true,
            'atm' => true,
            'prayer_room' => true,
            'luggage_storage' => true,
            'medical' => false,
        ];

        $standard = [
            'parking' => true,
            'waiting_area' => true,
            'ticket_office' => true,
            'security' => true,
            'wifi' => true,
            'restroom' => true,
            'restaurant' => false,
            'cafe' => true,
            'atm' => false,
            'prayer_room' => true,
            'luggage_storage' => true,
            'medical' => false,
        ];

        $basic = [
            'parking' => true,
            'waiting_area' => true,
            'ticket_office' => true,
            'security' => true,
            'wifi' => false,
            'restroom' => true,
            'restaurant' => false,
            'cafe' => false,
            'atm' => false,
            'prayer_room' => true,
            'luggage_storage' => false,
            'medical' => false,
        ];

        return [
            // کابل
            [
                'city_code' => 'KBL',
                'name' => 'ترمینال مرکزی کابل (سرای شهزاده)',
                'name_en' => 'Kabul Central Terminal (Sara-e-Shahzada)',
                'address' => 'کابل، ناحیه ۱، نزدیک سرای شهزاده',
                'contact_number' => '0700111001',
                'contact_email' => 'kabul.central@terminals.af',
                'lat_offset' => 0.01,
                'lng_offset' => 0.008,
                'facilities' => $full,
            ],
            [
                'city_code' => 'KBL',
                'name' => 'ترمینال شمال کابل (خیرخانه)',
                'name_en' => 'Kabul North Terminal (Khair Khana)',
                'address' => 'کابل، خیرخانه، جاده مزار شریف',
                'contact_number' => '0700111002',
                'contact_email' => 'kabul.north@terminals.af',
                'lat_offset' => 0.03,
                'lng_offset' => -0.01,
                'facilities' => $standard,
            ],
            [
                'city_code' => 'KBL',
                'name' => 'ترمینال جنوب کابل (دارالامان)',
                'name_en' => 'Kabul South Terminal (Darulaman)',
                'address' => 'کابل، دارالامان، جنب میدان ترمینال',
                'contact_number' => '0700111003',
                'facilities' => $standard,
            ],
            [
                'city_code' => 'KBL',
                'name' => 'ترمینال شرق کابل (پل چرخی)',
                'name_en' => 'Kabul East Terminal (Pul-e-Charkhi)',
                'address' => 'کابل، مسیر جلال‌آباد، نزدیک پل چرخی',
                'contact_number' => '0700111004',
                'facilities' => $basic,
                'is_active' => true,
            ],

            // هرات
            [
                'city_code' => 'HRT',
                'name' => 'ترمینال مرکزی هرات',
                'name_en' => 'Herat Central Terminal',
                'address' => 'هرات، شهر نو، خیابان اصلی ترمینال',
                'contact_number' => '0700222001',
                'contact_email' => 'herat.central@terminals.af',
                'facilities' => $full,
            ],
            [
                'city_code' => 'HRT',
                'name' => 'ترمینال شرقی هرات',
                'name_en' => 'Herat East Terminal',
                'address' => 'هرات، جاده قندهار، ورودی شرقی',
                'contact_number' => '0700222002',
                'facilities' => $standard,
            ],

            // مزار شریف
            [
                'city_code' => 'MZR',
                'name' => 'ترمینال مرکزی مزار شریف',
                'name_en' => 'Mazar-e-Sharif Central Terminal',
                'address' => 'مزار شریف، نزدیک روضه شریف',
                'contact_number' => '0700333001',
                'contact_email' => 'mazar.central@terminals.af',
                'facilities' => $full,
            ],
            [
                'city_code' => 'MZR',
                'name' => 'ترمینال غربی مزار شریف',
                'name_en' => 'Mazar-e-Sharif West Terminal',
                'address' => 'مزار شریف، جاده هرات، شهرک غرب',
                'contact_number' => '0700333002',
                'facilities' => $standard,
            ],

            // قندهار
            [
                'city_code' => 'KDH',
                'name' => 'ترمینال مرکزی قندهار',
                'name_en' => 'Kandahar Central Terminal',
                'address' => 'قندهار، شهر کهنه، میدان ترمینال',
                'contact_number' => '0700444001',
                'contact_email' => 'kandahar.central@terminals.af',
                'facilities' => $full,
            ],
            [
                'city_code' => 'KDH',
                'name' => 'ترمینال شمالی قندهار',
                'name_en' => 'Kandahar North Terminal',
                'address' => 'قندهار، جاده کابل، ورودی شمال',
                'contact_number' => '0700444002',
                'facilities' => $standard,
            ],

            // جلال‌آباد
            [
                'city_code' => 'JBD',
                'name' => 'ترمینال مرکزی جلال‌آباد',
                'name_en' => 'Jalalabad Central Terminal',
                'address' => 'جلال‌آباد، خیابان اصلی، نزدیک بازار مرکزی',
                'contact_number' => '0700555001',
                'facilities' => $standard,
            ],
            [
                'city_code' => 'JBD',
                'name' => 'ترمینال غربی جلال‌آباد',
                'name_en' => 'Jalalabad West Terminal',
                'address' => 'جلال‌آباد، جاده کابل',
                'contact_number' => '0700555002',
                'facilities' => $basic,
            ],

            // کندز
            [
                'city_code' => 'KDZ',
                'name' => 'ترمینال مرکزی کندز',
                'name_en' => 'Kunduz Central Terminal',
                'address' => 'کندز، مرکز شهر، میدان ترمینال',
                'contact_number' => '0700666001',
                'facilities' => $standard,
            ],

            // غزنی
            [
                'city_code' => 'GZN',
                'name' => 'ترمینال مرکزی غزنی',
                'name_en' => 'Ghazni Central Terminal',
                'address' => 'غزنی، جاده کابل–قندهار',
                'contact_number' => '0700777001',
                'facilities' => $standard,
            ],

            // بامیان
            [
                'city_code' => 'BMN',
                'name' => 'ترمینال مرکزی بامیان',
                'name_en' => 'Bamyan Central Terminal',
                'address' => 'بامیان، مرکز شهر',
                'contact_number' => '0700888001',
                'facilities' => $basic,
            ],

            // بلخ
            [
                'city_code' => 'BAL-BLK',
                'name' => 'ترمینال بلخ',
                'name_en' => 'Balkh Terminal',
                'address' => 'بلخ، نزدیک شهر باستانی',
                'contact_number' => '0700999001',
                'facilities' => $basic,
                'is_active' => false,
            ],

            // چاریکار (پروان)
            [
                'city_code' => 'CHR',
                'name' => 'ترمینال چاریکار',
                'name_en' => 'Charikar Terminal',
                'address' => 'چاریکار، مرکز ولایت پروان',
                'contact_number' => '0700122011',
                'facilities' => $basic,
            ],

            // اسدآباد (کنر)
            [
                'city_code' => 'ASD',
                'name' => 'ترمینال اسدآباد',
                'name_en' => 'Asadabad Terminal',
                'address' => 'اسدآباد، مرکز کنر',
                'contact_number' => '0700122022',
                'facilities' => $basic,
            ],

            // فراه
            [
                'city_code' => 'FRH',
                'name' => 'ترمینال مرکزی فراه',
                'name_en' => 'Farah Central Terminal',
                'address' => 'فراه، مرکز شهر',
                'contact_number' => '0700122033',
                'facilities' => $basic,
            ],

            // لشکرگاه (هلمند)
            [
                'city_code' => 'LKG',
                'name' => 'ترمینال لشکرگاه',
                'name_en' => 'Lashkar Gah Terminal',
                'address' => 'لشکرگاه، مرکز هلمند',
                'contact_number' => '0700122044',
                'facilities' => $standard,
            ],

            // تورخم (مرز)
            [
                'city_code' => 'NAN-TRK',
                'name' => 'ترمینال تورخم',
                'name_en' => 'Torkham Border Terminal',
                'address' => 'تورخم، گذرگاه مرزی ننگرهار',
                'contact_number' => '0700122055',
                'facilities' => $standard,
            ],

            // حیرتان (مرز)
            [
                'city_code' => 'BAL-HRT',
                'name' => 'ترمینال حیرتان',
                'name_en' => 'Hairatan Border Terminal',
                'address' => 'حیرتان، گذرگاه مرزی بلخ',
                'contact_number' => '0700122066',
                'facilities' => $standard,
            ],

            // پل خمری
            [
                'city_code' => 'PKH',
                'name' => 'ترمینال پل خمری',
                'name_en' => 'Pul-e-Khumri Terminal',
                'address' => 'پل خمری، مرکز بغلان',
                'contact_number' => '0700122077',
                'facilities' => $standard,
            ],

            // گردیز
            [
                'city_code' => 'GRD',
                'name' => 'ترمینال گردیز',
                'name_en' => 'Gardez Terminal',
                'address' => 'گردیز، مرکز پکتیا',
                'contact_number' => '0700122088',
                'facilities' => $basic,
            ],

            // فیض‌آباد
            [
                'city_code' => 'FYZ',
                'name' => 'ترمینال فیض‌آباد',
                'name_en' => 'Fayzabad Terminal',
                'address' => 'فیض‌آباد، مرکز بدخشان',
                'contact_number' => '0700122099',
                'facilities' => $basic,
            ],

            // زرنج
            [
                'city_code' => 'ZRJ',
                'name' => 'ترمینال زرنج',
                'name_en' => 'Zaranj Terminal',
                'address' => 'زرنج، مرکز نیمروز',
                'contact_number' => '0700122110',
                'facilities' => $basic,
            ],

            // شبرغان
            [
                'city_code' => 'SHB',
                'name' => 'ترمینال شبرغان',
                'name_en' => 'Sheberghan Terminal',
                'address' => 'شبرغان، مرکز جوزجان',
                'contact_number' => '0700122121',
                'facilities' => $basic,
            ],

            // میمنه
            [
                'city_code' => 'MMN',
                'name' => 'ترمینال میمنه',
                'name_en' => 'Maymana Terminal',
                'address' => 'میمنه، مرکز فاریاب',
                'contact_number' => '0700122132',
                'facilities' => $basic,
            ],

            // اسلام قلعه
            [
                'city_code' => 'HRT-ISQ',
                'name' => 'ترمینال اسلام قلعه',
                'name_en' => 'Islam Qala Border Terminal',
                'address' => 'اسلام قلعه، گذرگاه مرزی هرات',
                'contact_number' => '0700122143',
                'facilities' => $standard,
            ],
        ];
    }
}
