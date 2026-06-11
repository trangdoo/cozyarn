<?php

use App\Support\LocaleManager;

if (!function_exists('money')) {
    function money(int $amountVnd, ?string $currency = null): string
    {
        return LocaleManager::formatMoney($amountVnd, $currency);
    }
}
