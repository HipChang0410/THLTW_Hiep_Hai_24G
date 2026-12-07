<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ChangePasswordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // quyền đã được middleware auth:sanctum + user.type:member kiểm tra
    }

    public function rules(): array
    {
        return [
            'otp'      => ['required', 'digits:6'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ];
    }

    public function messages(): array
    {
        return [
            'otp.required'       => 'Vui lòng nhập mã OTP.',
            'otp.digits'         => 'Mã OTP gồm đúng 6 chữ số.',
            'password.required'  => 'Vui lòng nhập mật khẩu mới.',
            'password.min'       => 'Mật khẩu mới tối thiểu 6 ký tự.',
            'password.confirmed' => 'Mật khẩu xác nhận không khớp.',
        ];
    }
}
