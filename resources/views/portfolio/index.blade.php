@extends('layouts.app')

@section('title', 'Portofolio & Riwayat Transaksi — YZ Cryptocurrency')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
    <!-- Compact Toolbar -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div class="inline-flex items-center gap-2.5 self-start sm:self-auto h-8 rounded-md border border-[#2B3139] bg-[#181A20] px-3 text-xs text-[#B7BDC6]">
            <label class="inline-flex items-center gap-2 cursor-pointer select-none">
                <input id="portfolio-auto-refresh-toggle" type="checkbox" checked
                       class="h-3.5 w-3.5 rounded border-[#2B3139] bg-[#0B0E11] text-[#EAECEF] focus:ring-0 cursor-pointer">
                <span>Auto-Refresh <span class="text-[#EAECEF] font-medium tabular-nums">30d</span></span>
            </label>
            <span class="text-[#2B3139]">|</span>
            <span id="portfolio-last-updated" class="text-[11px] text-[#848E9C] tabular-nums">Memuat...</span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
            <button type="button" data-open-topup
                    class="h-8 inline-flex items-center gap-1.5 rounded-md border border-[#2B3139] bg-[#2B3139] hover:bg-[#363D47] px-3 text-xs font-medium text-[#EAECEF] transition cursor-pointer whitespace-nowrap">
                + Top-Up Saldo
            </button>
            <button id="refresh-portfolio-btn" type="button"
                    class="h-8 inline-flex items-center gap-1.5 rounded-md border border-[#2B3139] bg-[#181A20] hover:bg-[#2B3139] px-3 text-xs font-medium text-[#EAECEF] transition cursor-pointer whitespace-nowrap">
                <svg id="portfolio-refresh-icon" class="w-3.5 h-3.5 text-[#B7BDC6]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh Harga
            </button>
            <a href="{{ route('market.index') }}"
               class="h-8 inline-flex items-center rounded-md border border-[#2B3139] bg-[#181A20] hover:bg-[#2B3139] px-3 text-xs font-medium text-[#EAECEF] transition whitespace-nowrap">
                Ke Market
            </a>
        </div>
    </div>

    <!-- Guest Gate -->
    <div id="portfolio-guest" class="hidden rounded-lg border border-[#2B3139] bg-[#181A20] p-6 text-center max-w-md mx-auto my-8">
        <h2 class="text-base font-semibold text-[#EAECEF]">Autentikasi Diperlukan</h2>
        <p class="text-xs text-[#848E9C] mt-1.5">Masuk dengan akun Anda untuk melihat saldo USDT, kepemilikan koin, dan riwayat transaksi.</p>
        <div class="mt-4 flex items-center justify-center gap-2">
            <a href="{{ route('login') }}" class="px-4 py-2 rounded-md bg-[#EAECEF] hover:bg-white text-[#0B0E11] font-semibold text-xs transition">Masuk</a>
            <a href="{{ route('register') }}" class="px-4 py-2 rounded-md border border-[#2B3139] bg-[#2B3139] hover:bg-[#363D47] text-[#EAECEF] font-medium text-xs transition">Daftar</a>
        </div>
    </div>

    <!-- Error Banner -->
    <div id="portfolio-error" class="hidden rounded-lg border border-[#F6465D]/40 bg-[#F6465D]/10 px-4 py-3 text-xs text-[#EAECEF]">
        <p class="font-semibold text-[#F6465D]">Gagal memuat data portofolio</p>
        <p id="portfolio-error-msg" class="text-[#B7BDC6] mt-0.5"></p>
    </div>

    <!-- Main Authenticated Content -->
    <div id="portfolio-content" class="hidden space-y-4">
        <!-- Holdings Table -->
        <div class="rounded-lg border border-[#2B3139] bg-[#181A20] overflow-hidden">
            <div class="px-4 py-3 border-b border-[#2B3139] flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-baseline gap-2">
                    <h2 class="text-sm font-semibold text-[#EAECEF]">Daftar Koin Dimiliki</h2>
                    <span class="text-xs text-[#848E9C] tabular-nums">(<span id="pf-asset-count">0</span> aset)</span>
                </div>
                <div class="text-xs text-[#848E9C]">
                    Nilai Aset Kripto: <span id="pf-crypto-value" class="font-semibold text-[#EAECEF] tabular-nums">$0.00</span>
                </div>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="border-b border-[#2B3139] text-[11px] font-medium uppercase tracking-wide text-[#848E9C]">
                            <th class="py-2.5 pl-4 pr-3">Aset</th>
                            <th class="py-2.5 px-3 text-right">Jumlah</th>
                            <th class="py-2.5 px-3 text-right">Harga Beli Rata-Rata</th>
                            <th class="py-2.5 px-3 text-right">Harga Pasar</th>
                            <th class="py-2.5 px-3 text-right">Nilai Aset (USDT)</th>
                            <th class="py-2.5 px-3 text-right">Unrealized PnL</th>
                            <th class="py-2.5 pl-3 pr-4 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody id="holdings-table-body" class="divide-y divide-[#2B3139] text-[13px]">
                        <tr>
                            <td colspan="7" class="py-8 text-center text-xs text-[#848E9C]">Memuat daftar aset...</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Transaction History Table -->
        <div class="rounded-lg border border-[#2B3139] bg-[#181A20] overflow-hidden">
            <div class="px-4 py-3 border-b border-[#2B3139] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <h2 class="text-sm font-semibold text-[#EAECEF]">Riwayat Transaksi</h2>
                <div class="flex flex-wrap items-center gap-2">
                    <select id="tx-type-filter"
                            class="h-8 rounded-md border border-[#2B3139] bg-[#0B0E11] px-2.5 text-xs text-[#EAECEF] focus:border-[#474D57] focus:outline-none">
                        <option value="ALL">Semua Tipe</option>
                        <option value="BUY">Beli (BUY)</option>
                        <option value="SELL">Jual (SELL)</option>
                    </select>
                    <input id="tx-search" type="search" placeholder="Cari koin..."
                           class="h-8 rounded-md border border-[#2B3139] bg-[#0B0E11] px-2.5 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none w-32 sm:w-40">
                    <button id="preview-pdf-btn" type="button"
                            class="h-8 inline-flex items-center gap-1.5 rounded-md border border-[#2B3139] bg-[#2B3139] hover:bg-[#363D47] disabled:opacity-50 disabled:cursor-not-allowed px-3 text-xs font-medium text-[#EAECEF] transition cursor-pointer whitespace-nowrap">
                        <svg id="preview-pdf-icon" class="w-3.5 h-3.5 shrink-0 text-[#B7BDC6]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        <svg id="preview-pdf-spinner" class="hidden w-3.5 h-3.5 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                        </svg>
                        <span id="preview-pdf-label">Lihat Bukti Transaksi</span>
                    </button>
                    <button id="export-pdf-btn" type="button"
                            class="h-8 inline-flex items-center gap-1.5 rounded-md border border-[#2B3139] bg-[#2B3139] hover:bg-[#363D47] disabled:opacity-50 disabled:cursor-not-allowed px-3 text-xs font-medium text-[#EAECEF] transition cursor-pointer whitespace-nowrap">
                        <svg id="export-pdf-icon" class="w-3.5 h-3.5 shrink-0 text-[#B7BDC6]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <svg id="export-pdf-spinner" class="hidden w-3.5 h-3.5 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                        </svg>
                        <span id="export-pdf-label">Download PDF</span>
                    </button>
                </div>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="border-b border-[#2B3139] text-[11px] font-medium uppercase tracking-wide text-[#848E9C]">
                            <th class="py-2.5 pl-4 pr-3">Waktu</th>
                            <th class="py-2.5 px-3">Tipe &amp; Leverage</th>
                            <th class="py-2.5 px-3">Koin</th>
                            <th class="py-2.5 px-3 text-right">Jumlah</th>
                            <th class="py-2.5 px-3 text-right">Harga Satuan</th>
                            <th class="py-2.5 px-3 text-right">Nilai Posisi / Margin</th>
                            <th class="py-2.5 pl-3 pr-4 text-right">Bukti</th>
                        </tr>
                    </thead>
                    <tbody id="transactions-table-body" class="divide-y divide-[#2B3139] text-[13px]">
                        <tr>
                            <td colspan="7" class="py-8 text-center text-xs text-[#848E9C]">Memuat riwayat transaksi...</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</div>

<!-- Transaction Receipt & PDF Preview Modal -->
<div id="pdf-preview-modal" class="hidden fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80" role="dialog" aria-modal="true" aria-labelledby="pdf-preview-title">
    <div class="w-full max-w-4xl max-h-[90vh] rounded-xl border border-[#2B3139] bg-[#181A20] flex flex-col overflow-hidden shadow-2xl">
        <div class="px-4 py-3 border-b border-[#2B3139] flex flex-wrap items-center justify-between gap-3 bg-[#181A20]">
            <div>
                <h3 id="pdf-preview-title" class="text-sm font-semibold text-[#EAECEF]">Bukti Transaksi Resmi</h3>
                <p id="pdf-preview-subtitle" class="text-[11px] text-[#848E9C]">YZ Cryptocurrency &bull; Laporan_Transaksi_YZ_Cryptocurrency.pdf</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <button id="pdf-preview-newtab" type="button"
                        class="h-8 inline-flex items-center rounded-md border border-[#2B3139] bg-[#2B3139] hover:bg-[#363D47] disabled:opacity-50 px-3 text-xs font-medium text-[#EAECEF] transition cursor-pointer">
                    Buka PDF di Tab Baru
                </button>
                <button id="pdf-preview-download" type="button"
                        class="h-8 inline-flex items-center rounded-md bg-[#EAECEF] hover:bg-white disabled:opacity-50 px-3 text-xs font-semibold text-[#0B0E11] transition cursor-pointer">
                    Download PDF
                </button>
                <button id="pdf-preview-close" type="button"
                        class="h-8 inline-flex items-center rounded-md border border-[#2B3139] bg-transparent hover:bg-[#2B3139] px-3 text-xs font-medium text-[#B7BDC6] transition cursor-pointer">
                    Tutup
                </button>
            </div>
        </div>
        <div id="receipt-preview-body" class="flex-1 overflow-y-auto bg-[#0B0E11] p-4 sm:p-6"></div>
    </div>
</div>
@endsection

@push('scripts')
<script src="{{ asset('js/portfolio.js') }}?v={{ filemtime(public_path('js/portfolio.js')) }}"></script>
@endpush
