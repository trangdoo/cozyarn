<?php

namespace App\Http\Controllers\Admin;

use App\Models\Coupon;
use App\Services\AdminCouponService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use RuntimeException;

class CouponController extends Controller
{
    public function __construct(private readonly AdminCouponService $coupons) {}

    public function index(Request $request)
    {
        $filters = [
            'q'      => trim((string) $request->query('q', '')),
            'active' => $request->query('active', ''),
        ];

        return view('admin.coupons.index', [
            'coupons' => $this->coupons->paginate($filters, 24),
            'filter'  => $filters,
        ]);
    }

    public function create()
    {
        return view('admin.coupons.form', ['coupon' => null]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'code'       => 'required|string|max:40',
            'type'       => 'required|in:percent,fixed',
            'value'      => 'required|integer|min:1',
            'min_order'  => 'nullable|integer|min:0',
            'max_uses'   => 'nullable|integer|min:1',
            'active'     => 'nullable|boolean',
            'expires_at' => 'nullable|date',
        ]);

        try {
            $this->coupons->create($data + ['active' => $request->boolean('active', true)]);
        } catch (RuntimeException $e) {
            return back()->withInput()->with('cart_flash', $e->getMessage());
        }

        return redirect()->route('admin.coupons.index')->with('cart_flash', 'Đã tạo mã giảm giá.');
    }

    public function edit(Coupon $coupon)
    {
        return view('admin.coupons.form', ['coupon' => $coupon]);
    }

    public function update(Request $request, Coupon $coupon)
    {
        $data = $request->validate([
            'code'       => 'required|string|max:40',
            'type'       => 'required|in:percent,fixed',
            'value'      => 'required|integer|min:1',
            'min_order'  => 'nullable|integer|min:0',
            'max_uses'   => 'nullable|integer|min:1',
            'active'     => 'nullable|boolean',
            'expires_at' => 'nullable|date',
        ]);

        try {
            $this->coupons->update($coupon, $data + ['active' => $request->boolean('active')]);
        } catch (RuntimeException $e) {
            return back()->withInput()->with('cart_flash', $e->getMessage());
        }

        return redirect()->route('admin.coupons.index')->with('cart_flash', 'Đã cập nhật mã giảm giá.');
    }

    public function destroy(Coupon $coupon)
    {
        $this->coupons->delete($coupon);
        return redirect()->route('admin.coupons.index')->with('cart_flash', 'Đã xoá mã giảm giá.');
    }
}
