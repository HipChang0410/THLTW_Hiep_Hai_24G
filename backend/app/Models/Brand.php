<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Brand extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'image',
        'description',
        'sort_order',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'status'     => 'integer',
        ];
    }

    /**
     * Quan hệ: một thương hiệu có nhiều sản phẩm
     */
    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    /**
     * Scope: Brand::active() -> lọc status = 1
     */
    public function scopeActive(Builder $query): void
    {
        $query->where('status', 1);
    }
}
