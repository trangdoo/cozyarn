<?php

namespace App\Http\Controllers;

use App\Http\Requests\Review\CreateReviewRequest;
use App\Http\Requests\Review\DeleteReviewRequest;
use App\Support\OrderStore;
use App\Support\ReviewStore;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;

class ReviewController extends Controller
{
    public function store(CreateReviewRequest $request)
    {
        $data = $request->validated();

        $order = OrderStore::findForUser($data['order_id'], (int) Auth::id());
        abort_unless($order, 403);

        if (($order['status'] ?? '') !== 'received') {
            return back()->withErrors(['rating' => 'Vui lòng xác nhận đã nhận được hàng trước khi đánh giá.']);
        }

        $item = null;
        foreach ($order['items'] as $i) {
            if (($i['key'] ?? null) === $data['item_key']) {
                $item = $i;
                break;
            }
        }
        abort_unless($item, 404, 'Không tìm thấy sản phẩm trong đơn này.');

        $reviewKey = ReviewStore::makeKey($data['order_id'], $data['item_key']);
        if (ReviewStore::findByKey($reviewKey)) {
            return back()->withErrors(['rating' => 'Bạn đã đánh giá sản phẩm này rồi.']);
        }

        ReviewStore::create(
            (int) Auth::id(),
            $order,
            $item,
            (int) $data['rating'],
            $data['comment'] ?? '',
        );

        return back()->with('cart_flash', 'Cảm ơn bạn đã đánh giá!');
    }

    public function destroy(DeleteReviewRequest $request)
    {
        $data = $request->validated();
        $review = ReviewStore::findByKey($data['id']);
        abort_unless($review && ($review['user_id'] ?? null) === Auth::id(), 403);

        ReviewStore::deleteForUser($data['id'], (int) Auth::id());

        return back()->with('cart_flash', 'Đã xoá đánh giá.');
    }

    public function myReviews()
    {
        $mine = ReviewStore::forUser((int) Auth::id());
        usort($mine, fn ($a, $b) => strcmp($b['created_at'] ?? '', $a['created_at'] ?? ''));

        return view('user.account.my-reviews', ['reviews' => $mine]);
    }
}
