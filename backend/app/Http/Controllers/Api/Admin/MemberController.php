<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Member;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MemberController extends Controller
{
    // GET /api/admin/members
    public function index(Request $request): JsonResponse
    {
        $members = Member::query()
            ->when($request->filled('keyword'), function ($q) use ($request) {
                $kw = trim((string) $request->input('keyword'));
                $q->where(function ($sub) use ($kw) {
                    $sub->where('full_name', 'like', "%{$kw}%")
                        ->orWhere('email', 'like', "%{$kw}%")
                        ->orWhere('phone', 'like', "%{$kw}%");
                });
            })
            ->orderByDesc('id')
            ->get(['id', 'full_name', 'email', 'phone', 'address', 'status', 'created_at']);

        return response()->json([
            'status' => true,
            'data' => $members,
        ]);
    }

    // PATCH /api/admin/members/{member}/status
    public function toggleStatus(Member $member): JsonResponse
    {
        $member->status = $member->status ? 0 : 1;
        $member->save();

        return response()->json([
            'status' => true,
            'message' => $member->status
                ? "Đã mở khóa tài khoản {$member->full_name}."
                : "Đã khóa tài khoản {$member->full_name}.",
            'data' => $member->only(['id', 'full_name', 'email', 'phone', 'address', 'status', 'created_at']),
        ]);
    }
}
