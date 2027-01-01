// A pretend room: whatever the page plays reaches the microphone `delay` seconds later.
module.exports = delay => `(() => {
  const connect = AudioNode.prototype.connect, rooms = new Map();
  const room = ctx => {
    if (!rooms.has(ctx)) {
      const air = ctx.createDelay(1), mic = ctx.createMediaStreamDestination();
      air.delayTime.value = ${delay}; connect.call(air, mic); rooms.set(ctx, { air, mic });
    }
    return rooms.get(ctx);
  };
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioDestinationNode && !(this instanceof GainNode && this.gain.value === 0)) connect.call(this, room(this.context).air);
    return connect.call(this, to, ...rest);
  };
  const Real = window.AudioContext; let last;
  window.AudioContext = class extends Real { constructor(...a) { super(...a); last = this; } };
  navigator.mediaDevices.getUserMedia = async () => room(last).mic.stream.clone();
})()`;
