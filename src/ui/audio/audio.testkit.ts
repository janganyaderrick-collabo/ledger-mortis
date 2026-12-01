// A small fake of the Web Audio API for tests: jsdom has none. It records every node, every
// connection and every scheduled value, so tests can check gains, times and the autoplay rules.

export class FakeParam {
  value = 0;
  readonly events: Array<{ readonly kind: string; readonly value: number; readonly time: number }> =
    [];
  setValueAtTime(value: number, time: number): this {
    this.events.push({ kind: 'set', value, time });
    this.value = value;
    return this;
  }
  linearRampToValueAtTime(value: number, time: number): this {
    this.events.push({ kind: 'linear', value, time });
    return this;
  }
  exponentialRampToValueAtTime(value: number, time: number): this {
    if (!(value > 0)) throw new RangeError('exponential ramps need a positive target');
    this.events.push({ kind: 'exponential', value, time });
    return this;
  }
  setTargetAtTime(value: number, time: number): this {
    this.events.push({ kind: 'target', value, time });
    return this;
  }
  cancelScheduledValues(time: number): this {
    this.events.push({ kind: 'cancel', value: this.value, time });
    return this;
  }
}

export class FakeNode {
  readonly kind: string;
  readonly outputs: unknown[] = [];
  constructor(kind: string) {
    this.kind = kind;
  }
  connect<T>(target: T): T {
    this.outputs.push(target);
    return target;
  }
  disconnect(): void {
    this.outputs.length = 0;
  }
}

export class FakeSource extends FakeNode {
  type = '';
  buffer: unknown = null;
  readonly frequency = new FakeParam();
  readonly playbackRate = new FakeParam();
  startTime: number | null = null;
  stopTime: number | null = null;
  onended: (() => void) | null = null;
  start(time = 0): void {
    this.startTime = time;
  }
  readonly stopCalls: number[] = [];
  stop(time = 0): void {
    this.stopTime = time;
    this.stopCalls.push(time);
  }
}

export interface FakeContextOptions {
  readonly startRunning?: boolean;
  // False keeps resume() from starting the context, as a browser does before any gesture.
  readonly allowResume?: boolean;
}

export class FakeAudioContext {
  state: 'suspended' | 'running' | 'closed';
  readonly sampleRate = 8000;
  currentTime = 0;
  readonly destination = new FakeNode('destination');
  readonly nodes: FakeNode[] = [];
  readonly params: FakeParam[] = [];
  allowResume: boolean;
  resumeCalls = 0;
  closeCalls = 0;

  constructor(options: FakeContextOptions = {}) {
    this.state = options.startRunning === true ? 'running' : 'suspended';
    this.allowResume = options.allowResume ?? false;
  }

  private param(): FakeParam {
    const param = new FakeParam();
    this.params.push(param);
    return param;
  }

  private add<T extends FakeNode>(node: T): T {
    this.nodes.push(node);
    return node;
  }

  resume(): Promise<void> {
    this.resumeCalls += 1;
    if (this.allowResume && this.state === 'suspended') this.state = 'running';
    return Promise.resolve();
  }

  close(): Promise<void> {
    this.closeCalls += 1;
    this.state = 'closed';
    return Promise.resolve();
  }

  createGain(): FakeNode & { gain: FakeParam } {
    return this.add(Object.assign(new FakeNode('gain'), { gain: this.param() }));
  }

  createDynamicsCompressor(): FakeNode & { threshold: FakeParam; ratio: FakeParam } {
    return this.add(
      Object.assign(new FakeNode('compressor'), { threshold: this.param(), ratio: this.param() }),
    );
  }

  createDelay(): FakeNode & { delayTime: FakeParam } {
    return this.add(Object.assign(new FakeNode('delay'), { delayTime: this.param() }));
  }

  createConvolver(): FakeNode & { buffer: unknown } {
    return this.add(Object.assign(new FakeNode('convolver'), { buffer: null as unknown }));
  }

  createBiquadFilter(): FakeNode & {
    type: string;
    frequency: FakeParam;
    Q: FakeParam;
    gain: FakeParam;
  } {
    return this.add(
      Object.assign(new FakeNode('biquad'), {
        type: '',
        frequency: this.param(),
        Q: this.param(),
        gain: this.param(),
      }),
    );
  }

  createStereoPanner(): FakeNode & { pan: FakeParam } {
    return this.add(Object.assign(new FakeNode('panner'), { pan: this.param() }));
  }

  createOscillator(): FakeSource {
    const source = this.add(new FakeSource('oscillator'));
    this.params.push(source.frequency);
    return source;
  }

  createBufferSource(): FakeSource {
    return this.add(new FakeSource('buffer-source'));
  }

  createBuffer(
    channels: number,
    length: number,
    sampleRate: number,
  ): {
    numberOfChannels: number;
    length: number;
    sampleRate: number;
    getChannelData: (channel: number) => Float32Array;
  } {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return {
      numberOfChannels: channels,
      length,
      sampleRate,
      getChannelData: (channel: number) => data[channel] ?? new Float32Array(length),
    };
  }

  sources(): FakeSource[] {
    return this.nodes.filter((node): node is FakeSource => node instanceof FakeSource);
  }

  asAudioContext(): AudioContext {
    return this as unknown as AudioContext;
  }
}
