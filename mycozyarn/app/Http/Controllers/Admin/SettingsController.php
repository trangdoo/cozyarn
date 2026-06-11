<?php



namespace App\Http\Controllers\Admin;



use App\Support\SettingsStore;

use Illuminate\Http\Request;

use Illuminate\Routing\Controller;

use Illuminate\Support\Str;



class SettingsController extends Controller

{

    public function site()
    {
        return view('admin.settings.site', [
            'site' => SettingsStore::siteConfig(),
        ]);
    }

    public function oauth()
    {
        return view('admin.settings.oauth', [
            'oauthAdmin' => SettingsStore::oauthAdminConfig(),
        ]);
    }

    public function updateOauth(Request $request)
    {
        $data = $request->validate([
            'google_enabled'         => 'nullable|boolean',
            'google_client_id'       => 'nullable|string|max:255',
            'google_client_secret'   => 'nullable|string|max:255',
            'facebook_enabled'       => 'nullable|boolean',
            'facebook_client_id'     => 'nullable|string|max:255',
            'facebook_client_secret' => 'nullable|string|max:255',
        ]);

        SettingsStore::set('oauth', 'google_enabled', $request->boolean('google_enabled'));
        SettingsStore::set('oauth', 'facebook_enabled', $request->boolean('facebook_enabled'));

        if (array_key_exists('google_client_id', $data)) {
            SettingsStore::set('oauth', 'google_client_id', $data['google_client_id'] ?? '');
        }
        if ($request->filled('google_client_secret')) {
            SettingsStore::set('oauth', 'google_client_secret', $data['google_client_secret']);
        }
        if (array_key_exists('facebook_client_id', $data)) {
            SettingsStore::set('oauth', 'facebook_client_id', $data['facebook_client_id'] ?? '');
        }
        if ($request->filled('facebook_client_secret')) {
            SettingsStore::set('oauth', 'facebook_client_secret', $data['facebook_client_secret']);
        }

        return back()->with('cart_flash', 'Đã lưu cấu hình đăng nhập Google & Facebook.');
    }

    public function updateSite(Request $request)

    {

        $data = $request->validate([

            'site_name'    => 'required|string|max:80',

            'tagline'      => 'nullable|string|max:120',

            'footer_about' => 'nullable|string|max:500',

            'contact_address' => 'nullable|string|max:255',

            'contact_phone'   => 'nullable|string|max:40',

            'contact_email'   => 'nullable|email|max:120',

            'social_facebook'  => 'nullable|string|max:255',

            'social_instagram' => 'nullable|string|max:255',

            'social_tiktok'    => 'nullable|string|max:255',

            'social_messenger' => 'nullable|string|max:255',

            'social_zalo'      => 'nullable|string|max:255',

            'hours_weekdays'   => 'nullable|string|max:40',

            'hours_saturday'   => 'nullable|string|max:40',

            'hours_sunday'     => 'nullable|string|max:40',

            'home_tagline_sub'  => 'nullable|string|max:200',

            'home_tagline_body' => 'nullable|string|max:600',

            'avatar'   => 'nullable|image|mimes:jpg,jpeg,png,webp,gif|max:4096',

            'logo'     => 'nullable|image|mimes:jpg,jpeg,png,webp,gif,svg|max:4096',

            'favicon'  => 'nullable|file|mimes:ico,png,jpg,jpeg,webp,svg|max:512',

            'carousel' => 'nullable|array|max:6',

            'carousel.*.small'    => 'nullable|string|max:100',

            'carousel.*.title'    => 'nullable|string|max:200',

            'carousel.*.desc'     => 'nullable|string|max:500',

            'carousel.*.btn_text' => 'nullable|string|max:60',

            'carousel.*.btn_url'  => 'nullable|string|max:255',

            'carousel.*.tone'     => 'nullable|string|max:20',

            'carousel.*.image'    => 'nullable|image|mimes:jpg,jpeg,png,webp|max:5120',

            'carousel.*.current_image' => 'nullable|string|max:255',

        ]);



        SettingsStore::set('site', 'site_name', $data['site_name']);

        SettingsStore::set('site', 'tagline', $data['tagline'] ?? '');

        SettingsStore::set('site', 'footer_about', $data['footer_about'] ?? '');



        SettingsStore::set('site', 'contact', [

            'address' => $data['contact_address'] ?? '',

            'phone'   => $data['contact_phone'] ?? '',

            'email'   => $data['contact_email'] ?? '',

        ]);



        SettingsStore::set('site', 'social', [

            'facebook'  => $data['social_facebook'] ?? '',

            'instagram' => $data['social_instagram'] ?? '',

            'tiktok'    => $data['social_tiktok'] ?? '',

            'messenger' => $data['social_messenger'] ?? '',

            'zalo'      => $data['social_zalo'] ?? '',

        ]);



        SettingsStore::set('site', 'hours', [

            ['key' => 'weekdays', 'time' => $data['hours_weekdays'] ?? '8:00 – 21:00'],

            ['key' => 'saturday', 'time' => $data['hours_saturday'] ?? '9:00 – 21:00'],

            ['key' => 'sunday',   'time' => $data['hours_sunday'] ?? '9:00 – 18:00'],

        ]);



        SettingsStore::set('site', 'home_tagline', [

            'sub'  => $data['home_tagline_sub'] ?? '',

            'body' => $data['home_tagline_body'] ?? '',

        ]);



        if ($request->hasFile('avatar')) {

            SettingsStore::set('site', 'avatar', $this->uploadSiteFile($request->file('avatar')));

        }

        if ($request->hasFile('logo')) {

            SettingsStore::set('site', 'logo', $this->uploadSiteFile($request->file('logo')));

        }

        if ($request->hasFile('favicon')) {

            SettingsStore::set('site', 'favicon', $this->uploadSiteFile($request->file('favicon')));

        }



        $existingSlides = SettingsStore::siteConfig()['carousel'];

        $slides         = [];



        foreach ($data['carousel'] ?? [] as $i => $slide) {

            $image = $slide['current_image'] ?? ($existingSlides[$i]['image'] ?? '/images/1.jpg');

            if ($request->hasFile("carousel.{$i}.image")) {

                $image = $this->uploadSiteFile($request->file("carousel.{$i}.image"));

            }



            $slides[] = [

                'image'    => $image,

                'small'    => $slide['small'] ?? '',

                'title'    => $slide['title'] ?? '',

                'desc'     => $slide['desc'] ?? '',

                'btn_text' => $slide['btn_text'] ?? 'SHOP NOW',

                'btn_url'  => $slide['btn_url'] ?? '/shop',

                'tone'     => $slide['tone'] ?? 'tone-' . (($i % 4) + 1),

            ];

        }



        if ($slides !== []) {

            SettingsStore::set('site', 'carousel', $slides);

        }



        return back()->with('cart_flash', 'Đã lưu cấu hình trang web.');

    }



    public function payment()

    {

        $cfg = SettingsStore::paymentConfig();

        $rates = SettingsStore::exchangeRates();



        return view('admin.settings.payment', [

            'payment' => $cfg,

            'rates'   => $rates,

        ]);

    }



    public function updatePayment(Request $request)

    {

        $data = $request->validate([

            'sepay_api_key'     => 'nullable|string|max:255',

            'bank_code'         => 'nullable|string|max:20',

            'bank_name'         => 'nullable|string|max:100',

            'bank_account'      => 'nullable|string|max:50',

            'bank_account_name' => 'nullable|string|max:100',

            'momo_phone'        => 'nullable|string|max:20',

            'momo_name'         => 'nullable|string|max:100',

            'rate_usd'          => 'nullable|numeric|min:0',

            'rate_eur'          => 'nullable|numeric|min:0',

            'rate_gbp'          => 'nullable|numeric|min:0',

            'rate_jpy'          => 'nullable|numeric|min:0',

            'rate_krw'          => 'nullable|numeric|min:0',

            'rate_thb'          => 'nullable|numeric|min:0',

        ]);



        foreach ([

            'sepay_api_key' => 'sepay_api_key',

            'bank_code' => 'bank_code',

            'bank_name' => 'bank_name',

            'bank_account' => 'bank_account',

            'bank_account_name' => 'bank_account_name',

            'momo_phone' => 'momo_phone',

            'momo_name' => 'momo_name',

        ] as $key => $storeKey) {

            if (array_key_exists($key, $data)) {

                SettingsStore::set('payment', $storeKey, $data[$key] ?? '');

            }

        }



        $rates = SettingsStore::exchangeRates();

        foreach (['usd' => 'USD', 'eur' => 'EUR', 'gbp' => 'GBP', 'jpy' => 'JPY', 'krw' => 'KRW', 'thb' => 'THB'] as $field => $code) {

            if (isset($data["rate_{$field}"]) && $data["rate_{$field}"] !== null) {

                $rates[$code] = (float) $data["rate_{$field}"];

            }

        }

        $rates['VND'] = 1;

        SettingsStore::set('locale', 'exchange_rates', $rates);



        return back()->with('cart_flash', 'Đã lưu cấu hình thanh toán & tỷ giá.');

    }



    private function uploadSiteFile($file): string

    {

        $ext  = strtolower($file->getClientOriginalExtension()) ?: 'jpg';

        $name = Str::uuid()->toString() . '.' . $ext;

        $dest = public_path('uploads/site');

        if (! is_dir($dest)) {

            @mkdir($dest, 0755, true);

        }

        $file->move($dest, $name);



        return '/uploads/site/' . $name;

    }

}

