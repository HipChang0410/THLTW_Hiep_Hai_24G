<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class BrandRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // quyền admin sẽ do middleware kiểm tra (Phần 2)
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'slug' => Str::slug($this->input('slug') ?: (string) $this->input('name')),
        ]);
    }

    public function rules(): array
    {
        $id = $this->route('brand')?->id;

        return [
            'name'        => ['required', 'string', 'max:150'],
            'slug'        => ['required', 'string', 'max:150',
                              Rule::unique('brands', 'slug')->ignore($id)],
            'image'       => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'sort_order'  => ['sometimes', 'integer', 'min:0'],
            'status'      => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'  => 'Vui lòng nhập tên thương hiệu.',
            'name.max'       => 'Tên thương hiệu tối đa 150 ký tự.',
            'slug.unique'    => 'Slug đã tồn tại, hãy đổi tên hoặc nhập slug khác.',
            'status.boolean' => 'Trạng thái chỉ nhận 0 hoặc 1.',
        ];
    }
}
