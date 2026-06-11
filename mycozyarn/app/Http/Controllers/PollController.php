<?php

namespace App\Http\Controllers;

use App\Support\ChatThreads;
use App\Support\Notifications;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;

class PollController extends Controller
{
    /** Tin nhắn mới trong thread (user). ?since_id=123 */
    public function chatThread(Request $request, string $threadId)
    {
        $sinceId = $request->query('since_id');
        $sinceId = is_numeric($sinceId) ? (int) $sinceId : null;

        $data = ChatThreads::pollForUser($threadId, Auth::id(), $sinceId);
        abort_unless($data, 404);

        return response()->json($data);
    }

    /** Số thông báo chưa đọc (+ danh sách nếu ?list=1). */
    public function notifications(Request $request)
    {
        $userId = Auth::id();
        Notifications::syncForUser($userId);

        $payload = ['unread_count' => Notifications::unreadCount($userId)];

        if ($request->boolean('list')) {
            $payload['notifications'] = array_values(Notifications::forUser($userId));
        }

        return response()->json($payload);
    }
}
