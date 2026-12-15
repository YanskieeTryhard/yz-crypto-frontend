@extends('layouts.app')

@section('title', 'Masuk — YZ Cryptocurrency')

@section('content')
<div class="max-w-sm mx-auto px-4 py-12">
    <div class="rounded-lg border border-[#2B3139] bg-[#181A20] p-6">
        <div class="mb-5 text-center">
            <img src="{{ asset('images/logoyc.png') }}" alt="YZ Cryptocurrency"
                 class="w-10 h-10 rounded-md object-contain mx-auto mb-3">
            <h1 class="text-lg font-semibold text-[#EAECEF]">Masuk ke YZ Cryptocurrency</h1>
            <p class="text-xs text-[#848E9C] mt-1">Akses Watchlist, Simulasi Trading, dan Portofolio.</p>
        </div>

        <div id="login-alert" class="hidden mb-4 rounded-md border px-3 py-2 text-xs"></div>

        <form id="login-form" class="space-y-3.5">
            <div>
                <label for="email" class="block text-xs font-medium text-[#848E9C] mb-1">Email</label>
                <input id="email" name="email" type="email" required autocomplete="email"
                       placeholder="trader@example.com"
                       class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
            </div>

            <div>
                <div class="flex items-center justify-between mb-1">
                    <label for="password" class="block text-xs font-medium text-[#848E9C]">Password</label>
                    <a href="{{ route('password.request') }}" class="text-[11px] font-medium text-[#B7BDC6] hover:text-[#EAECEF] hover:underline">
                        Lupa password?
                    </a>
                </div>
                <div class="relative">
                    <input id="password" name="password" type="password" required autocomplete="current-password"
                           placeholder="Masukkan password"
                           class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 pr-14 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
                    <button type="button" id="toggle-password"
                            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer">
                        Lihat
                    </button>
                </div>
            </div>

            <button id="login-submit" type="submit"
                    class="w-full rounded-md bg-[#EAECEF] hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2.5 text-xs font-semibold text-[#0B0E11] transition cursor-pointer">
                Masuk
            </button>
        </form>

        <p class="mt-5 pt-4 border-t border-[#2B3139] text-center text-xs text-[#848E9C]">
            Belum punya akun?
            <a href="{{ route('register') }}" class="font-medium text-[#EAECEF] hover:underline">Daftar di sini</a>
        </p>
    </div>
</div>
@endsection

@push('scripts')
<script>
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('login-form');
    const alertBox = document.getElementById('login-alert');
    const submitBtn = document.getElementById('login-submit');
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.getElementById('toggle-password');

    if (CryptoAPI.isAuthenticated()) {
        showAlert('Anda sudah masuk. Mengarahkan ke Market...', 'success');
        setTimeout(() => { window.location.href = '/market'; }, 700);
    }

    toggleBtn.addEventListener('click', () => {
        const isPass = passwordInput.type === 'password';
        passwordInput.type = isPass ? 'text' : 'password';
        toggleBtn.textContent = isPass ? 'Tutup' : 'Lihat';
    });

    function showAlert(message, type = 'error') {
        alertBox.className = `mb-4 rounded-md border px-3 py-2 text-xs ${
            type === 'success'
                ? 'bg-[#0ECB81]/10 border-[#0ECB81]/30 text-[#0ECB81]'
                : 'bg-[#F6465D]/10 border-[#F6465D]/30 text-[#F6465D]'
        }`;
        alertBox.textContent = message;
        alertBox.classList.remove('hidden');
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        alertBox.classList.add('hidden');

        const email = document.getElementById('email').value.trim();
        const password = passwordInput.value;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Memproses...';

        try {
            const res = await CryptoAPI.request('/api/login', {
                method: 'POST',
                body: { email, password },
            });

            const token = res?.token || res?.access_token || res?.plainTextToken || res?.data?.token || res?.data?.access_token;
            if (!token) {
                throw new Error('Response login tidak menyertakan token Sanctum.');
            }

            const rawUser = res?.user || res?.data?.user || { email };
            const user = { ...rawUser, ...(res?.role && !rawUser.role ? { role: res.role } : {}) };
            CryptoAPI.setToken(token);
            CryptoAPI.setUser(user);
            CryptoAPI.initNavbar();

            showAlert('Login berhasil. Mengalihkan...', 'success');
            CryptoAPI.showToast('Selamat datang kembali.', 'success');

            setTimeout(() => {
                window.location.href = '/market';
            }, 600);
        } catch (err) {
            showAlert(err.message || 'Login gagal. Periksa email dan password Anda.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Masuk';
        }
    });
});
</script>
@endpush
