document.addEventListener('DOMContentLoaded', () => {
    const guestBox = document.getElementById('admin-guest');
    const forbiddenBox = document.getElementById('admin-forbidden');
    const contentBox = document.getElementById('admin-content');
    const errorBox = document.getElementById('admin-error');
    const errorMsg = document.getElementById('admin-error-msg');
    const retryBtn = document.getElementById('admin-retry-btn');

    const statUsersEl = document.getElementById('admin-stat-users');
    const statTransactionsEl = document.getElementById('admin-stat-transactions');
    const statVolumeEl = document.getElementById('admin-stat-volume');

    const tabButtons = document.querySelectorAll('.admin-tab');
    const tabUsersCountEl = document.getElementById('tab-users-count');
    const tabAuditCountEl = document.getElementById('tab-audit-count');
    const usersPanel = document.getElementById('admin-users-panel');
    const auditPanel = document.getElementById('admin-audit-panel');

    const usersTbody = document.getElementById('admin-users-tbody');
    const auditTbody = document.getElementById('admin-audit-tbody');
    const auditActionFilter = document.getElementById('audit-action-filter');
    const searchInput = document.getElementById('admin-search');
    const lastUpdatedEl = document.getElementById('admin-last-updated');
    const refreshBtn = document.getElementById('admin-refresh-btn');
    const refreshIcon = document.getElementById('admin-refresh-icon');

    const paginationBar = document.getElementById('admin-audit-pagination');
    const pageInfoEl = document.getElementById('audit-page-info');
    const prevBtn = document.getElementById('audit-prev-btn');
    const nextBtn = document.getElementById('audit-next-btn');

    let activeTab = 'users';
    let allUsers = [];
    let allAuditLogs = [];
    let auditCurrentPage = 1;
    let auditLastPage = 1;
    let auditTotalCount = null;
    let isLoading = false;

    function showGate(mode) {
        guestBox.classList.toggle('hidden', mode !== 'guest');
        forbiddenBox.classList.toggle('hidden', mode !== 'forbidden');
        contentBox.classList.toggle('hidden', mode !== 'content');
    }

    function formatInteger(val) {
        const num = Number(val ?? 0);
        if (!Number.isFinite(num)) return '0';
        return new Intl.NumberFormat('en-US').format(Math.round(num));
    }

    function normalizeUsers(rawList) {
        return rawList.map((u) => {
            const role = String(u.role ?? u.user_role ?? u.type ?? 'trader').toLowerCase();
            const usdtBalance = CryptoAPI.extractUsdtBalance(u) ?? 0;
            return {
                id: u.id ?? '-',
                name: String(u.name ?? u.username ?? '-'),
                email: String(u.email ?? '-'),
                role,
                usdtBalance,
                createdAt: u.created_at ?? null,
            };
        });
    }

    function normalizeAuditLogs(rawList) {
        return rawList.map((log) => {
            const userObj = log.user || log.actor || {};
            const userName = String(
                log.user_name ?? log.actor_name ?? userObj.name ?? log.name ?? userObj.email ?? log.email ?? 'Sistem'
            );
            const action = String(
                log.action ?? log.event ?? log.type ?? log.activity_type ?? 'ACTIVITY'
            ).toUpperCase();
            const description = String(
                log.description ?? log.activity ?? log.message ?? log.details ?? '-'
            );
            const ipAddress = String(log.ip_address ?? log.ip ?? log.client_ip ?? '-');
            const createdAt = log.created_at ?? log.timestamp ?? log.logged_at ?? null;

            return { userName, action, description, ipAddress, createdAt };
        });
    }

    function getActionStyle(action) {
        if (action.includes('BUY') || action === 'TOPUP') {
            return 'text-[#0ECB81] bg-[#0ECB81]/10 border-[#0ECB81]/30';
        }
        if (action.includes('SELL') || action.includes('DELETE') || action.includes('FAIL')) {
            return 'text-[#F6465D] bg-[#F6465D]/10 border-[#F6465D]/30';
        }
        return 'text-[#EAECEF] bg-[#2B3139] border-[#363D47]';
    }

    function renderUsers() {
        const query = searchInput.value.trim().toLowerCase();
        const filtered = allUsers.filter((u) => {
            if (!query) return true;
            return (
                u.name.toLowerCase().includes(query) ||
                u.email.toLowerCase().includes(query) ||
                u.role.toLowerCase().includes(query)
            );
        });

        if (filtered.length === 0) {
            usersTbody.innerHTML = `
                <tr>
                    <td colspan="5" class="py-8 px-4 text-center text-xs text-[#848E9C]">
                        Tidak ada pengguna yang cocok.
                    </td>
                </tr>
            `;
            return;
        }

        usersTbody.innerHTML = filtered.map((u) => {
            const isRoleAdmin = u.role === 'admin';
            const roleBadge = isRoleAdmin
                ? 'bg-[#EAECEF] text-[#0B0E11] border-[#EAECEF]'
                : 'bg-[#2B3139] text-[#B7BDC6] border-[#363D47]';
            const initial = (u.name || u.email || '?').trim().charAt(0).toUpperCase();

            return `
                <tr class="hover:bg-[#1E2329] transition">
                    <td class="py-2.5 pl-4 pr-3">
                        <div class="flex items-center gap-2.5">
                            <div class="w-7 h-7 rounded-full bg-[#2B3139] flex items-center justify-center text-[11px] font-semibold text-[#EAECEF] shrink-0">
                                ${CryptoAPI.escapeHtml(initial)}
                            </div>
                            <span class="font-medium text-[#EAECEF]">${CryptoAPI.escapeHtml(u.name)}</span>
                        </div>
                    </td>
                    <td class="py-2.5 px-3 text-xs text-[#B7BDC6]">
                        ${CryptoAPI.escapeHtml(u.email)}
                    </td>
                    <td class="py-2.5 px-3">
                        <span class="inline-flex px-2 py-0.5 rounded border text-[11px] font-medium uppercase tracking-wide ${roleBadge}">
                            ${CryptoAPI.escapeHtml(u.role)}
                        </span>
                    </td>
                    <td class="py-2.5 px-3 text-right font-medium text-[#EAECEF] tabular-nums">
                        ${CryptoAPI.formatUSD(u.usdtBalance)} <span class="text-xs text-[#848E9C]">USDT</span>
                    </td>
                    <td class="py-2.5 pl-3 pr-4 text-right text-xs text-[#848E9C] tabular-nums hidden md:table-cell whitespace-nowrap">
                        ${CryptoAPI.escapeHtml(CryptoAPI.formatDate(u.createdAt))}
                    </td>
                </tr>
            `;
        }).join('');
    }

    function syncActionFilterOptions(logs) {
        const known = new Set(['ALL', 'LOGIN', 'BUY_ASSET', 'SELL_ASSET', 'TOPUP', 'EXPORT_PDF']);
        logs.forEach((l) => {
            if (l.action) known.add(l.action);
        });
        const current = auditActionFilter.value || 'ALL';
        const options = Array.from(known);
        auditActionFilter.innerHTML = options.map((opt) => {
            const label = opt === 'ALL' ? 'Semua Aksi' : opt;
            return `<option value="${CryptoAPI.escapeHtml(opt)}">${CryptoAPI.escapeHtml(label)}</option>`;
        }).join('');
        if (known.has(current)) {
            auditActionFilter.value = current;
        }
    }

    function renderAuditLogs() {
        const actionFilter = auditActionFilter.value || 'ALL';
        const query = searchInput.value.trim().toLowerCase();

        const filtered = allAuditLogs.filter((log) => {
            if (actionFilter !== 'ALL' && log.action !== actionFilter) {
                return false;
            }
            if (!query) return true;
            return (
                log.userName.toLowerCase().includes(query) ||
                log.action.toLowerCase().includes(query) ||
                log.description.toLowerCase().includes(query) ||
                log.ipAddress.toLowerCase().includes(query)
            );
        });

        if (filtered.length === 0) {
            auditTbody.innerHTML = `
                <tr>
                    <td colspan="5" class="py-8 px-4 text-center text-xs text-[#848E9C]">
                        Tidak ada log aktivitas yang cocok.
                    </td>
                </tr>
            `;
            return;
        }

        auditTbody.innerHTML = filtered.map((log) => {
            const badgeClass = getActionStyle(log.action);
            return `
                <tr class="hover:bg-[#1E2329] transition">
                    <td class="py-2.5 pl-4 pr-3 text-xs text-[#848E9C] tabular-nums whitespace-nowrap">
                        ${CryptoAPI.escapeHtml(CryptoAPI.formatDate(log.createdAt))}
                    </td>
                    <td class="py-2.5 px-3 font-medium text-[#EAECEF] whitespace-nowrap">
                        ${CryptoAPI.escapeHtml(log.userName)}
                    </td>
                    <td class="py-2.5 px-3 whitespace-nowrap">
                        <span class="inline-flex px-2 py-0.5 rounded border text-[11px] font-medium ${badgeClass}">
                            ${CryptoAPI.escapeHtml(log.action)}
                        </span>
                    </td>
                    <td class="py-2.5 px-3 text-xs text-[#B7BDC6]">
                        ${CryptoAPI.escapeHtml(log.description)}
                    </td>
                    <td class="py-2.5 pl-3 pr-4 text-right text-xs text-[#848E9C] tabular-nums whitespace-nowrap">
                        ${CryptoAPI.escapeHtml(log.ipAddress)}
                    </td>
                </tr>
            `;
        }).join('');
    }

    function updateAuditPagination() {
        if (auditLastPage > 1) {
            paginationBar.classList.remove('hidden');
            pageInfoEl.textContent = `Halaman ${auditCurrentPage} dari ${auditLastPage}`;
            prevBtn.disabled = auditCurrentPage <= 1;
            nextBtn.disabled = auditCurrentPage >= auditLastPage;
        } else {
            paginationBar.classList.add('hidden');
        }
    }

    async function fetchFirstAvailable(endpoints) {
        for (const ep of endpoints) {
            try {
                return await CryptoAPI.request(ep, { redirectOn401: true });
            } catch (err) {
                if (err.status === 403 || err.status === 401 || err.isNetworkError) {
                    throw err;
                }
            }
        }
        return null;
    }

    async function verifyAdminAccess() {
        if (!CryptoAPI.isAuthenticated()) {
            showGate('guest');
            return false;
        }

        if (!CryptoAPI.getUserRole()) {
            try {
                const userRes = await CryptoAPI.request('/api/user', { redirectOn401: true });
                const userObj = userRes?.data && !Array.isArray(userRes.data) ? userRes.data : (userRes?.user || userRes);
                if (userObj && typeof userObj === 'object') {
                    CryptoAPI.setUser({ ...(CryptoAPI.getUser() || {}), ...userObj });
                    CryptoAPI.initNavbar();
                }
            } catch {
                // Abaikan bila /api/user tidak tersedia
            }
        }

        if (!CryptoAPI.isAdmin()) {
            showGate('forbidden');
            return false;
        }

        showGate('content');
        return true;
    }

    async function loadAdminData(page = 1) {
        const allowed = await verifyAdminAccess();
        if (!allowed || isLoading) return;

        isLoading = true;
        errorBox.classList.add('hidden');
        refreshIcon.classList.add('animate-spin');

        try {
            const [statsRes, usersRes, auditRes] = await Promise.all([
                fetchFirstAvailable(['/api/admin/stats', '/api/admin/dashboard', '/api/admin/summary']),
                fetchFirstAvailable(['/api/admin/users', '/api/users']),
                CryptoAPI.request(`/api/admin/audit-logs?page=${page}`, { redirectOn401: true }),
            ]);

            // Parse users
            const rawUsers = CryptoAPI.extractList(usersRes, ['users', 'data', 'items']);
            allUsers = normalizeUsers(rawUsers);
            tabUsersCountEl.textContent = String(allUsers.length);

            // Parse audit logs (supports paginated or flat responses)
            const auditPayload = auditRes?.logs || auditRes?.audit_logs || auditRes?.data || auditRes;
            const rawLogs = Array.isArray(auditPayload?.data)
                ? auditPayload.data
                : CryptoAPI.extractList(auditRes, ['audit_logs', 'logs', 'data', 'items']);
            allAuditLogs = normalizeAuditLogs(rawLogs);

            auditCurrentPage = Number(auditPayload?.current_page ?? auditRes?.current_page ?? page) || 1;
            auditLastPage = Number(auditPayload?.last_page ?? auditRes?.last_page ?? 1) || 1;
            auditTotalCount = CryptoAPI.parseNumericValue(auditPayload?.total ?? auditRes?.total) ?? allAuditLogs.length;
            tabAuditCountEl.textContent = String(auditTotalCount);

            syncActionFilterOptions(allAuditLogs);
            updateAuditPagination();

            // Parse summary stats from statsRes or embedded stats in usersRes/auditRes
            const statsObj =
                (statsRes?.data && !Array.isArray(statsRes.data) ? statsRes.data : statsRes) ||
                usersRes?.stats ||
                usersRes?.summary ||
                auditRes?.stats ||
                {};

            const totalUsers =
                CryptoAPI.parseNumericValue(
                    statsObj?.total_users ?? statsObj?.users_count ?? statsObj?.total_registered_users
                ) ?? allUsers.length;

            const totalTransactions = CryptoAPI.parseNumericValue(
                statsObj?.total_transactions ?? statsObj?.transactions_count ?? statsObj?.total_trades
            );

            const totalVolume = CryptoAPI.parseNumericValue(
                statsObj?.total_volume_usdt ?? statsObj?.total_trading_volume ?? statsObj?.trading_volume ?? statsObj?.total_volume ?? statsObj?.volume_usdt
            );

            statUsersEl.textContent = formatInteger(totalUsers);
            statTransactionsEl.textContent = totalTransactions !== null ? formatInteger(totalTransactions) : '-';
            statVolumeEl.textContent = totalVolume !== null ? `${CryptoAPI.formatUSD(totalVolume)} USDT` : '-';

            renderUsers();
            renderAuditLogs();

            lastUpdatedEl.textContent = `Update ${new Date().toLocaleTimeString('id-ID')}`;
        } catch (err) {
            if (err.status === 403) {
                showGate('forbidden');
                return;
            }
            errorMsg.textContent = err.message || 'Terjadi kesalahan saat memuat Admin Panel.';
            errorBox.classList.remove('hidden');
        } finally {
            isLoading = false;
            refreshIcon.classList.remove('animate-spin');
        }
    }

    function switchTab(tab) {
        activeTab = tab;
        tabButtons.forEach((btn) => {
            const isActive = btn.dataset.adminTab === activeTab;
            btn.className = isActive
                ? 'admin-tab h-8 px-3 rounded-md text-xs font-semibold bg-[#2B3139] text-[#EAECEF] border border-[#363D47] transition cursor-pointer whitespace-nowrap'
                : 'admin-tab h-8 px-3 rounded-md text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] hover:bg-[#1E2329] border border-transparent transition cursor-pointer whitespace-nowrap';
        });

        const isAudit = activeTab === 'audit';
        usersPanel.classList.toggle('hidden', isAudit);
        auditPanel.classList.toggle('hidden', !isAudit);
        auditActionFilter.classList.toggle('hidden', !isAudit);
        searchInput.placeholder = isAudit
            ? 'Cari user, aktivitas, atau IP...'
            : 'Cari nama atau email pengguna...';
    }

    tabButtons.forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.dataset.adminTab));
    });

    searchInput.addEventListener('input', () => {
        if (activeTab === 'users') {
            renderUsers();
        } else {
            renderAuditLogs();
        }
    });

    auditActionFilter.addEventListener('change', renderAuditLogs);
    refreshBtn.addEventListener('click', () => loadAdminData(auditCurrentPage));
    retryBtn.addEventListener('click', () => loadAdminData(auditCurrentPage));

    prevBtn.addEventListener('click', () => {
        if (auditCurrentPage > 1) {
            loadAdminData(auditCurrentPage - 1);
        }
    });

    nextBtn.addEventListener('click', () => {
        if (auditCurrentPage < auditLastPage) {
            loadAdminData(auditCurrentPage + 1);
        }
    });

    switchTab('users');
    loadAdminData(1);
});
