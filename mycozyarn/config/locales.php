<?php

return [
    'default' => [
        'locale'   => 'vi',
        'currency' => 'VND',
        'country'  => 'VN',
    ],

    /** VND base — rate = số tiền ngoại tệ / 1 VND (vd USD: 0.00004 ≈ 1₫ = 0.00004$) */
    'exchange_rates' => [
        'VND' => 1,
        'USD' => 0.000040,
        'EUR' => 0.000037,
        'GBP' => 0.000032,
        'JPY' => 0.0060,
        'KRW' => 0.054,
        'THB' => 0.0014,
        'SGD' => 0.000054,
        'AUD' => 0.000061,
        'CNY' => 0.00029,
    ],

    'currencies' => [
        'VND' => ['symbol' => '₫', 'decimals' => 0, 'position' => 'after'],
        'USD' => ['symbol' => '$', 'decimals' => 2, 'position' => 'before'],
        'EUR' => ['symbol' => '€', 'decimals' => 2, 'position' => 'before'],
        'GBP' => ['symbol' => '£', 'decimals' => 2, 'position' => 'before'],
        'JPY' => ['symbol' => '¥', 'decimals' => 0, 'position' => 'before'],
        'KRW' => ['symbol' => '₩', 'decimals' => 0, 'position' => 'before'],
        'THB' => ['symbol' => '฿', 'decimals' => 2, 'position' => 'before'],
        'SGD' => ['symbol' => 'S$', 'decimals' => 2, 'position' => 'before'],
        'AUD' => ['symbol' => 'A$', 'decimals' => 2, 'position' => 'before'],
        'CNY' => ['symbol' => '¥', 'decimals' => 2, 'position' => 'before'],
    ],

    /** ISO 3166-1 alpha-2 → locale + currency */
    'countries' => [
        'VN' => ['locale' => 'vi', 'currency' => 'VND'],
        'US' => ['locale' => 'en', 'currency' => 'USD'],
        'GB' => ['locale' => 'en', 'currency' => 'GBP'],
        'AU' => ['locale' => 'en', 'currency' => 'AUD'],
        'SG' => ['locale' => 'en', 'currency' => 'SGD'],
        'JP' => ['locale' => 'ja', 'currency' => 'JPY'],
        'KR' => ['locale' => 'ko', 'currency' => 'KRW'],
        'TH' => ['locale' => 'th', 'currency' => 'THB'],
        'CN' => ['locale' => 'zh', 'currency' => 'CNY'],
        'DE' => ['locale' => 'en', 'currency' => 'EUR'],
        'FR' => ['locale' => 'en', 'currency' => 'EUR'],
        'IT' => ['locale' => 'en', 'currency' => 'EUR'],
        'ES' => ['locale' => 'en', 'currency' => 'EUR'],
        'NL' => ['locale' => 'en', 'currency' => 'EUR'],
    ],

    'supported_locales' => ['vi', 'en', 'ja', 'ko', 'th', 'zh'],
];
