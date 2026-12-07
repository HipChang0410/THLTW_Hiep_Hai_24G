<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $fillable = [
        'order_code', 'member_id', 'coupon_id',
        'subtotal', 'discount_amount', 'total_amount',
        'shipping_name', 'shipping_phone', 'shipping_address',
        'note', 'status',
    ];

    public function member()
    {
        return $this->belongsTo(Member::class);
    }

    public function coupon()
    {
        return $this->belongsTo(Coupon::class);
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }
}