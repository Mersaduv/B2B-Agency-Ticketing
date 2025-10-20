<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RejectTopupRequestRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return auth()->check() && auth()->user()->hasPermission('wallet.topup.approve');
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        return [
            'reason' => [
                'required',
                'string',
                'min:10',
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
            'reason.required' => 'دلیل رد درخواست الزامی است',
            'reason.string' => 'دلیل رد باید متن باشد',
            'reason.min' => 'دلیل رد باید حداقل ۱۰ کاراکتر باشد',
            'reason.max' => 'دلیل رد نمی‌تواند بیش از ۱۰۰۰ کاراکتر باشد',
        ];
    }

    /**
     * Get custom attributes for validator errors.
     */
    public function attributes(): array
    {
        return [
            'reason' => 'دلیل رد',
        ];
    }
}
