# BackButton Component

یک کامپوننت قابل استفاده مجدد برای دکمه‌های بازگشت در سراسر پروژه.

## ویژگی‌ها

- طراحی یکپارچه و زیبا
- انیمیشن‌های نرم و حرفه‌ای
- سه نوع مختلف (default, primary, secondary)
- قابل تنظیم برای نمایش یا عدم نمایش آیکون
- پشتیبانی از کلاس‌های سفارشی

## استفاده

```jsx
import BackButton from '@/Components/BackButton';

// استفاده ساده
<BackButton href="/admin/users" />

// با برچسب سفارشی
<BackButton 
    href="/admin/users" 
    label="بازگشت به لیست کاربران" 
/>

// با نوع مختلف
<BackButton 
    href="/admin/users" 
    label="بازگشت" 
    variant="primary" 
/>

// بدون آیکون
<BackButton 
    href="/admin/users" 
    label="بازگشت" 
    showIcon={false} 
/>

// با کلاس سفارشی
<BackButton 
    href="/admin/users" 
    label="بازگشت" 
    className="mt-4" 
/>
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `href` | string | - | آدرس مقصد (الزامی) |
| `label` | string | "بازگشت" | متن دکمه |
| `className` | string | "" | کلاس‌های CSS اضافی |
| `showIcon` | boolean | true | نمایش آیکون فلش |
| `variant` | string | "default" | نوع دکمه (default, primary, secondary) |

## انواع دکمه

### Default
- رنگ خاکستری
- مناسب برای اکثر موارد

### Primary  
- رنگ آبی
- مناسب برای دکمه‌های اصلی

### Secondary
- رنگ خاکستری تیره
- مناسب برای دکمه‌های ثانویه

## مثال‌های استفاده در پروژه

### صفحه جزئیات کاربر
```jsx
<BackButton 
    href="/admin/users" 
    label="بازگشت به لیست کاربران"
/>
```

### صفحه ویرایش کاربر
```jsx
<BackButton 
    href="/admin/users" 
    label="بازگشت به لیست کاربران"
    variant="secondary"
/>
```

### صفحه جزئیات شرکت
```jsx
<BackButton 
    href={route('admin.transport-companies.index')} 
    label="بازگشت به لیست شرکت‌ها"
/>
```
