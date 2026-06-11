<?php

namespace App\Http\Controllers\Admin;

use App\Support\AdminInbox;
use App\Support\ChatThreads;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class PollController extends Controller
{
    /** Badge sidebar: đơn hàng + tin nhắn chưa đọc. */
    public function sidebar()
    {
        return response()->json([
            'unread_orders'   => AdminInbox::unreadCount('order_new') + AdminInbox::unreadCount('order_paid'),
            'unread_messages' => AdminInbox::unreadCount('message'),
        ]);
    }

    /** Tin nhắn mới + tóm tắt sidebar chat (admin). ?since_id=123 */
    public function chatThread(Request $request, string $threadId)
    {
        abort_unless(is_numeric($threadId), 404);
        $pk = (int) $threadId;

        $sinceId = $request->query('since_id');
        $sinceId = is_numeric($sinceId) ? (int) $sinceId : null;

        $data = ChatThreads::pollForAdmin($pk, $sinceId);
        abort_unless($data, 404);

        $data['threads'] = ChatThreads::listSummaryForAdmin();

        return response()->json($data);
    }
}
