<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateTopupRequestRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return auth()->check() && auth()->user()->agency;
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        return [
            'amount' => [
                'required',
                'numeric',
                'min:100',
                'max:1000000',
                'regex:/^\d+(\.\d{1,2})?$/', // Allow up to 2 decimal places
            ],
            'notes' => [
                'nullable',
                'string',
                'max:1000',
            ],
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'amount.required' => 'مبلغ کریدیت الزامی است',
            'amount.numeric' => 'مبلغ کریدیت باید عدد باشد',
            'amount.min' => 'حداقل مبلغ کریدیت ۱۰۰ افغانی است',
            'amount.max' => 'حداکثر مبلغ کریدیت ۱,۰۰۰ افغانی است',
            'amount.regex' => 'فرمت مبلغ کریدیت صحیح نیست',
            'notes.string' => 'یادداشت باید متن باشد',
            'notes.max' => 'یادداشت نمی‌تواند بیش از ۱۰۰۰ کاراکتر باشد',
        ];
    }

    /**
     * Get custom attributes for validator errors.
     */
    public function attributes(): array
    {
        return [
            'amount' => 'مبلغ کریدیت',
            'notes' => 'یادداشت',
        ];
    }

    /**
     * Configure the validator instance.
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $agency = auth()->user()->agency;

            if (!$agency) {
                $validator->errors()->add('agency', 'آژانس یافت نشد');
                return;
            }

            if (!$agency->canOperate()) {
                $validator->errors()->add('agency', 'آژانس برای عملیات تأیید نشده است');
                return;
            }

            // Check daily limit
            $dailyLimit = \App\Models\WalletLimit::getCurrentLimit($agency->id, 'daily_topup');
            if ($dailyLimit && !$dailyLimit->canProcessAmount($this->amount)) {
                $validator->errors()->add('amount', 'حد مجاز روزانه کریدیت تجاوز شده است');
            }

            // Check monthly limit
            $monthlyLimit = \App\Models\WalletLimit::getCurrentLimit($agency->id, 'monthly_topup');
            if ($monthlyLimit && !$monthlyLimit->canProcessAmount($this->amount)) {
                $validator->errors()->add('amount', 'حد مجاز ماهانه کریدیت تجاوز شده است');
            }
        });
    }
}
