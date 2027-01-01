/* Records the student through the microphone, on the audio clock, so any
   stretch of a take can be cut out by time. Nothing leaves the device. */
(function () {
  const here = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
  // Browsers treat a microphone as a phone call unless told otherwise, and
  // would try to erase the band from the recording.
  const MUSIC = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  const PEAK = 0.85, MOST_GAIN = 20, SILENCE = 0.01;

  let ctx, stream, nodes = [], blocks = null, began = 0;

  async function open(context) {
    close();
    ctx = context;
    const mic = await navigator.mediaDevices.getUserMedia({ audio: MUSIC });
    stream = mic;
    await ctx.audioWorklet.addModule(new URL('recorder-worklet.js', here).href);
    const source = ctx.createMediaStreamSource(mic);
    const tap = new AudioWorkletNode(ctx, 'ji-recorder', { channelCount: 1, channelCountMode: 'explicit' });
    const mute = ctx.createGain(); // keeps the tap running without playing the microphone back
    mute.gain.value = 0;
    source.connect(tap).connect(mute).connect(ctx.destination);
    tap.port.onmessage = ({ data }) => { if (blocks && data.t >= began) blocks.push(data); };
    nodes = [source, tap, mute];
    return { settings: mic.getAudioTracks()[0].getSettings() };
  }

  function start() { blocks = []; began = ctx.currentTime; }

  function stop() {
    const got = blocks || [];
    blocks = null;
    const samples = new Float32Array(got.reduce((n, b) => n + b.block.length, 0));
    let at = 0;
    for (const b of got) { samples.set(b.block, at); at += b.block.length; }
    return { samples, rate: ctx.sampleRate, t0: got.length ? got[0].t : began };
  }

  function close() {
    blocks = null;
    nodes.forEach(n => n.disconnect());
    nodes = [];
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
  }

  function cut(take, from, to) {
    const at = time => Math.min(take.samples.length, Math.max(0, Math.round((time - take.t0) * take.rate)));
    return take.samples.slice(at(from), at(to));
  }

  function level(samples) {
    let peak = 0;
    for (const v of samples) peak = Math.max(peak, Math.abs(v));
    if (peak < SILENCE) return null;
    const gain = Math.min(MOST_GAIN, PEAK / peak);
    return samples.map(v => v * gain);
  }

  window.JIRecorder = { open, start, stop, close, cut, level };
})();
