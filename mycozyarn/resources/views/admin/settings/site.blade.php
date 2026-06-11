@extends('layouts.admin')



@section('title', 'Cấu hình trang web — CozyYarn')

@section('page_title', 'Cấu hình trang web')



@php $active = 'settings-site'; @endphp



@section('content')

<div class="admin-page">

    <div class="admin-page__head">

        <div>

            <h1>Cấu hình trang web</h1>

            <p>Logo, favicon, banner trang chủ, thông tin liên hệ & mạng xã hội</p>

        </div>

    </div>



    @include('admin.settings._tabs', ['settingsTab' => 'site'])



    <form method="POST" action="{{ route('admin.settings.site.update') }}" enctype="multipart/form-data" class="admin-card admin-form">

        @csrf



        <h3>Thương hiệu</h3>

        <div class="admin-grid-2">

            <label>Tên website

                <input type="text" name="site_name" value="{{ old('site_name', $site['site_name']) }}" required>

            </label>

            <label>Slogan ngắn

                <input type="text" name="tagline" value="{{ old('tagline', $site['tagline']) }}" placeholder="Handmade · Pastel · Cozy">

            </label>

        </div>



        <div class="admin-grid-2">

            <label>Avatar (header / sidebar)

                <input type="file" name="avatar" accept="image/*">

                @if(!empty($site['avatar']))

                    <div class="admin-media-preview">

                        <img src="{{ $site['avatar'] }}" alt="Avatar hiện tại">

                        <small>Ảnh hiện tại — upload để thay</small>

                    </div>

                @endif

            </label>

            <label>Logo (footer)

                <input type="file" name="logo" accept="image/*">

                @if(!empty($site['logo']))

                    <div class="admin-media-preview">

                        <img src="{{ $site['logo'] }}" alt="Logo hiện tại">

                        <small>Ảnh hiện tại — upload để thay</small>

                    </div>

                @endif

            </label>

        </div>



        <label>Favicon (icon tab trình duyệt)

            <input type="file" name="favicon" accept=".ico,.png,.jpg,.jpeg,.webp,.svg,image/*">

            @if(!empty($site['favicon']))

                <div class="admin-media-preview">

                    <img src="{{ $site['favicon'] }}" alt="Favicon hiện tại" style="width:32px;height:32px">

                    <small>Favicon hiện tại</small>

                </div>

            @endif

        </label>



        <label>Giới thiệu footer (để trống = dùng bản dịch mặc định)

            <textarea name="footer_about" rows="3">{{ old('footer_about', $site['footer_about']) }}</textarea>

        </label>



        <h3>Banner trang chủ (carousel)</h3>

        <p style="font-size:13px;color:#666;margin-top:0">Tối đa 6 slide. Upload ảnh mới hoặc giữ ảnh hiện tại.</p>



        @foreach($site['carousel'] as $i => $slide)

            <div class="admin-slide-block">

                <h4>Slide {{ $i + 1 }}</h4>

                <input type="hidden" name="carousel[{{ $i }}][current_image]" value="{{ $slide['image'] }}">

                <label>Ảnh banner

                    <input type="file" name="carousel[{{ $i }}][image]" accept="image/jpeg,image/png,image/webp">

                    <div class="admin-media-preview admin-media-preview--wide">

                        <img src="{{ $slide['image'] }}" alt="Slide {{ $i + 1 }}">

                    </div>

                </label>

                <div class="admin-grid-2" style="margin-top:12px">

                    <label>Dòng phụ

                        <input type="text" name="carousel[{{ $i }}][small]" value="{{ old("carousel.$i.small", $slide['small']) }}">

                    </label>

                    <label>Màu nền

                        <select name="carousel[{{ $i }}][tone]">

                            @foreach(['tone-1','tone-2','tone-3','tone-4'] as $tone)

                                <option value="{{ $tone }}" @selected(old("carousel.$i.tone", $slide['tone']) === $tone)>{{ $tone }}</option>

                            @endforeach

                        </select>

                    </label>

                    <label>Tiêu đề

                        <input type="text" name="carousel[{{ $i }}][title]" value="{{ old("carousel.$i.title", $slide['title']) }}">

                    </label>

                    <label>Nút — text

                        <input type="text" name="carousel[{{ $i }}][btn_text]" value="{{ old("carousel.$i.btn_text", $slide['btn_text']) }}">

                    </label>

                    <label>Mô tả (full width)

                        <input type="text" name="carousel[{{ $i }}][desc]" value="{{ old("carousel.$i.desc", $slide['desc']) }}" style="grid-column:1/-1">

                    </label>

                    <label>Link nút

                        <input type="text" name="carousel[{{ $i }}][btn_url]" value="{{ old("carousel.$i.btn_url", $slide['btn_url']) }}" placeholder="/shop">

                    </label>

                </div>

            </div>

        @endforeach



        <h3>Tagline trang chủ</h3>

        <label>Dòng chào

            <input type="text" name="home_tagline_sub" value="{{ old('home_tagline_sub', $site['home_tagline']['sub'] ?? '') }}">

        </label>

        <label>Nội dung (xuống dòng được giữ nguyên)

            <textarea name="home_tagline_body" rows="4">{{ old('home_tagline_body', $site['home_tagline']['body'] ?? '') }}</textarea>

        </label>



        <h3>Liên hệ</h3>

        <div class="admin-grid-2">

            <label>Địa chỉ

                <input type="text" name="contact_address" value="{{ old('contact_address', $site['contact']['address'] ?? '') }}">

            </label>

            <label>Điện thoại

                <input type="text" name="contact_phone" value="{{ old('contact_phone', $site['contact']['phone'] ?? '') }}">

            </label>

            <label>Email

                <input type="email" name="contact_email" value="{{ old('contact_email', $site['contact']['email'] ?? '') }}">

            </label>

        </div>



        <h3>Giờ mở cửa</h3>

        <div class="admin-grid-2">

            <label>Thứ 2 – Thứ 6

                <input type="text" name="hours_weekdays" value="{{ old('hours_weekdays', collect($site['hours'])->firstWhere('key', 'weekdays')['time'] ?? '') }}">

            </label>

            <label>Thứ 7

                <input type="text" name="hours_saturday" value="{{ old('hours_saturday', collect($site['hours'])->firstWhere('key', 'saturday')['time'] ?? '') }}">

            </label>

            <label>Chủ nhật

                <input type="text" name="hours_sunday" value="{{ old('hours_sunday', collect($site['hours'])->firstWhere('key', 'sunday')['time'] ?? '') }}">

            </label>

        </div>



        <h3>Mạng xã hội</h3>

        <div class="admin-grid-2">

            <label>Facebook

                <input type="text" name="social_facebook" value="{{ old('social_facebook', $site['social']['facebook'] ?? '') }}">

            </label>

            <label>Instagram

                <input type="text" name="social_instagram" value="{{ old('social_instagram', $site['social']['instagram'] ?? '') }}">

            </label>

            <label>TikTok

                <input type="text" name="social_tiktok" value="{{ old('social_tiktok', $site['social']['tiktok'] ?? '') }}">

            </label>

            <label>Messenger

                <input type="text" name="social_messenger" value="{{ old('social_messenger', $site['social']['messenger'] ?? '') }}">

            </label>

            <label>Zalo

                <input type="text" name="social_zalo" value="{{ old('social_zalo', $site['social']['zalo'] ?? '') }}">

            </label>

        </div>



        <div class="admin-form__actions">

            <button type="submit" class="admin-btn admin-btn--primary">Lưu cấu hình trang web</button>

        </div>

    </form>

</div>

@endsection

