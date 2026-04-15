import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from '@google/genai';
import { BusinessProfile, StrategicPlan, Platform } from '../types';

function createBlob(data: Float32Array): { data: string; mimeType: string } {
  const int16 = new Int16Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const s = Math.max(-1, Math.min(1, data[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }

  let binary = '';
  const bytes = new Uint8Array(int16.buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }

  return {
    data: btoa(binary),
    mimeType: 'audio/pcm;rate=16000',
  };
}

function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export interface WarRoomCallbacks {
  onConnected?: () => void;
  onDisconnected?: () => void;
  onError?: (error: Error) => void;
  onPlanGenerated?: (plan: StrategicPlan) => void;
}

export class WarRoomSession {
  private ai: GoogleGenAI;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private nextStartTime = 0;
  private sources = new Set<AudioBufferSourceNode>();
  private sessionPromise: Promise<unknown> | null = null;
  private profile: BusinessProfile;
  private callbacks: WarRoomCallbacks;
  private mediaStream: MediaStream | null = null;
  private scriptProcessor: ScriptProcessorNode | null = null;
  private mediaStreamSource: MediaStreamAudioSourceNode | null = null;
  private outputNode: GainNode | null = null;
  private isDisconnected = false;

  constructor(profile: BusinessProfile, apiKey: string, callbacks: WarRoomCallbacks = {}) {
    this.ai = new GoogleGenAI({ apiKey });
    this.profile = profile;
    this.callbacks = callbacks;
  }

  async connect(): Promise<void> {
    if (this.isDisconnected) {
      throw new Error('Session already disconnected. Create a new WarRoomSession.');
    }

    this.inputAudioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)({ sampleRate: 16000 });
    this.outputAudioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)({ sampleRate: 24000 });

    if (this.outputAudioContext.state === 'suspended') {
      await this.outputAudioContext.resume();
    }

    this.outputNode = this.outputAudioContext.createGain();
    this.outputNode.connect(this.outputAudioContext.destination);

    const createBattlePlanTool: FunctionDeclaration = {
      name: 'createBattlePlan',
      description: 'Generates a strategic marketing campaign plan based on the conversation and deploys it to the dashboard.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          campaignName: { type: Type.STRING, description: 'A catchy name for the campaign' },
          goal: { type: Type.STRING, description: 'The primary objective (e.g., Sales, Awareness)' },
          tone: { type: Type.STRING, description: 'The specific tone for this campaign' },
          platforms: {
            type: Type.ARRAY,
            items: { type: Type.STRING, enum: Object.values(Platform) },
            description: 'List of social platforms to target'
          },
          strategySummary: { type: Type.STRING, description: 'A 2-sentence summary of the strategy' }
        },
        required: ['campaignName', 'goal', 'tone', 'platforms', 'strategySummary']
      }
    };

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      throw new Error('Microphone permission denied. Please allow microphone access and try again.');
    }

    this.sessionPromise = this.ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-12-2025',
      callbacks: {
        onopen: () => {
          console.log('War Room Connection Established');
          this.callbacks.onConnected?.();

          if (!this.inputAudioContext || !this.mediaStream) return;

          this.mediaStreamSource = this.inputAudioContext.createMediaStreamSource(this.mediaStream);
          this.scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);

          this.scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
            if (this.isDisconnected) return;

            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
            const pcmBlob = createBlob(inputData);

            this.sessionPromise?.then((session: unknown) => {
              if (!this.isDisconnected && session && typeof session === 'object' && 'sendRealtimeInput' in session) {
                (session as { sendRealtimeInput: (input: unknown) => void }).sendRealtimeInput({ media: pcmBlob });
              }
            }).catch(() => {});
          };

          this.mediaStreamSource.connect(this.scriptProcessor);
          this.scriptProcessor.connect(this.inputAudioContext.destination);
        },
        onmessage: async (message: LiveServerMessage) => {
          if (this.isDisconnected) return;

          if (message.toolCall && message.toolCall.functionCalls) {
            for (const fc of message.toolCall.functionCalls) {
              if (fc.name === 'createBattlePlan') {
                console.log('Generals are drafting the plan...', fc.args);
                this.callbacks.onPlanGenerated?.(fc.args as unknown as StrategicPlan);

                this.sessionPromise?.then((session: unknown) => {
                  if (!this.isDisconnected && session && typeof session === 'object' && 'sendToolResponse' in session) {
                    (session as { sendToolResponse: (response: unknown) => void }).sendToolResponse({
                      functionResponses: {
                        id: fc.id,
                        name: fc.name,
                        response: { result: 'Plan deployed to dashboard successfully.' }
                      }
                    });
                  }
                }).catch(() => {});
              }
            }
          }

          const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (base64Audio && this.outputAudioContext && this.outputNode) {
            this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);

            try {
              const audioBuffer = await decodeAudioData(
                decode(base64Audio),
                this.outputAudioContext,
                24000,
                1
              );

              const source = this.outputAudioContext.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(this.outputNode);

              const onEnded = () => {
                this.sources.delete(source);
                source.removeEventListener('ended', onEnded);
              };
              source.addEventListener('ended', onEnded);

              source.start(this.nextStartTime);
              this.nextStartTime += audioBuffer.duration;
              this.sources.add(source);
            } catch (e) {
              console.error('Audio decode error:', e);
            }
          }

          if (message.serverContent?.interrupted) {
            this.sources.forEach(s => {
              try { s.stop(); } catch {}
            });
            this.sources.clear();
            this.nextStartTime = 0;
          }
        },
        onclose: () => {
          console.log('War Room Connection Closed');
          this.callbacks.onDisconnected?.();
        },
        onerror: (err: unknown) => {
          console.error('War Room Error', err);
          if (err instanceof Error) {
            this.callbacks.onError?.(err);
          }
        }
      },
      config: {
        responseModalities: [Modality.AUDIO],
        tools: [{ functionDeclarations: [createBattlePlanTool] }],
        systemInstruction: `You are the War Room Commander for ${this.profile.name}.
          Your job is to consult the user on marketing crises or strategies via voice.
          Be decisive, military-efficient, but creative.
          When the user agrees on a course of action, call the 'createBattlePlan' tool to deploy it.
          Current Context: Industry: ${this.profile.industry}, Goal: ${this.profile.goals.join(', ')}.`,
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
        }
      }
    });
  }

  async disconnect(): Promise<void> {
    if (this.isDisconnected) return;
    this.isDisconnected = true;

    this.sources.forEach(s => {
      try { s.stop(); } catch {}
    });
    this.sources.clear();

    if (this.scriptProcessor) {
      try { this.scriptProcessor.disconnect(); } catch {}
      this.scriptProcessor.onaudioprocess = null;
      this.scriptProcessor = null;
    }

    if (this.mediaStreamSource) {
      try { this.mediaStreamSource.disconnect(); } catch {}
      this.mediaStreamSource = null;
    }

    if (this.outputNode) {
      try { this.outputNode.disconnect(); } catch {}
      this.outputNode = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => t.stop());
      this.mediaStream = null;
    }

    if (this.inputAudioContext?.state !== 'closed') {
      try { await this.inputAudioContext?.close(); } catch {}
    }
    this.inputAudioContext = null;

    if (this.outputAudioContext?.state !== 'closed') {
      try { await this.outputAudioContext?.close(); } catch {}
    }
    this.outputAudioContext = null;

    if (this.sessionPromise) {
      try {
        const session = await this.sessionPromise;
        if (session && typeof session === 'object' && 'close' in session) {
          (session as { close: () => void }).close();
        }
      } catch {}
      this.sessionPromise = null;
    }

    this.nextStartTime = 0;
    console.log('War Room fully disconnected and cleaned up');
    this.callbacks.onDisconnected?.();
  }

  isActive(): boolean {
    return !this.isDisconnected;
  }
}