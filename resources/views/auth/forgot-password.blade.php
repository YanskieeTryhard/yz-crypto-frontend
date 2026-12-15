@extends('layouts.app')

@section('title', 'Lupa Password — YZ Cryptocurrency')

@section('content')
<div class="max-w-sm mx-auto px-4 py-12">
    <div class="rounded-lg border border-[#2B3139] bg-[#181A20] p-6">
        <div class="mb-5 text-center">
            <img src="{{ asset('images/logoyc.png') }}" alt="YZ Cryptocurrency"
                 class="w-10 h-10 rounded-md object-contain mx-auto mb-3">
            <h1 class="text-lg font-semibold text-[#EAECEF]">Atur Ulang Password</h1>
            <p class="text-xs text-[#848E9C] mt-1">Masukkan email akun Anda untuk mendapatkan kode verifikasi reset password.</p>
        </div>

        <div id="forgot-alert" class="hidden mb-4 rounded-md border px-3 py-2 text-xs"></div>

        <!-- Simulation Code Box (shown when SMTP is not configured) -->
        <div id="simulation-code-box" class="hidden mb-4 rounded-md border border-[#F0B90B]/40 bg-[#F0B90B]/10 px-3 py-2.5 text-xs">
            <p class="font-semibold text-[#F0B90B]">Kode Verifikasi Reset Password</p>
            <p class="text-[#EAECEF] mt-1">Gunakan kode berikut (berlaku 60 menit):</p>
            <div class="mt-1.5 flex items-center justify-between gap-2 rounded bg-[#0B0E11] border border-[#2B3139] px-2.5 py-1.5">
                <span id="simulation-code-value" class="font-mono text-sm font-bold tracking-widest text-[#EAECEF]">-</span>
                <button type="button" id="copy-code-btn" class="text-[11px] font-medium text-[#F0B90B] hover:underline cursor-pointer">
                    Salin Kode
                </button>
            </div>
        </div>

        <!-- Step 1: Request Reset Code -->
        <form id="forgot-form" class="space-y-3.5">
            <div>
                <label for="forgot-email" class="block text-xs font-medium text-[#848E9C] mb-1">Email Akun</label>
                <input id="forgot-email" name="email" type="email" required autocomplete="email"
                       placeholder="trader@example.com"
                       class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
            </div>

            <button id="forgot-submit" type="submit"
                    class="w-full rounded-md bg-[#EAECEF] hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2.5 text-xs font-semibold text-[#0B0E11] transition cursor-pointer">
                Kirim Kode Verifikasi
            </button>

            <button id="toggle-reset-step-btn" type="button"
                    class="w-full text-center text-[11px] font-medium text-[#848E9C] hover:text-[#EAECEF] transition cursor-pointer">
                Sudah punya kode? Langsung atur ulang password
            </button>
        </form>

        <!-- Step 2: Confirm Reset Password -->
        <form id="reset-form" class="hidden space-y-3.5 mt-4 pt-4 border-t border-[#2B3139]">
            <div>
                <label for="reset-token" class="block text-xs font-medium text-[#848E9C] mb-1">Kode Verifikasi (6 Digit)</label>
                <input id="reset-token" name="token" type="text" required autocomplete="one-time-code"
                       placeholder="Contoh: 123456"
                       class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs font-mono tracking-wider text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
            </div>

            <div>
                <label for="reset-password" class="block text-xs font-medium text-[#848E9C] mb-1">Password Baru</label>
                <div class="relative">
                    <input id="reset-password" name="password" type="password" required minlength="8" autocomplete="new-password"
                           placeholder="Minimal 8 karakter"
                           class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 pr-14 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
                    <button type="button" id="toggle-reset-password"
                            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer">
                        Lihat
                    </button>
                </div>
            </div>

            <div>
                <label for="reset-password-confirmation" class="block text-xs font-medium text-[#848E9C] mb-1">Konfirmasi Password Baru</label>
                <input id="reset-password-confirmation" name="password_confirmation" type="password" required minlength="8" autocomplete="new-password"
                       placeholder="Ulangi password baru"
                       class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
            </div>

            <button id="reset-submit" type="submit"
                    class="w-full rounded-md bg-[#0ECB81] hover:bg-[#0BB974] disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2.5 text-xs font-semibold text-[#0B0E11] transition cursor-pointer">
                Simpan Password Baru
            </button>
        </form>

        <p class="mt-5 pt-4 border-t border-[#2B3139] text-center text-xs text-[#848E9C]">
            Ingat password Anda?
            <a href="{{ route('login') }}" class="font-medium text-[#EAECEF] hover:underline">Kembali ke Masuk</a>
        </p>
    </div>
</div>
@endsection

@push('scripts')
<script>
document.addEventListener('DOMContentLoaded', () => {
    const forgotForm = document.getElementById('forgot-form');
    const resetForm = document.getElementById('reset-form');
    const alertBox = document.getElementById('forgot-alert');
    const simBox = document.getElementById('simulation-code-box');
    const simCodeValue = document.getElementById('simulation-code-value');
    const copyCodeBtn = document.getElementById('copy-code-btn');
    const emailInput = document.getElementById('forgot-email');
    const forgotSubmitBtn = document.getElementById('forgot-submit');
    const toggleStepBtn = document.getElementById('toggle-reset-step-btn');

    const tokenInput = document.getElementById('reset-token');
    const passInput = document.getElementById('reset-password');
    const passConfirmInput = document.getElementById('reset-password-confirmation');
    const togglePassBtn = document.getElementById('toggle-reset-password');
    const resetSubmitBtn = document.getElementById('reset-submit');

    const params = new URLSearchParams(window.location.search);
    if (params.get('email')) {
        emailInput.value = params.get('email');
    }
    if (params.get('token')) {
        tokenInput.value = params.get('token');
        resetForm.classList.remove('hidden');
    }

    function showAlert(message, type = 'error') {
        alertBox.className = `mb-4 rounded-md border px-3 py-2 text-xs ${
            type === 'success'
                ? 'bg-[#0ECB81]/10 border-[#0ECB81]/30 text-[#0ECB81]'
                : 'bg-[#F6465D]/10 border-[#F6465D]/30 text-[#F6465D]'
        }`;
        alertBox.textContent = message;
        alertBox.classList.remove('hidden');
    }

    toggleStepBtn.addEventListener('click', () => {
        resetForm.classList.remove('hidden');
        tokenInput.focus();
    });

    togglePassBtn.addEventListener('click', () => {
        const isPass = passInput.type === 'password';
        passInput.type = isPass ? 'text' : 'password';
        togglePassBtn.textContent = isPass ? 'Tutup' : 'Lihat';
    });

    copyCodeBtn.addEventListener('click', async () => {
        const code = simCodeValue.textContent.trim();
        if (!code || code === '-') return;
        try {
            await navigator.clipboard.writeText(code);
            CryptoAPI.showToast('Kode verifikasi disalin.', 'success');
        } catch {
            tokenInput.value = code;
        }
    });

    forgotForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        alertBox.classList.add('hidden');
        simBox.classList.add('hidden');

        const email = emailInput.value.trim();
        if (!email) {
            showAlert('Masukkan email akun Anda.');
            return;
        }

        forgotSubmitBtn.disabled = true;
        forgotSubmitBtn.textContent = 'Memproses...';

        try {
            const res = await CryptoAPI.request('/api/forgot-password', {
                method: 'POST',
                body: { email },
            });

            showAlert(res?.message || 'Kode verifikasi telah dikirim.', 'success');
            resetForm.classList.remove('hidden');

            if (res?.reset_code) {
                simCodeValue.textContent = res.reset_code;
                simBox.classList.remove('hidden');
                tokenInput.value = res.reset_code;
            }
            passInput.focus();
        } catch (err) {
            showAlert(err.message || 'Gagal memproses permintaan lupa password.');
        } finally {
            forgotSubmitBtn.disabled = false;
            forgotSubmitBtn.textContent = 'Kirim Kode Verifikasi';
        }
    });

    resetForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        alertBox.classList.add('hidden');

        const email = emailInput.value.trim();
        const token = tokenInput.value.trim();
        const password = passInput.value;
        const password_confirmation = passConfirmInput.value;

        if (!email) {
            showAlert('Masukkan email akun Anda pada kolom di atas.');
            emailInput.focus();
            return;
        }
        if (password !== password_confirmation) {
            showAlert('Konfirmasi password baru tidak cocok.');
            return;
        }

        resetSubmitBtn.disabled = true;
        resetSubmitBtn.textContent = 'Menyimpan...';

        try {
            const res = await CryptoAPI.request('/api/reset-password', {
                method: 'POST',
                body: { email, token, password, password_confirmation },
            });

            showAlert(res?.message || 'Password berhasil diperbarui.', 'success');
            CryptoAPI.showToast('Password berhasil direset. Silakan masuk.', 'success');
            setTimeout(() => {
                window.location.href = '/login';
            }, 900);
        } catch (err) {
            showAlert(err.message || 'Gagal mengatur ulang password.');
        } finally {
            resetSubmitBtn.disabled = false;
            resetSubmitBtn.textContent = 'Simpan Password Baru';
        }
    });
});
</script>
@endpush
