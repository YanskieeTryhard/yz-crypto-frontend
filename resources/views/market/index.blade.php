@extends('layouts.app')

@section('title', 'Market — YZ Cryptocurrency')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
    <!-- Controls Bar -->
    <div class="rounded-lg border border-[#2B3139] bg-[#181A20] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="flex items-center gap-1.5">
            <button type="button" data-tab="all"
                    class="market-tab h-8 px-3 rounded-md text-xs font-semibold bg-[#2B3139] text-[#EAECEF] border border-[#363D47] transition cursor-pointer">
                Semua Koin
            </button>
            <button type="button" data-tab="watchlist"
                    class="market-tab h-8 px-3 rounded-md text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] hover:bg-[#1E2329] border border-transparent transition cursor-pointer">
                Watchlist (<span id="tab-watchlist-badge" class="tabular-nums">0</span>)
            </button>
        </div>

        <div class="flex flex-wrap items-center gap-2 flex-1 lg:justify-end">
            <div class="relative flex-1 min-w-[200px] sm:max-w-xs">
                <svg class="w-3.5 h-3.5 text-[#848E9C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input id="market-search" type="search" placeholder="Cari koin atau simbol (BTC, ETH...)"
                       class="w-full h-8 rounded-md border border-[#2B3139] bg-[#0B0E11] pl-8 pr-3 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
            </div>

            <select id="market-sort"
                    class="h-8 rounded-md border border-[#2B3139] bg-[#0B0E11] px-2.5 text-xs text-[#EAECEF] focus:border-[#474D57] focus:outline-none">
                <option value="default">Urutan Default</option>
                <option value="price_desc">Harga Tertinggi</option>
                <option value="price_asc">Harga Terendah</option>
                <option value="change_desc">Perubahan 24j Tertinggi</option>
                <option value="change_asc">Perubahan 24j Terendah</option>
                <option value="name_asc">Nama A-Z</option>
            </select>

            <span id="market-last-updated" class="hidden sm:inline text-[11px] text-[#848E9C] tabular-nums px-1">Memuat...</span>

            <button id="refresh-market-btn" type="button"
                    class="h-8 inline-flex items-center gap-1.5 rounded-md border border-[#2B3139] bg-[#2B3139] hover:bg-[#363D47] px-3 text-xs font-medium text-[#EAECEF] transition cursor-pointer whitespace-nowrap">
                <svg id="refresh-icon" class="w-3.5 h-3.5 text-[#B7BDC6]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
            </button>
        </div>
    </div>

    <!-- Error Banner -->
    <div id="market-error" class="hidden rounded-lg border border-[#F6465D]/40 bg-[#F6465D]/10 px-4 py-3 text-xs text-[#EAECEF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
            <p class="font-semibold text-[#F6465D]">Gagal memuat data market</p>
            <p id="market-error-msg" class="text-[#B7BDC6] mt-0.5"></p>
        </div>
        <button id="retry-market-btn" type="button"
                class="h-8 px-3 rounded-md bg-[#2B3139] hover:bg-[#363D47] text-[#EAECEF] font-medium text-xs transition cursor-pointer shrink-0">
            Coba Lagi
        </button>
    </div>

    <!-- Market Table -->
    <div class="rounded-lg border border-[#2B3139] bg-[#181A20] overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
                <thead>
                    <tr class="border-b border-[#2B3139] text-[11px] font-medium uppercase tracking-wide text-[#848E9C]">
                        <th class="py-2.5 pl-4 pr-2 w-10">#</th>
                        <th class="py-2.5 px-3">Aset</th>
                        <th class="py-2.5 px-3 text-right">Harga</th>
                        <th class="py-2.5 px-3 text-right">24j</th>
                        <th class="py-2.5 px-3 text-right hidden md:table-cell">Market Cap</th>
                        <th class="py-2.5 px-3 text-right hidden lg:table-cell">Volume 24j</th>
                        <th class="py-2.5 pl-3 pr-4 text-right">Aksi</th>
                    </tr>
                </thead>
                <tbody id="market-table-body" class="divide-y divide-[#2B3139] text-[13px]">
                    <tr>
                        <td colspan="7" class="py-10 text-center text-xs text-[#848E9C]">
                            <div class="inline-flex items-center gap-2">
                                <span class="w-3.5 h-3.5 rounded-full border-2 border-[#848E9C] border-t-transparent animate-spin"></span>
                                <span>Memuat data harga kripto...</span>
                            </div>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</div>
@endsection

@push('scripts')
<script src="{{ asset('js/market.js') }}"></script>
@endpush
