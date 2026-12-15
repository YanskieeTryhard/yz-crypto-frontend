<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('market.index');
})->name('home');

Route::get('/market', function () {
    return view('market.index');
})->name('market.index');

Route::get('/dashboard', function () {
    return view('market.index');
})->name('dashboard');

Route::get('/login', function () {
    return view('auth.login');
})->name('login');

Route::get('/register', function () {
    return view('auth.register');
})->name('register');

Route::get('/forgot-password', function () {
    return view('auth.forgot-password');
})->name('password.request');

Route::get('/reset-password', function () {
    return view('auth.forgot-password');
})->name('password.reset');

Route::get('/coins/{id}', function (string $id) {
    return view('coins.show', ['coinId' => $id]);
})->name('coins.show');

Route::get('/portfolio', function () {
    return view('portfolio.index');
})->name('portfolio.index');

Route::get('/admin', function () {
    return view('admin.index');
})->name('admin.index');
