@extends('layouts.app')

@section('title', 'Daftar Akun — YZ Cryptocurrency')

@section('content')
<div class="max-w-sm mx-auto px-4 py-12">
    <div class="rounded-lg border border-[#2B3139] bg-[#181A20] p-6">
        <div class="mb-5 text-center">
            <img src="{{ asset('images/logoyc.png') }}" alt="YZ Cryptocurrency"
                 class="w-10 h-10 rounded-md object-contain mx-auto mb-3">
            <h1 class="text-lg font-semibold text-[#EAECEF]">Daftar YZ Cryptocurrency</h1>
            <p class="text-xs text-[#848E9C] mt-1">Buat akun untuk mulai simulasi trading dan portofolio.</p>
        </div>

        <div id="register-alert" class="hidden mb-4 rounded-md border px-3 py-2 text-xs"></div>

        <form id="register-form" class="space-y-3.5">
            <div>
                <label for="name" class="block text-xs font-medium text-[#848E9C] mb-1">Nama Lengkap</label>
                <input id="name" name="name" type="text" required autocomplete="name"
                       placeholder="Nama lengkap"
                       class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
            </div>

            <div>
                <label for="email" class="block text-xs font-medium text-[#848E9C] mb-1">Email</label>
                <input id="email" name="email" type="email" required autocomplete="email"
                       placeholder="trader@example.com"
                       class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
            </div>

            <div>
                <label for="password" class="block text-xs font-medium text-[#848E9C] mb-1">Password</label>
                <input id="password" name="password" type="password" required minlength="6" autocomplete="new-password"
                       placeholder="Minimal 8 karakter"
                       class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
            </div>

            <div>
                <label for="password_confirmation" class="block text-xs font-medium text-[#848E9C] mb-1">Konfirmasi Password</label>
                <input id="password_confirmation" name="password_confirmation" type="password" required minlength="6" autocomplete="new-password"
                       placeholder="Ulangi password"
                       class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
            </div>

            <button id="register-submit" type="submit"
                    class="w-full rounded-md bg-[#EAECEF] hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2.5 text-xs font-semibold text-[#0B0E11] transition cursor-pointer">
                Daftar &amp; Masuk
            </button>
        </form>

        <p class="mt-5 pt-4 border-t border-[#2B3139] text-center text-xs text-[#848E9C]">
            Sudah punya akun?
            <a href="{{ route('login') }}" class="font-medium text-[#EAECEF] hover:underline">Masuk di sini</a>
        </p>
    </div>
</div>
@endsection

@push('scripts')
<script>
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('register-form');
    const alertBox = document.getElementById('register-alert');
    const submitBtn = document.getElementById('register-submit');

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

        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const password_confirmation = document.getElementById('password_confirmation').value;

        if (password !== password_confirmation) {
            showAlert('Konfirmasi password tidak cocok.');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Mendaftarkan...';

        try {
            const res = await CryptoAPI.request('/api/register', {
                method: 'POST',
                body: { name, email, password, password_confirmation },
            });

            const token = res?.token || res?.access_token || res?.plainTextToken || res?.data?.token || res?.data?.access_token;

            if (token) {
                const rawUser = res?.user || res?.data?.user || { name, email };
                const user = { ...rawUser, ...(res?.role && !rawUser.role ? { role: res.role } : {}) };
                CryptoAPI.setToken(token);
                CryptoAPI.setUser(user);
                CryptoAPI.initNavbar();

                showAlert('Registrasi berhasil. Mengalihkan ke Market...', 'success');
                CryptoAPI.showToast('Akun berhasil dibuat.', 'success');
                setTimeout(() => { window.location.href = '/market'; }, 700);
            } else {
                showAlert('Registrasi berhasil! Silakan masuk dengan akun Anda.', 'success');
                CryptoAPI.showToast('Registrasi berhasil, silakan masuk.', 'info');
                setTimeout(() => { window.location.href = '/login'; }, 900);
            }
        } catch (err) {
            showAlert(err.message || 'Registrasi gagal. Periksa kembali data yang Anda masukkan.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Daftar & Masuk';
        }
    });
});
</script>
@endpush
