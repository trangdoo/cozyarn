<?php

namespace App\Http\Controllers;

use App\Support\AppVersion;
use Illuminate\Routing\Controller;

class AboutController extends Controller
{
    public function index()
    {
        return view('user.about', [
            'version' => AppVersion::version(),
        ]);
    }
}
