document.addEventListener('DOMContentLoaded', () => {
    const guestBox = document.getElementById('portfolio-guest');
    const contentBox = document.getElementById('portfolio-content');
    const errorBox = document.getElementById('portfolio-error');
    const errorMsg = document.getElementById('portfolio-error-msg');
    const refreshBtn = document.getElementById('refresh-portfolio-btn');
    const refreshIcon = document.getElementById('portfolio-refresh-icon');
    const autoRefreshToggle = document.getElementById('portfolio-auto-refresh-toggle');
    const lastUpdatedEl = document.getElementById('portfolio-last-updated');

    const cryptoValEl = document.getElementById('pf-crypto-value');
    const assetCountEl = document.getElementById('pf-asset-count');

    const holdingsTbody = document.getElementById('holdings-table-body');
    const txTbody = document.getElementById('transactions-table-body');
    const txTypeFilter = document.getElementById('tx-type-filter');
    const txSearch = document.getElementById('tx-search');
    const previewPdfBtn = document.getElementById('preview-pdf-btn');
    const previewPdfIcon = document.getElementById('preview-pdf-icon');
    const previewPdfSpinner = document.getElementById('preview-pdf-spinner');
    const previewPdfLabel = document.getElementById('preview-pdf-label');
    const exportPdfBtn = document.getElementById('export-pdf-btn');
    const exportPdfIcon = document.getElementById('export-pdf-icon');
    const exportPdfSpinner = document.getElementById('export-pdf-spinner');
    const exportPdfLabel = document.getElementById('export-pdf-label');

    const pdfPreviewModal = document.getElementById('pdf-preview-modal');
    const pdfPreviewFrame = document.getElementById('pdf-preview-frame');
    const pdfPreviewNewTabBtn = document.getElementById('pdf-preview-newtab');
    const pdfPreviewDownloadBtn = document.getElementById('pdf-preview-download');
    const pdfPreviewCloseBtn = document.getElementById('pdf-preview-close');

    const PDF_DOWNLOAD_FILENAME = 'Laporan_Transaksi_YZ_Cryptocurrency.pdf';
    const AUTO_REFRESH_INTERVAL_MS = 30000;
    let autoRefreshTimer = null;
    let isLoadingPortfolio = false;
    let previewObjectUrl = null;
    let allTransactions = [];
    let currentUsdtBalance = 0;
    let currentTotalCryptoValue = 0;
    let currentPnlState = { pnlUsd: 0, pnlPct: 0, hasPnl: false };

    function formatSignedUsd(value) {
        const num = Number(value || 0);
        const sign = num < 0 ? '-' : '+';
        return `${sign}${CryptoAPI.formatUSD(Math.abs(num))}`;
    }

    function formatSignedPct(value) {
        const num = Number(value || 0);
        const sign = num < 0 ? '-' : '+';
        return `${sign}${Math.abs(num).toFixed(2)}%`;
    }

    function getPnLState(pnlUsd, pnlPct) {
        const isLoss = pnlUsd < -1e-9 || (Math.abs(pnlUsd) <= 1e-9 && pnlPct < -1e-9);
        return {
            isLoss,
            usdText: formatSignedUsd(pnlUsd),
            pctText: formatSignedPct(pnlPct),
            textClass: isLoss ? 'text-[#F6465D]' : 'text-[#0ECB81]',
        };
    }

    function normalizeHoldings(rawList, marketMap) {
        return rawList
            .map((item) => {
                const coinMeta = item.coin || item.market || {};
                const symbol = String(item.coin_symbol ?? item.symbol ?? coinMeta.symbol ?? '').toUpperCase();
                const coinId = item.coin_id ?? coinMeta.id ?? item.id ?? symbol.toLowerCase();
                const marketCoin =
                    marketMap.get(symbol.toLowerCase()) ||
                    marketMap.get(String(coinId).toLowerCase()) ||
                    null;

                const name = String(item.coin_name ?? item.name ?? coinMeta.name ?? marketCoin?.name ?? (symbol || 'Unknown'));
                const quantity = CryptoAPI.parseNumericValue(item.amount ?? item.quantity ?? item.balance ?? item.total_amount) ?? 0;
                const avgPrice = CryptoAPI.parseNumericValue(
                    item.average_buy_price ?? item.avg_buy_price ?? item.average_price ?? item.avg_price ?? item.buy_price ?? item.price_buy
                ) ?? 0;
                const currentPrice = CryptoAPI.parseNumericValue(
                    (marketCoin && marketCoin.price > 0 ? marketCoin.price : null) ??
                    item.current_price ??
                    coinMeta.current_price ??
                    coinMeta.price ??
                    item.market_price ??
                    item.price
                ) ?? 0;

                const explicitValue = CryptoAPI.parseNumericValue(
                    item.current_value ?? item.asset_value ?? item.estimated_value ?? item.value ?? item.total_value
                );
                const estimatedValue = currentPrice > 0
                    ? quantity * currentPrice
                    : (explicitValue ?? 0);

                const explicitCostBasis = CryptoAPI.parseNumericValue(
                    item.cost_basis ?? item.total_cost ?? item.invested_amount ?? item.total_buy
                );
                const costBasis = avgPrice > 0 ? quantity * avgPrice : (explicitCostBasis ?? 0);

                const explicitPnlUsd = CryptoAPI.parseNumericValue(
                    item.unrealized_pnl ?? item.pnl_usd ?? item.pnl ?? item.profit_loss
                );
                const explicitPnlPct = CryptoAPI.parseNumericValue(
                    item.unrealized_pnl_percentage ?? item.pnl_percentage ?? item.pnl_percent ?? item.profit_loss_percentage
                );

                const hasCostBasis = costBasis > 0 && estimatedValue >= 0;
                const pnlUsd = hasCostBasis ? (estimatedValue - costBasis) : (explicitPnlUsd ?? 0);
                const pnlPct = hasCostBasis
                    ? ((estimatedValue - costBasis) / costBasis) * 100
                    : (explicitPnlPct ?? 0);
                const hasPnl = hasCostBasis || explicitPnlUsd !== null || explicitPnlPct !== null;

                return {
                    id: coinId,
                    symbol: symbol || marketCoin?.symbol || '-',
                    name,
                    image: coinMeta.image ?? marketCoin?.image ?? item.image ?? null,
                    quantity,
                    avgPrice,
                    currentPrice,
                    estimatedValue,
                    costBasis,
                    pnlUsd,
                    pnlPct,
                    hasPnl,
                };
            })
            .filter((h) => h.quantity > 0);
    }

    function normalizeTransactions(rawList) {
        return rawList.map((tx) => {
            const coinMeta = tx.coin || tx.market || {};
            const typeRaw = String(tx.type ?? tx.side ?? tx.action ?? 'BUY').toUpperCase();
            const type = typeRaw.includes('SELL') || typeRaw.includes('JUAL') ? 'SELL' : 'BUY';
            const symbol = String(tx.coin_symbol ?? tx.symbol ?? coinMeta.symbol ?? '-').toUpperCase();
            const name = String(tx.coin_name ?? tx.name ?? coinMeta.name ?? symbol);
            const amount = Number(tx.amount ?? tx.quantity ?? 0);
            const price = Number(tx.price ?? tx.price_per_unit ?? tx.execution_price ?? 0);
            const total = Number(tx.total ?? tx.total_price ?? tx.total_usdt ?? (amount * price));
            const createdAt = tx.created_at ?? tx.executed_at ?? tx.date ?? tx.timestamp ?? null;

            return { type, symbol, name, amount, price, total, createdAt };
        });
    }

    function renderHoldings(holdings, totalCryptoValue) {
        if (holdings.length === 0) {
            holdingsTbody.innerHTML = `
                <tr>
                    <td colspan="7" class="py-8 px-4 text-center text-xs text-[#848E9C]">
                        Anda belum memiliki aset kripto.
                        <a href="/market" class="text-[#EAECEF] font-medium hover:underline ml-1">Beli di Market &rarr;</a>
                    </td>
                </tr>
            `;
            return;
        }

        holdingsTbody.innerHTML = holdings.map((h) => {
            const sharePct = totalCryptoValue > 0 ? ((h.estimatedValue / totalCryptoValue) * 100).toFixed(1) : '0.0';
            const detailUrl = `/coins/${encodeURIComponent(h.id)}?symbol=${encodeURIComponent(h.symbol)}`;
            const avatar = h.image
                ? `<img src="${CryptoAPI.escapeHtml(h.image)}" alt="${CryptoAPI.escapeHtml(h.symbol)}" class="w-7 h-7 rounded-full object-cover bg-[#0B0E11] border border-[#2B3139] shrink-0">`
                : `<div class="w-7 h-7 rounded-full bg-[#2B3139] flex items-center justify-center text-[11px] font-semibold text-[#EAECEF] shrink-0">${CryptoAPI.escapeHtml(h.symbol.slice(0, 3))}</div>`;

            let pnlCellHtml = '<span class="text-xs text-[#848E9C] tabular-nums">-</span>';
            if (h.hasPnl) {
                const pnlState = getPnLState(h.pnlUsd, h.pnlPct);
                pnlCellHtml = `
                    <span class="font-medium tabular-nums ${pnlState.textClass}">
                        ${pnlState.usdText} <span class="text-xs">(${pnlState.pctText})</span>
                    </span>
                `;
            }

            return `
                <tr class="hover:bg-[#1E2329] transition group">
                    <td class="py-2.5 pl-4 pr-3">
                        <a href="${detailUrl}" class="flex items-center gap-2.5">
                            ${avatar}
                            <div>
                                <div class="font-medium text-[#EAECEF] group-hover:text-white transition">${CryptoAPI.escapeHtml(h.name)}</div>
                                <div class="text-[11px] text-[#848E9C] tabular-nums">${CryptoAPI.escapeHtml(h.symbol)} &bull; ${sharePct}%</div>
                            </div>
                        </a>
                    </td>
                    <td class="py-2.5 px-3 text-right font-medium text-[#EAECEF] tabular-nums">
                        ${CryptoAPI.formatQuantity(h.quantity)} <span class="text-xs text-[#848E9C]">${CryptoAPI.escapeHtml(h.symbol)}</span>
                    </td>
                    <td class="py-2.5 px-3 text-right text-xs text-[#B7BDC6] tabular-nums">
                        ${h.avgPrice > 0 ? CryptoAPI.formatUSD(h.avgPrice) : '-'}
                    </td>
                    <td class="py-2.5 px-3 text-right text-[#EAECEF] tabular-nums">
                        ${h.currentPrice > 0 ? CryptoAPI.formatUSD(h.currentPrice) : '-'}
                    </td>
                    <td class="py-2.5 px-3 text-right font-medium text-[#EAECEF] tabular-nums">
                        ${CryptoAPI.formatUSD(h.estimatedValue)}
                    </td>
                    <td class="py-2.5 px-3 text-right">
                        ${pnlCellHtml}
                    </td>
                    <td class="py-2.5 pl-3 pr-4 text-right">
                        <a href="${detailUrl}"
                           class="h-7 inline-flex items-center px-2.5 rounded-md bg-[#2B3139] hover:bg-[#363D47] border border-[#2B3139] text-[#EAECEF] text-xs font-medium transition">
                            Trade
                        </a>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderTransactions() {
        const typeVal = txTypeFilter.value;
        const query = txSearch.value.trim().toLowerCase();

        const filtered = allTransactions.filter((tx) => {
            if (typeVal !== 'ALL' && tx.type !== typeVal) return false;
            if (query && !tx.symbol.toLowerCase().includes(query) && !tx.name.toLowerCase().includes(query)) {
                return false;
            }
            return true;
        });

        if (filtered.length === 0) {
            txTbody.innerHTML = `
                <tr>
                    <td colspan="6" class="py-8 px-4 text-center text-xs text-[#848E9C]">
                        Belum ada riwayat transaksi yang cocok.
                    </td>
                </tr>
            `;
            return;
        }

        txTbody.innerHTML = filtered.map((tx) => {
            const isBuy = tx.type === 'BUY';
            const typeClass = isBuy ? 'text-[#0ECB81]' : 'text-[#F6465D]';

            return `
                <tr class="hover:bg-[#1E2329] transition">
                    <td class="py-2.5 pl-4 pr-3 text-xs text-[#848E9C] tabular-nums whitespace-nowrap">
                        ${CryptoAPI.escapeHtml(CryptoAPI.formatDate(tx.createdAt))}
                    </td>
                    <td class="py-2.5 px-3">
                        <span class="text-xs font-semibold ${typeClass}">${tx.type}</span>
                    </td>
                    <td class="py-2.5 px-3">
                        <span class="font-medium text-[#EAECEF]">${CryptoAPI.escapeHtml(tx.symbol)}</span>
                        <span class="text-xs text-[#848E9C] ml-1 hidden sm:inline">${CryptoAPI.escapeHtml(tx.name !== tx.symbol ? tx.name : '')}</span>
                    </td>
                    <td class="py-2.5 px-3 text-right text-[#EAECEF] tabular-nums">
                        ${CryptoAPI.formatQuantity(tx.amount)}
                    </td>
                    <td class="py-2.5 px-3 text-right text-[#B7BDC6] tabular-nums">
                        ${CryptoAPI.formatUSD(tx.price)}
                    </td>
                    <td class="py-2.5 pl-3 pr-4 text-right font-medium text-[#EAECEF] tabular-nums">
                        ${CryptoAPI.formatUSD(tx.total)}
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function fetchOptionalTransactions(portfolioPayload) {
        const embedded = CryptoAPI.extractList(portfolioPayload, ['transactions', 'history', 'trades', 'orders']);
        if (embedded.length > 0) {
            return embedded;
        }

        const endpoints = ['/api/transactions', '/api/trade/history', '/api/trades'];
        for (const ep of endpoints) {
            try {
                const res = await CryptoAPI.request(ep);
                const list = CryptoAPI.extractList(res, ['transactions', 'history', 'trades', 'data']);
                if (Array.isArray(list)) return list;
            } catch {
                // Coba endpoint fallback berikutnya bila 404
            }
        }
        return [];
    }

    function stopAutoRefresh() {
        if (autoRefreshTimer) {
            clearInterval(autoRefreshTimer);
            autoRefreshTimer = null;
        }
    }

    function startAutoRefresh() {
        stopAutoRefresh();
        if (!autoRefreshToggle || !autoRefreshToggle.checked || !CryptoAPI.isAuthenticated()) {
            return;
        }
        autoRefreshTimer = setInterval(() => {
            if (!document.hidden) {
                loadPortfolio();
            }
        }, AUTO_REFRESH_INTERVAL_MS);
    }

    async function loadPortfolio() {
        if (!CryptoAPI.isAuthenticated()) {
            stopAutoRefresh();
            guestBox.classList.remove('hidden');
            contentBox.classList.add('hidden');
            if (lastUpdatedEl) lastUpdatedEl.textContent = 'Belum login';
            CryptoAPI.updateTickerBar();
            return;
        }

        if (isLoadingPortfolio) return;
        isLoadingPortfolio = true;

        guestBox.classList.add('hidden');
        contentBox.classList.remove('hidden');
        errorBox.classList.add('hidden');
        refreshIcon.classList.add('animate-spin');

        try {
            const [portfolioRes, marketRes] = await Promise.all([
                CryptoAPI.request('/api/portfolio', { redirectOn401: true }),
                CryptoAPI.request('/api/market').catch(() => []),
            ]);

            const marketCoins = CryptoAPI.extractList(marketRes, ['data', 'coins', 'market', 'markets', 'items'])
                .map((c) => CryptoAPI.normalizeCoin(c));
            const marketMap = new Map();
            marketCoins.forEach((c) => {
                if (c.symbol) marketMap.set(c.symbol.toLowerCase(), c);
                if (c.id) marketMap.set(String(c.id).toLowerCase(), c);
            });

            const pfObj = portfolioRes?.data && !Array.isArray(portfolioRes.data) ? portfolioRes.data : portfolioRes;
            let extractedUsdt = CryptoAPI.extractUsdtBalance(portfolioRes);

            if (extractedUsdt === null) {
                try {
                    const userRes = await CryptoAPI.request('/api/user');
                    extractedUsdt = CryptoAPI.extractUsdtBalance(userRes);
                } catch {
                    // Abaikan bila endpoint /api/user tidak tersedia
                }
            }

            const usdtBalance = extractedUsdt ?? 0;

            const rawHoldings = CryptoAPI.extractList(portfolioRes, ['holdings', 'assets', 'coins', 'wallets', 'positions', 'portfolio', 'data']);
            const holdings = normalizeHoldings(rawHoldings, marketMap).filter((h) => h.symbol !== 'USDT');

            const explicitCryptoValue = CryptoAPI.parseNumericValue(
                pfObj?.total_crypto_value ?? pfObj?.crypto_value ?? pfObj?.assets_value ?? pfObj?.total_assets_value
            );
            const computedCryptoValue = holdings.reduce((sum, h) => sum + h.estimatedValue, 0);
            const totalCryptoValue = computedCryptoValue > 0 ? computedCryptoValue : (explicitCryptoValue ?? 0);

            const explicitTotalPortfolio = CryptoAPI.parseNumericValue(
                pfObj?.total_portfolio_value ?? pfObj?.portfolio_value ?? pfObj?.total_value
            );
            const totalPortfolioValue = (usdtBalance + totalCryptoValue) > 0
                ? (usdtBalance + totalCryptoValue)
                : (explicitTotalPortfolio ?? 0);

            const pnlHoldings = holdings.filter((h) => h.hasPnl);
            const explicitTotalPnlUsd = CryptoAPI.parseNumericValue(
                pfObj?.total_unrealized_pnl ?? pfObj?.unrealized_pnl ?? pfObj?.total_pnl ?? pfObj?.pnl_usd ?? pfObj?.pnl
            );
            const explicitTotalPnlPct = CryptoAPI.parseNumericValue(
                pfObj?.total_unrealized_pnl_percentage ?? pfObj?.unrealized_pnl_percentage ?? pfObj?.total_pnl_percentage ?? pfObj?.pnl_percentage
            );

            let totalPnlUsd = 0;
            let totalPnlPct = 0;
            let hasAnyPnl = false;

            if (pnlHoldings.length > 0) {
                hasAnyPnl = true;
                totalPnlUsd = pnlHoldings.reduce((sum, h) => sum + h.pnlUsd, 0);
                const totalCostBasis = pnlHoldings.reduce((sum, h) => sum + h.costBasis, 0);
                totalPnlPct = totalCostBasis > 0
                    ? (totalPnlUsd / totalCostBasis) * 100
                    : (explicitTotalPnlPct ?? 0);
            } else if (explicitTotalPnlUsd !== null || explicitTotalPnlPct !== null) {
                hasAnyPnl = true;
                totalPnlUsd = explicitTotalPnlUsd ?? 0;
                totalPnlPct = explicitTotalPnlPct ?? 0;
            }

            currentUsdtBalance = usdtBalance;
            currentTotalCryptoValue = totalCryptoValue;
            currentPnlState = { pnlUsd: totalPnlUsd, pnlPct: totalPnlPct, hasPnl: hasAnyPnl };

            cryptoValEl.textContent = CryptoAPI.formatUSD(totalCryptoValue);
            assetCountEl.textContent = String(holdings.length);

            CryptoAPI.updateTickerBar({
                usdtBalance,
                totalValue: totalPortfolioValue,
                pnlUsd: totalPnlUsd,
                pnlPct: totalPnlPct,
                hasPnl: hasAnyPnl,
            });

            renderHoldings(holdings, totalCryptoValue);

            const rawTx = await fetchOptionalTransactions(portfolioRes);
            allTransactions = normalizeTransactions(rawTx);
            renderTransactions();

            if (lastUpdatedEl) {
                lastUpdatedEl.textContent = `Update ${new Date().toLocaleTimeString('id-ID')}`;
            }
        } catch (err) {
            errorMsg.textContent = err.message;
            errorBox.classList.remove('hidden');
        } finally {
            isLoadingPortfolio = false;
            refreshIcon.classList.remove('animate-spin');
        }
    }

    function setPdfButtonLoading(btn, iconEl, spinnerEl, labelEl, isLoading, loadingText, defaultText) {
        if (!btn) return;
        btn.disabled = isLoading;
        if (iconEl) iconEl.classList.toggle('hidden', isLoading);
        if (spinnerEl) spinnerEl.classList.toggle('hidden', !isLoading);
        if (labelEl) labelEl.textContent = isLoading ? loadingText : defaultText;
    }

    async function fetchTransactionsPdfBlob() {
        if (!CryptoAPI.isAuthenticated()) {
            CryptoAPI.showToast('Silakan masuk terlebih dahulu untuk mengakses laporan PDF.', 'info');
            setTimeout(() => { window.location.href = '/login'; }, 700);
            return null;
        }

        const token = CryptoAPI.getToken();
        const params = new URLSearchParams();
        const typeVal = txTypeFilter?.value || 'ALL';
        const query = (txSearch?.value || '').trim();

        if (typeVal !== 'ALL') {
            params.set('type', typeVal.toLowerCase());
        }
        if (query) {
            params.set('search', query);
        }

        const qs = params.toString();
        const url = `${CryptoAPI.getBaseUrl()}/api/transactions/export-pdf${qs ? `?${qs}` : ''}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: 'application/pdf, application/json',
            },
        });

        if (response.status === 401) {
            CryptoAPI.clearAuth();
            CryptoAPI.initNavbar();
            window.location.href = '/login';
            return null;
        }

        if (!response.ok) {
            let errMsg = `Gagal membuat laporan PDF (HTTP ${response.status}).`;
            try {
                const errJson = await response.json();
                errMsg = errJson?.message || errMsg;
            } catch {
                // Abaikan bila bukan JSON
            }
            throw new Error(errMsg);
        }

        const rawBlob = await response.blob();
        if (!rawBlob || rawBlob.size === 0) {
            throw new Error('File PDF yang diterima dari server kosong.');
        }
        if ((rawBlob.type || '').includes('application/json')) {
            const text = await rawBlob.text();
            let errMsg = 'Server mengembalikan JSON alih-alih file PDF.';
            try {
                const parsed = JSON.parse(text);
                errMsg = parsed?.message || errMsg;
            } catch {
                // Abaikan
            }
            throw new Error(errMsg);
        }

        return new Blob([rawBlob], { type: 'application/pdf' });
    }

    function triggerPdfDownload(url) {
        const link = document.createElement('a');
        link.href = url;
        link.download = PDF_DOWNLOAD_FILENAME;
        document.body.appendChild(link);
        link.click();
        link.remove();
    }

    function closePdfPreviewModal() {
        if (!pdfPreviewModal) return;
        pdfPreviewModal.classList.add('hidden');
        if (pdfPreviewFrame) {
            pdfPreviewFrame.src = 'about:blank';
        }
        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = null;
        }
    }

    async function previewTransactionsPdf() {
        setPdfButtonLoading(previewPdfBtn, previewPdfIcon, previewPdfSpinner, previewPdfLabel, true, 'Memuat Preview...', 'Lihat PDF (Preview)');
        try {
            const pdfBlob = await fetchTransactionsPdfBlob();
            if (!pdfBlob) return;

            if (previewObjectUrl) {
                URL.revokeObjectURL(previewObjectUrl);
            }
            previewObjectUrl = URL.createObjectURL(pdfBlob);

            if (pdfPreviewModal && pdfPreviewFrame) {
                pdfPreviewFrame.src = previewObjectUrl;
                pdfPreviewModal.classList.remove('hidden');
            } else {
                window.open(previewObjectUrl, '_blank');
            }
        } catch (err) {
            CryptoAPI.showToast(err.message || 'Gagal membuka pratinjau PDF.', 'error');
        } finally {
            setPdfButtonLoading(previewPdfBtn, previewPdfIcon, previewPdfSpinner, previewPdfLabel, false, 'Memuat Preview...', 'Lihat PDF (Preview)');
        }
    }

    async function exportTransactionsPdf() {
        setPdfButtonLoading(exportPdfBtn, exportPdfIcon, exportPdfSpinner, exportPdfLabel, true, 'Membuat PDF...', 'Download PDF');
        let objectUrl = null;
        try {
            const pdfBlob = await fetchTransactionsPdfBlob();
            if (!pdfBlob) return;

            objectUrl = URL.createObjectURL(pdfBlob);
            triggerPdfDownload(objectUrl);
            CryptoAPI.showToast(`Laporan ${PDF_DOWNLOAD_FILENAME} berhasil diunduh.`, 'success');
        } catch (err) {
            CryptoAPI.showToast(err.message || 'Gagal mengunduh laporan PDF.', 'error');
        } finally {
            if (objectUrl) {
                setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
            }
            setPdfButtonLoading(exportPdfBtn, exportPdfIcon, exportPdfSpinner, exportPdfLabel, false, 'Membuat PDF...', 'Download PDF');
        }
    }

    refreshBtn.addEventListener('click', loadPortfolio);
    txTypeFilter.addEventListener('change', renderTransactions);
    txSearch.addEventListener('input', renderTransactions);
    previewPdfBtn?.addEventListener('click', previewTransactionsPdf);
    exportPdfBtn?.addEventListener('click', exportTransactionsPdf);

    pdfPreviewCloseBtn?.addEventListener('click', closePdfPreviewModal);
    pdfPreviewModal?.addEventListener('click', (e) => {
        if (e.target === pdfPreviewModal) closePdfPreviewModal();
    });
    pdfPreviewNewTabBtn?.addEventListener('click', () => {
        if (previewObjectUrl) {
            window.open(previewObjectUrl, '_blank');
        }
    });
    pdfPreviewDownloadBtn?.addEventListener('click', () => {
        if (previewObjectUrl) {
            triggerPdfDownload(previewObjectUrl);
            CryptoAPI.showToast(`Laporan ${PDF_DOWNLOAD_FILENAME} berhasil diunduh.`, 'success');
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && pdfPreviewModal && !pdfPreviewModal.classList.contains('hidden')) {
            closePdfPreviewModal();
        }
    });

    autoRefreshToggle?.addEventListener('change', () => {
        if (autoRefreshToggle.checked) {
            loadPortfolio();
            startAutoRefresh();
        } else {
            stopAutoRefresh();
        }
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && autoRefreshToggle?.checked && CryptoAPI.isAuthenticated()) {
            loadPortfolio();
        }
    });

    window.addEventListener('crypto:topup-success', (e) => {
        const { response, amount } = e.detail || {};
        const updatedUsdt = CryptoAPI.extractUsdtBalance(response);
        if (updatedUsdt !== null) {
            currentUsdtBalance = updatedUsdt;
        } else if (Number.isFinite(amount)) {
            currentUsdtBalance += amount;
        }
        CryptoAPI.updateTickerBar({
            usdtBalance: currentUsdtBalance,
            totalValue: currentUsdtBalance + currentTotalCryptoValue,
            ...currentPnlState,
        });
        loadPortfolio();
    });

    loadPortfolio();
    startAutoRefresh();
});
