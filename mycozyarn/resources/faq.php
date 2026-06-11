<?php

/**
 * FAQ tĩnh — RAG cho agent (guest/user), không truy cập DB riêng tư.
 */
return [
    [
        'id'       => 'len-chon-the-nao',
        'question' => 'Chọn len thế nào cho người mới?',
        'answer'   => 'Người mới nên bắt đầu với len cotton mềm (dễ đan, dễ móc), sợi DK hoặc worsted. CozyYarn có Len Cotton Pastel và nhiều kit starter. Xem /shop hoặc hỏi AI tư vấn theo dự án cụ thể.',
        'tags'     => ['len', 'mới', 'cotton', 'tư vấn', 'chọn'],
    ],
    [
        'id'       => 'ship-bao-lau',
        'question' => 'Giao hàng mất bao lâu?',
        'answer'   => 'Nội thành 1–2 ngày làm việc, tỉnh/thành khác 2–5 ngày sau khi shop xác nhận đơn. Phí ship tính ở checkout. Chi tiết: /chinh-sach/van-chuyen.',
        'tags'     => ['ship', 'giao hàng', 'vận chuyển', 'bao lâu'],
    ],
    [
        'id'       => 'thanh-toan-co-nhung-gi',
        'question' => 'Có những hình thức thanh toán nào?',
        'answer'   => 'COD (nhận hàng trả tiền), chuyển khoản VietQR (tự xác nhận qua SePay), và MoMo nếu shop đã cấu hình. Xem /chinh-sach/mua-hang.',
        'tags'     => ['thanh toán', 'cod', 'chuyển khoản', 'momo', 'vietqr'],
    ],
    [
        'id'       => 'doi-tra-nhu-the-nao',
        'question' => 'Đổi trả hàng như thế nào?',
        'answer'   => 'Trong 7 ngày nếu sản phẩm lỗi hoặc giao sai. Len đã tháo cuộn/móc thử thường không đổi. Xem /chinh-sach/doi-tra.',
        'tags'     => ['đổi trả', 'hoàn', 'refund', '7 ngày'],
    ],
    [
        'id'       => 'tra-don-khi-nao',
        'question' => 'Làm sao tra cứu đơn hàng của tôi?',
        'answer'   => 'Đăng nhập tài khoản (/login) rồi vào /don-hang hoặc hỏi trợ lý AI "đơn của tôi". Khách chưa đăng nhập chỉ xem được chính sách chung, không tra mã đơn cụ thể.',
        'tags'     => ['đơn hàng', 'tra cứu', 'theo dõi', 'order'],
    ],
    [
        'id'       => 'kit-starter',
        'question' => 'Starter kit là gì?',
        'answer'   => 'Bộ kit gồm len, kim/móc và hướng dẫn cho một dự án (gấu bông, túi tote, amigurumi…). Phù hợp tặng quà hoặc tự học. Xem danh mục /shop/starter-kit.',
        'tags'     => ['kit', 'starter', 'amigurumi', 'quà tặng'],
    ],
    [
        'id'       => 'chat-admin',
        'question' => 'Liên hệ shop khi nào?',
        'answer'   => 'Dùng Hộp thư tin nhắn (/tin-nhan) sau khi đăng nhập để chat với admin. Trợ lý AI trả lời nhanh câu hỏi về sản phẩm và chính sách 24/7.',
        'tags'     => ['liên hệ', 'chat', 'hỗ trợ', 'admin'],
    ],
    [
        'id'       => 'len-pastel',
        'question' => 'Len pastel có phù hợp cho trẻ em không?',
        'answer'   => 'Len cotton mềm, không xù thường an toàn cho đồ trẻ em; tránh len lông dài dễ nuốt với bé nhỏ. Hỏi thêm tư vấn theo độ tuổi và dự án.',
        'tags'     => ['pastel', 'trẻ em', 'an toàn', 'cotton'],
    ],
];
