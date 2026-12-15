@extends('layouts.app')

@section('title', 'Detail Koin & Trading — YZ Cryptocurrency')

@push('head')
<script src="https://cdn.jsdelivr.net/npm/lightweight-charts@4.2.1/dist/lightweight-charts.standalone.production.js"></script>
@endpush

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4" id="coin-detail-root" data-coin-id="{{ $coinId }}">
    <!-- Breadcrumb -->
    <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <a href="{{ route('market.index') }}" class="inline-flex items-center gap-1.5 font-medium text-[#848E9C] hover:text-[#EAECEF] transition">
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Kembali ke Market
        </a>
        <a href="{{ route('portfolio.index') }}" class="font-medium text-[#B7BDC6] hover:text-[#EAECEF] transition">
            Lihat Portofolio &rarr;
        </a>
    </div>

    <!-- Error Alert -->
    <div id="coin-error" class="hidden rounded-lg border border-[#F6465D]/40 bg-[#F6465D]/10 px-4 py-3 text-xs text-[#EAECEF]">
        <p class="font-semibold text-[#F6465D]">Gagal memuat detail koin</p>
        <p id="coin-error-msg" class="text-[#B7BDC6] mt-0.5"></p>
    </div>

    <!-- Coin Header Bar -->
    <div class="rounded-lg border border-[#2B3139] bg-[#181A20] px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex items-center gap-3">
            <div id="coin-avatar" class="w-10 h-10 rounded-full bg-[#2B3139] border border-[#2B3139] flex items-center justify-center text-xs font-semibold text-[#EAECEF] shrink-0">
                ...
            </div>
            <div>
                <div class="flex items-center gap-2 flex-wrap">
                    <h1 id="coin-name" class="text-lg font-semibold text-[#EAECEF]">Memuat...</h1>
                    <span id="coin-symbol" class="px-1.5 py-0.5 rounded bg-[#2B3139] text-[11px] font-medium text-[#B7BDC6]">-</span>
                </div>
                <div class="mt-0.5 flex items-center gap-2.5 flex-wrap">
                    <span id="coin-price" class="text-xl font-bold text-[#EAECEF] tabular-nums">$0.00</span>
                    <span id="coin-change" class="text-xs font-semibold tabular-nums text-[#848E9C]">0.00%</span>
                </div>
            </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 lg:gap-6 border-t lg:border-t-0 pt-3 lg:pt-0 border-[#2B3139]">
            <div>
                <p class="text-[11px] text-[#848E9C]">High 24j</p>
                <p id="coin-high" class="mt-0.5 text-xs font-semibold text-[#EAECEF] tabular-nums">-</p>
            </div>
            <div>
                <p class="text-[11px] text-[#848E9C]">Low 24j</p>
                <p id="coin-low" class="mt-0.5 text-xs font-semibold text-[#EAECEF] tabular-nums">-</p>
            </div>
            <div>
                <p class="text-[11px] text-[#848E9C]">Market Cap</p>
                <p id="coin-mcap" class="mt-0.5 text-xs font-semibold text-[#EAECEF] tabular-nums">-</p>
            </div>
            <div>
                <p class="text-[11px] text-[#848E9C]">Volume 24j</p>
                <p id="coin-volume" class="mt-0.5 text-xs font-semibold text-[#EAECEF] tabular-nums">-</p>
            </div>
        </div>
    </div>

    <!-- Main 2-Column Layout: Chart + Trading Panel -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <!-- Chart Card (2 cols) -->
        <div class="lg:col-span-2 rounded-lg border border-[#2B3139] bg-[#181A20] p-4 flex flex-col">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div>
                    <div class="flex flex-wrap items-center gap-2">
                        <h2 class="text-sm font-semibold text-[#EAECEF]">Grafik Pergerakan Harga</h2>
                        <span id="coin-range-change" class="text-xs font-semibold tabular-nums text-[#848E9C]"></span>
                        <span id="coin-chart-live-badge" class="hidden items-center gap-1 px-1.5 py-0.5 rounded bg-[#0ECB81]/15 border border-[#0ECB81]/40 text-[10px] font-semibold text-[#0ECB81]">
                            <span class="w-1.5 h-1.5 rounded-full bg-[#0ECB81] animate-pulse"></span>
                            LIVE
                        </span>
                    </div>
                    <p id="chart-source-label" class="text-[11px] text-[#848E9C] mt-0.5">Memuat grafik harga...</p>
                </div>
                <div class="flex flex-wrap items-center gap-2 self-start">
                    <div class="inline-flex items-center gap-0.5 rounded-md bg-[#0B0E11] p-0.5 border border-[#2B3139]">
                        <button type="button" data-chart-type="candlestick" class="chart-type-btn px-2.5 py-1 rounded text-xs font-semibold bg-[#2B3139] text-[#EAECEF] cursor-pointer transition">Candlestick</button>
                        <button type="button" data-chart-type="line" class="chart-type-btn px-2.5 py-1 rounded text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer transition">Garis</button>
                    </div>
                    <div class="inline-flex flex-wrap items-center gap-0.5 rounded-md bg-[#0B0E11] p-0.5 border border-[#2B3139]">
                        <button type="button" data-tf="1min" title="1 Menit (Realtime)" class="tf-btn px-2 py-1 rounded text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer transition">1m</button>
                        <button type="button" data-tf="5min" title="5 Menit (Realtime)" class="tf-btn px-2 py-1 rounded text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer transition">5m</button>
                        <button type="button" data-tf="24h" title="24 Jam" class="tf-btn px-2 py-1 rounded text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer transition">24J</button>
                        <button type="button" data-tf="1w" title="1 Minggu (Week)" class="tf-btn px-2 py-1 rounded text-xs font-semibold bg-[#2B3139] text-[#EAECEF] cursor-pointer transition">1W</button>
                        <button type="button" data-tf="1m" title="1 Bulan (Month)" class="tf-btn px-2 py-1 rounded text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer transition">1M</button>
                        <button type="button" data-tf="1y" title="1 Tahun (Years)" class="tf-btn px-2 py-1 rounded text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer transition">1Y</button>
                        <button type="button" data-tf="ytd" title="Year-to-Date (YTD)" class="tf-btn px-2 py-1 rounded text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer transition">YTD</button>
                    </div>
                </div>
            </div>

            <div id="coin-chart-ohlc" class="mb-3 text-[11px] font-mono bg-[#0B0E11] border border-[#2B3139] rounded-md px-3 py-1.5 text-[#848E9C]">
                O: - &nbsp; H: - &nbsp; L: - &nbsp; C: -
            </div>

            <div id="price-chart-container" class="relative h-72 sm:h-96 w-full rounded-md overflow-hidden border border-[#2B3139] bg-[#0B0E11]"></div>
        </div>

        <!-- Trading Simulation Form (1 col) -->
        <div class="rounded-lg border border-[#2B3139] bg-[#181A20] p-4 flex flex-col justify-between">
            <div>
                <div class="flex items-center justify-between mb-3">
                    <h2 class="text-sm font-semibold text-[#EAECEF]">Spot Order</h2>
                    <span class="text-[11px] text-[#848E9C]">Simulasi Trading</span>
                </div>

                <!-- Buy / Sell Tabs -->
                <div class="grid grid-cols-2 gap-1.5 p-1 rounded-md bg-[#0B0E11] border border-[#2B3139] mb-3">
                    <button id="tab-buy" type="button"
                            class="py-1.5 rounded text-xs font-semibold bg-[#0ECB81] text-[#0B0E11] transition cursor-pointer">
                        Beli (Buy)
                    </button>
                    <button id="tab-sell" type="button"
                            class="py-1.5 rounded text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] transition cursor-pointer">
                        Jual (Sell)
                    </button>
                </div>

                <!-- Balance Box -->
                <div class="rounded-md bg-[#0B0E11] border border-[#2B3139] p-2.5 mb-3 space-y-1.5 text-xs">
                    <div id="balance-row-usdt" class="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#181A20] border border-[#2B3139]">
                        <span class="text-[#848E9C]">Sisa Saldo USDT</span>
                        <div class="flex items-center gap-2">
                            <span id="trade-usdt-balance" class="font-semibold text-[#EAECEF] tabular-nums">-</span>
                            <button type="button" data-open-topup title="Top-Up Saldo USDT"
                                    class="px-1.5 py-0.5 rounded bg-[#2B3139] hover:bg-[#363D47] text-[10px] font-medium text-[#EAECEF] transition cursor-pointer shrink-0">
                                + Top-Up
                            </button>
                        </div>
                    </div>
                    <div id="balance-row-coin" class="flex items-center justify-between px-2 py-1 rounded">
                        <span class="text-[#848E9C]">Aset <span class="trade-coin-symbol">-</span> Dimiliki</span>
                        <span id="trade-coin-balance" class="font-semibold text-[#EAECEF] tabular-nums">-</span>
                    </div>
                </div>

                <div id="trade-alert" class="hidden mb-3 rounded-md border px-3 py-2 text-xs"></div>

                <form id="trade-form" class="space-y-3">
                    <div>
                        <label for="trade-price-display" class="block text-[11px] font-medium text-[#848E9C] mb-1">Harga Pasar (USDT)</label>
                        <input id="trade-price-display" type="text" readonly value="-"
                               class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs font-medium text-[#B7BDC6] tabular-nums focus:outline-none">
                    </div>

                    <!-- Leverage Selector -->
                    <div id="leverage-section">
                        <div class="flex items-center justify-between mb-1">
                            <span class="block text-[11px] font-medium text-[#848E9C]">Leverage Trading</span>
                            <span id="leverage-mode-badge" class="px-1.5 py-0.5 rounded bg-[#2B3139] text-[10px] font-semibold text-[#EAECEF] tabular-nums">1x Spot</span>
                        </div>
                        <div class="grid grid-cols-5 gap-1.5">
                            <button type="button" data-leverage="1" class="lev-btn py-1 rounded-md border border-[#EAECEF] bg-[#2B3139] text-[11px] font-semibold text-[#EAECEF] tabular-nums cursor-pointer transition">1x</button>
                            <button type="button" data-leverage="2" class="lev-btn py-1 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-[11px] font-medium text-[#B7BDC6] tabular-nums cursor-pointer transition">2x</button>
                            <button type="button" data-leverage="5" class="lev-btn py-1 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-[11px] font-medium text-[#B7BDC6] tabular-nums cursor-pointer transition">5x</button>
                            <button type="button" data-leverage="10" class="lev-btn py-1 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-[11px] font-medium text-[#B7BDC6] tabular-nums cursor-pointer transition">10x</button>
                            <button type="button" data-leverage="20" class="lev-btn py-1 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-[11px] font-medium text-[#B7BDC6] tabular-nums cursor-pointer transition">20x</button>
                        </div>
                        <p id="leverage-hint" class="hidden mt-1 text-[10px] text-[#F0B90B]">
                            Mode Margin aktif: daya beli meningkat sesuai leverage, margin awal = Nilai Posisi / Leverage.
                        </p>
                    </div>

                    <div>
                        <div class="flex items-center justify-between mb-1">
                            <label for="trade-amount" class="block text-[11px] font-medium text-[#848E9C]">Jumlah (<span class="trade-coin-symbol">Koin</span>)</label>
                            <span class="text-[11px] text-[#5E6673] tabular-nums">Min: 0.000001</span>
                        </div>
                        <input id="trade-amount" type="number" step="any" min="0.000001" required placeholder="0.00"
                               class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs text-[#EAECEF] tabular-nums placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
                    </div>

                    <!-- Quick Percentage Buttons -->
                    <div class="grid grid-cols-4 gap-1.5">
                        <button type="button" data-pct="0.25" class="pct-btn py-1 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-[11px] font-medium text-[#B7BDC6] tabular-nums cursor-pointer transition">25%</button>
                        <button type="button" data-pct="0.5" class="pct-btn py-1 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-[11px] font-medium text-[#B7BDC6] tabular-nums cursor-pointer transition">50%</button>
                        <button type="button" data-pct="0.75" class="pct-btn py-1 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-[11px] font-medium text-[#B7BDC6] tabular-nums cursor-pointer transition">75%</button>
                        <button type="button" data-pct="1" class="pct-btn py-1 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-[11px] font-medium text-[#B7BDC6] tabular-nums cursor-pointer transition">100%</button>
                    </div>

                    <div>
                        <div class="flex items-center justify-between mb-1">
                            <label for="trade-total" class="block text-[11px] font-medium text-[#848E9C]">Nilai Posisi (USDT)</label>
                            <span id="trade-inline-usdt-hint" class="text-[11px] text-[#848E9C] tabular-nums"></span>
                        </div>
                        <input id="trade-total" type="number" step="any" min="0" placeholder="0.00"
                               class="w-full rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs text-[#EAECEF] tabular-nums placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
                    </div>

                    <!-- Live Margin & Remaining USDT Balance Indicator inside Buy Form -->
                    <div id="buy-remaining-box" class="rounded-md border border-[#2B3139] bg-[#0B0E11] px-3 py-2 text-xs space-y-1.5">
                        <div class="flex items-center justify-between">
                            <span class="text-[#848E9C]">Margin Dibutuhkan</span>
                            <span id="buy-margin-required" class="font-semibold text-[#EAECEF] tabular-nums">$0.00 USDT</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <span class="text-[#848E9C]">Sisa Saldo Setelah Beli</span>
                            <span id="buy-remaining-usdt" class="font-semibold text-[#EAECEF] tabular-nums">-</span>
                        </div>
                        <p id="buy-insufficient-warning" class="hidden text-[11px] font-medium text-[#F6465D]">
                            Saldo USDT Anda tidak mencukupi untuk margin pembelian ini.
                        </p>
                    </div>

                    <button id="trade-submit-btn" type="submit"
                            class="w-full rounded-md bg-[#0ECB81] hover:bg-[#0BB974] disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2.5 text-xs font-semibold text-[#0B0E11] transition cursor-pointer">
                        Beli Koin
                    </button>
                </form>
            </div>

            <p id="trade-auth-note" class="hidden mt-3 text-center text-xs text-[#848E9C]">
                Belum masuk? <a href="{{ route('login') }}" class="text-[#EAECEF] font-medium hover:underline">Masuk dulu</a> untuk melakukan simulasi transaksi.
            </p>
        </div>
    </div>
</div>
@endsection

@push('scripts')
<script src="{{ asset('js/candlestick-chart.js') }}?v={{ filemtime(public_path('js/candlestick-chart.js')) }}"></script>
<script src="{{ asset('js/coin-detail.js') }}?v={{ filemtime(public_path('js/coin-detail.js')) }}"></script>
@endpush
