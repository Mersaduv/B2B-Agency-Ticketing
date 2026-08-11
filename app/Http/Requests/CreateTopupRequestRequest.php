<?php

namespace App\Http\Requests;

	use Illuminate\Foundation\Http\FormRequest;
	use Illuminate\Validation\Rule;
	use Illuminate\Support\Facades\Log;
	use Illuminate\Support\Facades\Auth;

class CreateTopupRequestRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
	public function authorize(): bool
    {
		return Auth::check() && Auth::user()->agency;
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
                'regex:/^\d+(\.\d{1,2})?$/', // Allow up to 2 decimal places
            ],
            'priority' => [
                'required',
                'string',
                'in:low,normal,urgent',
            ],
            'payment_method' => [
                'required',
                'string',
                'in:cash,bank_transfer,check',
            ],
			// Bank transfer specific (voucher only)
            'voucher_image_url' => [
                'required_if:payment_method,bank_transfer',
                'nullable',
                'string',
                'max:1024',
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
            'amount.regex' => 'فرمت مبلغ کریدیت صحیح نیست (فقط عدد و حداکثر ۲ رقم اعشار)',
            'priority.required' => 'انتخاب اولویت الزامی است',
            'priority.in' => 'اولویت انتخاب شده معتبر نیست',
            'payment_method.required' => 'انتخاب روش پرداخت الزامی است',
            'payment_method.in' => 'روش پرداخت انتخاب شده معتبر نیست',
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
            'priority' => 'اولویت درخواست',
            'payment_method' => 'روش پرداخت',
			'voucher_image_url' => 'تصویر ووچر/رسید بانکی',
            'notes' => 'یادداشت',
        ];
    }

    /**
     * Configure the validator instance.
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
			$agency = Auth::user()->agency;

            // Check if agency exists
            if (!$agency) {
                $validator->errors()->add('agency', 'آژانس متصل به حساب کاربری یافت نشد. لطفاً با مدیریت تماس بگیرید.');
                return;
            }

            // Check agency approval status
            if (!$agency->isApproved()) {
                $validator->errors()->add('agency', 'آژانس شما هنوز تأیید نشده است. لطفاً منتظر تأیید مدیریت باشید.');
                return;
            }

            // Check agency KYC status
            if (!$agency->isKycApproved()) {
                $validator->errors()->add('agency', 'تأیید هویت (KYC) آژانس شما کامل نشده است. لطفاً مدارک مورد نیاز را ارسال کنید.');
                return;
            }

            // Check if agency can operate (combines both checks above)
            if (!$agency->canOperate()) {
                $validator->errors()->add('agency', 'آژانس شما مجوز عملیات مالی ندارد. لطفاً وضعیت تأیید و KYC را بررسی کنید.');
                return;
            }

            // Validate amount range
            $amount = (float) $this->amount;
            if ($amount <= 0) {
                $validator->errors()->add('amount', 'مبلغ درخواستی باید بیشتر از صفر باشد.');
                return;
            }

            if ($amount > 999999999) {
                $validator->errors()->add('amount', 'مبلغ درخواستی بیش از حد مجاز است.');
                return;
            }

            // Check daily limit
            try {
                $dailyLimit = \App\Models\WalletLimit::getCurrentLimit($agency->id, 'daily_topup');
                if ($dailyLimit && !$dailyLimit->canProcessAmount($amount)) {
                    $remainingDaily = $dailyLimit->getRemainingAmount();
                    $validator->errors()->add('amount',
                        "حد مجاز روزانه کریدیت تجاوز شده است. باقی‌مانده روزانه: " . number_format($remainingDaily, 0) . " افغانی"
                    );
                }
            } catch (\Exception $e) {
                // Log error but don't fail validation
				Log::warning('Daily limit check failed', ['error' => $e->getMessage(), 'agency_id' => $agency->id]);
            }

            // Check monthly limit
            try {
                $monthlyLimit = \App\Models\WalletLimit::getCurrentLimit($agency->id, 'monthly_topup');
                if ($monthlyLimit && !$monthlyLimit->canProcessAmount($amount)) {
                    $remainingMonthly = $monthlyLimit->getRemainingAmount();
                    $validator->errors()->add('amount',
                        "حد مجاز ماهانه کریدیت تجاوز شده است. باقی‌مانده ماهانه: " . number_format($remainingMonthly, 0) . " افغانی"
                    );
                }
            } catch (\Exception $e) {
                // Log error but don't fail validation
				Log::warning('Monthly limit check failed', ['error' => $e->getMessage(), 'agency_id' => $agency->id]);
            }

            // Check for existing pending requests
            $pendingRequests = \App\Models\TopupRequest::where('agency_id', $agency->id)
                ->whereIn('status', ['pending', 'processing'])
                ->count();

            if ($pendingRequests >= 5) {
                $validator->errors()->add('agency', 'شما بیش از حد مجاز درخواست در انتظار دارید. لطفاً منتظر پردازش درخواست‌های قبلی باشید.');
            }
        });
    }
}
