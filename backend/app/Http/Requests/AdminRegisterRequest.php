<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AdminRegisterRequest extends FormRequest
{
    // Chỉ admin có role 'admin' (toàn quyền) mới được tạo tài khoản quản trị
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    public function rules(): array
    {
        return [
            'username'  => ['required', 'string', 'max:80', 'alpha_dash', 'unique:admins,username'],
            'full_name' => ['required', 'string', 'max:150'],
            'email'     => ['nullable', 'email', 'max:150', 'unique:admins,email'],
            'password'  => ['required', 'string', 'min:6', 'confirmed'],
            'role'      => ['sometimes', 'in:admin,editor,sale'],
        ];
    }

    public function messages(): array
    {
        return [
            'username.required'   => 'Vui lòng nhập tên đăng nhập.',
            'username.alpha_dash' => 'Tên đăng nhập chỉ gồm chữ, số, dấu gạch ngang và gạch dưới.',
            'username.unique'     => 'Tên đăng nhập đã tồn tại.',
            'email.unique'        => 'Email đã được dùng cho tài khoản quản trị khác.',
            'password.confirmed'  => 'Mật khẩu xác nhận không khớp.',
            'role.in'             => 'Vai trò chỉ nhận: admin, editor, sale.',
        ];
    }
}
