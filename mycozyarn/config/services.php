<?php

return [



    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [ 
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'google' => [
        'client_id'     => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect'      => env('GOOGLE_REDIRECT_URI'),
    ],

    'facebook' => [
        'client_id'     => env('FACEBOOK_CLIENT_ID'),
        'client_secret' => env('FACEBOOK_CLIENT_SECRET'),
        'redirect'      => env('FACEBOOK_REDIRECT_URI'),
    ],

    'sepay' => [
        // Cấu hình trong trang SePay (Cài đặt → Webhook → API Key).
        // SePay sẽ gửi `Authorization: Apikey <key>` trong mỗi request.
        'api_key' => env('SEPAY_API_KEY'),

        // Thông tin tài khoản nhận chuyển khoản — hiển thị + sinh ảnh VietQR ở trang
        // checkout success khi user chọn payment=bank. Để trống → trang sẽ chỉ báo
        // "shop sẽ liên hệ gửi QR" như cũ (graceful fallback).
        'bank' => [
            'bank'           => env('SEPAY_BANK', 'VCB'),
            'bank_name'      => env('SEPAY_BANK_NAME', ''),
            'account_number' => env('SEPAY_ACCOUNT_NUMBER', ''),
            'account_name'   => env('SEPAY_ACCOUNT_NAME', ''),
        ],

        // Ví MoMo — hiển thị ở trang thanh toán khi user chọn payment=momo.
        'momo' => [
            'phone' => env('MOMO_PHONE', ''),
            'name'  => env('MOMO_NAME', 'CozyYarn'),
        ],
    ],

];
