<?php

/**
 * شهرهای افغانستان — منبع داده seed
 *
 * province_code → کد ولایت در جدول provinces
 * code          → کد یکتا شهر (برای sync/updateOrCreate)
 *
 * @see docs/PROJECT_GUIDE.md (بخش ۸ — شهرها و مسیرها)
 */
return [
    // کابل
    ['province_code' => 'KAB', 'code' => 'KBL', 'name' => 'کابل', 'name_en' => 'Kabul', 'lat' => 34.5553, 'lng' => 69.2075],
    ['province_code' => 'KAB', 'code' => 'KBL-PGH', 'name' => 'پغمان', 'name_en' => 'Paghman', 'lat' => 34.5878, 'lng' => 68.9997],
    ['province_code' => 'KAB', 'code' => 'KBL-MSH', 'name' => 'موسایی', 'name_en' => 'Musahi', 'lat' => 34.4028, 'lng' => 69.1306],

    // هرات
    ['province_code' => 'HER', 'code' => 'HRT', 'name' => 'هرات', 'name_en' => 'Herat', 'lat' => 34.3482, 'lng' => 62.1997],
    ['province_code' => 'HER', 'code' => 'HRT-GRY', 'name' => 'غوریان', 'name_en' => 'Ghoryan', 'lat' => 34.3444, 'lng' => 61.4931],
    ['province_code' => 'HER', 'code' => 'HRT-KRK', 'name' => 'کَرُخ', 'name_en' => 'Karukh', 'lat' => 34.4811, 'lng' => 62.5867],
    ['province_code' => 'HER', 'code' => 'HRT-ISQ', 'name' => 'اسلام قلعه', 'name_en' => 'Islam Qala', 'lat' => 34.6667, 'lng' => 61.0667],

    // بلخ
    ['province_code' => 'BAL', 'code' => 'MZR', 'name' => 'مزار شریف', 'name_en' => 'Mazar-i-Sharif', 'lat' => 36.7008, 'lng' => 67.1109],
    ['province_code' => 'BAL', 'code' => 'BAL-BLK', 'name' => 'بلخ', 'name_en' => 'Balkh', 'lat' => 36.7581, 'lng' => 66.8981],
    ['province_code' => 'BAL', 'code' => 'BAL-HRT', 'name' => 'حیرتان', 'name_en' => 'Hairatan', 'lat' => 37.2247, 'lng' => 67.9603],

    // قندهار
    ['province_code' => 'KAN', 'code' => 'KDH', 'name' => 'قندهار', 'name_en' => 'Kandahar', 'lat' => 31.6282, 'lng' => 65.7372],
    ['province_code' => 'KAN', 'code' => 'KDH-SPB', 'name' => 'سپین بولدک', 'name_en' => 'Spin Boldak', 'lat' => 30.9939, 'lng' => 66.4042],
    ['province_code' => 'KAN', 'code' => 'KDH-ARG', 'name' => 'ارغستان', 'name_en' => 'Arghistan', 'lat' => 31.6333, 'lng' => 66.2500],

    // ننگرهار
    ['province_code' => 'NAN', 'code' => 'JBD', 'name' => 'جلال‌آباد', 'name_en' => 'Jalalabad', 'lat' => 34.4260, 'lng' => 70.4515],
    ['province_code' => 'NAN', 'code' => 'NAN-BHS', 'name' => 'بهسود', 'name_en' => 'Behsud', 'lat' => 34.3500, 'lng' => 70.5833],
    ['province_code' => 'NAN', 'code' => 'NAN-TRK', 'name' => 'تورخم', 'name_en' => 'Torkham', 'lat' => 34.0986, 'lng' => 71.0711],

    // بدخشان
    ['province_code' => 'BAD', 'code' => 'FYZ', 'name' => 'فیض‌آباد', 'name_en' => 'Fayzabad', 'lat' => 37.1167, 'lng' => 70.5833],
    ['province_code' => 'BAD', 'code' => 'BAD-ISH', 'name' => 'اشکاشم', 'name_en' => 'Ishkashim', 'lat' => 36.7167, 'lng' => 71.6167],
    ['province_code' => 'BAD', 'code' => 'BAD-JRM', 'name' => 'جرم', 'name_en' => 'Jurm', 'lat' => 36.8667, 'lng' => 70.8333],

    // غزنی
    ['province_code' => 'GHA', 'code' => 'GZN', 'name' => 'غزنی', 'name_en' => 'Ghazni', 'lat' => 33.5451, 'lng' => 68.4174],
    ['province_code' => 'GHA', 'code' => 'GHA-AND', 'name' => 'اندار', 'name_en' => 'Andar', 'lat' => 33.5333, 'lng' => 68.3167],

    // فاریاب
    ['province_code' => 'FAR', 'code' => 'MMN', 'name' => 'میمنه', 'name_en' => 'Maymana', 'lat' => 35.9214, 'lng' => 64.7836],
    ['province_code' => 'FAR', 'code' => 'FAR-ADK', 'name' => 'اندخوی', 'name_en' => 'Andkhoy', 'lat' => 36.9528, 'lng' => 65.1239],

    // کندز
    ['province_code' => 'KUN', 'code' => 'KDZ', 'name' => 'کندز', 'name_en' => 'Kunduz', 'lat' => 36.7280, 'lng' => 68.8670],
    ['province_code' => 'KUN', 'code' => 'KUN-KNB', 'name' => 'خان‌آباد', 'name_en' => 'Khanabad', 'lat' => 36.6833, 'lng' => 69.1167],

    // تخار
    ['province_code' => 'TAK', 'code' => 'TQN', 'name' => 'تالقان', 'name_en' => 'Taloqan', 'lat' => 36.7367, 'lng' => 69.5340],
    ['province_code' => 'TAK', 'code' => 'TAK-RST', 'name' => 'رستاق', 'name_en' => 'Rustaq', 'lat' => 37.1333, 'lng' => 69.3833],

    // پکتیا
    ['province_code' => 'PAK', 'code' => 'GRD', 'name' => 'گردیز', 'name_en' => 'Gardez', 'lat' => 33.5936, 'lng' => 69.2258],
    ['province_code' => 'PAK', 'code' => 'PAK-ZRM', 'name' => 'زرمت', 'name_en' => 'Zurmat', 'lat' => 33.4333, 'lng' => 69.0167],

    // پکتیکا
    ['province_code' => 'PAK2', 'code' => 'SHR', 'name' => 'شرنه', 'name_en' => 'Sharana', 'lat' => 33.1258, 'lng' => 68.8383],
    ['province_code' => 'PAK2', 'code' => 'PAK2-URG', 'name' => 'ارگون', 'name_en' => 'Urgun', 'lat' => 32.9333, 'lng' => 69.1500],

    // کاپیسا
    ['province_code' => 'KAP', 'code' => 'MHR', 'name' => 'محمود راقی', 'name_en' => 'Mahmud-e Raqi', 'lat' => 35.0167, 'lng' => 69.3333],
    ['province_code' => 'KAP', 'code' => 'KAP-NJR', 'name' => 'نیجراب', 'name_en' => 'Nijrab', 'lat' => 35.0833, 'lng' => 69.6167],

    // پروان
    ['province_code' => 'PAR', 'code' => 'CHR', 'name' => 'چاریکار', 'name_en' => 'Charikar', 'lat' => 35.0136, 'lng' => 69.1714],
    ['province_code' => 'PAR', 'code' => 'PAR-BGR', 'name' => 'بگرام', 'name_en' => 'Bagram', 'lat' => 34.9461, 'lng' => 69.2669],

    // لوگر
    ['province_code' => 'LOG', 'code' => 'PLA', 'name' => 'پل علم', 'name_en' => 'Pul-e-Alam', 'lat' => 33.9950, 'lng' => 69.0217],
    ['province_code' => 'LOG', 'code' => 'LOG-BRK', 'name' => 'برکی برک', 'name_en' => 'Baraki Barak', 'lat' => 33.9667, 'lng' => 68.9500],

    // وردک
    ['province_code' => 'WAR', 'code' => 'MDS', 'name' => 'میدان شهر', 'name_en' => 'Maidan Shar', 'lat' => 34.3958, 'lng' => 68.8667],
    ['province_code' => 'WAR', 'code' => 'WAR-SYD', 'name' => 'سیدآباد', 'name_en' => 'Sayed Abad', 'lat' => 34.2000, 'lng' => 69.0167],

    // بامیان
    ['province_code' => 'BAM', 'code' => 'BMN', 'name' => 'بامیان', 'name_en' => 'Bamyan', 'lat' => 34.8167, 'lng' => 67.8167],
    ['province_code' => 'BAM', 'code' => 'BAM-YKW', 'name' => 'یکاولنگ', 'name_en' => 'Yakawlang', 'lat' => 34.7333, 'lng' => 66.9667],

    // دایکندی
    ['province_code' => 'DAY', 'code' => 'NIL', 'name' => 'نیلی', 'name_en' => 'Nili', 'lat' => 33.7211, 'lng' => 66.1303],
    ['province_code' => 'DAY', 'code' => 'DAY-KJR', 'name' => 'کجران', 'name_en' => 'Kajran', 'lat' => 33.5000, 'lng' => 65.8333],

    // غور
    ['province_code' => 'GHO', 'code' => 'CCN', 'name' => 'چغچران', 'name_en' => 'Chaghcharan', 'lat' => 34.5167, 'lng' => 65.2500],
    ['province_code' => 'GHO', 'code' => 'GHO-TYW', 'name' => 'تیوره', 'name_en' => 'Taywara', 'lat' => 34.0833, 'lng' => 64.4167],

    // فراه
    ['province_code' => 'FAR2', 'code' => 'FRH', 'name' => 'فراه', 'name_en' => 'Farah', 'lat' => 32.3745, 'lng' => 62.1164],
    ['province_code' => 'FAR2', 'code' => 'FAR2-SND', 'name' => 'شیندند', 'name_en' => 'Shindand', 'lat' => 33.1333, 'lng' => 62.0667],

    // نیمروز
    ['province_code' => 'NIM', 'code' => 'ZRJ', 'name' => 'زرنج', 'name_en' => 'Zaranj', 'lat' => 30.9756, 'lng' => 61.8550],
    ['province_code' => 'NIM', 'code' => 'NIM-CHK', 'name' => 'چخانسور', 'name_en' => 'Chakhansur', 'lat' => 31.1667, 'lng' => 62.0833],

    // هلمند
    ['province_code' => 'HEL', 'code' => 'LKG', 'name' => 'لشکرگاه', 'name_en' => 'Lashkar Gah', 'lat' => 31.5938, 'lng' => 64.3716],
    ['province_code' => 'HEL', 'code' => 'HEL-GRS', 'name' => 'گرشک', 'name_en' => 'Gereshk', 'lat' => 31.8167, 'lng' => 64.5667],
    ['province_code' => 'HEL', 'code' => 'HEL-SNG', 'name' => 'سنگین', 'name_en' => 'Sangin', 'lat' => 32.0667, 'lng' => 64.8333],

    // ارزگان
    ['province_code' => 'URU', 'code' => 'TRK', 'name' => 'ترین‌کوت', 'name_en' => 'Tarin Kowt', 'lat' => 32.6319, 'lng' => 65.8675],
    ['province_code' => 'URU', 'code' => 'URU-DRW', 'name' => 'ده‌راود', 'name_en' => 'Deh Rawud', 'lat' => 32.6167, 'lng' => 66.0833],

    // زابل
    ['province_code' => 'ZAB', 'code' => 'QLT', 'name' => 'قلات', 'name_en' => 'Qalat', 'lat' => 32.1056, 'lng' => 66.9089],
    ['province_code' => 'ZAB', 'code' => 'ZAB-SNK', 'name' => 'شینکی', 'name_en' => 'Shinkay', 'lat' => 32.5167, 'lng' => 66.8333],

    // کنر
    ['province_code' => 'KUN2', 'code' => 'ASD', 'name' => 'اسدآباد', 'name_en' => 'Asadabad', 'lat' => 34.8731, 'lng' => 71.1472],
    ['province_code' => 'KUN2', 'code' => 'KUN2-BRK', 'name' => 'بار کunar', 'name_en' => 'Bar Kunar', 'lat' => 34.8500, 'lng' => 71.3167],

    // نورستان
    ['province_code' => 'NUR', 'code' => 'PRN', 'name' => 'پارون', 'name_en' => 'Parun', 'lat' => 35.4167, 'lng' => 70.9167],
    ['province_code' => 'NUR', 'code' => 'NUR-KMD', 'name' => 'کامدesh', 'name_en' => 'Kamdesh', 'lat' => 35.5333, 'lng' => 71.3167],

    // لغمان
    ['province_code' => 'LAG', 'code' => 'MTL', 'name' => 'مهترلام', 'name_en' => 'Mehtar Lam', 'lat' => 34.6714, 'lng' => 70.2097],
    ['province_code' => 'LAG', 'code' => 'LAG-ALG', 'name' => 'علینگار', 'name_en' => 'Alingar', 'lat' => 34.8333, 'lng' => 70.2500],

    // پنجشیر
    ['province_code' => 'PAN', 'code' => 'BZK', 'name' => 'بازارک', 'name_en' => 'Bazarak', 'lat' => 35.3167, 'lng' => 69.5167],
    ['province_code' => 'PAN', 'code' => 'PAN-RKH', 'name' => 'رخه', 'name_en' => 'Rokha', 'lat' => 35.2500, 'lng' => 69.6667],

    // سمنگان
    ['province_code' => 'SAM', 'code' => 'AYB', 'name' => 'آیبک', 'name_en' => 'Aybak', 'lat' => 36.2642, 'lng' => 66.0150],
    ['province_code' => 'SAM', 'code' => 'SAM-DSF', 'name' => 'دره صوف', 'name_en' => 'Dara-i-Suf', 'lat' => 35.9167, 'lng' => 66.8333],

    // بغلان
    ['province_code' => 'BAG', 'code' => 'PKH', 'name' => 'پل خمری', 'name_en' => 'Pul-e-Khumri', 'lat' => 35.9489, 'lng' => 68.7150],
    ['province_code' => 'BAG', 'code' => 'BAG-DSH', 'name' => 'دوشی', 'name_en' => 'Doshi', 'lat' => 35.6833, 'lng' => 68.6667],
    ['province_code' => 'BAG', 'code' => 'BAG-NHR', 'name' => 'نهرین', 'name_en' => 'Nahrin', 'lat' => 36.0667, 'lng' => 69.1333],

    // سرپل
    ['province_code' => 'SAR', 'code' => 'SAR-CITY', 'name' => 'سرپل', 'name_en' => 'Sar-e Pol', 'lat' => 36.2214, 'lng' => 65.9278],
    ['province_code' => 'SAR', 'code' => 'SAR-SNG', 'name' => 'سنگچارک', 'name_en' => 'Sangcharak', 'lat' => 36.2500, 'lng' => 66.0833],

    // جوزجان
    ['province_code' => 'JOW', 'code' => 'SHB', 'name' => 'شبرغان', 'name_en' => 'Sheberghan', 'lat' => 36.6679, 'lng' => 65.7529],
    ['province_code' => 'JOW', 'code' => 'JOW-AQC', 'name' => 'آقچه', 'name_en' => 'Aqcha', 'lat' => 36.8833, 'lng' => 66.1833],

    // بادغیس
    ['province_code' => 'BAD2', 'code' => 'QNW', 'name' => 'قلعه نو', 'name_en' => 'Qala-e-Naw', 'lat' => 34.9875, 'lng' => 63.1289],
    ['province_code' => 'BAD2', 'code' => 'BAD2-MQR', 'name' => 'مقر', 'name_en' => 'Muqur', 'lat' => 34.0833, 'lng' => 64.4167],
];
