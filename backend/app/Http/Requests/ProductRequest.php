<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $slugSource = $this->input('slug') ?: (string) $this->input('name');

        $this->merge([
            'slug' => Str::slug($slugSource),
            'sale_price' => $this->input('sale_price') === '' ? null : $this->input('sale_price'),
            'brand_id' => $this->input('brand_id') === '' ? null : $this->input('brand_id'),
        ]);
    }

    public function rules(): array
    {
        $id = $this->route('product')?->id;

        return [
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'brand_id'    => ['nullable', 'integer', 'exists:brands,id'],
            'name'        => ['required', 'string', 'max:200'],
            'slug'        => ['required', 'string', 'max:200', Rule::unique('products', 'slug')->ignore($id)],
            'thumb'       => ['nullable', 'string', 'max:255'],
            'price'       => ['required', 'numeric', 'min:0'],
            'sale_price'  => ['nullable', 'numeric', 'min:0', 'lte:price'],
            'description' => ['nullable', 'string'],
            'content'     => ['nullable', 'string'],
            'qty'         => ['required', 'integer', 'min:0'],
            'status'      => ['sometimes', 'boolean'],
            'featured'    => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'category_id.required' => 'Vui lòng chọn danh mục sản phẩm.',
            'category_id.exists'   => 'Danh mục đã chọn không tồn tại.',
            'brand_id.exists'      => 'Thương hiệu đã chọn không tồn tại.',
            'name.required'        => 'Vui lòng nhập tên sản phẩm.',
            'slug.unique'          => 'Slug sản phẩm đã tồn tại, hãy đổi tên hoặc nhập slug khác.',
            'price.required'       => 'Vui lòng nhập giá bán.',
            'price.min'            => 'Giá bán không được âm.',
            'sale_price.lte'       => 'Giá khuyến mãi phải nhỏ hơn hoặc bằng giá gốc.',
            'qty.required'         => 'Vui lòng nhập số lượng tồn kho.',
            'qty.min'              => 'Số lượng tồn kho không được âm.',
        ];
    }
}
