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
            '1min': { count: 60, step: 60, scale: 0.25 },
            '5min': { count: 60, step: 300, scale: 0.5 },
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

        const endSec = (range === '1min' || range === '5min')
            ? Math.floor(nowSec / cfg.step) * cfg.step
            : nowSec;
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
            const spread = Math.max(Math.abs(close - open), close * 0.004);
            const high = Math.max(open, close) + spread * (0.35 + 0.25 * Math.abs(Math.sin(i + seed)));
            const low = Math.max(0.000001, Math.min(open, close) - spread * (0.35 + 0.25 * Math.abs(Math.cos(i + seed))));
            candles.push({
                time: endSec - (cfg.count - 1 - i) * cfg.step,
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
            '1min': '1 Menit',
            '5min': '5 Menit',
            '24h': '24 Jam',
            '1w': '1 Minggu (Week)',
            '1m': '1 Bulan (Month)',
            '1y': '1 Tahun (Years)',
            'ytd': 'Year-to-Date (YTD)',
        }[range] || String(range || '').toUpperCase();
    }

    function isRealtimeRange(range) {
        return range === '1min' || range === '5min';
    }

    function create(options) {
        const {
            container,
            ohlcReadoutEl = null,
            sourceLabelEl = null,
            rangeChangeEl = null,
            liveBadgeEl = null,
            priceEl = null,
        } = options;

        let chart = null;
        let series = null;
        let resizeObserver = null;
        let pollTimer = null;
        let simTickTimer = null;
        let activeCoin = null;
        let activeRange = options.initialRange || '1w';
        let activeType = options.initialType || 'candlestick';
        let lastCandles = [];
        let lastSource = '';
        let isHovering = false;
        let fetchSeq = 0;

        function updateLiveBadge() {
            if (!liveBadgeEl) return;
            const isLive = isRealtimeRange(activeRange);
            liveBadgeEl.classList.toggle('hidden', !isLive);
            liveBadgeEl.classList.toggle('inline-flex', isLive);
        }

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

        function stopRealtimeTimers() {
            if (pollTimer) {
                clearInterval(pollTimer);
                pollTimer = null;
            }
            if (simTickTimer) {
                clearInterval(simTickTimer);
                simTickTimer = null;
            }
        }

        function destroyChart() {
            stopRealtimeTimers();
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

        function mapPointForSeries(c) {
            return activeType === 'line'
                ? { time: Number(c.time), value: Number(c.close) }
                : {
                    time: Number(c.time),
                    open: Number(c.open),
                    high: Number(c.high),
                    low: Number(c.low),
                    close: Number(c.close),
                };
        }

        let lwcLoadPromise = null;
        function ensureLightweightCharts() {
            if (window.LightweightCharts && typeof window.LightweightCharts.createChart === 'function') {
                return Promise.resolve(true);
            }
            if (lwcLoadPromise) return lwcLoadPromise;
            lwcLoadPromise = new Promise((resolve) => {
                const script = document.createElement('script');
                script.src = 'https://unpkg.com/lightweight-charts@4.2.1/dist/lightweight-charts.standalone.production.js';
                script.async = true;
                script.onload = () => resolve(Boolean(window.LightweightCharts && typeof window.LightweightCharts.createChart === 'function'));
                script.onerror = () => resolve(false);
                document.head.appendChild(script);
                setTimeout(() => resolve(Boolean(window.LightweightCharts && typeof window.LightweightCharts.createChart === 'function')), 5000);
            });
            return lwcLoadPromise;
        }

        function renderCanvasFallback(candles) {
            if (!container || !Array.isArray(candles) || candles.length === 0) return;
            destroyChart();
            container.innerHTML = '';
            const width = Math.max(container.clientWidth || 640, 320);
            const height = Math.max(container.clientHeight || 300, 220);
            const canvas = document.createElement('canvas');
            const dpr = window.devicePixelRatio || 1;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = '100%';
            canvas.style.height = '100%';
            canvas.style.display = 'block';
            container.appendChild(canvas);

            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.scale(dpr, dpr);
            ctx.fillStyle = '#0B0E11';
            ctx.fillRect(0, 0, width, height);

            const padL = 14, padR = 72, padT = 18, padB = 26;
            const plotW = Math.max(10, width - padL - padR);
            const plotH = Math.max(10, height - padT - padB);
            const highs = candles.map((c) => Number(c.high ?? c.close));
            const lows = candles.map((c) => Number(c.low ?? c.close));
            let minP = Math.min(...lows);
            let maxP = Math.max(...highs);
            if (maxP <= minP) { maxP = minP * 1.01 + 0.01; minP = minP * 0.99; }
            const yOf = (val) => padT + ((maxP - val) / (maxP - minP)) * plotH;

            ctx.strokeStyle = '#1E2329';
            ctx.lineWidth = 1;
            ctx.fillStyle = '#848E9C';
            ctx.font = '11px Inter, sans-serif';
            for (let g = 0; g <= 4; g++) {
                const y = padT + (plotH * g) / 4;
                ctx.beginPath();
                ctx.moveTo(padL, y);
                ctx.lineTo(padL + plotW, y);
                ctx.stroke();
                const val = maxP - ((maxP - minP) * g) / 4;
                ctx.fillText(CryptoAPI.formatUSD(val), padL + plotW + 6, y + 4);
            }

            const n = candles.length;
            const stepX = plotW / Math.max(1, n);
            if (activeType === 'line') {
                const isUp = Number(candles[n - 1].close) >= Number(candles[0].open);
                ctx.strokeStyle = isUp ? '#0ECB81' : '#F6465D';
                ctx.lineWidth = 2;
                ctx.beginPath();
                candles.forEach((c, i) => {
                    const x = padL + i * stepX + stepX / 2;
                    const y = yOf(Number(c.close));
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                });
                ctx.stroke();
            } else {
                const bodyW = Math.max(2, Math.min(12, stepX * 0.62));
                candles.forEach((c, i) => {
                    const open = Number(c.open), close = Number(c.close);
                    const high = Number(c.high), low = Number(c.low);
                    const up = close >= open;
                    const color = up ? '#0ECB81' : '#F6465D';
                    const x = padL + i * stepX + stepX / 2;
                    ctx.strokeStyle = color;
                    ctx.fillStyle = color;
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.moveTo(x, yOf(high));
                    ctx.lineTo(x, yOf(low));
                    ctx.stroke();
                    const y1 = yOf(Math.max(open, close));
                    const y2 = yOf(Math.min(open, close));
                    ctx.fillRect(x - bodyW / 2, y1, bodyW, Math.max(2, y2 - y1));
                });
            }
        }

        async function renderSeries(candles) {
            if (!container || !Array.isArray(candles) || candles.length === 0) return;
            lastCandles = candles;
            updateOhlcReadout(candles[candles.length - 1]);
            updateRangeChange(candles);
            updateLiveBadge();

            const hasLwc = await ensureLightweightCharts();
            if (!hasLwc) {
                renderCanvasFallback(candles);
                return;
            }

            if (container.clientWidth === 0 || container.clientHeight === 0) {
                await new Promise((r) => requestAnimationFrame(r));
            }

            if (resizeObserver) {
                resizeObserver.disconnect();
                resizeObserver = null;
            }
            if (chart) {
                chart.remove();
                chart = null;
                series = null;
            }
            container.innerHTML = '';

            const width = container.clientWidth || 600;
            const height = container.clientHeight || 320;
            const samplePrice = candles[candles.length - 1]?.close || 100;
            const priceFormat = getPriceFormat(samplePrice);
            const showTime = isRealtimeRange(activeRange) || activeRange === '24h' || activeRange === '1w';

            chart = window.LightweightCharts.createChart(container, {
                width,
                height,
                layout: {
                    background: { type: 'solid', color: '#0B0E11' },
                    textColor: '#848E9C',
                    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
                    fontSize: 11,
                },
                localization: {
                    timeFormatter: (ts) => {
                        const d = new Date(Number(ts) * 1000);
                        return showTime
                            ? d.toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                            : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
                    },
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
                    timeVisible: showTime,
                    secondsVisible: false,
                    tickMarkFormatter: (ts) => {
                        const d = new Date(Number(ts) * 1000);
                        if (isRealtimeRange(activeRange) || activeRange === '24h') {
                            return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
                        }
                        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
                    },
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
            }

            series.setData(candles.map(mapPointForSeries));
            chart.timeScale().fitContent();

            chart.subscribeCrosshairMove((param) => {
                if (!param || !param.time || !param.seriesData) {
                    isHovering = false;
                    updateOhlcReadout(lastCandles[lastCandles.length - 1]);
                    return;
                }
                const point = param.seriesData.get(series);
                if (!point) {
                    isHovering = false;
                    updateOhlcReadout(lastCandles[lastCandles.length - 1]);
                    return;
                }
                isHovering = true;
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

        function applyIncrementalCandles(candles) {
            if (!series || !Array.isArray(candles) || candles.length === 0) {
                renderSeries(candles);
                return;
            }

            const prevLastTime = lastCandles.length > 0 ? Number(lastCandles[lastCandles.length - 1].time) : 0;
            const nextFirstTime = Number(candles[0].time);

            if (prevLastTime === 0 || nextFirstTime > prevLastTime) {
                series.setData(candles.map(mapPointForSeries));
            } else {
                const updatedTail = candles.filter((c) => Number(c.time) >= prevLastTime);
                if (updatedTail.length === 0) {
                    series.setData(candles.map(mapPointForSeries));
                } else {
                    updatedTail.forEach((c) => series.update(mapPointForSeries(c)));
                }
            }

            lastCandles = candles;
            const latest = candles[candles.length - 1];
            if (!isHovering) {
                updateOhlcReadout(latest);
            }
            updateRangeChange(candles);
            if (priceEl && latest) {
                priceEl.textContent = CryptoAPI.formatUSD(latest.close);
            }
        }

        function startRealtimeTimers() {
            stopRealtimeTimers();
            if (!isRealtimeRange(activeRange) || !activeCoin) return;

            const stepSec = activeRange === '1min' ? 60 : 300;

            // Gentle clock & fallback tick every 1.5s when crossing a minute boundary or in fallback mode
            simTickTimer = setInterval(() => {
                if (document.hidden || !series || lastCandles.length === 0) return;

                const nowBucket = Math.floor(Date.now() / 1000 / stepSec) * stepSec;
                const latest = { ...lastCandles[lastCandles.length - 1] };

                if (nowBucket > Number(latest.time)) {
                    const newBar = {
                        time: nowBucket,
                        open: Number(latest.close),
                        high: Number(latest.close),
                        low: Number(latest.close),
                        close: Number(latest.close),
                    };
                    lastCandles.push(newBar);
                    series.update(mapPointForSeries(newBar));
                    if (!isHovering) updateOhlcReadout(newBar);
                } else if (lastSource === 'simulated_fallback') {
                    const jitter = (Math.random() - 0.5) * Number(latest.close) * 0.0007;
                    const nextClose = Math.max(0.000001, Number(latest.close) + jitter);
                    latest.close = nextClose;
                    latest.high = Math.max(Number(latest.high), nextClose);
                    latest.low = Math.min(Number(latest.low), nextClose);
                    lastCandles[lastCandles.length - 1] = latest;
                    series.update(mapPointForSeries(latest));
                    if (!isHovering) updateOhlcReadout(latest);
                    updateRangeChange(lastCandles);
                }
            }, 1500);

            // Real server OHLC poll every 4s for live Binance 1m/5m candle updates
            pollTimer = setInterval(async () => {
                if (document.hidden || !activeCoin || !isRealtimeRange(activeRange)) return;
                const coinSnapshot = activeCoin;
                const rangeSnapshot = activeRange;

                try {
                    const coinKey = encodeURIComponent(String(coinSnapshot.coinId || coinSnapshot.id || coinSnapshot.symbol).toLowerCase());
                    const res = await CryptoAPI.request(`/api/market/${coinKey}/chart?range=${encodeURIComponent(rangeSnapshot)}`);
                    if (activeCoin !== coinSnapshot || activeRange !== rangeSnapshot) return;

                    const candles = Array.isArray(res?.candles) ? res.candles : [];
                    if (candles.length >= 2) {
                        lastSource = String(res?.source || '');
                        if (sourceLabelEl) {
                            const isBinance = lastSource === 'binance' || lastSource.startsWith('realtime');
                            sourceLabelEl.textContent = isBinance
                                ? `Data Realtime Binance (${coinSnapshot.symbol}) • ${rangeLabelText(rangeSnapshot)}`
                                : `Simulasi Realtime (${coinSnapshot.symbol}) • ${rangeLabelText(rangeSnapshot)}`;
                        }
                        applyIncrementalCandles(candles);
                    }
                } catch {
                    // Abaikan gangguan polling sementara
                }
            }, 4000);
        }

        async function load(coin, range = activeRange, type = activeType) {
            if (!coin) return;
            stopRealtimeTimers();
            activeCoin = coin;
            activeRange = range;
            activeType = type;
            updateLiveBadge();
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
                    lastSource = String(res?.source || '');
                    if (sourceLabelEl) {
                        if (lastSource === 'binance' || lastSource.startsWith('realtime')) {
                            sourceLabelEl.textContent = `Data Realtime Binance (${coin.symbol}) • Rentang ${rangeLabelText(range)}`;
                        } else if (lastSource.startsWith('coingecko')) {
                            sourceLabelEl.textContent = `Data OHLC CoinGecko (${coin.symbol}) • Rentang ${rangeLabelText(range)}`;
                        } else {
                            sourceLabelEl.textContent = `Simulasi OHLC (${coin.symbol}) • Rentang ${rangeLabelText(range)}`;
                        }
                    }
                    renderSeries(candles);
                    startRealtimeTimers();
                    return;
                }
            } catch {
                if (currentSeq !== fetchSeq) return;
            }

            lastSource = 'simulated_fallback';
            const fallback = buildClientFallbackCandles(coin, range);
            if (sourceLabelEl) {
                sourceLabelEl.textContent = `Simulasi OHLC (${coin.symbol}) • Rentang ${rangeLabelText(range)}`;
            }
            renderSeries(fallback);
            startRealtimeTimers();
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
