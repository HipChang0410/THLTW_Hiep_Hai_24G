<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class UploadController extends Controller
{
    /** POST /api/admin/upload - Upload ảnh sản phẩm/danh mục/thương hiệu */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'image', 'mimes:jpeg,png,jpg,webp,gif', 'max:4096'],
        ], [
            'image.required' => 'Vui lòng chọn tệp hình ảnh.',
            'image.image'    => 'Tệp tải lên phải là hình ảnh hợp lệ.',
            'image.mimes'    => 'Chỉ hỗ trợ định dạng JPG, PNG, WEBP hoặc GIF.',
            'image.max'      => 'Kích thước ảnh tối đa là 4MB.',
        ]);

        $file = $request->file('image');
        $dir = public_path('uploads/products');
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $filename = now()->format('Ymd_His') . '_' . Str::random(8) . '.' . $file->getClientOriginalExtension();
        $file->move($dir, $filename);

        $relativePath = 'uploads/products/' . $filename;
        $url = rtrim($request->getSchemeAndHttpHost(), '/') . '/' . $relativePath;

        return response()->json([
            'status'  => true,
            'message' => 'Tải ảnh lên thành công.',
            'data'    => [
                'path' => $relativePath,
                'url'  => $url,
            ],
        ], 201);
    }
}
