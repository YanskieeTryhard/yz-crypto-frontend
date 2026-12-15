document.addEventListener('DOMContentLoaded', () => {
    const tbody = document.getElementById('market-table-body');
    const searchInput = document.getElementById('market-search');
    const sortSelect = document.getElementById('market-sort');
    const refreshBtn = document.getElementById('refresh-market-btn');
    const refreshIcon = document.getElementById('refresh-icon');
    const retryBtn = document.getElementById('retry-market-btn');
    const errorBox = document.getElementById('market-error');
    const errorMsg = document.getElementById('market-error-msg');
    const lastUpdatedEl = document.getElementById('market-last-updated');
    const tabButtons = document.querySelectorAll('.market-tab');
    const tabWatchlistBadge = document.getElementById('tab-watchlist-badge');

    const chartCoinSelect = document.getElementById('market-chart-coin-select');
    const chartAvatarEl = document.getElementById('market-chart-avatar');
    const chartPriceEl = document.getElementById('market-chart-price');
    const chartRangeChangeEl = document.getElementById('market-chart-range-change');
    const chartLiveBadgeEl = document.getElementById('market-chart-live-badge');
    const chartSourceEl = document.getElementById('market-chart-source');
    const chartOhlcEl = document.getElementById('market-chart-ohlc');
    const chartContainerEl = document.getElementById('market-candlestick-container');
    const chartTfButtons = document.querySelectorAll('.market-tf-btn');
    const chartTypeButtons = document.querySelectorAll('.market-chart-type-btn');

    let allCoins = [];
    let watchlistMap = new Map();
    let activeTab = 'all';
    let selectedChartCoinId = null;
    let activeChartRange = '1w';
    let activeChartType = 'candlestick';

    let marketChart = (chartContainerEl && window.CryptoCandlestickChart)
        ? window.CryptoCandlestickChart.create({
            container: chartContainerEl,
            ohlcReadoutEl: chartOhlcEl,
            sourceLabelEl: chartSourceEl,
            rangeChangeEl: chartRangeChangeEl,
            liveBadgeEl: chartLiveBadgeEl,
            priceEl: chartPriceEl,
            initialRange: activeChartRange,
            initialType: activeChartType,
        })
        : null;

    function getOrCreateMarketChart() {
        if (!marketChart && chartContainerEl && window.CryptoCandlestickChart) {
            marketChart = window.CryptoCandlestickChart.create({
                container: chartContainerEl,
                ohlcReadoutEl: chartOhlcEl,
                sourceLabelEl: chartSourceEl,
                rangeChangeEl: chartRangeChangeEl,
                liveBadgeEl: chartLiveBadgeEl,
                priceEl: chartPriceEl,
                initialRange: activeChartRange,
                initialType: activeChartType,
            });
        }
        return marketChart;
    }

    function syncChartCoinSelector() {
        if (!chartCoinSelect || allCoins.length === 0) return;
        const prev = selectedChartCoinId || chartCoinSelect.value;
        chartCoinSelect.innerHTML = allCoins.map((coin) => (
            `<option value="${CryptoAPI.escapeHtml(String(coin.id))}">${CryptoAPI.escapeHtml(coin.name)} (${CryptoAPI.escapeHtml(coin.symbol)})</option>`
        )).join('');

        const matched = allCoins.find((c) => String(c.id) === String(prev)) || allCoins[0];
        selectedChartCoinId = String(matched.id);
        chartCoinSelect.value = selectedChartCoinId;
    }

    function loadSelectedMarketChart(coinOrId = null) {
        if (allCoins.length === 0) return;
        const targetId = coinOrId ? String(coinOrId) : (selectedChartCoinId || String(allCoins[0].id));
        const coin = allCoins.find((c) => String(c.id) === targetId) || allCoins[0];
        if (!coin) return;

        selectedChartCoinId = String(coin.id);
        if (chartCoinSelect) {
            chartCoinSelect.value = selectedChartCoinId;
        }
        if (chartPriceEl) {
            chartPriceEl.textContent = CryptoAPI.formatUSD(coin.price);
        }
        if (chartAvatarEl) {
            chartAvatarEl.innerHTML = coin.image
                ? `<img src="${CryptoAPI.escapeHtml(coin.image)}" alt="${CryptoAPI.escapeHtml(coin.symbol)}" class="w-full h-full rounded-full object-cover">`
                : CryptoAPI.escapeHtml(coin.symbol.slice(0, 3) || '?');
        }

        const chartInstance = getOrCreateMarketChart();
        if (!chartInstance) {
            if (chartSourceEl) {
                chartSourceEl.textContent = 'Komponen grafik belum siap. Silakan muat ulang halaman (Ctrl+F5).';
            }
            return;
        }
        chartInstance.load(coin, activeChartRange, activeChartType);
    }

    function getCoinKeys(coin) {
        return [
            String(coin.id ?? '').toLowerCase(),
            String(coin.coinId ?? '').toLowerCase(),
            String(coin.symbol ?? '').toLowerCase(),
        ].filter(Boolean);
    }

    function findWatchlistEntry(coin) {
        for (const key of getCoinKeys(coin)) {
            if (watchlistMap.has(key)) {
                return watchlistMap.get(key);
            }
        }
        return null;
    }

    function updateWatchlistStats() {
        const uniqueEntries = new Set();
        watchlistMap.forEach((entry) => uniqueEntries.add(entry.keyId));
        tabWatchlistBadge.textContent = String(uniqueEntries.size);
    }

    function getFilteredCoins() {
        const query = searchInput.value.trim().toLowerCase();
        const sortBy = sortSelect.value;

        let list = allCoins.filter((coin) => {
            if (activeTab === 'watchlist' && !findWatchlistEntry(coin)) {
                return false;
            }
            if (!query) return true;
            return (
                coin.name.toLowerCase().includes(query) ||
                coin.symbol.toLowerCase().includes(query)
            );
        });

        if (sortBy === 'price_desc') {
            list.sort((a, b) => b.price - a.price);
        } else if (sortBy === 'price_asc') {
            list.sort((a, b) => a.price - b.price);
        } else if (sortBy === 'change_desc') {
            list.sort((a, b) => b.change24h - a.change24h);
        } else if (sortBy === 'change_asc') {
            list.sort((a, b) => a.change24h - b.change24h);
        } else if (sortBy === 'name_asc') {
            list.sort((a, b) => a.name.localeCompare(b.name));
        }

        return list;
    }

    function renderTable() {
        const coins = getFilteredCoins();

        if (coins.length === 0) {
            const emptyMsg = activeTab === 'watchlist'
                ? (CryptoAPI.isAuthenticated()
                    ? 'Watchlist Anda masih kosong atau tidak ada yang cocok dengan pencarian.'
                    : 'Silakan masuk terlebih dahulu untuk melihat daftar Watchlist Anda.')
                : 'Tidak ada aset kripto yang cocok dengan kata kunci pencarian.';

            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="py-10 px-4 text-center text-xs text-[#848E9C]">
                        <p class="text-[#B7BDC6]">${CryptoAPI.escapeHtml(emptyMsg)}</p>
                        ${activeTab === 'watchlist' && !CryptoAPI.isAuthenticated()
                            ? '<a href="/login" class="inline-block mt-3 px-3.5 py-1.5 rounded-md bg-[#2B3139] hover:bg-[#363D47] text-[#EAECEF] font-medium text-xs transition">Masuk</a>'
                            : ''}
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = coins.map((coin, index) => {
            const isPositive = coin.change24h >= 0;
            const changeClass = isPositive ? 'text-[#0ECB81]' : 'text-[#F6465D]';
            const sign = isPositive ? '+' : '-';
            const inWatchlist = Boolean(findWatchlistEntry(coin));
            const detailUrl = `/coins/${encodeURIComponent(coin.id)}?symbol=${encodeURIComponent(coin.symbol)}`;

            const avatarHtml = coin.image
                ? `<img src="${CryptoAPI.escapeHtml(coin.image)}" alt="${CryptoAPI.escapeHtml(coin.symbol)}" class="w-7 h-7 rounded-full object-cover bg-[#0B0E11] border border-[#2B3139] shrink-0">`
                : `<div class="w-7 h-7 rounded-full bg-[#2B3139] flex items-center justify-center text-[11px] font-semibold text-[#EAECEF] shrink-0">${CryptoAPI.escapeHtml(coin.symbol.slice(0, 3) || '?')}</div>`;

            return `
                <tr class="hover:bg-[#1E2329] transition group">
                    <td class="py-2.5 pl-4 pr-2 text-xs text-[#848E9C] tabular-nums">${coin.rank > 0 ? coin.rank : index + 1}</td>
                    <td class="py-2.5 px-3">
                        <a href="${detailUrl}" class="flex items-center gap-2.5">
                            ${avatarHtml}
                            <div class="flex items-baseline gap-1.5">
                                <span class="font-medium text-[#EAECEF] group-hover:text-white transition">${CryptoAPI.escapeHtml(coin.name)}</span>
                                <span class="text-xs text-[#848E9C]">${CryptoAPI.escapeHtml(coin.symbol)}</span>
                            </div>
                        </a>
                    </td>
                    <td class="py-2.5 px-3 text-right font-medium text-[#EAECEF] tabular-nums">
                        ${CryptoAPI.formatUSD(coin.price)}
                    </td>
                    <td class="py-2.5 px-3 text-right font-medium tabular-nums ${changeClass}">
                        ${sign}${Math.abs(coin.change24h).toFixed(2)}%
                    </td>
                    <td class="py-2.5 px-3 text-right text-xs text-[#B7BDC6] tabular-nums hidden md:table-cell">
                        ${CryptoAPI.formatCompactUSD(coin.marketCap)}
                    </td>
                    <td class="py-2.5 px-3 text-right text-xs text-[#848E9C] tabular-nums hidden lg:table-cell">
                        ${CryptoAPI.formatCompactUSD(coin.volume24h)}
                    </td>
                    <td class="py-2.5 pl-3 pr-4 text-right">
                        <div class="inline-flex items-center justify-end gap-1.5">
                            <button type="button"
                                    data-chart-coin="${CryptoAPI.escapeHtml(coin.id)}"
                                    class="chart-coin-btn h-7 inline-flex items-center gap-1 px-2.5 rounded-md border border-[#2B3139] bg-[#0B0E11] hover:bg-[#2B3139] text-[#B7BDC6] hover:text-[#EAECEF] text-xs font-medium transition cursor-pointer">
                                Chart
                            </button>
                            <button type="button"
                                    data-coin-id="${CryptoAPI.escapeHtml(coin.id)}"
                                    class="watchlist-btn h-7 inline-flex items-center gap-1 px-2.5 rounded-md border text-xs font-medium transition cursor-pointer ${
                                        inWatchlist
                                            ? 'bg-[#2B3139] border-[#363D47] text-[#EAECEF] hover:bg-[#363D47]'
                                            : 'bg-transparent border-[#2B3139] text-[#848E9C] hover:text-[#EAECEF] hover:bg-[#2B3139]'
                                    }">
                                <svg class="w-3.5 h-3.5" fill="${inWatchlist ? 'currentColor' : 'none'}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                                </svg>
                                <span class="hidden sm:inline">${inWatchlist ? 'Watchlist' : '+ Watchlist'}</span>
                            </button>
                            <a href="${detailUrl}"
                               class="h-7 inline-flex items-center px-2.5 rounded-md bg-[#2B3139] hover:bg-[#363D47] border border-[#2B3139] text-[#EAECEF] text-xs font-medium transition">
                                Trade
                            </a>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function fetchWatchlist() {
        watchlistMap.clear();
        if (!CryptoAPI.isAuthenticated()) {
            updateWatchlistStats();
            return;
        }
        try {
            const res = await CryptoAPI.request('/api/watchlist');
            const items = CryptoAPI.extractList(res, ['watchlist', 'data', 'items', 'coins']);
            items.forEach((item, idx) => {
                const normalized = CryptoAPI.normalizeCoin(item);
                const watchlistId = item.id ?? item.watchlist_id ?? normalized.coinId ?? idx;
                const entry = {
                    keyId: String(watchlistId),
                    watchlistId,
                    coinId: item.coin_id ?? normalized.coinId,
                    symbol: normalized.symbol,
                };
                if (entry.coinId) watchlistMap.set(String(entry.coinId).toLowerCase(), entry);
                if (entry.symbol) watchlistMap.set(String(entry.symbol).toLowerCase(), entry);
                if (item.id !== undefined) watchlistMap.set(String(item.id).toLowerCase(), entry);
            });
        } catch {
            // Abaikan bila endpoint watchlist belum tersedia atau token kadaluarsa
        } finally {
            updateWatchlistStats();
        }
    }

    async function fetchMarket() {
        errorBox.classList.add('hidden');
        refreshIcon.classList.add('animate-spin');

        try {
            const [marketRes] = await Promise.all([
                CryptoAPI.request('/api/market'),
                fetchWatchlist(),
            ]);

            const rawList = CryptoAPI.extractList(marketRes, ['data', 'coins', 'market', 'markets', 'items']);
            allCoins = rawList.map((item) => CryptoAPI.normalizeCoin(item));

            syncChartCoinSelector();
            loadSelectedMarketChart(selectedChartCoinId);
            renderTable();

            const now = new Date();
            lastUpdatedEl.textContent = `Update ${now.toLocaleTimeString('id-ID')}`;
        } catch (err) {
            errorMsg.textContent = err.message;
            errorBox.classList.remove('hidden');
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="py-10 text-center text-[#848E9C] text-xs">
                        Data market tidak tersedia saat ini.
                    </td>
                </tr>
            `;
        } finally {
            refreshIcon.classList.remove('animate-spin');
        }
    }

    async function toggleWatchlist(coinId, buttonEl) {
        if (!CryptoAPI.isAuthenticated()) {
            CryptoAPI.showToast('Silakan masuk terlebih dahulu untuk menambahkan ke Watchlist.', 'info');
            setTimeout(() => { window.location.href = '/login'; }, 800);
            return;
        }

        const coin = allCoins.find((c) => String(c.id) === String(coinId));
        if (!coin) return;

        const existing = findWatchlistEntry(coin);
        buttonEl.disabled = true;

        try {
            if (existing) {
                const deleteId = existing.watchlistId ?? existing.coinId ?? coin.id;
                await CryptoAPI.request(`/api/watchlist/${encodeURIComponent(deleteId)}`, {
                    method: 'DELETE',
                    redirectOn401: true,
                });
                CryptoAPI.showToast(`${coin.symbol} dihapus dari Watchlist.`, 'info');
            } else {
                await CryptoAPI.request('/api/watchlist', {
                    method: 'POST',
                    body: {
                        coin_id: coin.coinId,
                        coin_symbol: coin.symbol,
                        symbol: coin.symbol,
                        coin_name: coin.name,
                        name: coin.name,
                    },
                    redirectOn401: true,
                });
                CryptoAPI.showToast(`${coin.symbol} ditambahkan ke Watchlist.`, 'success');
            }
            await fetchWatchlist();
            renderTable();
        } catch (err) {
            CryptoAPI.showToast(err.message || 'Gagal memperbarui Watchlist.', 'error');
        } finally {
            buttonEl.disabled = false;
        }
    }

    tbody.addEventListener('click', (e) => {
        const chartBtn = e.target.closest('.chart-coin-btn');
        if (chartBtn) {
            loadSelectedMarketChart(chartBtn.dataset.chartCoin);
            document.getElementById('market-chart-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
        }
        const btn = e.target.closest('.watchlist-btn');
        if (!btn) return;
        toggleWatchlist(btn.dataset.coinId, btn);
    });

    chartCoinSelect?.addEventListener('change', () => {
        loadSelectedMarketChart(chartCoinSelect.value);
    });

    chartTfButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            activeChartRange = btn.dataset.marketTf || '1w';
            chartTfButtons.forEach((b) => {
                const isActive = b.dataset.marketTf === activeChartRange;
                b.className = isActive
                    ? 'market-tf-btn px-2.5 py-1 rounded text-[11px] font-semibold bg-[#2B3139] text-[#EAECEF] cursor-pointer transition'
                    : 'market-tf-btn px-2.5 py-1 rounded text-[11px] font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer transition';
            });
            loadSelectedMarketChart(selectedChartCoinId);
        });
    });

    chartTypeButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            activeChartType = btn.dataset.marketChartType || 'candlestick';
            chartTypeButtons.forEach((b) => {
                const isActive = b.dataset.marketChartType === activeChartType;
                b.className = isActive
                    ? 'market-chart-type-btn px-2.5 py-1 rounded text-[11px] font-semibold bg-[#2B3139] text-[#EAECEF] cursor-pointer transition'
                    : 'market-chart-type-btn px-2.5 py-1 rounded text-[11px] font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer transition';
            });
            getOrCreateMarketChart()?.setType(activeChartType);
        });
    });

    tabButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            activeTab = btn.dataset.tab;
            tabButtons.forEach((other) => {
                const isActive = other.dataset.tab === activeTab;
                other.className = isActive
                    ? 'market-tab h-8 px-3 rounded-md text-xs font-semibold bg-[#2B3139] text-[#EAECEF] border border-[#363D47] transition cursor-pointer'
                    : 'market-tab h-8 px-3 rounded-md text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] hover:bg-[#1E2329] border border-transparent transition cursor-pointer';
            });
            renderTable();
        });
    });

    searchInput.addEventListener('input', renderTable);
    sortSelect.addEventListener('change', renderTable);
    refreshBtn.addEventListener('click', fetchMarket);
    retryBtn.addEventListener('click', fetchMarket);

    fetchMarket();
});
