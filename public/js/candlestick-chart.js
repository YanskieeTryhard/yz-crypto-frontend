(function () {
    function getPriceFormat(samplePrice) {
        const p = Math.abs(Number(samplePrice || 0));
        if (p >= 100) return { type: 'price', precision: 2, minMove: 0.01 };
        if (p >= 1) return { type: 'price', precision: 4, minMove: 0.0001 };
        return { type: 'price', precision: 6, minMove: 0.000001 };
    }

    function buildClientFallbackCandles(coin, range) {
        const current = Math.max(0.000001, Number(coin?.price || 100));
        const pct24h = Number.isFinite(coin?.change24h) ? coin.change24h / 100 : 0;
        const nowSec = Math.floor(Date.now() / 1000);
        const startOfYearSec = Math.floor(new Date(new Date().getFullYear(), 0, 1).getTime() / 1000);

        const cfg = {
            '24h': { count: 24, step: 3600, scale: 1.0 },
            '1w': { count: 42, step: 4 * 3600, scale: 1.8 },
            '1m': { count: 45, step: 16 * 3600, scale: 2.8 },
            '1y': { count: 52, step: 7 * 86400, scale: 4.5 },
            'ytd': {
                count: Math.max(10, Math.min(60, Math.ceil(Math.max(1, nowSec - startOfYearSec) / 86400))),
                step: Math.max(3600, Math.floor(Math.max(3600, nowSec - startOfYearSec) / Math.max(10, Math.min(60, Math.ceil(Math.max(1, nowSec - startOfYearSec) / 86400))))),
                scale: 3.6,
            },
        }[range] || { count: 42, step: 4 * 3600, scale: 1.8 };

        const startPrice = Math.max(0.000001, current / Math.max(0.25, 1 + pct24h * cfg.scale));
        const seed = String(coin?.symbol || 'BTC').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

        const candles = [];
        let prevClose = startPrice;
        for (let i = 0; i < cfg.count; i++) {
            const progress = cfg.count > 1 ? i / (cfg.count - 1) : 1;
            const trend = startPrice + (current - startPrice) * progress;
            const wave = Math.sin((i + seed) * 0.7) * 0.018 + Math.cos((i * 1.4 + seed) * 0.45) * 0.009;
            const close = i === cfg.count - 1 ? current : Math.max(0.000001, trend * (1 + wave * (1 - progress * 0.4)));
            const open = prevClose;
            const spread = Math.max(Math.abs(close - open), close * 0.006);
            const high = Math.max(open, close) + spread * (0.35 + 0.25 * Math.abs(Math.sin(i + seed)));
            const low = Math.max(0.000001, Math.min(open, close) - spread * (0.35 + 0.25 * Math.abs(Math.cos(i + seed))));
            candles.push({
                time: nowSec - (cfg.count - 1 - i) * cfg.step,
                open,
                high,
                low,
                close,
            });
            prevClose = close;
        }
        return candles;
    }

    function rangeLabelText(range) {
        return {
            '24h': '24 Jam',
            '1w': '1 Minggu (Week)',
            '1m': '1 Bulan (Month)',
            '1y': '1 Tahun (Years)',
            'ytd': 'Year-to-Date (YTD)',
        }[range] || String(range || '').toUpperCase();
    }

    function create(options) {
        const {
            container,
            ohlcReadoutEl = null,
            sourceLabelEl = null,
            rangeChangeEl = null,
        } = options;

        let chart = null;
        let series = null;
        let resizeObserver = null;
        let activeCoin = null;
        let activeRange = options.initialRange || '1w';
        let activeType = options.initialType || 'candlestick';
        let lastCandles = [];
        let fetchSeq = 0;

        function updateOhlcReadout(candle) {
            if (!ohlcReadoutEl || !candle) return;
            const isUp = Number(candle.close) >= Number(candle.open);
            const colorClass = isUp ? 'text-[#0ECB81]' : 'text-[#F6465D]';
            ohlcReadoutEl.innerHTML = `
                <span class="text-[#848E9C]">O:</span> <span class="${colorClass} tabular-nums">${CryptoAPI.formatUSD(candle.open)}</span>
                <span class="text-[#848E9C] ml-2">H:</span> <span class="${colorClass} tabular-nums">${CryptoAPI.formatUSD(candle.high)}</span>
                <span class="text-[#848E9C] ml-2">L:</span> <span class="${colorClass} tabular-nums">${CryptoAPI.formatUSD(candle.low)}</span>
                <span class="text-[#848E9C] ml-2">C:</span> <span class="${colorClass} font-semibold tabular-nums">${CryptoAPI.formatUSD(candle.close)}</span>
            `;
        }

        function updateRangeChange(candles) {
            if (!rangeChangeEl || !candles || candles.length === 0) return;
            const firstOpen = Number(candles[0].open || candles[0].close || 0);
            const lastClose = Number(candles[candles.length - 1].close || 0);
            if (firstOpen <= 0) {
                rangeChangeEl.textContent = '-';
                return;
            }
            const pct = ((lastClose - firstOpen) / firstOpen) * 100;
            const isPos = pct >= 0;
            rangeChangeEl.className = `text-xs font-semibold tabular-nums ${isPos ? 'text-[#0ECB81]' : 'text-[#F6465D]'}`;
            rangeChangeEl.textContent = `${isPos ? '+' : '-'}${Math.abs(pct).toFixed(2)}% (${rangeLabelText(activeRange)})`;
        }

        function destroyChart() {
            if (resizeObserver) {
                resizeObserver.disconnect();
                resizeObserver = null;
            }
            if (chart) {
                chart.remove();
                chart = null;
                series = null;
            }
        }

        function renderSeries(candles) {
            if (!container || !Array.isArray(candles) || candles.length === 0) return;
            lastCandles = candles;
            updateOhlcReadout(candles[candles.length - 1]);
            updateRangeChange(candles);

            if (!window.LightweightCharts || typeof window.LightweightCharts.createChart !== 'function') {
                container.innerHTML = `<div class="h-full flex items-center justify-center text-xs text-[#848E9C]">Library grafik candlestick gagal dimuat. Periksa koneksi internet Anda.</div>`;
                return;
            }

            destroyChart();
            container.innerHTML = '';

            const width = container.clientWidth || 600;
            const height = container.clientHeight || 320;
            const samplePrice = candles[candles.length - 1]?.close || 100;
            const priceFormat = getPriceFormat(samplePrice);

            chart = window.LightweightCharts.createChart(container, {
                width,
                height,
                layout: {
                    background: { type: 'solid', color: '#0B0E11' },
                    textColor: '#848E9C',
                    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
                    fontSize: 11,
                },
                grid: {
                    vertLines: { color: '#1E2329' },
                    horzLines: { color: '#1E2329' },
                },
                crosshair: {
                    mode: window.LightweightCharts.CrosshairMode.Normal,
                    vertLine: { color: '#474D57', labelBackgroundColor: '#2B3139' },
                    horzLine: { color: '#474D57', labelBackgroundColor: '#2B3139' },
                },
                rightPriceScale: {
                    borderColor: '#2B3139',
                    scaleMargins: { top: 0.12, bottom: 0.12 },
                },
                timeScale: {
                    borderColor: '#2B3139',
                    timeVisible: activeRange === '24h' || activeRange === '1w',
                    secondsVisible: false,
                },
            });

            if (activeType === 'line') {
                const isUp = Number(candles[candles.length - 1].close) >= Number(candles[0].open);
                const lineColor = isUp ? '#0ECB81' : '#F6465D';
                series = chart.addAreaSeries({
                    lineColor,
                    topColor: isUp ? 'rgba(14, 203, 129, 0.25)' : 'rgba(246, 70, 93, 0.25)',
                    bottomColor: 'rgba(11, 14, 17, 0.0)',
                    lineWidth: 2,
                    priceFormat,
                });
                series.setData(candles.map((c) => ({ time: Number(c.time), value: Number(c.close) })));
            } else {
                series = chart.addCandlestickSeries({
                    upColor: '#0ECB81',
                    downColor: '#F6465D',
                    borderUpColor: '#0ECB81',
                    borderDownColor: '#F6465D',
                    wickUpColor: '#0ECB81',
                    wickDownColor: '#F6465D',
                    priceFormat,
                });
                series.setData(candles.map((c) => ({
                    time: Number(c.time),
                    open: Number(c.open),
                    high: Number(c.high),
                    low: Number(c.low),
                    close: Number(c.close),
                })));
            }

            chart.timeScale().fitContent();

            chart.subscribeCrosshairMove((param) => {
                if (!param || !param.time || !param.seriesData) {
                    updateOhlcReadout(lastCandles[lastCandles.length - 1]);
                    return;
                }
                const point = param.seriesData.get(series);
                if (!point) {
                    updateOhlcReadout(lastCandles[lastCandles.length - 1]);
                    return;
                }
                if (activeType === 'line') {
                    const matched = lastCandles.find((c) => Number(c.time) === Number(param.time));
                    updateOhlcReadout(matched || { open: point.value, high: point.value, low: point.value, close: point.value });
                } else {
                    updateOhlcReadout(point);
                }
            });

            if (typeof ResizeObserver !== 'undefined') {
                resizeObserver = new ResizeObserver((entries) => {
                    for (const entry of entries) {
                        if (chart && entry.contentRect.width > 0 && entry.contentRect.height > 0) {
                            chart.applyOptions({
                                width: Math.floor(entry.contentRect.width),
                                height: Math.floor(entry.contentRect.height),
                            });
                        }
                    }
                });
                resizeObserver.observe(container);
            }
        }

        async function load(coin, range = activeRange, type = activeType) {
            if (!coin) return;
            activeCoin = coin;
            activeRange = range;
            activeType = type;
            const currentSeq = ++fetchSeq;

            if (sourceLabelEl) {
                sourceLabelEl.textContent = `Memuat data candlestick ${coin.symbol} (${rangeLabelText(range)})...`;
            }

            try {
                const coinKey = encodeURIComponent(String(coin.coinId || coin.id || coin.symbol).toLowerCase());
                const res = await CryptoAPI.request(`/api/market/${coinKey}/chart?range=${encodeURIComponent(range)}`);
                if (currentSeq !== fetchSeq) return;

                const candles = Array.isArray(res?.candles) ? res.candles : [];
                if (candles.length >= 2) {
                    if (sourceLabelEl) {
                        const isLive = String(res?.source || '').startsWith('coingecko');
                        sourceLabelEl.textContent = isLive
                            ? `Data OHLC CoinGecko (${coin.symbol}) • Rentang ${rangeLabelText(range)}`
                            : `Simulasi OHLC (${coin.symbol}) • Rentang ${rangeLabelText(range)}`;
                    }
                    renderSeries(candles);
                    return;
                }
            } catch {
                if (currentSeq !== fetchSeq) return;
            }

            const fallback = buildClientFallbackCandles(coin, range);
            if (sourceLabelEl) {
                sourceLabelEl.textContent = `Simulasi OHLC (${coin.symbol}) • Rentang ${rangeLabelText(range)}`;
            }
            renderSeries(fallback);
        }

        function setType(type) {
            activeType = type === 'line' ? 'line' : 'candlestick';
            if (lastCandles.length > 0) {
                renderSeries(lastCandles);
            }
        }

        return {
            load,
            setType,
            getRange: () => activeRange,
            getType: () => activeType,
            getCoin: () => activeCoin,
            destroy: destroyChart,
        };
    }

    window.CryptoCandlestickChart = {
        create,
        rangeLabelText,
    };
})();
