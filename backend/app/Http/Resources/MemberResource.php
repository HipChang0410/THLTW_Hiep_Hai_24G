<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MemberResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'full_name'  => $this->full_name,
            'email'      => $this->email,
            'phone'      => $this->phone,
            'address'    => $this->address,
            'avatar'     => $this->avatar,
            'status'     => $this->status,
            'created_at' => $this->created_at?->format('Y-m-d H:i:s'),
            // KHÔNG BAO GIỜ trả password, reset_token
        ];
    }
}
