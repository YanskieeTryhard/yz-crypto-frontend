document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('coin-detail-root');
    const coinParam = root.dataset.coinId;
    const urlParams = new URLSearchParams(window.location.search);
    const symbolParam = urlParams.get('symbol');

    const errorBox = document.getElementById('coin-error');
    const errorMsg = document.getElementById('coin-error-msg');
    const coinAvatar = document.getElementById('coin-avatar');
    const coinNameEl = document.getElementById('coin-name');
    const coinSymbolEl = document.getElementById('coin-symbol');
    const coinPriceEl = document.getElementById('coin-price');
    const coinChangeEl = document.getElementById('coin-change');
    const coinHighEl = document.getElementById('coin-high');
    const coinLowEl = document.getElementById('coin-low');
    const coinMcapEl = document.getElementById('coin-mcap');
    const coinVolumeEl = document.getElementById('coin-volume');
    const chartSourceLabel = document.getElementById('chart-source-label');

    const tabBuy = document.getElementById('tab-buy');
    const tabSell = document.getElementById('tab-sell');
    const balanceRowUsdt = document.getElementById('balance-row-usdt');
    const balanceRowCoin = document.getElementById('balance-row-coin');
    const tradeUsdtEl = document.getElementById('trade-usdt-balance');
    const tradeCoinEl = document.getElementById('trade-coin-balance');
    const tradeInlineUsdtHint = document.getElementById('trade-inline-usdt-hint');
    const buyRemainingBox = document.getElementById('buy-remaining-box');
    const buyRemainingUsdtEl = document.getElementById('buy-remaining-usdt');
    const buyInsufficientWarning = document.getElementById('buy-insufficient-warning');
    const tradePriceDisplay = document.getElementById('trade-price-display');
    const tradeAmountInput = document.getElementById('trade-amount');
    const tradeTotalInput = document.getElementById('trade-total');
    const tradeSubmitBtn = document.getElementById('trade-submit-btn');
    const tradeForm = document.getElementById('trade-form');
    const tradeAlert = document.getElementById('trade-alert');
    const tradeAuthNote = document.getElementById('trade-auth-note');
    const tfButtons = document.querySelectorAll('.tf-btn');
    const pctButtons = document.querySelectorAll('.pct-btn');

    let currentCoin = null;
    let tradeSide = 'buy';
    let activeTimeframe = '24h';
    let priceChart = null;
    let usdtBalance = null;
    let ownedCoinBalance = null;
    let apiHistoryPoints = null;

    function showTradeAlert(message, type = 'error') {
        tradeAlert.className = `mb-3 rounded-md border px-3 py-2 text-xs ${
            type === 'success'
                ? 'bg-[#0ECB81]/10 border-[#0ECB81]/30 text-[#0ECB81]'
                : 'bg-[#F6465D]/10 border-[#F6465D]/30 text-[#F6465D]'
        }`;
        tradeAlert.textContent = message;
        tradeAlert.classList.remove('hidden');
    }

    function updateBuyRemainingDisplay() {
        if (tradeSide !== 'buy') {
            buyRemainingBox.classList.add('hidden');
            return;
        }
        buyRemainingBox.classList.remove('hidden');

        if (usdtBalance === null) {
            buyRemainingUsdtEl.textContent = '-';
            buyRemainingUsdtEl.className = 'font-semibold text-[#848E9C] tabular-nums';
            buyInsufficientWarning.classList.add('hidden');
            return;
        }

        const total = parseFloat(tradeTotalInput.value);
        const orderCost = Number.isFinite(total) && total > 0 ? total : 0;
        const remaining = usdtBalance - orderCost;

        if (remaining < 0) {
            buyRemainingUsdtEl.textContent = `${CryptoAPI.formatUSD(remaining)} USDT`;
            buyRemainingUsdtEl.className = 'font-semibold text-[#F6465D] tabular-nums';
            buyInsufficientWarning.classList.remove('hidden');
        } else {
            buyRemainingUsdtEl.textContent = `${CryptoAPI.formatUSD(remaining)} USDT`;
            buyRemainingUsdtEl.className = 'font-semibold text-[#EAECEF] tabular-nums';
            buyInsufficientWarning.classList.add('hidden');
        }
    }

    function setTradeSide(side) {
        tradeSide = side;
        tradeAlert.classList.add('hidden');
        const symbol = currentCoin?.symbol || 'Koin';

        if (side === 'buy') {
            tabBuy.className = 'py-1.5 rounded text-xs font-semibold bg-[#0ECB81] text-[#0B0E11] transition cursor-pointer';
            tabSell.className = 'py-1.5 rounded text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] transition cursor-pointer';
            balanceRowUsdt.className = 'flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#181A20] border border-[#2B3139]';
            balanceRowCoin.className = 'flex items-center justify-between px-2 py-1 rounded';
            tradeSubmitBtn.className = 'w-full rounded-md bg-[#0ECB81] hover:bg-[#0BB974] disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2.5 text-xs font-semibold text-[#0B0E11] transition cursor-pointer';
            tradeSubmitBtn.textContent = `Beli ${symbol}`;
        } else {
            tabSell.className = 'py-1.5 rounded text-xs font-semibold bg-[#F6465D] text-white transition cursor-pointer';
            tabBuy.className = 'py-1.5 rounded text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] transition cursor-pointer';
            balanceRowUsdt.className = 'flex items-center justify-between gap-2 px-2 py-1 rounded';
            balanceRowCoin.className = 'flex items-center justify-between px-2 py-1 rounded bg-[#181A20] border border-[#2B3139]';
            tradeSubmitBtn.className = 'w-full rounded-md bg-[#F6465D] hover:bg-[#E03A50] disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2.5 text-xs font-semibold text-white transition cursor-pointer';
            tradeSubmitBtn.textContent = `Jual ${symbol}`;
        }
        updateBuyRemainingDisplay();
    }

    function extractHistorySeries(raw) {
        if (!raw || typeof raw !== 'object') return null;
        const candidates = [
            raw.prices,
            raw.history,
            raw.chart,
            raw.chart_data,
            raw.price_history,
            raw.sparkline_in_7d?.price,
            raw.sparkline,
        ];
        for (const candidate of candidates) {
            if (Array.isArray(candidate) && candidate.length >= 2) {
                return candidate.map((point, idx) => {
                    if (Array.isArray(point)) {
                        return { label: new Date(point[0]).toLocaleDateString('id-ID'), value: Number(point[1]) };
                    }
                    if (typeof point === 'object' && point !== null) {
                        return {
                            label: point.label || point.date || point.time || CryptoAPI.formatDate(point.timestamp || point.created_at) || `#${idx + 1}`,
                            value: Number(point.price ?? point.close ?? point.value ?? 0),
                        };
                    }
                    return { label: `#${idx + 1}`, value: Number(point) };
                }).filter((p) => Number.isFinite(p.value) && p.value > 0);
            }
        }
        return null;
    }

    function buildChartSeries(coin, timeframe) {
        if (apiHistoryPoints && apiHistoryPoints.length >= 2) {
            chartSourceLabel.textContent = `Data historis harga dari API (${coin.symbol})`;
            return apiHistoryPoints;
        }

        const pointCount = timeframe === '24h' ? 24 : timeframe === '7d' ? 28 : 30;
        const current = coin.price || 100;
        const pct24h = Number.isFinite(coin.change24h) ? coin.change24h / 100 : 0;
        const scaleFactor = timeframe === '24h' ? 1 : timeframe === '7d' ? 1.8 : 2.6;
        const startPrice = current / (1 + pct24h * scaleFactor || 1);

        // Deterministic wave anchored to coin symbol so chart looks realistic and consistent
        const seed = (coin.symbol || 'BTC').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
        const series = [];
        const now = Date.now();
        const stepMs = timeframe === '24h' ? 3600 * 1000 : timeframe === '7d' ? 6 * 3600 * 1000 : 24 * 3600 * 1000;

        for (let i = 0; i < pointCount; i++) {
            const progress = i / (pointCount - 1);
            const trend = startPrice + (current - startPrice) * progress;
            const wave = Math.sin((i + seed) * 0.65) * 0.015 + Math.cos((i * 1.3 + seed) * 0.4) * 0.008;
            const value = i === pointCount - 1 ? current : Math.max(0.000001, trend * (1 + wave * (1 - progress * 0.5)));

            const pointDate = new Date(now - (pointCount - 1 - i) * stepMs);
            const label = timeframe === '24h'
                ? pointDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
                : pointDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });

            series.push({ label, value });
        }

        chartSourceLabel.textContent = `Simulasi pergerakan harga berdasarkan harga live API (${timeframe.toUpperCase()})`;
        return series;
    }

    function renderChart(coin, timeframe) {
        const ctx = document.getElementById('price-chart').getContext('2d');
        const series = buildChartSeries(coin, timeframe);
        const isPositive = coin.change24h >= 0;
        const strokeColor = isPositive ? '#0ECB81' : '#F6465D';

        const gradient = ctx.createLinearGradient(0, 0, 0, 320);
        gradient.addColorStop(0, isPositive ? 'rgba(14, 203, 129, 0.16)' : 'rgba(246, 70, 93, 0.16)');
        gradient.addColorStop(1, 'rgba(24, 26, 32, 0)');

        if (priceChart) {
            priceChart.destroy();
        }

        priceChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: series.map((s) => s.label),
                datasets: [{
                    label: `${coin.symbol} (USD)`,
                    data: series.map((s) => s.value),
                    borderColor: strokeColor,
                    backgroundColor: gradient,
                    borderWidth: 2,
                    fill: true,
                    tension: 0.25,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    pointHoverBackgroundColor: strokeColor,
                    pointHoverBorderColor: '#181A20',
                    pointHoverBorderWidth: 2,
                }],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#0B0E11',
                        titleColor: '#848E9C',
                        bodyColor: '#EAECEF',
                        borderColor: '#2B3139',
                        borderWidth: 1,
                        padding: 8,
                        callbacks: {
                            label: (context) => `Harga: ${CryptoAPI.formatUSD(context.parsed.y)}`,
                        },
                    },
                },
                scales: {
                    x: {
                        grid: { color: '#2B3139', drawBorder: false },
                        ticks: { color: '#848E9C', maxTicksLimit: 7, font: { size: 11, family: 'Inter' } },
                    },
                    y: {
                        position: 'right',
                        grid: { color: '#2B3139', drawBorder: false },
                        ticks: {
                            color: '#848E9C',
                            font: { size: 11, family: 'Inter' },
                            callback: (val) => CryptoAPI.formatUSD(val),
                        },
                    },
                },
            },
        });
    }

    function renderCoinHeader(coin) {
        document.title = `${coin.name} (${coin.symbol}) — YZ Cryptocurrency`;
        coinNameEl.textContent = coin.name;
        coinSymbolEl.textContent = coin.symbol;
        coinPriceEl.textContent = CryptoAPI.formatUSD(coin.price);
        tradePriceDisplay.value = CryptoAPI.formatUSD(coin.price);

        document.querySelectorAll('.trade-coin-symbol').forEach((el) => {
            el.textContent = coin.symbol;
        });

        if (coin.image) {
            coinAvatar.innerHTML = `<img src="${CryptoAPI.escapeHtml(coin.image)}" alt="${CryptoAPI.escapeHtml(coin.symbol)}" class="w-full h-full rounded-full object-cover">`;
        } else {
            coinAvatar.textContent = coin.symbol.slice(0, 3) || '?';
        }

        const isPos = coin.change24h >= 0;
        coinChangeEl.className = `text-xs font-semibold tabular-nums ${isPos ? 'text-[#0ECB81]' : 'text-[#F6465D]'}`;
        coinChangeEl.textContent = `${isPos ? '+' : '-'}${Math.abs(coin.change24h).toFixed(2)}%`;

        coinHighEl.textContent = coin.high24h > 0 ? CryptoAPI.formatUSD(coin.high24h) : '-';
        coinLowEl.textContent = coin.low24h > 0 ? CryptoAPI.formatUSD(coin.low24h) : '-';
        coinMcapEl.textContent = CryptoAPI.formatCompactUSD(coin.marketCap);
        coinVolumeEl.textContent = CryptoAPI.formatCompactUSD(coin.volume24h);

        setTradeSide(tradeSide);
    }

    async function loadUserPortfolioBalances() {
        if (!CryptoAPI.isAuthenticated()) {
            usdtBalance = null;
            ownedCoinBalance = null;
            tradeUsdtEl.textContent = 'Login diperlukan';
            tradeCoinEl.textContent = 'Login diperlukan';
            tradeInlineUsdtHint.textContent = '';
            tradeAuthNote.classList.remove('hidden');
            updateBuyRemainingDisplay();
            return;
        }

        tradeAuthNote.classList.add('hidden');
        try {
            const portfolio = await CryptoAPI.request('/api/portfolio');
            let extractedUsdt = CryptoAPI.extractUsdtBalance(portfolio);

            if (extractedUsdt === null) {
                try {
                    const userRes = await CryptoAPI.request('/api/user');
                    extractedUsdt = CryptoAPI.extractUsdtBalance(userRes);
                } catch {
                    // Abaikan bila endpoint /api/user tidak tersedia
                }
            }

            usdtBalance = extractedUsdt ?? 0;
            const formattedUsdt = `${CryptoAPI.formatUSD(usdtBalance)} USDT`;
            tradeUsdtEl.textContent = formattedUsdt;
            tradeInlineUsdtHint.textContent = `Saldo: ${formattedUsdt}`;

            const holdings = CryptoAPI.extractList(portfolio, ['holdings', 'assets', 'coins', 'wallets', 'positions', 'portfolio', 'data']);
            const matched = holdings.find((item) => {
                const sym = String(item.coin_symbol ?? item.symbol ?? item.coin?.symbol ?? '').toUpperCase();
                const cid = String(item.coin_id ?? item.coin?.id ?? item.id ?? '');
                return (
                    (currentCoin && sym && sym === currentCoin.symbol) ||
                    (currentCoin && cid && cid === String(currentCoin.coinId))
                );
            });

            ownedCoinBalance = CryptoAPI.parseNumericValue(matched?.amount ?? matched?.quantity ?? matched?.balance) ?? 0;
            tradeCoinEl.textContent = `${CryptoAPI.formatQuantity(ownedCoinBalance)} ${currentCoin?.symbol || ''}`;
            updateBuyRemainingDisplay();
        } catch {
            usdtBalance = null;
            ownedCoinBalance = null;
            tradeUsdtEl.textContent = '-';
            tradeCoinEl.textContent = '-';
            tradeInlineUsdtHint.textContent = '';
            updateBuyRemainingDisplay();
        }
    }

    async function loadCoinDetail() {
        errorBox.classList.add('hidden');
        try {
            let coinRaw = null;
            try {
                const detailRes = await CryptoAPI.request(`/api/market/${encodeURIComponent(coinParam)}`);
                coinRaw = detailRes?.data && !Array.isArray(detailRes.data) ? detailRes.data : detailRes?.coin || detailRes;
                if (Array.isArray(coinRaw)) {
                    coinRaw = coinRaw[0] || null;
                }
            } catch {
                // Fallback ke daftar /api/market bila endpoint detail tunggal belum tersedia
            }

            if (!coinRaw) {
                const marketRes = await CryptoAPI.request('/api/market');
                const list = CryptoAPI.extractList(marketRes, ['data', 'coins', 'market', 'markets', 'items']);
                const targetLower = String(coinParam).toLowerCase();
                const symbolLower = String(symbolParam || '').toLowerCase();

                coinRaw = list.find((item) => {
                    const c = CryptoAPI.normalizeCoin(item);
                    return (
                        String(c.id).toLowerCase() === targetLower ||
                        String(c.coinId).toLowerCase() === targetLower ||
                        c.symbol.toLowerCase() === targetLower ||
                        (symbolLower && c.symbol.toLowerCase() === symbolLower)
                    );
                });
            }

            if (!coinRaw) {
                throw new Error(`Aset kripto "${coinParam}" tidak ditemukan di /api/market.`);
            }

            currentCoin = CryptoAPI.normalizeCoin(coinRaw);
            apiHistoryPoints = extractHistorySeries(coinRaw);

            renderCoinHeader(currentCoin);
            renderChart(currentCoin, activeTimeframe);
            await loadUserPortfolioBalances();
        } catch (err) {
            errorMsg.textContent = err.message;
            errorBox.classList.remove('hidden');
        }
    }

    tabBuy.addEventListener('click', () => setTradeSide('buy'));
    tabSell.addEventListener('click', () => setTradeSide('sell'));

    tfButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            activeTimeframe = btn.dataset.tf;
            tfButtons.forEach((b) => {
                b.className = b.dataset.tf === activeTimeframe
                    ? 'tf-btn px-2.5 py-1 rounded text-xs font-medium bg-[#2B3139] text-[#EAECEF] cursor-pointer transition'
                    : 'tf-btn px-2.5 py-1 rounded text-xs font-medium text-[#848E9C] hover:text-[#EAECEF] cursor-pointer transition';
            });
            if (currentCoin) {
                renderChart(currentCoin, activeTimeframe);
            }
        });
    });

    tradeAmountInput.addEventListener('input', () => {
        if (!currentCoin || currentCoin.price <= 0) return;
        const qty = parseFloat(tradeAmountInput.value);
        tradeTotalInput.value = Number.isFinite(qty) && qty > 0 ? (qty * currentCoin.price).toFixed(2) : '';
        updateBuyRemainingDisplay();
    });

    tradeTotalInput.addEventListener('input', () => {
        if (!currentCoin || currentCoin.price <= 0) return;
        const total = parseFloat(tradeTotalInput.value);
        tradeAmountInput.value = Number.isFinite(total) && total > 0 ? (total / currentCoin.price).toFixed(6) : '';
        updateBuyRemainingDisplay();
    });

    pctButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            if (!currentCoin || currentCoin.price <= 0) return;
            const pct = parseFloat(btn.dataset.pct);

            if (tradeSide === 'buy') {
                if (usdtBalance === null || usdtBalance <= 0) {
                    CryptoAPI.showToast('Saldo USDT tidak mencukupi atau belum login.', 'info');
                    return;
                }
                const targetUsd = usdtBalance * pct;
                const qty = targetUsd / currentCoin.price;
                tradeTotalInput.value = targetUsd.toFixed(2);
                tradeAmountInput.value = qty.toFixed(6);
            } else {
                if (ownedCoinBalance === null || ownedCoinBalance <= 0) {
                    CryptoAPI.showToast(`Anda belum memiliki saldo ${currentCoin.symbol}.`, 'info');
                    return;
                }
                const qty = ownedCoinBalance * pct;
                tradeAmountInput.value = qty.toFixed(6);
                tradeTotalInput.value = (qty * currentCoin.price).toFixed(2);
            }
            updateBuyRemainingDisplay();
        });
    });

    tradeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        tradeAlert.classList.add('hidden');

        if (!CryptoAPI.isAuthenticated()) {
            CryptoAPI.showToast('Silakan masuk terlebih dahulu untuk melakukan transaksi.', 'info');
            setTimeout(() => { window.location.href = '/login'; }, 800);
            return;
        }

        if (!currentCoin) return;

        const qty = parseFloat(tradeAmountInput.value);
        if (!Number.isFinite(qty) || qty <= 0) {
            showTradeAlert('Masukkan jumlah koin yang valid (> 0).');
            return;
        }

        const estimatedTotal = qty * currentCoin.price;
        if (tradeSide === 'buy' && usdtBalance !== null && estimatedTotal > usdtBalance + 1e-8) {
            showTradeAlert(`Saldo USDT tidak mencukupi. Sisa saldo Anda: ${CryptoAPI.formatUSD(usdtBalance)} USDT.`);
            return;
        }
        if (tradeSide === 'sell' && ownedCoinBalance !== null && qty > ownedCoinBalance + 1e-8) {
            showTradeAlert(`Saldo ${currentCoin.symbol} tidak mencukupi. Dimiliki: ${CryptoAPI.formatQuantity(ownedCoinBalance)} ${currentCoin.symbol}.`);
            return;
        }

        const endpoint = tradeSide === 'buy' ? '/api/trade/buy' : '/api/trade/sell';
        const rawTotal = parseFloat(tradeTotalInput.value);
        const totalUsdt = Number.isFinite(rawTotal) && rawTotal > 0
            ? Number(rawTotal.toFixed(8))
            : Number(estimatedTotal.toFixed(8));

        tradeSubmitBtn.disabled = true;
        tradeSubmitBtn.textContent = 'Memproses Order...';

        try {
            const res = await CryptoAPI.request(endpoint, {
                method: 'POST',
                body: {
                    coin_id: currentCoin.coinId,
                    coin_symbol: currentCoin.symbol,
                    symbol: currentCoin.symbol,
                    coin_name: currentCoin.name,
                    amount: qty,
                    quantity: qty,
                    total_usdt: totalUsdt,
                    price: currentCoin.price,
                },
                redirectOn401: true,
            });

            const actionLabel = tradeSide === 'buy' ? 'Pembelian' : 'Penjualan';
            const successMsg = res?.message || `${actionLabel} ${CryptoAPI.formatQuantity(qty)} ${currentCoin.symbol} berhasil!`;
            showTradeAlert(successMsg, 'success');
            CryptoAPI.showToast(successMsg, 'success');

            tradeAmountInput.value = '';
            tradeTotalInput.value = '';
            await loadUserPortfolioBalances();
            CryptoAPI.refreshTickerBar();
        } catch (err) {
            showTradeAlert(err.message || 'Transaksi gagal diproses.');
            CryptoAPI.showToast(err.message || 'Transaksi gagal.', 'error');
        } finally {
            tradeSubmitBtn.disabled = false;
            setTradeSide(tradeSide);
        }
    });

    window.addEventListener('crypto:topup-success', (e) => {
        const { response, amount } = e.detail || {};
        const updatedUsdt = CryptoAPI.extractUsdtBalance(response);
        if (updatedUsdt !== null) {
            usdtBalance = updatedUsdt;
        } else if (Number.isFinite(amount)) {
            usdtBalance = (usdtBalance ?? 0) + amount;
        }
        if (usdtBalance !== null) {
            const formattedUsdt = `${CryptoAPI.formatUSD(usdtBalance)} USDT`;
            tradeUsdtEl.textContent = formattedUsdt;
            tradeInlineUsdtHint.textContent = `Saldo: ${formattedUsdt}`;
        }
        updateBuyRemainingDisplay();
        loadUserPortfolioBalances();
    });

    loadCoinDetail();
});
