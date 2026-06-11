<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Services\AuthService;
use App\Services\UserService;
use App\Support\ClientPasswordNormalizer;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function __construct(
        private readonly UserService $users,
        private readonly AuthService $auth,
    ) {}

    public function showLoginForm(Request $request)
    {
        if (Auth::check()) {
            return redirect('/');
        }

        // Cho phép link "Đăng nhập" từ trang sản phẩm (?intended=...) đặt URL trở về
        // sau khi đăng nhập thành công — chỉ chấp nhận URL nội bộ để tránh open redirect.
        $intended = (string) $request->query('intended', '');
        if ($intended !== '' && str_starts_with($intended, '/')) {
            $request->session()->put('url.intended', url($intended));
        }

        return view('user.auth.login');
    }

    public function showRegisterForm()
    {
        if (Auth::check()) {
            return redirect('/');
        }
        return view('user.auth.register');
    }

    public function login(LoginRequest $request)
    {
        $email    = (string) $request->input('email');
        $remember = (bool) $request->input('remember', false);

        // Client băm SHA-256 trước khi gửi (xem auth-validate.js). Nếu JS không
        // chạy được, server tự băm để giữ pipeline thống nhất với DB.
        $password = ClientPasswordNormalizer::normalize((string) $request->input('password'));

        if (Auth::attempt(['email' => $email, 'password' => $password], $remember)) {
            $user = Auth::user();
            if (!$this->users->isActive($user)) {
                Auth::logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();
                return back()
                    ->withErrors(['email' => __('messages.auth.login_failed')])
                    ->withInput($request->only('email'));
            }
            $request->session()->regenerate();

            // Admin vào dashboard, user về trang chủ
            if (Auth::user()->isAdmin()) {
                return redirect()->intended('/admin');
            }
            return redirect()->intended('/');
        }

        return back()
            ->withErrors(['email' => __('messages.auth.login_failed')])
            ->withInput($request->only('email'));
    }

    public function register(RegisterRequest $request)
    {
        $user = $this->users->create([
            'name'     => $request->input('name'),
            'email'    => $request->input('email'),
            'password' => $request->input('password'),
            'phone'    => $request->input('phone'),
            'role'     => 'user',
            'status'   => 'active',
        ]);

        Auth::login($user);
        $request->session()->regenerate();

        return redirect('/')->with('cart_flash', "Chào mừng {$user->name} đến với CozyYarn!");
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return redirect('/')->with('cart_flash', 'Bạn đã đăng xuất.');
    }

    /* ═══════════════════════ FORGOT PASSWORD ═══════════════════════ */

    public function showForgotForm()
    {
        if (Auth::check()) return redirect('/');
        return view('user.auth.forgot');
    }

    public function verifyForgotEmail(ForgotPasswordRequest $request)
    {
        $data = $request->validated();

        $ip = (string) $request->ip();

        if (!$this->auth->canRequestReset($data['email'], $ip)) {
            return back()
                ->withErrors(['email' => __('messages.auth.reset_rate_limit')])
                ->withInput();
        }

        $this->auth->recordResetAttempt($data['email'], $ip);

        $user = $this->users->findByEmail($data['email']);
        if ($user && $this->users->isActive($user)) {
            $this->auth->issuePasswordResetToken($user);
            $this->auth->startResetSession($user->email);
            return redirect()->route('password.reset');
        }

        return redirect()->route('password.forgot')
            ->with('cart_flash', __('messages.auth.reset_sent_generic'));
    }

    public function showResetForm(Request $request)
    {
        if (Auth::check()) return redirect('/');

        $email = $request->session()->get('password_reset_email');

        if (!$this->auth->resetSessionIsValid($email)) {
            $this->auth->clearResetSession();
            return redirect()->route('password.forgot')
                ->withErrors(['email' => 'Phiên đặt lại mật khẩu đã hết hạn. Vui lòng thử lại.']);
        }

        return view('user.auth.reset', [
            'email' => $email,
            'demoToken' => session('password_reset_plain_token'),
        ]);
    }

    public function resetPassword(ResetPasswordRequest $request)
    {
        $email = $request->session()->get('password_reset_email');

        if (!$this->auth->resetSessionIsValid($email)) {
            $this->auth->clearResetSession();
            return redirect()->route('password.forgot')
                ->withErrors(['email' => 'Phiên đặt lại mật khẩu đã hết hạn. Vui lòng thử lại.']);
        }

        $data = $request->validated();

        $token = (string) ($data['token'] ?? session('password_reset_plain_token', ''));
        if ($token === '' || !$this->auth->verifyAndConsumeToken($email, $token)) {
            $this->auth->clearResetSession();
            return redirect()->route('password.forgot')
                ->withErrors(['email' => 'Mã xác nhận không hợp lệ hoặc đã hết hạn.']);
        }

        try {
            $this->users->resetPasswordByEmail($email, $data['password']);
        } catch (\RuntimeException $e) {
            $this->auth->clearResetSession();
            return redirect()->route('password.forgot')
                ->withErrors(['email' => $e->getMessage()]);
        }

        $this->auth->clearResetSession();

        return redirect()->route('login')
            ->with('cart_flash', 'Đổi mật khẩu thành công. Mời bạn đăng nhập.');
    }
}
