/* Som esportivo sintetizado em Web Audio API (desligado por padrão, zero arquivos externos) */
(() => {
  let ctx = null;
  let ligado = false;

  const abrir = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  };

  // Sinal curto eletrônico estilo BlazePod (escolhas e hotspots no montador)
  const bip = (freq = 880, dur = 0.09) => {
    if (!ligado) return;
    const c = abrir();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.28, now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  };

  // Impacto grave controlado ao encaixar painel colorido ou sortear sessão
  const impacto = (forca = 0.7) => {
    if (!ligado) return;
    const c = abrir();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(128, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18 * forca, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  };

  // Batida seca de carimbo na impressora térmica
  const carimbo = () => {
    if (!ligado) return;
    const c = abrir();
    if (!c) return;
    const now = c.currentTime;
    const buf = c.createBuffer(1, Math.round(c.sampleRate * 0.09), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.22));
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.value = 420;
    flt.Q.value = 1.2;
    const gain = c.createGain();
    gain.gain.value = 0.22;
    src.connect(flt).connect(gain).connect(c.destination);
    src.start(now);
    impacto(0.65);
  };

  const alternar = () => {
    ligado = !ligado;
    if (ligado) { abrir(); bip(660, 0.08); setTimeout(() => bip(990, 0.11), 85); }
    return ligado;
  };

  window.Som = {
    alternar,
    bip,
    impacto,
    carimbo,
    get ativo() { return ligado; },
  };
})();
