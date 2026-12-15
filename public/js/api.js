(function () {
    const TOKEN_KEY = 'sanctum_token';
    const USER_KEY = 'auth_user';

    function getBaseUrl() {
        const storedOverride = localStorage.getItem('crypto_api_base_url');
        const serverConfigured = window.__APP_CONFIG__?.apiBaseUrl;
        const metaConfigured = document.querySelector('meta[name="api-base-url"]')?.getAttribute('content');
        const viteConfigured = window.__VITE_API_URL__;
        const resolved = storedOverride || serverConfigured || metaConfigured || viteConfigured || window.location.origin;
        return String(resolved).trim().replace(/\/+$/, '').replace(/\/api$/i, '');
    }

    function getToken() {
        return localStorage.getItem(TOKEN_KEY);
    }

    function setToken(token) {
        if (token) {
            localStorage.setItem(TOKEN_KEY, token);
        }
    }

    function getUser() {
        try {
            const raw = localStorage.getItem(USER_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }

    function setUser(user) {
        if (user && typeof user === 'object') {
            localStorage.setItem(USER_KEY, JSON.stringify(user));
        }
    }

    function clearAuth() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
    }

    function isAuthenticated() {
        return Boolean(getToken());
    }

    function getUserRole() {
        const user = getUser();
        const role = user?.role ?? user?.user_role ?? user?.type ?? '';
        return String(role).trim().toLowerCase();
    }

    function isAdmin() {
        return isAuthenticated() && getUserRole() === 'admin';
    }

    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function extractErrorMessage(data, fallbackStatus) {
        if (!data) {
            return `Permintaan gagal (HTTP ${fallbackStatus}).`;
        }
        if (data.errors && typeof data.errors === 'object') {
            const messages = Object.values(data.errors).flat().filter(Boolean);
            if (messages.length > 0) {
                return messages.join(' ');
            }
        }
        return data.message || data.error || `Permintaan gagal (HTTP ${fallbackStatus}).`;
    }

    async function request(path, options = {}) {
        const {
            method = 'GET',
            body = null,
            headers = {},
            redirectOn401 = false,
        } = options;

        const token = getToken();
        const url = path.startsWith('http') ? path : `${getBaseUrl()}${path.startsWith('/') ? '' : '/'}${path}`;

        const fetchHeaders = {
            Accept: 'application/json',
            ...headers,
        };

        if (body !== null && !(body instanceof FormData)) {
            fetchHeaders['Content-Type'] = 'application/json';
        }

        if (token) {
            fetchHeaders.Authorization = `Bearer ${token}`;
        }

        let response;
        try {
            response = await fetch(url, {
                method,
                headers: fetchHeaders,
                body: body !== null ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
            });
        } catch (networkErr) {
            const err = new Error(`Tidak dapat terhubung ke server API (${getBaseUrl()}). Pastikan backend berjalan.`);
            err.isNetworkError = true;
            err.cause = networkErr;
            throw err;
        }

        let data = null;
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
            try {
                data = await response.json();
            } catch {
                data = null;
            }
        } else {
            const text = await response.text();
            try {
                data = text ? JSON.parse(text) : null;
            } catch {
                data = text ? { message: text } : null;
            }
        }

        if (response.status === 401) {
            clearAuth();
            initNavbar();
            if (redirectOn401) {
                window.location.href = '/login';
            }
        }

        if (!response.ok) {
            const err = new Error(extractErrorMessage(data, response.status));
            err.status = response.status;
            err.errors = data?.errors || null;
            err.data = data;
            throw err;
        }

        return data;
    }

    function extractList(payload, candidateKeys = ['data', 'coins', 'market', 'markets', 'items', 'watchlist', 'holdings', 'assets', 'wallets', 'positions', 'transactions', 'history', 'trades']) {
        if (Array.isArray(payload)) {
            return payload;
        }
        if (!payload || typeof payload !== 'object') {
            return [];
        }
        for (const key of candidateKeys) {
            if (Array.isArray(payload[key])) {
                return payload[key];
            }
            if (payload.data && typeof payload.data === 'object' && Array.isArray(payload.data[key])) {
                return payload.data[key];
            }
            if (payload.portfolio && typeof payload.portfolio === 'object' && Array.isArray(payload.portfolio[key])) {
                return payload.portfolio[key];
            }
        }
        return [];
    }

    function parseNumericValue(value) {
        if (value === null || value === undefined || value === '') return null;
        if (typeof value === 'number') {
            return Number.isFinite(value) ? value : null;
        }
        const cleaned = String(value).replace(/,/g, '').replace(/[^\d.-]/g, '');
        if (!cleaned || cleaned === '-' || cleaned === '.') return null;
        const parsed = Number(cleaned);
        return Number.isFinite(parsed) ? parsed : null;
    }

    function extractUsdtBalance(payload) {
        if (!payload || typeof payload !== 'object') return null;

        const usdtKeys = [
            'usdt_balance',
            'balance_usdt',
            'saldo_usdt',
            'available_usdt',
            'usdt',
            'wallet_balance',
            'available_balance',
            'fiat_balance',
            'cash_balance',
            'cash',
            'balance',
            'saldo',
        ];

        const containers = [
            payload,
            payload.data && !Array.isArray(payload.data) ? payload.data : null,
            payload.portfolio && !Array.isArray(payload.portfolio) ? payload.portfolio : null,
            payload.summary,
            payload.wallet,
            payload.account,
            payload.user,
            payload.data?.user,
            payload.data?.wallet,
            payload.data?.summary,
            payload.data?.account,
        ].filter((c) => c && typeof c === 'object');

        for (const obj of containers) {
            for (const key of usdtKeys) {
                if (Object.prototype.hasOwnProperty.call(obj, key)) {
                    const num = parseNumericValue(obj[key]);
                    if (num !== null) {
                        return num;
                    }
                }
            }
        }

        // Fallback: check if USDT is represented inside a wallets/holdings/assets array
        const list = extractList(payload, ['wallets', 'holdings', 'assets', 'balances', 'coins', 'portfolio', 'data']);
        const usdtEntry = list.find((item) => {
            const sym = String(item?.symbol ?? item?.currency ?? item?.coin?.symbol ?? '').toUpperCase();
            return sym === 'USDT';
        });
        if (usdtEntry) {
            const num = parseNumericValue(usdtEntry.balance ?? usdtEntry.amount ?? usdtEntry.quantity ?? usdtEntry.available);
            if (num !== null) return num;
        }

        return null;
    }

    function normalizeCoin(raw = {}) {
        const nested = raw.coin || raw.market || raw;
        const symbol = String(nested.coin_symbol ?? nested.symbol ?? raw.coin_symbol ?? raw.symbol ?? nested.ticker ?? nested.code ?? '').toUpperCase();
        const name = String(nested.coin_name ?? nested.name ?? raw.coin_name ?? raw.name ?? nested.title ?? (symbol || 'Unknown'));
        const id = nested.id ?? raw.coin_id ?? raw.market_id ?? raw.id ?? symbol.toLowerCase();

        return {
            id,
            coinId: raw.coin_id ?? nested.id ?? id,
            symbol,
            name,
            price: Number(nested.current_price ?? nested.price ?? nested.price_usd ?? nested.last_price ?? raw.price ?? 0),
            change24h: Number(
                nested.price_change_percentage_24h ??
                nested.change_24h ??
                nested.percent_change_24h ??
                nested.change ??
                raw.change_24h ??
                0
            ),
            marketCap: Number(nested.market_cap ?? nested.marketCap ?? raw.market_cap ?? 0),
            volume24h: Number(nested.total_volume ?? nested.volume_24h ?? nested.volume ?? raw.volume_24h ?? 0),
            high24h: Number(nested.high_24h ?? nested.high ?? 0),
            low24h: Number(nested.low_24h ?? nested.low ?? 0),
            rank: Number(nested.market_cap_rank ?? nested.rank ?? raw.rank ?? 0),
            image: nested.image ?? nested.logo ?? nested.icon ?? raw.image ?? null,
            raw,
        };
    }

    function formatUSD(value) {
        const num = Number(value || 0);
        if (!Number.isFinite(num)) return '$0.00';
        const abs = Math.abs(num);
        const maxDecimals = abs >= 1 ? 2 : abs >= 0.01 ? 4 : 6;
        const minDecimals = abs >= 1 ? 2 : 2;
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: minDecimals,
            maximumFractionDigits: maxDecimals,
        }).format(num);
    }

    function formatCompactUSD(value) {
        const num = Number(value || 0);
        if (!Number.isFinite(num) || num === 0) return '-';
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            notation: 'compact',
            maximumFractionDigits: 2,
        }).format(num);
    }

    function formatQuantity(value) {
        const num = Number(value || 0);
        if (!Number.isFinite(num)) return '0';
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 8,
        }).format(num);
    }

    function formatDate(dateString) {
        if (!dateString) return '-';
        const d = new Date(dateString);
        if (Number.isNaN(d.getTime())) return String(dateString);
        return new Intl.DateTimeFormat('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }).format(d);
    }

    function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const styles = {
            success: 'bg-[#181A20] border-[#0ECB81]/50 text-[#EAECEF]',
            error: 'bg-[#181A20] border-[#F6465D]/50 text-[#EAECEF]',
            info: 'bg-[#181A20] border-[#2B3139] text-[#EAECEF]',
        };
        const dotColors = {
            success: 'bg-[#0ECB81]',
            error: 'bg-[#F6465D]',
            info: 'bg-[#848E9C]',
        };

        const toast = document.createElement('div');
        toast.className = `pointer-events-auto flex items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-xs transition-all duration-200 ${styles[type] || styles.info}`;
        toast.innerHTML = `
            <span class="w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[type] || dotColors.info}"></span>
            <span class="flex-1 leading-snug">${escapeHtml(message)}</span>
            <button type="button" class="text-[#848E9C] hover:text-[#EAECEF] text-sm font-semibold px-1 cursor-pointer">&times;</button>
        `;

        toast.querySelector('button').addEventListener('click', () => toast.remove());
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('opacity-0', 'translate-y-1');
            setTimeout(() => toast.remove(), 200);
        }, 4000);
    }

    function initNavbar() {
        const guestEl = document.getElementById('nav-guest');
        const userEl = document.getElementById('nav-user');
        const userNameEl = document.getElementById('nav-user-name');
        const logoutBtn = document.getElementById('nav-logout-btn');

        const authenticated = isAuthenticated();
        const showAdminNav = isAdmin();
        document.querySelectorAll('[data-admin-nav]').forEach((el) => {
            el.classList.toggle('hidden', !showAdminNav);
        });

        if (guestEl && userEl) {
            if (authenticated) {
                guestEl.classList.add('hidden');
                userEl.classList.remove('hidden');
                userEl.classList.add('flex');
                const user = getUser();
                if (userNameEl) {
                    userNameEl.textContent = user?.name || user?.email || 'Trader';
                }
            } else {
                guestEl.classList.remove('hidden');
                userEl.classList.add('hidden');
                userEl.classList.remove('flex');
            }
        }

        if (logoutBtn && !logoutBtn.dataset.bound) {
            logoutBtn.dataset.bound = '1';
            logoutBtn.addEventListener('click', async () => {
                logoutBtn.disabled = true;
                try {
                    await request('/api/logout', { method: 'POST' });
                } catch {
                    // Tetap hapus token lokal meskipun endpoint logout tidak tersedia
                } finally {
                    clearAuth();
                    showToast('Berhasil keluar dari akun.', 'info');
                    setTimeout(() => {
                        window.location.href = '/login';
                    }, 400);
                }
            });
        }
    }

    function initTopupModal() {
        const modal = document.getElementById('topup-modal');
        if (!modal || modal.dataset.bound) return;
        modal.dataset.bound = '1';

        const closeBtn = document.getElementById('topup-close-btn');
        const cancelBtn = document.getElementById('topup-cancel-btn');
        const form = document.getElementById('topup-form');
        const amountInput = document.getElementById('topup-amount');
        const alertBox = document.getElementById('topup-alert');
        const submitBtn = document.getElementById('topup-submit-btn');
        const presetButtons = modal.querySelectorAll('.topup-preset-btn');

        function highlightPreset(activeVal) {
            presetButtons.forEach((btn) => {
                const isActive = Number(btn.dataset.topupPreset) === Number(activeVal);
                btn.className = isActive
                    ? 'topup-preset-btn py-1.5 px-2.5 rounded-md border border-[#EAECEF] bg-[#2B3139] text-xs font-semibold text-[#EAECEF] tabular-nums transition cursor-pointer'
                    : 'topup-preset-btn py-1.5 px-2.5 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-xs font-medium text-[#B7BDC6] tabular-nums transition cursor-pointer';
            });
        }

        function openModal() {
            if (!isAuthenticated()) {
                showToast('Silakan masuk terlebih dahulu untuk melakukan Top-Up saldo.', 'info');
                setTimeout(() => { window.location.href = '/login'; }, 700);
                return;
            }
            alertBox.classList.add('hidden');
            form.reset();
            highlightPreset(null);
            modal.classList.remove('hidden');
            setTimeout(() => amountInput.focus(), 50);
        }

        function closeModal() {
            modal.classList.add('hidden');
            alertBox.classList.add('hidden');
        }

        function showModalError(message) {
            alertBox.className = 'mb-4 rounded-md border px-3 py-2 text-xs bg-[#F6465D]/10 border-[#F6465D]/30 text-[#F6465D]';
            alertBox.textContent = message;
            alertBox.classList.remove('hidden');
        }

        document.addEventListener('click', (e) => {
            if (e.target.closest('[data-open-topup]')) {
                openModal();
            }
        });

        closeBtn?.addEventListener('click', closeModal);
        cancelBtn?.addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
                closeModal();
            }
        });

        presetButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                const val = btn.dataset.topupPreset;
                amountInput.value = val;
                highlightPreset(val);
            });
        });

        amountInput.addEventListener('input', () => {
            highlightPreset(amountInput.value);
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            alertBox.classList.add('hidden');

            const amount = parseFloat(amountInput.value);
            if (!Number.isFinite(amount) || amount <= 0) {
                showModalError('Masukkan nominal USDT yang valid (> 0).');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Memproses...';

            try {
                const res = await request('/api/wallet/topup', {
                    method: 'POST',
                    body: { amount },
                    redirectOn401: true,
                });

                const successMsg = res?.message || `Top-Up ${formatUSD(amount)} USDT berhasil ditambahkan!`;
                showToast(successMsg, 'success');
                closeModal();

                window.dispatchEvent(new CustomEvent('crypto:topup-success', {
                    detail: { response: res, amount },
                }));
                refreshTickerBar();
            } catch (err) {
                showModalError(err.message || 'Top-Up saldo gagal diproses.');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Deposit Sekarang';
            }
        });
    }

    function updateTickerBar({ usdtBalance = null, totalValue = null, pnlUsd = null, pnlPct = null, hasPnl = false } = {}) {
        const authRow = document.getElementById('ticker-auth');
        const guestRow = document.getElementById('ticker-guest');
        if (!authRow || !guestRow) return;

        if (!isAuthenticated()) {
            authRow.classList.add('hidden');
            authRow.classList.remove('flex');
            guestRow.classList.remove('hidden');
            return;
        }

        guestRow.classList.add('hidden');
        authRow.classList.remove('hidden');
        authRow.classList.add('flex');

        const usdtEl = document.getElementById('ticker-usdt-balance');
        const totalEl = document.getElementById('ticker-total-value');
        const pnlEl = document.getElementById('ticker-total-pnl');

        if (usdtEl && usdtBalance !== null) {
            usdtEl.textContent = `${formatUSD(usdtBalance)} USDT`;
        }
        if (totalEl && totalValue !== null) {
            totalEl.textContent = formatUSD(totalValue);
        }
        if (pnlEl) {
            if (!hasPnl || pnlUsd === null) {
                pnlEl.className = 'font-semibold text-[#EAECEF] tabular-nums';
                pnlEl.textContent = '+$0.00 (+0.00%)';
            } else {
                const isLoss = pnlUsd < -1e-9 || (Math.abs(pnlUsd) <= 1e-9 && (pnlPct || 0) < -1e-9);
                const sign = isLoss ? '-' : '+';
                const pctSign = (pnlPct || 0) < -1e-9 ? '-' : '+';
                pnlEl.className = `font-semibold tabular-nums ${isLoss ? 'text-[#F6465D]' : 'text-[#0ECB81]'}`;
                pnlEl.textContent = `${sign}${formatUSD(Math.abs(pnlUsd))} (${pctSign}${Math.abs(pnlPct || 0).toFixed(2)}%)`;
            }
        }
    }

    async function refreshTickerBar() {
        const authRow = document.getElementById('ticker-auth');
        if (!authRow) return;
        if (!isAuthenticated()) {
            updateTickerBar();
            return;
        }

        updateTickerBar();
        try {
            const [portfolioRes, marketRes] = await Promise.all([
                request('/api/portfolio'),
                request('/api/market').catch(() => []),
            ]);

            const pfObj = portfolioRes?.data && !Array.isArray(portfolioRes.data) ? portfolioRes.data : portfolioRes;
            let usdtBalance = extractUsdtBalance(portfolioRes);
            if (usdtBalance === null) {
                try {
                    const userRes = await request('/api/user');
                    const userObj = userRes?.data && !Array.isArray(userRes.data) ? userRes.data : (userRes?.user || userRes);
                    if (userObj && typeof userObj === 'object' && (userObj.role || userObj.email)) {
                        setUser({ ...(getUser() || {}), ...userObj });
                        initNavbar();
                    }
                    usdtBalance = extractUsdtBalance(userRes);
                } catch {
                    // Abaikan bila /api/user tidak tersedia
                }
            } else if (pfObj?.user && typeof pfObj.user === 'object') {
                setUser({ ...(getUser() || {}), ...pfObj.user });
                initNavbar();
            }
            usdtBalance = usdtBalance ?? 0;

            const marketMap = new Map();
            extractList(marketRes, ['data', 'coins', 'market', 'markets', 'items'])
                .map((c) => normalizeCoin(c))
                .forEach((c) => {
                    if (c.symbol) marketMap.set(c.symbol.toLowerCase(), c);
                    if (c.id) marketMap.set(String(c.id).toLowerCase(), c);
                });

            const rawHoldings = extractList(portfolioRes, ['holdings', 'assets', 'coins', 'wallets', 'positions', 'portfolio', 'data']);
            let cryptoValue = 0;
            let totalPnlUsd = 0;
            let totalCostBasis = 0;
            let hasPnl = false;

            rawHoldings.forEach((item) => {
                const coinMeta = item.coin || item.market || {};
                const sym = String(item.coin_symbol ?? item.symbol ?? coinMeta.symbol ?? '').toUpperCase();
                if (sym === 'USDT') return;
                const cid = item.coin_id ?? coinMeta.id ?? item.id ?? sym.toLowerCase();
                const mc = marketMap.get(sym.toLowerCase()) || marketMap.get(String(cid).toLowerCase());
                const qty = parseNumericValue(item.amount ?? item.quantity ?? item.balance ?? item.total_amount) ?? 0;
                if (qty <= 0) return;

                const curPrice = parseNumericValue((mc && mc.price > 0 ? mc.price : null) ?? item.current_price ?? coinMeta.current_price ?? coinMeta.price ?? item.price) ?? 0;
                const val = curPrice > 0 ? qty * curPrice : (parseNumericValue(item.current_value ?? item.asset_value ?? item.estimated_value ?? item.value) ?? 0);
                cryptoValue += val;

                const avgPrice = parseNumericValue(item.average_buy_price ?? item.avg_buy_price ?? item.average_price ?? item.avg_price ?? item.buy_price) ?? 0;
                const cost = avgPrice > 0 ? qty * avgPrice : (parseNumericValue(item.cost_basis ?? item.total_cost) ?? 0);
                const expPnl = parseNumericValue(item.unrealized_pnl ?? item.pnl_usd ?? item.pnl);
                if (cost > 0) {
                    hasPnl = true;
                    totalCostBasis += cost;
                    totalPnlUsd += (val - cost);
                } else if (expPnl !== null) {
                    hasPnl = true;
                    totalPnlUsd += expPnl;
                }
            });

            const explicitPnl = parseNumericValue(pfObj?.total_unrealized_pnl ?? pfObj?.unrealized_pnl ?? pfObj?.total_pnl);
            const explicitPnlPct = parseNumericValue(pfObj?.total_unrealized_pnl_percentage ?? pfObj?.unrealized_pnl_percentage ?? pfObj?.total_pnl_percentage);
            if (!hasPnl && (explicitPnl !== null || explicitPnlPct !== null)) {
                hasPnl = true;
                totalPnlUsd = explicitPnl ?? 0;
            }
            const totalPnlPct = totalCostBasis > 0 ? (totalPnlUsd / totalCostBasis) * 100 : (explicitPnlPct ?? 0);

            const totalValue = (usdtBalance + cryptoValue) > 0
                ? (usdtBalance + cryptoValue)
                : (parseNumericValue(pfObj?.total_portfolio_value ?? pfObj?.portfolio_value ?? pfObj?.total_value) ?? usdtBalance);

            updateTickerBar({
                usdtBalance,
                totalValue,
                pnlUsd: totalPnlUsd,
                pnlPct: totalPnlPct,
                hasPnl,
            });
        } catch {
            // Biarkan fallback tanda '-' bila API belum aktif
        }
    }

    window.CryptoAPI = {
        getBaseUrl,
        getToken,
        setToken,
        getUser,
        setUser,
        clearAuth,
        isAuthenticated,
        getUserRole,
        isAdmin,
        request,
        extractList,
        parseNumericValue,
        extractUsdtBalance,
        normalizeCoin,
        formatUSD,
        formatCompactUSD,
        formatQuantity,
        formatDate,
        escapeHtml,
        showToast,
        initNavbar,
        initTopupModal,
        updateTickerBar,
        refreshTickerBar,
    };
})();
