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
            ->when($request->filled('status') && $request->input('status') !== 'all', fn ($q) =>
                $q->where('status', $request->integer('status')))
            ->orderByDesc('id')
            ->get(['id', 'full_name', 'email', 'phone', 'address', 'status', 'created_at']);

        return response()->json([
            'status' => true,
            'data' => $members,
        ]);
    }

    // GET /api/admin/members/{member}
    public function show(Member $member): JsonResponse
    {
        $orders = \App\Models\Order::with(['items', 'coupon:id,code'])
            ->where('member_id', $member->id)
            ->latest()
            ->get();

        return response()->json([
            'status' => true,
            'data' => array_merge(
                $member->only(['id', 'full_name', 'email', 'phone', 'address', 'status', 'created_at']),
                ['orders' => $orders]
            ),
        ]);
    }

    // PATCH /api/admin/members/{member}/status
    public function toggleStatus(Member $member): JsonResponse
    {
        $member->status = $member->status ? 0 : 1;
        $member->save();

        if ($member->status === 0) {
            $member->tokens()->delete();
        }

        return response()->json([
            'status' => true,
            'message' => $member->status
                ? "Đã mở khóa tài khoản {$member->full_name}."
                : "Đã khóa tài khoản {$member->full_name}.",
            'data' => $member->only(['id', 'full_name', 'email', 'phone', 'address', 'status', 'created_at']),
        ]);
    }
}
