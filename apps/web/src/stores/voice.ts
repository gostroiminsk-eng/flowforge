import { create } from 'zustand';

interface VoiceState {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  transcript: string;
  response: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  volume: number;
  startListening: () => void;
  stopListening: () => void;
  setTranscript: (text: string) => void;
  setResponse: (text: string) => void;
  addMessage: (role: 'user' | 'assistant', text: string) => void;
  setVolume: (v: number) => void;
  setIsSpeaking: (v: boolean) => void;
  setIsProcessing: (v: boolean) => void;
  clearHistory: () => void;
}

export const useVoiceStore = create<VoiceState>((set, get) => ({
  isListening: false,
  isSpeaking: false,
  isProcessing: false,
  transcript: '',
  response: '',
  history: [],
  volume: 0,

  startListening: () => set({ isListening: true, transcript: '' }),
  stopListening: () => set({ isListening: false }),
  setTranscript: (text) => set({ transcript: text }),
  setResponse: (text) => set({ response: text }),
  addMessage: (role, text) => set({ history: [...get().history, { role, text }] }),
  setVolume: (v) => set({ volume: v }),
  setIsSpeaking: (v) => set({ isSpeaking: v }),
  setIsProcessing: (v) => set({ isProcessing: v }),
  clearHistory: () => set({ history: [], transcript: '', response: '' })
}));
