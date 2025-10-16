<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Province;

class ProvinceSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $provinces = [
            ['name_dari' => 'کابل', 'name_pashto' => 'کابل', 'name_english' => 'Kabul', 'code' => 'KAB', 'sort_order' => 1],
            ['name_dari' => 'هرات', 'name_pashto' => 'هرات', 'name_english' => 'Herat', 'code' => 'HER', 'sort_order' => 2],
            ['name_dari' => 'بلخ', 'name_pashto' => 'بلخ', 'name_english' => 'Balkh', 'code' => 'BAL', 'sort_order' => 3],
            ['name_dari' => 'قندهار', 'name_pashto' => 'قندهار', 'name_english' => 'Kandahar', 'code' => 'KAN', 'sort_order' => 4],
            ['name_dari' => 'ننگرهار', 'name_pashto' => 'ننگرهار', 'name_english' => 'Nangarhar', 'code' => 'NAN', 'sort_order' => 5],
            ['name_dari' => 'بدخشان', 'name_pashto' => 'بدخشان', 'name_english' => 'Badakhshan', 'code' => 'BAD', 'sort_order' => 6],
            ['name_dari' => 'غزنی', 'name_pashto' => 'غزنی', 'name_english' => 'Ghazni', 'code' => 'GHA', 'sort_order' => 7],
            ['name_dari' => 'فاریاب', 'name_pashto' => 'فاریاب', 'name_english' => 'Faryab', 'code' => 'FAR', 'sort_order' => 8],
            ['name_dari' => 'کندز', 'name_pashto' => 'کندز', 'name_english' => 'Kunduz', 'code' => 'KUN', 'sort_order' => 9],
            ['name_dari' => 'تخار', 'name_pashto' => 'تخار', 'name_english' => 'Takhar', 'code' => 'TAK', 'sort_order' => 10],
            ['name_dari' => 'پکتیا', 'name_pashto' => 'پکتیا', 'name_english' => 'Paktia', 'code' => 'PAK', 'sort_order' => 11],
            ['name_dari' => 'پکتیکا', 'name_pashto' => 'پکتیکا', 'name_english' => 'Paktika', 'code' => 'PAK2', 'sort_order' => 12],
            ['name_dari' => 'کاپیسا', 'name_pashto' => 'کاپیسا', 'name_english' => 'Kapisa', 'code' => 'KAP', 'sort_order' => 13],
            ['name_dari' => 'پروان', 'name_pashto' => 'پروان', 'name_english' => 'Parwan', 'code' => 'PAR', 'sort_order' => 14],
            ['name_dari' => 'لوگر', 'name_pashto' => 'لوگر', 'name_english' => 'Logar', 'code' => 'LOG', 'sort_order' => 15],
            ['name_dari' => 'وردک', 'name_pashto' => 'وردک', 'name_english' => 'Wardak', 'code' => 'WAR', 'sort_order' => 16],
            ['name_dari' => 'بامیان', 'name_pashto' => 'بامیان', 'name_english' => 'Bamyan', 'code' => 'BAM', 'sort_order' => 17],
            ['name_dari' => 'دایکندی', 'name_pashto' => 'دایکندی', 'name_english' => 'Daykundi', 'code' => 'DAY', 'sort_order' => 18],
            ['name_dari' => 'غور', 'name_pashto' => 'غور', 'name_english' => 'Ghor', 'code' => 'GHO', 'sort_order' => 19],
            ['name_dari' => 'فراه', 'name_pashto' => 'فراه', 'name_english' => 'Farah', 'code' => 'FAR2', 'sort_order' => 20],
            ['name_dari' => 'نیمروز', 'name_pashto' => 'نیمروز', 'name_english' => 'Nimroz', 'code' => 'NIM', 'sort_order' => 21],
            ['name_dari' => 'هلمند', 'name_pashto' => 'هلمند', 'name_english' => 'Helmand', 'code' => 'HEL', 'sort_order' => 22],
            ['name_dari' => 'ارزگان', 'name_pashto' => 'ارزگان', 'name_english' => 'Uruzgan', 'code' => 'URU', 'sort_order' => 23],
            ['name_dari' => 'زابل', 'name_pashto' => 'زابل', 'name_english' => 'Zabul', 'code' => 'ZAB', 'sort_order' => 24],
            ['name_dari' => 'کنر', 'name_pashto' => 'کنر', 'name_english' => 'Kunar', 'code' => 'KUN2', 'sort_order' => 25],
            ['name_dari' => 'نورستان', 'name_pashto' => 'نورستان', 'name_english' => 'Nuristan', 'code' => 'NUR', 'sort_order' => 26],
            ['name_dari' => 'لگمان', 'name_pashto' => 'لگمان', 'name_english' => 'Laghman', 'code' => 'LAG', 'sort_order' => 27],
            ['name_dari' => 'پنجشیر', 'name_pashto' => 'پنجشیر', 'name_english' => 'Panjshir', 'code' => 'PAN', 'sort_order' => 28],
            ['name_dari' => 'سمنگان', 'name_pashto' => 'سمنگان', 'name_english' => 'Samangan', 'code' => 'SAM', 'sort_order' => 29],
            ['name_dari' => 'بغلان', 'name_pashto' => 'بغلان', 'name_english' => 'Baghlan', 'code' => 'BAG', 'sort_order' => 30],
            ['name_dari' => 'سرپل', 'name_pashto' => 'سرپل', 'name_english' => 'Sar-e Pol', 'code' => 'SAR', 'sort_order' => 31],
            ['name_dari' => 'جوزجان', 'name_pashto' => 'جوزجان', 'name_english' => 'Jowzjan', 'code' => 'JOW', 'sort_order' => 32],
            ['name_dari' => 'بادغیس', 'name_pashto' => 'بادغیس', 'name_english' => 'Badghis', 'code' => 'BAD2', 'sort_order' => 33],
            ['name_dari' => 'فراه', 'name_pashto' => 'فراه', 'name_english' => 'Farah', 'code' => 'FAR3', 'sort_order' => 34],
        ];

        foreach ($provinces as $province) {
            Province::create($province);
        }
    }
}
