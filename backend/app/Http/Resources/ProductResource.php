<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'name'        => $this->name,
            'slug'        => $this->slug,
            'thumb'       => $this->thumb,
            'price'       => $this->price,
            'sale_price'  => $this->sale_price,
            'description' => $this->description,
            'content'     => $this->content,
            'qty'         => $this->qty,
            'featured'    => (bool) $this->featured,
            'category'    => new CategoryResource($this->whenLoaded('category')),
            'brand'       => new BrandResource($this->whenLoaded('brand')),
        ];
    }
}
