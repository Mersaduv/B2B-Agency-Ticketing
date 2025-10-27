# 🔢 تبدیل همه اعداد به انگلیسی در پروژه

## ❌ مشکل قبلی
در سراسر پروژه از `Intl.NumberFormat('fa-IR')` استفاده میشد که باعث نمایش اعداد فارسی (۰۱۲۳۴۵۶۷۸۹) میشد.

## ✅ راه حل پیاده شده

### 1️⃣ **ایجاد Utility Functions**
فایل جدید: `resources/js/Utils/formatters.js`

```javascript
// همیشه اعداد انگلیسی نمایش میده
export const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-US').format(amount) + ' AFN';
};

export const formatCurrency = (amount, options = {}) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'AFN',
        ...options
    }).format(amount || 0);
};

export const formatNumber = (number) => {
    return new Intl.NumberFormat('en-US').format(number);
};

// تاریخ فارسی با اعداد انگلیسی
export const formatDate = (date) => {
    const persianDate = new Date(date).toLocaleDateString('fa-IR');
    return convertPersianToEnglishNumerals(persianDate);
};

// تبدیل اعداد فارسی به انگلیسی
export const convertPersianToEnglishNumerals = (str) => {
    const persianNumbers = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    const englishNumbers = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    
    let result = str;
    for (let i = 0; i < 10; i++) {
        result = result.replace(new RegExp(persianNumbers[i], 'g'), englishNumbers[i]);
    }
    return result;
};
```

### 2️⃣ **فایل‌های به‌روزرسانی شده**

| فایل | تغییرات |
|------|---------|
| **BusRoute.jsx** | ✅ formatPrice + convertPersianToEnglishNumerals |
| **Admin/Wallet/TopupRequests.jsx** | ✅ formatCurrency |
| **Agency/Wallet/Transactions.jsx** | ✅ formatAmount + formatDate |
| **Agency/Wallet/TopupRequests.jsx** | ✅ formatAmount + formatDate |
| **Agency/Wallet/TopupRequestDetails.jsx** | ✅ formatAmount + formatDate + formatDateTime |
| **Agency/Wallet/Index.jsx** | ✅ formatAmount + formatDate |
| **Agency/Wallet/CreateTopupRequest.jsx** | ✅ formatAmount + formatAmountWithUnits |

### 3️⃣ **قبل و بعد**

#### **قبل:**
```javascript
// اعداد فارسی نمایش میداد
const formatAmount = (amount) => {
    return new Intl.NumberFormat('fa-IR').format(amount) + ' AFN';
};
// نتیجه: "۱۰,۰۰۰ AFN"
```

#### **بعد:**
```javascript
// اعداد انگلیسی نمایش میده
import { formatAmount } from '@/Utils/formatters';
// نتیجه: "10,000 AFN"
```

### 4️⃣ **ویژگی‌های جدید**

✅ **همه اعداد انگلیسی** - در کل پروژه فقط اعداد انگلیسی نمایش داده میشه
✅ **تاریخ فارسی با اعداد انگلیسی** - تاریخ‌ها همچنان فارسی هستن اما اعداد انگلیسی
✅ **Consistent Formatting** - همه‌جا از یک روش formatting استفاده میشه
✅ **Utility Functions** - قابل استفاده مجدد در هر قسمت پروژه

### 5️⃣ **مثال‌های عملی**

#### **مبالغ مالی:**
- قبل: `۱۰,۰۰۰ AFN`
- بعد: `10,000 AFN`

#### **تاریخ:**
- قبل: `۱۴۰۲/۱۲/۱۵`
- بعد: `1402/12/15`

#### **ساعت:**
- قبل: `۱۴:۳۰`
- بعد: `14:30`

### 6️⃣ **Build و Deploy**

```bash
# Build assets جدید
npm run build

# در production اعمال شده
✅ همه فایل‌های JS به‌روزرسانی شدند
```

---

## 🧪 **تست کنید:**

1. ✅ **صفحه Wallet** - همه مبالغ انگلیسی نمایش داده شوند
2. ✅ **لیست درخواست‌ها** - اعداد و تاریخ‌ها انگلیسی باشند
3. ✅ **جزئیات درخواست** - تمام اعداد انگلیسی نمایش داده شوند
4. ✅ **تراکنش‌ها** - مبالغ و تاریخ‌ها انگلیسی باشند
5. ✅ **Bus Routes** - قیمت‌ها و ساعت‌ها انگلیسی نمایش داده شوند

---

## 📁 **فایل‌های اضافه شده:**

- ✅ **`resources/js/Utils/formatters.js`** - Utility functions اصلی
- ✅ **`ENGLISH_NUMERALS_FIX.md`** - مستندات کامل

---

## 🎯 **نتیجه نهایی:**

**🎉 همه اعداد در سراسر پروژه حالا انگلیسی نمایش داده میشوند!**

- ❌ اعداد فارسی: `۱۰,۰۰۰ AFN`
- ✅ اعداد انگلیسی: `10,000 AFN`

**آخرین به‌روزرسانی:** 2025-10-20 11:25 AM
