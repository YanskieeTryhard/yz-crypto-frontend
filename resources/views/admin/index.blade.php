@extends('layouts.app')

@section('title', 'Admin Panel — YZ Cryptocurrency')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-4">
    <!-- Guest Gate -->
    <div id="admin-guest" class="hidden rounded-lg border border-[#2B3139] bg-[#181A20] p-6 text-center max-w-md mx-auto my-8">
        <h2 class="text-base font-semibold text-[#EAECEF]">Autentikasi Diperlukan</h2>
        <p class="text-xs text-[#848E9C] mt-1.5">Masuk menggunakan akun Administrator untuk mengakses Admin Panel.</p>
        <div class="mt-4 flex items-center justify-center gap-2">
            <a href="{{ route('login') }}" class="px-4 py-2 rounded-md bg-[#EAECEF] hover:bg-white text-[#0B0E11] font-semibold text-xs transition">Masuk</a>
            <a href="{{ route('market.index') }}" class="px-4 py-2 rounded-md border border-[#2B3139] bg-[#2B3139] hover:bg-[#363D47] text-[#EAECEF] font-medium text-xs transition">Ke Market</a>
        </div>
    </div>

    <!-- Non-Admin Forbidden Gate -->
    <div id="admin-forbidden" class="hidden rounded-lg border border-[#F6465D]/40 bg-[#181A20] p-6 text-center max-w-md mx-auto my-8">
        <h2 class="text-base font-semibold text-[#F6465D]">Akses Ditolak (403)</h2>
        <p class="text-xs text-[#B7BDC6] mt-1.5">Halaman Admin Panel hanya dapat diakses oleh pengguna dengan role <span class="font-semibold text-[#EAECEF]">admin</span>.</p>
        <div class="mt-4">
            <a href="{{ route('market.index') }}" class="inline-flex px-4 py-2 rounded-md border border-[#2B3139] bg-[#2B3139] hover:bg-[#363D47] text-[#EAECEF] font-medium text-xs transition">
                Kembali ke Market
            </a>
        </div>
    </div>

    <!-- Main Admin Content -->
    <div id="admin-content" class="hidden space-y-4">
        <!-- Error Banner -->
        <div id="admin-error" class="hidden rounded-lg border border-[#F6465D]/40 bg-[#F6465D]/10 px-4 py-3 text-xs text-[#EAECEF] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
                <p class="font-semibold text-[#F6465D]">Gagal memuat data admin</p>
                <p id="admin-error-msg" class="text-[#B7BDC6] mt-0.5"></p>
            </div>
            <button id="admin-retry-btn" type="button"
                    class="h-8 px-3 rounded-md bg-[#2B3139] hover:bg-[#363D47] text-[#EAECEF] font-medium text-xs transition cursor-pointer shrink-0">
                Coba Lagi
            </button>
        </div>

        <!-- System Statistics Summary Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="rounded-lg border border-[#2B3139] bg-[#181A20] p-4">
                <p class="text-[11px] font-medium uppercase tracking-wide text-[#848E9C]">Total Pengguna Terdaftar</p>
                <p id="admin-stat-users" class="mt-1.5 text-xl font-semibold text-[#EAECEF] tabular-nums">-</p>
            </div>
            <div class="rounded-lg border border-[#2B3139] bg-[#181A20] p-4">
                <p class="text-[11px] font-medium uppercase tracking-wide text-[#848E9C]">Total Transaksi</p>
                <p id="admin-stat-transactions" class="mt-1.5 text-xl font-semibold text-[#EAECEF] tabular-nums">-</p>
            </div>
            <div class="rounded-lg border border-[#2B3139] bg-[#181A20] p-4">
                <p class="text-[11px] font-medium uppercase tracking-wide text-[#848E9C]">Total Volume Perdagangan (USDT)</p>
                <p id="admin-stat-volume" class="mt-1.5 text-xl font-semibold text-[#EAECEF] tabular-nums">-</p>
            </div>
        </div>

        <!-- Tabs & Filter Toolbar -->
        <div class="rounded-lg border border-[#2B3139] bg-[#181A20] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div class="flex items-center gap-1.5">
                <button type="button" data-admin-tab="users"
                        class="admin-tab h-8 px-3 rounded-md text-xs font-semibold bg-[#2B3139] text-[#EAECEF] border border-[#363D47] transition cursor-pointer whitespace-nowrap">
                    Manajemen Pengguna (<span id="tab-users-count" class="tabular-nums">0</span>)
                </button>
                <button type="button" data-admin-tab="audit"
                        class="admin-tab h-8 px-3 rounded-md text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] hover:bg-[#1E2329] border border-transparent transition cursor-pointer whitespace-nowrap">
                    Log Audit Trail Sistem (<span id="tab-audit-count" class="tabular-nums">0</span>)
                </button>
            </div>

            <div class="flex flex-wrap items-center gap-2 flex-1 lg:justify-end">
                <select id="audit-action-filter"
                        class="hidden h-8 rounded-md border border-[#2B3139] bg-[#0B0E11] px-2.5 text-xs text-[#EAECEF] focus:border-[#474D57] focus:outline-none">
                    <option value="ALL">Semua Aksi</option>
                    <option value="LOGIN">LOGIN</option>
                    <option value="BUY_ASSET">BUY_ASSET</option>
                    <option value="SELL_ASSET">SELL_ASSET</option>
                    <option value="TOPUP">TOPUP</option>
                    <option value="EXPORT_PDF">EXPORT_PDF</option>
                </select>

                <div class="relative flex-1 min-w-[180px] sm:max-w-xs">
                    <svg class="w-3.5 h-3.5 text-[#848E9C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input id="admin-search" type="search" placeholder="Cari nama atau email pengguna..."
                           class="w-full h-8 rounded-md border border-[#2B3139] bg-[#0B0E11] pl-8 pr-3 text-xs text-[#EAECEF] placeholder-[#5E6673] focus:border-[#474D57] focus:outline-none">
                </div>

                <span id="admin-last-updated" class="hidden sm:inline text-[11px] text-[#848E9C] tabular-nums px-1">Memuat...</span>

                <button id="admin-refresh-btn" type="button"
                        class="h-8 inline-flex items-center gap-1.5 rounded-md border border-[#2B3139] bg-[#2B3139] hover:bg-[#363D47] px-3 text-xs font-medium text-[#EAECEF] transition cursor-pointer whitespace-nowrap">
                    <svg id="admin-refresh-icon" class="w-3.5 h-3.5 text-[#B7BDC6]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Refresh
                </button>
            </div>
        </div>

        <!-- Tab 1: Users Management Table -->
        <div id="admin-users-panel" class="rounded-lg border border-[#2B3139] bg-[#181A20] overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="border-b border-[#2B3139] text-[11px] font-medium uppercase tracking-wide text-[#848E9C]">
                            <th class="py-2.5 pl-4 pr-3">Nama</th>
                            <th class="py-2.5 px-3">Email</th>
                            <th class="py-2.5 px-3">Role</th>
                            <th class="py-2.5 px-3 text-right">Sisa Saldo USDT</th>
                            <th class="py-2.5 pl-3 pr-4 text-right hidden md:table-cell">Terdaftar</th>
                        </tr>
                    </thead>
                    <tbody id="admin-users-tbody" class="divide-y divide-[#2B3139] text-[13px]">
                        <tr>
                            <td colspan="5" class="py-8 text-center text-xs text-[#848E9C]">Memuat daftar pengguna...</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Tab 2: Audit Trail Logs Table -->
        <div id="admin-audit-panel" class="hidden rounded-lg border border-[#2B3139] bg-[#181A20] overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="border-b border-[#2B3139] text-[11px] font-medium uppercase tracking-wide text-[#848E9C]">
                            <th class="py-2.5 pl-4 pr-3 whitespace-nowrap">Waktu</th>
                            <th class="py-2.5 px-3">Nama User</th>
                            <th class="py-2.5 px-3">Jenis Aksi</th>
                            <th class="py-2.5 px-3">Deskripsi Aktivitas</th>
                            <th class="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">IP Address</th>
                        </tr>
                    </thead>
                    <tbody id="admin-audit-tbody" class="divide-y divide-[#2B3139] text-[13px]">
                        <tr>
                            <td colspan="5" class="py-8 text-center text-xs text-[#848E9C]">Memuat log audit trail...</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div id="admin-audit-pagination" class="hidden px-4 py-2.5 border-t border-[#2B3139] flex items-center justify-between text-xs text-[#848E9C]">
                <span id="audit-page-info" class="tabular-nums">Halaman 1</span>
                <div class="flex items-center gap-1.5">
                    <button id="audit-prev-btn" type="button"
                            class="h-7 px-2.5 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] disabled:opacity-40 disabled:cursor-not-allowed text-[#EAECEF] transition cursor-pointer">
                        Sebelumnya
                    </button>
                    <button id="audit-next-btn" type="button"
                            class="h-7 px-2.5 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] disabled:opacity-40 disabled:cursor-not-allowed text-[#EAECEF] transition cursor-pointer">
                        Berikutnya
                    </button>
                </div>
            </div>
        </div>
    </div>
</div>
@endsection

@push('scripts')
<script src="{{ asset('js/admin.js') }}?v={{ filemtime(public_path('js/admin.js')) }}"></script>
@endpush
