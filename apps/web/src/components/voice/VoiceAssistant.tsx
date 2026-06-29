import React, { useRef, useEffect, useCallback, useState } from 'react';
import { Mic, MicOff, Volume2, Trash2, Send, Bot, User, Loader2, BookOpen, Code } from 'lucide-react';
import { useVoiceStore } from '../../stores/voice';
import { speechService } from '../../services/speech';
import { searchKnowledge, PROJECT_KNOWLEDGE } from '../../knowledge/project';

function getAIResponse(input: string): string {
  const lower = input.toLowerCase();
  const results = searchKnowledge(input);
  
  if (results.length > 0) {
    const best = results[0];
    let response = `${best.title}:\n\n${best.content}`;
    if (best.files && best.files.length > 0) {
      response += `\n\nФайлы: ${best.files.join(', ')}`;
    }
    if (results.length > 1) {
      response += `\n\nТакже по теме: ${results.slice(1).map(r => r.title).join(', ')}`;
    }
    return response;
  }

  if (lower.includes('привет')) return 'Привет! Я FlowForge AI. Могу рассказать об архитектуре проекта, объяснить код, помочь с workflow. Что вас интересует?';
  if (lower.includes('помощь') || lower.includes('что можешь')) return 'Я могу:\n1. Объяснить архитектуру проекта\n2. Рассказать о любом файле кода\n3. Описать как работает движок\n4. Объяснить API endpoints\n5. Помочь с workflow\n6. Рассказать о типах нод\n\nСпросите: "Как работает engine?" или "Что в db/index.ts?"';
  if (lower.includes('файл') || lower.includes('код') || lower.includes('code')) {
    if (lower.includes('engine') || lower.includes('движок')) return searchKnowledge('engine')[0]?.content || 'Файл: apps/api/src/engine/index.ts — Движок исполнения workflow';
    if (lower.includes('db') || lower.includes('база')) return searchKnowledge('database')[0]?.content || 'Файл: apps/api/src/db/index.ts — SQLite база данных';
    if (lower.includes('auth')) return searchKnowledge('auth')[0]?.content || 'Файл: apps/api/src/auth/middleware.ts — Аутентификация';
    if (lower.includes('canvas') || lower.includes('react')) return searchKnowledge('react canvas')[0]?.content || 'Файл: apps/web/src/components/canvas/FlowCanvas.tsx';
    return 'Уточните какой файл вас интересует. Например: "Что в engine/index.ts?" или "Объясни db"';
  }
  return `Я FlowForge AI ассистент. Спросите об архитектуре, коде или workflow.\n\nПопробуйте:\n• "Как работает engine?"\n• "Что в db/index.ts?"\n• "Объясни API"\n• "Какие типы нод есть?"\n• "Как работает аутентификация?"`;
}

export default function VoiceAssistant() {
  const { isListening, isSpeaking, isProcessing, transcript, response, history, startListening, stopListening, setTranscript, setResponse, addMessage, setVolume, setIsSpeaking, setIsProcessing, clearHistory } = useVoiceStore();
  const [textInput, setTextInput] = useState('');
  const [showTopics, setShowTopics] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const historyEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { historyEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [history]);
  useEffect(() => {
    if (isListening) startVisualization();
    else { cancelAnimationFrame(animFrameRef.current); clearCanvas(); }
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [isListening]);

  const startVisualization = async () => {
    const analyser = await speechService.initAudioAnalyser();
    if (!analyser || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const draw = () => {
      analyser.getByteFrequencyData(dataArray);
      setVolume(dataArray.reduce((a, b) => a + b, 0) / bufferLength / 255);
      ctx.clearRect(0, 0, canvasRef.current!.width, canvasRef.current!.height);
      const barWidth = canvasRef.current!.width / bufferLength * 2.5;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvasRef.current!.height * 0.8;
        ctx.fillStyle = `hsla(${220 + (i / bufferLength) * 60}, 80%, 60%, 0.8)`;
        ctx.fillRect(x, canvasRef.current!.height - barHeight, barWidth - 1, barHeight);
        x += barWidth;
      }
      animFrameRef.current = requestAnimationFrame(draw);
    };
    draw();
  };

  const clearCanvas = () => {
    if (canvasRef.current) canvasRef.current.getContext('2d')?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
  };

  const processMessage = async (text: string) => {
    addMessage('user', text);
    setIsProcessing(true);
    await new Promise(r => setTimeout(r, 300 + Math.random() * 700));
    const aiResponse = getAIResponse(text);
    addMessage('assistant', aiResponse);
    setResponse(aiResponse);
    setIsProcessing(false);
    speechService.speak(aiResponse.substring(0, 500), () => setIsSpeaking(false), () => setIsSpeaking(true));
    setIsSpeaking(true);
  };

  const handleToggleListening = useCallback(() => {
    if (isListening) {
      speechService.stopRecognition();
      stopListening();
      if (transcript.trim()) processMessage(transcript.trim());
    } else {
      startListening();
      speechService.startRecognition((text, isFinal) => {
        setTranscript(text);
        if (isFinal) { processMessage(text); speechService.stopRecognition(); stopListening(); }
      });
    }
  }, [isListening, transcript]);

  const handleSendText = () => {
    if (!textInput.trim()) return;
    processMessage(textInput.trim());
    setTextInput('');
    inputRef.current?.focus();
  };

  const quickQuestions = [
    'Как работает engine?',
    'Что в db/index.ts?',
    'Объясни API',
    'Какие типы нод?',
    'Как работает аутентификация?',
    'Архитектура проекта',
    'Как работает React Flow?',
    'Что такое Zustand?'
  ];

  return (
    <div className="flex flex-col h-full bg-dark-950">
      <div className="flex items-center justify-between px-4 py-3 bg-dark-900 border-b border-dark-700">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${isListening ? 'bg-green-500 animate-pulse' : isSpeaking ? 'bg-blue-500 animate-pulse' : 'bg-dark-500'}`} />
          <h2 className="text-sm font-semibold text-dark-100">Code Assistant</h2>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setShowTopics(!showTopics)} className={`p-1.5 rounded-md ${showTopics ? 'text-primary-400 bg-primary-600/20' : 'text-dark-400 hover:text-dark-200'}`} title="Topics"><BookOpen size={14} /></button>
          <button onClick={clearHistory} className="p-1.5 text-dark-400 hover:text-dark-200 rounded-md"><Trash2 size={14} /></button>
        </div>
      </div>

      {/* Voice Visualizer */}
      <div className="relative flex-shrink-0">
        <div className="h-28 bg-dark-900 flex items-center justify-center relative overflow-hidden">
          <canvas ref={canvasRef} width={400} height={112} className="absolute inset-0 w-full h-full" />
          {isListening && <div className="absolute inset-0 flex items-center justify-center z-10"><div className="text-3xl font-bold text-primary-400">{transcript || <span className="text-dark-500 text-base">Listening...</span>}</div></div>}
          {!isListening && !isSpeaking && !isProcessing && <div className="text-center z-10"><div className="text-dark-400 text-sm">Ask about code, architecture, or workflow</div></div>}
          {isSpeaking && <div className="absolute inset-0 flex items-center justify-center z-10"><div className="text-base text-primary-300 animate-pulse px-4">{response.substring(0, 100)}...</div></div>}
        </div>
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20">
          <button onClick={handleToggleListening} className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${isListening ? 'bg-red-500 hover:bg-red-600 scale-110 shadow-red-500/50' : 'bg-primary-600 hover:bg-primary-500 shadow-primary-500/30'}`}>
            {isListening ? <MicOff size={20} className="text-white" /> : <Mic size={20} className="text-white" />}
          </button>
        </div>
        <div className="absolute top-2 right-2 z-20">
          {isProcessing && <div className="flex items-center gap-1 px-2 py-0.5 bg-primary-600/20 rounded-full"><Loader2 size={10} className="text-primary-400 animate-spin" /><span className="text-xs text-primary-400">Thinking...</span></div>}
          {isSpeaking && <div className="flex items-center gap-1 px-2 py-0.5 bg-blue-600/20 rounded-full"><Volume2 size={10} className="text-blue-400" /><span className="text-xs text-blue-400">Speaking...</span></div>}
        </div>
      </div>

      {/* Quick Topics */}
      {showTopics && (
        <div className="flex-shrink-0 px-3 py-2 bg-dark-900 border-b border-dark-700">
          <div className="text-xs text-dark-400 mb-1.5">Quick questions:</div>
          <div className="flex flex-wrap gap-1">
            {quickQuestions.map((q, i) => (
              <button key={i} onClick={() => { processMessage(q); setShowTopics(false); }} className="px-2 py-1 bg-dark-800 hover:bg-dark-700 border border-dark-600 rounded text-xs text-dark-200 transition-colors">{q}</button>
            ))}
          </div>
        </div>
      )}

      {/* Chat History */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {history.length === 0 && (
          <div className="text-center py-6">
            <Code size={32} className="mx-auto text-dark-600 mb-2" />
            <p className="text-dark-400 text-sm">Ask me about the project code</p>
            <p className="text-dark-500 text-xs mt-1">"How does the engine work?" or "What's in db/index.ts?"</p>
          </div>
        )}
        {history.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : ''}`}>
            {msg.role === 'assistant' && <div className="w-6 h-6 rounded-full bg-primary-600/20 flex items-center justify-center flex-shrink-0 mt-1"><Bot size={12} className="text-primary-400" /></div>}
            <div className={`max-w-[85%] rounded-lg px-3 py-2 text-xs whitespace-pre-wrap ${msg.role === 'user' ? 'bg-primary-600 text-white rounded-tr-sm' : 'bg-dark-800 text-dark-100 rounded-tl-sm border border-dark-700'}`}>{msg.text}</div>
            {msg.role === 'user' && <div className="w-6 h-6 rounded-full bg-dark-600 flex items-center justify-center flex-shrink-0 mt-1"><User size={12} className="text-dark-300" /></div>}
          </div>
        ))}
        <div ref={historyEndRef} />
      </div>

      {/* Text Input */}
      <div className="flex-shrink-0 p-2 border-t border-dark-700 bg-dark-900">
        <div className="flex gap-2">
          <input ref={inputRef} type="text" value={textInput} onChange={(e) => setTextInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendText())} placeholder="Ask about code..." className="flex-1 bg-dark-800 border border-dark-600 rounded-lg px-3 py-2 text-xs text-dark-100 placeholder-dark-500 focus:outline-none focus:border-primary-500" />
          <button onClick={handleSendText} disabled={!textInput.trim()} className="px-3 py-2 bg-primary-600 hover:bg-primary-500 disabled:bg-dark-700 text-white rounded-lg"><Send size={14} /></button>
        </div>
      </div>
    </div>
  );
}
