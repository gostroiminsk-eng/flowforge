export interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

export class SpeechService {
  private recognition: any = null;
  private synthesis: SpeechSynthesis | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private mediaStream: MediaStream | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        this.recognition = new SR();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'ru-RU';
      }
      this.synthesis = window.speechSynthesis;
    }
  }

  isSupported() {
    return { recognition: !!this.recognition, synthesis: !!this.synthesis };
  }

  async initAudioAnalyser(): Promise<AnalyserNode | null> {
    if (this.audioContext && this.analyser) return this.analyser;
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioContext = new AudioContext();
      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);
      return this.analyser;
    } catch (e) { return null; }
  }

  startRecognition(onResult: (text: string, isFinal: boolean) => void) {
    if (!this.recognition) return;
    this.recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += t;
        else interim += t;
      }
      if (final) onResult(final, true);
      else if (interim) onResult(interim, false);
    };
    this.recognition.onend = () => { try { this.recognition.start(); } catch {} };
    try { this.recognition.start(); } catch {}
  }

  stopRecognition() {
    if (this.recognition) {
      this.recognition.onend = null;
      try { this.recognition.stop(); } catch {}
    }
    this.mediaStream?.getTracks().forEach(t => t.stop());
    this.mediaStream = null;
    this.audioContext?.close();
    this.audioContext = null;
    this.analyser = null;
  }

  speak(text: string, onEnd?: () => void) {
    if (!this.synthesis) { onEnd?.(); return; }
    this.synthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ru-RU';
    u.rate = 1.0;
    const voices = this.synthesis.getVoices();
    const rv = voices.find(v => v.lang.startsWith('ru'));
    if (rv) u.voice = rv;
    u.onend = () => onEnd?.();
    this.synthesis.speak(u);
  }

  stopSpeaking() { this.synthesis?.cancel(); }
  getAnalyser() { return this.analyser; }
}

export const speechService = new SpeechService();
