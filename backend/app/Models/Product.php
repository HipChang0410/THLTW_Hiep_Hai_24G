<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Product extends Model
{
    protected $fillable = [
        'category_id',
        'brand_id',
        'name',
        'slug',
        'thumb',
        'price',
        'sale_price',
        'description',
        'content',
        'qty',
        'status',
        'featured',
    ];

    protected function casts(): array
    {
        return [
            'category_id' => 'integer',
            'brand_id'    => 'integer',
            'price'       => 'float',
            'sale_price'  => 'float',
            'qty'         => 'integer',
            'status'      => 'integer',
            'featured'    => 'integer',
        ];
    }

    /**
     * Quan hệ: sản phẩm thuộc về một danh mục
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * Quan hệ: sản phẩm thuộc về một thương hiệu
     */
    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    /**
     * Scope: Product::active() -> lọc status = 1
     */
    public function scopeActive(Builder $query): void
    {
        $query->where('status', 1);
    }

    /**
     * Scope: Product::featured() -> lọc sản phẩm nổi bật
     */
    public function scopeFeatured(Builder $query): void
    {
        $query->where('status', 1)->where('featured', 1);
    }
}
