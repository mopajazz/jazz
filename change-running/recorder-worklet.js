// Sends the microphone to the page in blocks, each stamped with the audio clock.
const SIZE = 1024;
registerProcessor('ji-recorder', class extends AudioWorkletProcessor {
  constructor() { super(); this.block = new Float32Array(SIZE); this.n = 0; this.t = 0; }
  process([input]) {
    const mic = input[0];
    if (!mic) return true;
    if (this.n === 0) this.t = currentTime;
    this.block.set(mic, this.n);
    this.n += mic.length;
    if (this.n >= SIZE) {
      this.port.postMessage({ t: this.t, block: this.block }, [this.block.buffer]);
      this.block = new Float32Array(SIZE); this.n = 0;
    }
    return true;
  }
});
