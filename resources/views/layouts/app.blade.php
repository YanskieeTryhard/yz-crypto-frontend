<!DOCTYPE html>
<html lang="id" class="dark">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="api-base-url" content="{{ config('services.backend.url') }}">
    <title>@yield('title', 'YZ Cryptocurrency — Market & Trading')</title>
    <link rel="icon" type="image/png" href="{{ asset('images/logoyc.png') }}">

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">

    <script>
        window.__APP_CONFIG__ = {
            apiBaseUrl: @json(config('services.backend.url')),
        };
    </script>

    @if (file_exists(public_path('build/manifest.json')) || file_exists(public_path('hot')))
        @vite(['resources/css/app.css', 'resources/js/app.js'])
    @else
        <script src="https://cdn.tailwindcss.com"></script>
        <script>
            tailwind.config = {
                darkMode: 'class',
                theme: {
                    extend: {
                        fontFamily: {
                            sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
                        },
                    },
                },
            };
        </script>
    @endif

    @stack('head')
</head>
<body class="bg-[#0B0E11] text-[#EAECEF] font-sans min-h-screen flex flex-col antialiased selection:bg-[#2B3139] selection:text-white">
    <!-- Top Navigation -->
    <header class="sticky top-0 z-40 border-b border-[#2B3139] bg-[#0B0E11]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
            <div class="flex h-14 items-center justify-between gap-4">
                <!-- Brand & Primary Links -->
                <div class="flex items-center gap-6">
                    <a href="{{ route('market.index') }}" class="flex items-center gap-2.5 group">
                        <img src="{{ asset('images/logoyc.png') }}" alt="YZ Cryptocurrency"
                             class="w-7 h-7 rounded-md object-contain shrink-0">
                        <span class="font-semibold text-sm tracking-tight text-[#EAECEF] group-hover:text-white transition">YZ Cryptocurrency</span>
                    </a>

                    <nav class="hidden md:flex items-center gap-1">
                        <a href="{{ route('market.index') }}"
                           class="px-3 py-1.5 rounded-md text-xs font-medium transition {{ request()->routeIs('home', 'market.index', 'dashboard', 'coins.show') ? 'bg-[#181A20] text-[#EAECEF] border border-[#2B3139]' : 'text-[#848E9C] hover:text-[#EAECEF] hover:bg-[#181A20]' }}">
                            Market
                        </a>
                        <a href="{{ route('portfolio.index') }}"
                           class="px-3 py-1.5 rounded-md text-xs font-medium transition {{ request()->routeIs('portfolio.index') ? 'bg-[#181A20] text-[#EAECEF] border border-[#2B3139]' : 'text-[#848E9C] hover:text-[#EAECEF] hover:bg-[#181A20]' }}">
                            Portofolio
                        </a>
                        <a href="{{ route('admin.index') }}" data-admin-nav
                           class="hidden px-3 py-1.5 rounded-md text-xs font-medium transition {{ request()->routeIs('admin.index') ? 'bg-[#181A20] text-[#EAECEF] border border-[#2B3139]' : 'text-[#848E9C] hover:text-[#EAECEF] hover:bg-[#181A20]' }}">
                            Admin Panel
                        </a>
                    </nav>
                </div>

                <!-- Right Side: Auth State -->
                <div class="flex items-center gap-2">
                    <div id="nav-guest" class="flex items-center gap-2">
                        <a href="{{ route('login') }}"
                           class="px-3 py-1.5 rounded-md text-xs font-medium text-[#B7BDC6] hover:text-[#EAECEF] hover:bg-[#181A20] transition">
                            Masuk
                        </a>
                        <a href="{{ route('register') }}"
                           class="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[#2B3139] hover:bg-[#363D47] text-[#EAECEF] border border-[#2B3139] transition">
                            Daftar
                        </a>
                    </div>

                    <div id="nav-user" class="hidden items-center gap-2">
                        <span id="nav-user-name" class="hidden sm:inline-block px-2.5 py-1 rounded-md bg-[#181A20] border border-[#2B3139] text-xs font-medium text-[#B7BDC6] max-w-[140px] truncate">Trader</span>
                        <button id="nav-logout-btn" type="button"
                                class="px-3 py-1.5 rounded-md text-xs font-medium text-[#B7BDC6] hover:text-[#EAECEF] bg-[#181A20] hover:bg-[#2B3139] border border-[#2B3139] transition cursor-pointer">
                            Keluar
                        </button>
                    </div>
                </div>
            </div>

            <!-- Mobile Nav -->
            <div class="flex md:hidden items-center gap-1.5 pb-2 border-t border-[#2B3139] pt-2">
                <a href="{{ route('market.index') }}"
                   class="flex-1 text-center px-3 py-1.5 rounded-md text-xs font-medium transition {{ request()->routeIs('home', 'market.index', 'dashboard', 'coins.show') ? 'bg-[#181A20] text-[#EAECEF] border border-[#2B3139]' : 'text-[#848E9C] hover:text-[#EAECEF]' }}">
                    Market
                </a>
                <a href="{{ route('portfolio.index') }}"
                   class="flex-1 text-center px-3 py-1.5 rounded-md text-xs font-medium transition {{ request()->routeIs('portfolio.index') ? 'bg-[#181A20] text-[#EAECEF] border border-[#2B3139]' : 'text-[#848E9C] hover:text-[#EAECEF]' }}">
                    Portofolio
                </a>
                <a href="{{ route('admin.index') }}" data-admin-nav
                   class="hidden flex-1 text-center px-3 py-1.5 rounded-md text-xs font-medium transition {{ request()->routeIs('admin.index') ? 'bg-[#181A20] text-[#EAECEF] border border-[#2B3139]' : 'text-[#848E9C] hover:text-[#EAECEF]' }}">
                    Admin Panel
                </a>
            </div>
        </div>
    </header>

    @if (!request()->routeIs('login', 'register'))
    <!-- Compact Account Ticker Bar -->
    <div id="account-ticker-bar" class="border-b border-[#2B3139] bg-[#181A20]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 py-2">
            <!-- Authenticated Ticker -->
            <div id="ticker-auth" class="hidden flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
                <div class="flex flex-wrap items-center gap-x-6 gap-y-1.5">
                    <div class="flex items-center gap-2">
                        <span class="text-[#848E9C]">Sisa Saldo USDT</span>
                        <span id="ticker-usdt-balance" class="font-semibold text-[#EAECEF] tabular-nums">-</span>
                        <button type="button" data-open-topup
                                class="px-2 py-0.5 rounded bg-[#2B3139] hover:bg-[#363D47] text-[11px] font-medium text-[#EAECEF] transition cursor-pointer">
                            + Top-Up
                        </button>
                    </div>
                    <div class="hidden sm:block h-3.5 w-px bg-[#2B3139]"></div>
                    <div class="flex items-center gap-2">
                        <span class="text-[#848E9C]">Total Nilai Aset</span>
                        <span id="ticker-total-value" class="font-semibold text-[#EAECEF] tabular-nums">-</span>
                    </div>
                    <div class="hidden sm:block h-3.5 w-px bg-[#2B3139]"></div>
                    <div class="flex items-center gap-2">
                        <span class="text-[#848E9C]">PnL Portofolio</span>
                        <span id="ticker-total-pnl" class="font-semibold text-[#EAECEF] tabular-nums">-</span>
                    </div>
                </div>
                <div class="hidden lg:flex items-center gap-3 text-[11px] text-[#848E9C]">
                    <a href="{{ route('portfolio.index') }}" class="hover:text-[#EAECEF] transition">Detail Portofolio &rarr;</a>
                </div>
            </div>

            <!-- Guest Ticker -->
            <div id="ticker-guest" class="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span class="text-[#848E9C]">Spot Market Simulasi &bull; Harga kripto live dari API</span>
                <span class="text-[#848E9C]">
                    <a href="{{ route('login') }}" class="text-[#EAECEF] hover:underline font-medium">Masuk</a> untuk melihat saldo USDT &amp; PnL
                </span>
            </div>
        </div>
    </div>
    @endif

    <!-- Toast Container -->
    <div id="toast-container" class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"></div>

    <!-- Top-Up Saldo Modal -->
    <div id="topup-modal" class="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75" role="dialog" aria-modal="true" aria-labelledby="topup-modal-title">
        <div class="w-full max-w-md rounded-lg border border-[#2B3139] bg-[#181A20] p-5">
            <div class="flex items-start justify-between gap-4 pb-3 border-b border-[#2B3139] mb-4">
                <div>
                    <h2 id="topup-modal-title" class="text-sm font-semibold text-[#EAECEF]">Top-Up Saldo USDT</h2>
                    <p class="text-xs text-[#848E9C] mt-0.5">Simulasi deposit ke dompet trading Anda.</p>
                </div>
                <button id="topup-close-btn" type="button" aria-label="Tutup modal"
                        class="rounded-md p-1 text-[#848E9C] hover:text-[#EAECEF] hover:bg-[#2B3139] transition cursor-pointer">
                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            <div id="topup-alert" class="hidden mb-4 rounded-md border px-3 py-2 text-xs"></div>

            <form id="topup-form" class="space-y-4">
                <div>
                    <span class="block text-xs font-medium text-[#848E9C] mb-2">Nominal Cepat</span>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <button type="button" data-topup-preset="100" class="topup-preset-btn py-1.5 px-2.5 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-xs font-medium text-[#EAECEF] tabular-nums transition cursor-pointer">$100</button>
                        <button type="button" data-topup-preset="500" class="topup-preset-btn py-1.5 px-2.5 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-xs font-medium text-[#EAECEF] tabular-nums transition cursor-pointer">$500</button>
                        <button type="button" data-topup-preset="1000" class="topup-preset-btn py-1.5 px-2.5 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-xs font-medium text-[#EAECEF] tabular-nums transition cursor-pointer">$1,000</button>
                        <button type="button" data-topup-preset="5000" class="topup-preset-btn py-1.5 px-2.5 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-xs font-medium text-[#EAECEF] tabular-nums transition cursor-pointer">$5,000</button>
                    </div>
                </div>

                <div>
                    <label for="topup-amount" class="block text-xs font-medium text-[#848E9C] mb-1.5">Nominal Deposit (USDT)</label>
                    <div class="relative">
                        <span class="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#848E9C]">$</span>
                        <input id="topup-amount" name="amount" type="number" step="any" min="1" required placeholder="1000"
                               class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] pl-7 pr-14 py-2 text-sm text-[#EAECEF] tabular-nums placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
                        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#848E9C]">USDT</span>
                    </div>
                </div>

                <div class="flex items-center justify-end gap-2 pt-2 border-t border-[#2B3139]">
                    <button id="topup-cancel-btn" type="button"
                            class="px-3.5 py-2 rounded-md border border-[#2B3139] bg-transparent hover:bg-[#2B3139] text-xs font-medium text-[#B7BDC6] transition cursor-pointer">
                        Batal
                    </button>
                    <button id="topup-submit-btn" type="submit"
                            class="px-4 py-2 rounded-md bg-[#EAECEF] hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-[#0B0E11] transition cursor-pointer">
                        Deposit Sekarang
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Main Content -->
    <main class="flex-1">
        @yield('content')
    </main>

    <!-- Footer -->
    <footer class="border-t border-[#2B3139] bg-[#0B0E11] py-4 mt-8">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#848E9C]">
            <p>YZ Cryptocurrency</p>
            <p>API: <span id="footer-api-url" class="text-[#B7BDC6]">{{ config('services.backend.url') ?: 'Belum dikonfigurasi' }}</span></p>
        </div>
    </footer>

    <script src="{{ asset('js/api.js') }}?v={{ filemtime(public_path('js/api.js')) }}"></script>
    <script>
        document.addEventListener('DOMContentLoaded', () => {
            if (window.CryptoAPI) {
                window.CryptoAPI.initNavbar();
                window.CryptoAPI.initTopupModal();
                window.CryptoAPI.refreshTickerBar();
            }
        });
    </script>
    @stack('scripts')
</body>
</html>
