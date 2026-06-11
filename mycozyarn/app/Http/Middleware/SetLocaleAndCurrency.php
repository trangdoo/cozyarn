<?php

namespace App\Http\Middleware;

use App\Support\LocaleManager;
use Closure;
use Illuminate\Http\Request;

class SetLocaleAndCurrency
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->has('locale') || $request->has('currency')) {
            $locale   = (string) $request->input('locale', session('locale', 'vi'));
            $currency = (string) $request->input('currency', session('currency', 'VND'));
            $supported = config('locales.supported_locales', ['vi', 'en']);

            if (!in_array($locale, $supported, true)) {
                $locale = 'en';
            }
            $rates = array_keys(config('locales.exchange_rates', ['VND' => 1]));
            if (!in_array($currency, $rates, true)) {
                $currency = 'VND';
            }

            LocaleManager::applySession($locale, $currency, session('country', 'VN'));
        } elseif (!session()->has('locale')) {
            $country = LocaleManager::detectCountry($request);
            $resolved = LocaleManager::resolveForCountry($country);
            LocaleManager::applySession($resolved['locale'], $resolved['currency'], $resolved['country']);
        } else {
            app()->setLocale((string) session('locale', 'vi'));
        }

        view()->share('currentLocale', session('locale', 'vi'));
        view()->share('currentCurrency', session('currency', 'VND'));
        view()->share('currentCountry', session('country', 'VN'));

        return $next($request);
    }
}
