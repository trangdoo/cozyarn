<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BlogController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\ChatController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PollController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\AboutController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\ShopController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\WebHookController;
use App\Http\Controllers\SocialAuthController;
use App\Http\Controllers\AgentController;
use App\Http\Controllers\AgentInternalController;
use App\Http\Controllers\Admin\DashboardController    as AdminDashboard;
use App\Http\Controllers\Admin\UserController         as AdminUser;
use App\Http\Controllers\Admin\ProductController      as AdminProduct;
use App\Http\Controllers\Admin\CategoryController     as AdminCategory;
use App\Http\Controllers\Admin\BlogController         as AdminBlog;
use App\Http\Controllers\Admin\OrderController        as AdminOrder;
use App\Http\Controllers\Admin\ChatController         as AdminChat;
use App\Http\Controllers\Admin\NotificationController as AdminNotification;
use App\Http\Controllers\Admin\PluginController        as AdminPlugin;
use App\Http\Controllers\Admin\SkinController          as AdminSkin;
use App\Http\Controllers\Admin\PollController          as AdminPoll;
use App\Http\Controllers\Admin\AgentController         as AdminAgent;
use App\Http\Controllers\Admin\CouponController        as AdminCoupon;
use App\Http\Controllers\Admin\SettingsController      as AdminSettings;

Route::get('login', [AuthController::class,'showLoginForm'])->name('login');
Route::post('login', [AuthController::class,'login'])->middleware('throttle:10,1');
Route::get('register', [AuthController::class,'showRegisterForm'])->name('register');
Route::post('register', [AuthController::class,'register'])->middleware('throttle:5,1');
Route::post('logout', [AuthController::class,'logout'])->name('logout');

Route::get('auth/{provider}/redirect', [SocialAuthController::class, 'redirect'])
    ->where('provider', 'google|facebook')->name('auth.social.redirect');
Route::get('auth/{provider}/callback', [SocialAuthController::class, 'callback'])
    ->where('provider', 'google|facebook')->name('auth.social.callback');

/* ═════════════════════════════════════ WEBHOOK ═════════════════════════════════════ */
// SePay gọi từ ngoài — không có session/CSRF (đã exclude trong bootstrap/app.php)
Route::post('/webhook/sepay', [WebHookController::class, 'sepay'])->name('webhook.sepay');

Route::get('quen-mat-khau',     [AuthController::class,'showForgotForm'])->name('password.forgot');
Route::post('quen-mat-khau',    [AuthController::class,'verifyForgotEmail'])->middleware('throttle:5,1');
Route::get('dat-lai-mat-khau',  [AuthController::class,'showResetForm'])->name('password.reset');
Route::post('dat-lai-mat-khau', [AuthController::class,'resetPassword']);

Route::get('/tim-kiem', [SearchController::class, 'index'])->name('search');

// Giỏ hàng & thanh toán — bắt buộc đăng nhập. Guest bấm "Thêm vào giỏ" / "Mua ngay"
// sẽ bị middleware 'auth' đẩy về trang login (xem product.blade.php cho UX guest).
Route::middleware('auth')->group(function () {
    Route::get('/gio-hang', [CartController::class, 'index'])->name('cart.index');
    Route::post('/gio-hang/them', [CartController::class, 'add'])->name('cart.add');
    Route::patch('/gio-hang', [CartController::class, 'update'])->name('cart.update');
    Route::delete('/gio-hang/tat-ca', [CartController::class, 'clear'])->name('cart.clear');
    Route::delete('/gio-hang', [CartController::class, 'remove'])->name('cart.remove');

    Route::post('/thanh-toan/bat-dau',      [CheckoutController::class, 'start'])->name('checkout.start');
    Route::post('/mua-ngay',                [CheckoutController::class, 'buyNow'])->name('checkout.buyNow');
    Route::get('/thanh-toan',               [CheckoutController::class, 'index'])->name('checkout.index');
    Route::post('/thanh-toan',              [CheckoutController::class, 'place'])->name('checkout.place');
    Route::post('/thanh-toan/xem-truoc',    [CheckoutController::class, 'preview'])->name('checkout.preview');
    // Trang QR riêng cho đơn chuyển khoản — webhook SePay flip status=paid sẽ tự
    // redirect sang checkout.success ở lần poll kế tiếp.
    Route::get('/thanh-toan/quet-qr/{id}',  [CheckoutController::class, 'pay'])
        ->where('id', '[A-Z0-9]+')->name('checkout.pay');
    // JSON status endpoint cho polling từ JS (không reload toàn page).
    Route::get('/thanh-toan/quet-qr/{id}/trang-thai', [CheckoutController::class, 'payStatus'])
        ->where('id', '[A-Z0-9]+')->name('checkout.payStatus');
    Route::get('/dat-hang-thanh-cong/{id}', [CheckoutController::class, 'success'])
        ->where('id', '[A-Z0-9]+')->name('checkout.success');
});

Route::middleware('auth')->group(function () {
    Route::get('/tai-khoan',           [UserController::class, 'profile'])->name('user.profile');
    Route::patch('/tai-khoan',         [UserController::class, 'updateProfile'])->name('user.profile.update');
    Route::patch('/tai-khoan/mat-khau',[UserController::class, 'updatePassword'])->name('user.password.update');
    Route::get('/don-hang',            [UserController::class, 'orders'])->name('user.orders');
    Route::get('/don-hang/hoan-tat',   [UserController::class, 'completedOrders'])->name('user.orders.completed');
    Route::get('/don-hang/da-huy',     [UserController::class, 'cancelledOrders'])->name('user.orders.cancelled');
    Route::get('/don-hang/tra-hang',   [UserController::class, 'returnedOrders'])->name('user.orders.returned');
    Route::get('/don-hang/{id}',       [UserController::class, 'orderShow'])
        ->where('id', '[A-Z0-9]+')->name('user.orders.show');
    Route::post('/don-hang/{id}/huy',         [UserController::class, 'cancelOrder'])
        ->where('id', '[A-Z0-9]+')->name('user.orders.cancel');
    Route::post('/don-hang/{id}/tra-hang',    [UserController::class, 'requestReturn'])
        ->where('id', '[A-Z0-9]+')->name('user.orders.return');
    Route::post('/don-hang/{id}/xac-nhan',    [UserController::class, 'confirmReceived'])
        ->where('id', '[A-Z0-9]+')->name('user.orders.confirm');

    Route::get('/danh-gia-cua-toi',    [ReviewController::class, 'myReviews'])->name('user.reviews');
    Route::post('/danh-gia',           [ReviewController::class, 'store'])->name('user.reviews.store');
    Route::delete('/danh-gia',         [ReviewController::class, 'destroy'])->name('user.reviews.destroy');

    Route::get('/tin-nhan',            [ChatController::class, 'inbox'])->name('user.chat.inbox');
    Route::get('/tin-nhan/{threadId}', [ChatController::class, 'thread'])
        ->where('threadId', '[a-zA-Z0-9\-_]+')->name('user.chat.thread');
    Route::get('/tin-nhan/{threadId}/poll', [PollController::class, 'chatThread'])
        ->where('threadId', '[a-zA-Z0-9\-_]+')->name('user.chat.poll');
    Route::post('/tin-nhan/gui',       [ChatController::class, 'send'])->name('user.chat.send');

    Route::post('/blog/{slug}/tim',     [BlogController::class, 'toggleLike'])
        ->where('slug', '[a-z0-9\-]+')->name('blog.like');
    Route::get('/bai-viet-da-tim',      [BlogController::class, 'liked'])->name('blog.liked');

    Route::get('/thong-bao/poll',           [PollController::class, 'notifications'])->name('user.notifications.poll');
    Route::get('/thong-bao',                [NotificationController::class, 'index'])->name('user.notifications.index');
    Route::get('/thong-bao/{id}',           [NotificationController::class, 'open'])
        ->where('id', '[a-zA-Z0-9\-_]+')->name('user.notifications.open');
    Route::post('/thong-bao/doc-tat-ca',    [NotificationController::class, 'markAllRead'])->name('user.notifications.readAll');
});

/* ═════════════════════════════════════ ADMIN ═════════════════════════════════════ */
Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [AdminDashboard::class, 'index'])->name('dashboard');
    Route::get('poll', [AdminPoll::class, 'sidebar'])->name('poll');
    Route::post('agent/chat', [AdminAgent::class, 'chat'])->middleware('throttle:30,1')->name('agent.chat');
    Route::post('agent/chat/stream', [AdminAgent::class, 'chatStream'])->middleware('throttle:30,1')->name('agent.chat.stream');

    // Users
    Route::get('tai-khoan',                 [AdminUser::class, 'index'])->name('users.index');
    Route::get('tai-khoan/tao',             [AdminUser::class, 'create'])->name('users.create');
    Route::post('tai-khoan',                [AdminUser::class, 'store'])->name('users.store');
    Route::get('tai-khoan/{user}',          [AdminUser::class, 'show'])->name('users.show');
    Route::patch('tai-khoan/{user}',        [AdminUser::class, 'update'])->name('users.update');
    Route::delete('tai-khoan/{user}',       [AdminUser::class, 'destroy'])->name('users.destroy');
    Route::post('tai-khoan/{user}/khoa',    [AdminUser::class, 'toggleBlock'])->name('users.toggleBlock');

    // Products — full-feature CRUD + import/export + bulk + duplicate
    Route::get('san-pham',                              [AdminProduct::class, 'index'])->name('products.index');
    Route::get('san-pham/tao',                          [AdminProduct::class, 'create'])->name('products.create');
    Route::post('san-pham',                             [AdminProduct::class, 'store'])->name('products.store');
    Route::get('san-pham/nhap',                         [AdminProduct::class, 'importForm'])->name('products.importForm');
    Route::post('san-pham/nhap',                        [AdminProduct::class, 'import'])->name('products.import');
    Route::get('san-pham/xuat/{format}',                [AdminProduct::class, 'export'])
        ->where('format', 'csv|json|xml')->name('products.export');
    Route::post('san-pham/xoa-nhieu',                   [AdminProduct::class, 'bulkDelete'])->name('products.bulkDelete');
    Route::post('san-pham/sao-chep-nhieu',              [AdminProduct::class, 'duplicateMany'])->name('products.duplicateMany');
    Route::get('san-pham/{category}/{product}/chi-tiet',   [AdminProduct::class, 'show'])->name('products.show');
    Route::get('san-pham/{category}/{product}/sua',        [AdminProduct::class, 'edit'])->name('products.edit');
    Route::patch('san-pham/{category}/{product}',          [AdminProduct::class, 'update'])->name('products.update');
    Route::delete('san-pham/{category}/{product}',         [AdminProduct::class, 'destroy'])->name('products.destroy');
    Route::post('san-pham/{category}/{product}/sao-chep',  [AdminProduct::class, 'duplicate'])->name('products.duplicate');

    // Coupons
    Route::get('ma-giam-gia',                      [AdminCoupon::class, 'index'])->name('coupons.index');
    Route::get('ma-giam-gia/tao',                  [AdminCoupon::class, 'create'])->name('coupons.create');
    Route::post('ma-giam-gia',                     [AdminCoupon::class, 'store'])->name('coupons.store');
    Route::get('ma-giam-gia/{coupon}/sua',         [AdminCoupon::class, 'edit'])->name('coupons.edit');
    Route::patch('ma-giam-gia/{coupon}',            [AdminCoupon::class, 'update'])->name('coupons.update');
    Route::delete('ma-giam-gia/{coupon}',          [AdminCoupon::class, 'destroy'])->name('coupons.destroy');

    // Settings (site, payment, locale)
    Route::get('cau-hinh/trang-web',              [AdminSettings::class, 'site'])->name('settings.site');
    Route::post('cau-hinh/trang-web',             [AdminSettings::class, 'updateSite'])->name('settings.site.update');
    Route::get('cau-hinh/dang-nhap-social',       [AdminSettings::class, 'oauth'])->name('settings.oauth');
    Route::post('cau-hinh/dang-nhap-social',      [AdminSettings::class, 'updateOauth'])->name('settings.oauth.update');
    Route::get('cau-hinh/thanh-toan',              [AdminSettings::class, 'payment'])->name('settings.payment');
    Route::post('cau-hinh/thanh-toan',             [AdminSettings::class, 'updatePayment'])->name('settings.payment.update');

    // Categories
    Route::get('danh-muc',                      [AdminCategory::class, 'index'])->name('categories.index');
    Route::get('danh-muc/tao',                  [AdminCategory::class, 'create'])->name('categories.create');
    Route::post('danh-muc',                     [AdminCategory::class, 'store'])->name('categories.store');
    Route::get('danh-muc/{category}/sua',       [AdminCategory::class, 'edit'])->name('categories.edit');
    Route::patch('danh-muc/{category}',         [AdminCategory::class, 'update'])->name('categories.update');
    Route::delete('danh-muc/{category}',        [AdminCategory::class, 'destroy'])->name('categories.destroy');

    // Blog
    Route::get('blog',                      [AdminBlog::class, 'index'])->name('blog.index');
    Route::get('blog/tao',                  [AdminBlog::class, 'create'])->name('blog.create');
    Route::post('blog',                     [AdminBlog::class, 'store'])->name('blog.store');
    Route::post('blog/xoa-nhieu',           [AdminBlog::class, 'bulkDelete'])->name('blog.bulkDelete');
    Route::get('blog/{slug}/chi-tiet',      [AdminBlog::class, 'show'])->name('blog.show');
    Route::get('blog/{slug}/sua',           [AdminBlog::class, 'edit'])->name('blog.edit');
    Route::patch('blog/{slug}',             [AdminBlog::class, 'update'])->name('blog.update');
    Route::delete('blog/{slug}',            [AdminBlog::class, 'destroy'])->name('blog.destroy');
    Route::post('blog/{slug}/noi-bat',      [AdminBlog::class, 'toggleFeatured'])->name('blog.featured');

    // Orders
    Route::get('don-hang',                          [AdminOrder::class, 'index'])->name('orders.index');
    Route::get('don-hang/xuat/{format}',            [AdminOrder::class, 'export'])
        ->where('format', 'csv|json')->name('orders.export');
    Route::post('don-hang/xac-nhan-nhieu',          [AdminOrder::class, 'bulkConfirm'])->name('orders.bulkConfirm');
    Route::post('don-hang/xoa-nhieu',               [AdminOrder::class, 'bulkDelete'])->name('orders.bulkDelete');
    Route::get('don-hang/{id}',                     [AdminOrder::class, 'show'])->name('orders.show');
    Route::delete('don-hang/{id}',                  [AdminOrder::class, 'destroy'])->name('orders.destroy');
    Route::patch('don-hang/{id}/trang-thai',        [AdminOrder::class, 'updateStatus'])->name('orders.status');
    Route::post('don-hang/{id}/xac-nhan',           [AdminOrder::class, 'confirm'])->name('orders.confirm');
    Route::post('don-hang/{id}/giao-hang',          [AdminOrder::class, 'ship'])->name('orders.ship');
    Route::post('don-hang/{id}/da-giao',            [AdminOrder::class, 'deliver'])->name('orders.deliver');
    Route::post('don-hang/{id}/hoan-tat',           [AdminOrder::class, 'complete'])->name('orders.complete');
    Route::post('don-hang/{id}/duyet-huy',          [AdminOrder::class, 'approveCancel'])->name('orders.approveCancel');
    Route::post('don-hang/{id}/duyet-tra',          [AdminOrder::class, 'approveReturn'])->name('orders.approveReturn');
    Route::post('don-hang/{id}/tu-choi-tra',        [AdminOrder::class, 'rejectReturn'])->name('orders.rejectReturn');
    Route::post('don-hang/{id}/danh-gia/{item}/phan-hoi', [AdminOrder::class, 'replyReview'])
        ->name('orders.replyReview');

    // Chat
    Route::get('tin-nhan',                      [AdminChat::class, 'index'])->name('chat.index');
    Route::get('tin-nhan/{threadId}',           [AdminChat::class, 'show'])->name('chat.show');
    Route::get('tin-nhan/{threadId}/poll',      [AdminPoll::class, 'chatThread'])->name('chat.poll');
    Route::post('tin-nhan/{threadId}/tra-loi',  [AdminChat::class, 'reply'])->name('chat.reply');
    Route::post('tin-nhan/{threadId}/ghim',     [AdminChat::class, 'togglePin'])->name('chat.pin');
    Route::post('tin-nhan/{threadId}/tat-tb',   [AdminChat::class, 'toggleMute'])->name('chat.mute');
    Route::delete('tin-nhan/{threadId}',        [AdminChat::class, 'destroy'])->name('chat.destroy');

    // Skin (theme) — tùy biến giao diện
    Route::get('giao-dien',                 [AdminSkin::class, 'index'])->name('skin.index');
    Route::post('giao-dien',                [AdminSkin::class, 'update'])->name('skin.update');

    // Plugin — tùy biến chức năng
    Route::get('plugin',                    [AdminPlugin::class, 'index'])->name('plugins.index');
    Route::post('plugin/{key}/bat-tat',     [AdminPlugin::class, 'toggle'])
        ->where('key', '[a-z0-9_]+')->name('plugins.toggle');

    // Notifications
    Route::get('thong-bao',                 [AdminNotification::class, 'index'])->name('notifications.index');
    Route::get('thong-bao/tao',             [AdminNotification::class, 'create'])->name('notifications.create');
    Route::post('thong-bao',                [AdminNotification::class, 'store'])->name('notifications.store');
    Route::post('thong-bao/xoa-nhieu',      [AdminNotification::class, 'bulkDelete'])->name('notifications.bulkDelete');
    Route::get('thong-bao/{id}/sua',        [AdminNotification::class, 'edit'])->name('notifications.edit');
    Route::patch('thong-bao/{id}',          [AdminNotification::class, 'update'])->name('notifications.update');
    Route::delete('thong-bao/{id}',         [AdminNotification::class, 'destroy'])->name('notifications.destroy');
});

Route::post('/agent/internal/tools', [AgentInternalController::class, 'executeTool'])
    ->middleware(['agent.secret', 'throttle:60,1'])
    ->name('agent.internal.tools');

Route::post('/agent/chat/stream', [AgentController::class, 'chatStream'])->middleware('throttle:30,1')->name('agent.chat.stream');

Route::post('/agent/chat', [AgentController::class, 'chat'])->middleware('throttle:30,1')->name('agent.chat');

Route::get('/', [HomeController::class, 'index']);
Route::get('/about', [AboutController::class, 'index'])->name('about');

Route::get('/blog',                 [BlogController::class, 'index'])->name('blog.index');
Route::get('/blog/{slug}',          [BlogController::class, 'show'])
    ->where('slug', '[a-z0-9\-]+')->name('blog.show');

Route::get('/chinh-sach/{slug}', function (string $slug) {
    $policies = require resource_path('policies.php');
    abort_unless(isset($policies[$slug]), 404);
    return view('user.policy.show', [
        'policy' => $policies[$slug],
        'allPolicies' => $policies,
    ]);
})->where('slug', '[a-z\-]+')->name('policy.show');

Route::get('/shop', [ShopController::class, 'index'])->name('shop.index');

Route::get('/shop/{category}', [ShopController::class, 'category'])
    ->where('category', '[a-z0-9\-]+')->name('shop.category');

Route::get('/shop/{category}/{product}', [ShopController::class, 'product'])
    ->where(['category' => '[a-z0-9\-]+', 'product' => '[a-z0-9\-]+'])->name('shop.product');
