<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // quyền admin sẽ do middleware kiểm tra (Phần 2)
    }

    // Chuẩn hóa slug trước khi validate: không gửi slug thì sinh từ name
    protected function prepareForValidation(): void
    {
        $this->merge([
            'slug' => Str::slug($this->input('slug') ?: (string) $this->input('name')),
        ]);
    }

    public function rules(): array
    {
        // Sửa: có {category} -> bỏ qua chính nó; Thêm: $id = null
        $id = $this->route('category')?->id;

        return [
            'parent_id'   => ['nullable', 'integer', 'exists:categories,id', Rule::notIn(array_filter([$id]))],
            'name'        => ['required', 'string', 'max:150'],
            'slug'        => ['required', 'string', 'max:150',
                              Rule::unique('categories', 'slug')->ignore($id)],
            'description' => ['nullable', 'string'],
            'image'       => ['nullable', 'string', 'max:255'],
            'sort_order'  => ['sometimes', 'integer', 'min:0'],
            'status'      => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'    => 'Vui lòng nhập tên danh mục.',
            'name.max'         => 'Tên danh mục tối đa 150 ký tự.',
            'slug.unique'      => 'Slug đã tồn tại, hãy đổi tên hoặc nhập slug khác.',
            'parent_id.exists' => 'Danh mục cha không tồn tại.',
            'parent_id.not_in' => 'Không thể chọn chính danh mục này làm danh mục cha.',
            'status.boolean'   => 'Trạng thái chỉ nhận 0 hoặc 1.',
        ];
    }
}
