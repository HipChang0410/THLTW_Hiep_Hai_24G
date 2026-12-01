<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isAdmin = $request->is('api/admin/*');

        return [
            'id'          => $this->id,
            'parent_id'   => $this->parent_id,
            'name'        => $this->name,
            'slug'        => $this->slug,
            'description' => $this->description,
            'image'       => $this->image,
            'sort_order'  => $this->sort_order,
            'status'      => $this->when($isAdmin, $this->status),
            'created_at'  => $this->when($isAdmin, fn () => $this->created_at?->format('Y-m-d H:i:s')),
            'updated_at'  => $this->when($isAdmin, fn () => $this->updated_at?->format('Y-m-d H:i:s')),
            'deleted_at'  => $this->when($isAdmin, fn () => $this->deleted_at?->format('Y-m-d H:i:s')),
            // Chỉ xuất hiện khi controller đã nạp quan hệ bằng with()/load()
            'parent'      => new CategoryResource($this->whenLoaded('parent')),
            'children'    => CategoryResource::collection($this->whenLoaded('children')),
        ];
    }
}
