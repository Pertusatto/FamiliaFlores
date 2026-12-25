import React, { useState, useEffect, useRef, useCallback } from 'react';
import { User, ChatMessage, Podcast, UserRole } from '../types';
import { mockService } from '../services/mockService';
import { Mic2, Send, Sparkles, Play, Pause, Radio, Loader2, Volume2, Save, ScrollText, Music, Trash2, Download, FileText, ShieldCheck } from 'lucide-react';
import { RichText } from '../components/RichText';
import { ShareButton } from '../components/ShareButton';

interface GabineteProps {
  user: User;
}

interface AiUsage {
  textRemaining: number;
  textLimit: number;
  ttsRemaining: number;
  ttsLimit: number;
}

interface CachedAudio {
  url: string;
  blob: Blob;
}

// Convert raw 24kHz 16-bit mono PCM base64 (or already-encoded audio) into a playable WAV Blob once
function audioBase64ToBlob(base64: string, sampleRate = 24000): Blob {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const raw = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    raw[i] = binaryString.charCodeAt(i);
  }

  // Detect already-containerized audio (RIFF/WAV, ID3/MP3, OggS)
  if (len >= 4) {
    const h0 = raw[0], h1 = raw[1], h2 = raw[2], h3 = raw[3];
    if (h0 === 0x52 && h1 === 0x49 && h2 === 0x46 && h3 === 0x46) {
      return new Blob([raw], { type: 'audio/wav' });
    }
    if ((h0 === 0x49 && h1 === 0x44 && h2 === 0x33) || (h0 === 0xff && (h1 & 0xe0) === 0xe0)) {
      return new Blob([raw], { type: 'audio/mpeg' });
    }
    if (h0 === 0x4f && h1 === 0x67 && h2 === 0x67 && h3 === 0x53) {
      return new Blob([raw], { type: 'audio/ogg' });
    }
  }

  // Build standard 44-byte WAV header for 16-bit signed mono PCM
  const dataLen = len - (len % 2);
  const buffer = new ArrayBuffer(44 + dataLen);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataLen, true);

  new Uint8Array(buffer, 44).set(raw.subarray(0, dataLen));
  return new Blob([buffer], { type: 'audio/wav' });
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const Gabinete: React.FC<GabineteProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'RADIO' | 'ARCHIVERO'>('RADIO');

  // Archivero (Chat) State
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'model',
      text: `Saludos, ${user.name}. Soy el Archivero de la Familia Flores. El fondo documental está a su disposición. ¿Qué registro o dato histórico desea consultar hoy?`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Radio State
  const [podcastTopic, setPodcastTopic] = useState('Resumen Semanal');
  const [customTopic, setCustomTopic] = useState('');
  const [isCustomTopic, setIsCustomTopic] = useState(false);
  const [isGeneratingPodcast, setIsGeneratingPodcast] = useState(false);
  const [isSavingPodcast, setIsSavingPodcast] = useState(false);
  const [podcastStatus, setPodcastStatus] = useState('');
  const [currentScript, setCurrentScript] = useState('');
  const [showScript, setShowScript] = useState(false);

  // Current generated (unsaved) episode
  const [currentAudioBase64, setCurrentAudioBase64] = useState<string | null>(null);
  const [currentAudioSrc, setCurrentAudioSrc] = useState<string | null>(null);
  const [currentEpisodeTopic, setCurrentEpisodeTopic] = useState('');

  // Native HTML5 Audio Player State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobCacheRef = useRef<Map<string, CachedAudio>>(new Map());
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  const [savedPodcasts, setSavedPodcasts] = useState<Podcast[]>([]);
  const [aiUsage, setAiUsage] = useState<AiUsage | null>(null);

  const refreshUsage = useCallback(async () => {
    try {
      const res = await fetch('/api/gemini/usage');
      if (res.ok) {
        const data = await res.json();
        setAiUsage({
          textRemaining: Number(data.textRemaining) ?? 0,
          textLimit: Number(data.textLimit) ?? 0,
          ttsRemaining: Number(data.ttsRemaining) ?? 0,
          ttsLimit: Number(data.ttsLimit) ?? 0,
        });
      }
    } catch {
      // Ignore usage badge fetch failure
    }
  }, []);

  useEffect(() => {
    mockService.getPodcasts().then(setSavedPodcasts).catch(() => {});
    refreshUsage();

    const cache = blobCacheRef.current;
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      for (const entry of cache.values()) {
        URL.revokeObjectURL(entry.url);
      }
      cache.clear();
    };
  }, [refreshUsage]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getCachedAudio = (trackId: string, base64: string): CachedAudio => {
    const existing = blobCacheRef.current.get(trackId);
    if (existing) return existing;
    const blob = audioBase64ToBlob(base64, 24000);
    const url = URL.createObjectURL(blob);
    const entry = { url, blob };
    blobCacheRef.current.set(trackId, entry);
    return entry;
  };

  const resolveTrackSource = (trackId: string, pod?: { audioUrl?: string; audioBase64?: string }): string | null => {
    if (pod?.audioUrl) return pod.audioUrl;
    if (pod?.audioBase64) return getCachedAudio(trackId, pod.audioBase64).url;
    return null;
  };

  const ensureAudioElement = () => {
    if (!audioRef.current) {
      const el = new Audio();
      el.preload = 'auto';
      el.addEventListener('timeupdate', () => setCurrentTime(el.currentTime || 0));
      el.addEventListener('loadedmetadata', () => setDuration(el.duration || 0));
      el.addEventListener('durationchange', () => setDuration(el.duration || 0));
      el.addEventListener('play', () => setIsPlaying(true));
      el.addEventListener('pause', () => setIsPlaying(false));
      el.addEventListener('ended', () => {
        setIsPlaying(false);
        setCurrentTime(0);
      });
      el.addEventListener('error', () => {
        setIsPlaying(false);
        setPodcastStatus('Error al reproducir audio.');
      });
      audioRef.current = el;
    }
    return audioRef.current;
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const togglePlayTrack = async (trackId: string, src: string | null) => {
    if (!src) {
      setPodcastStatus('Audio no disponible para este episodio.');
      return;
    }
    const el = ensureAudioElement();
    try {
      if (activeTrackId === trackId && el.src === src) {
        if (el.paused) {
          el.playbackRate = playbackRate;
          await el.play();
        } else {
          el.pause();
        }
        return;
      }

      el.pause();
      el.src = src;
      el.playbackRate = playbackRate;
      el.currentTime = 0;
      setActiveTrackId(trackId);
      setCurrentTime(0);
      setDuration(0);
      await el.play();
    } catch (e) {
      console.error('Playback error', e);
      setIsPlaying(false);
      setPodcastStatus('Pulsa de nuevo para reproducir el audio.');
    }
  };

  const handleSeek = (value: number) => {
    const el = audioRef.current;
    if (el && Number.isFinite(value)) {
      el.currentTime = value;
      setCurrentTime(value);
    }
  };

  const cyclePlaybackRate = () => {
    const rates = [1, 1.25, 1.5];
    const next = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    setPlaybackRate(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  // Compact context builder to keep token usage and AI costs low
  const getContext = async () => {
    try {
      const [members, posts, velez, media, announcements, events] = await Promise.all([
        mockService.getTreeMembers(),
        mockService.getPosts(),
        mockService.getVelezContent(),
        mockService.getAllMedia(),
        mockService.getAnnouncements(),
        mockService.getHistoricalEvents(),
      ]);

      let contextStr = '--- CONTEXTO DEL PORTAL FAMILIA FLORES ---\n\n';
      contextStr += '--- ÁRBOL GENEALÓGICO (MUESTRA) ---\n';
      contextStr +=
        members
          .slice(0, 25)
          .map((m) => `${m.name} (${m.birthDate || '?'}${m.deathDate ? ' - ' + m.deathDate : ''}): ${(m.description || 'Sin bio').slice(0, 80)}`)
          .join('\n') + '\n\n';

      contextStr += '--- MEMORIAS RECIENTES ---\n';
      contextStr +=
        posts
          .slice(0, 6)
          .map((p) => `Título: "${p.title}" por ${p.authorName} (${new Date(p.date).toLocaleDateString()}). ${(p.content || '').slice(0, 90)}...`)
          .join('\n') + '\n\n';

      contextStr += '--- ÁLBUM (MUESTRA) ---\n';
      const photoMedia = media.filter((m) => m.type === 'PHOTO').slice(0, 5);
      contextStr += photoMedia.map((m) => `Foto: "${m.title}" (${(m.description || '').slice(0, 60)})`).join('\n') + '\n\n';

      contextStr += '--- LOS VÉLEZ ---\n';
      contextStr += `${(velez.description || '').slice(0, 260)}\nPuntos: ${(velez.highlights || []).slice(0, 6).map((h) => h.title).join(', ')}\n\n`;

      contextStr += '--- ANUNCIOS ---\n';
      const generalAnnouncements = announcements.filter((a) => a.type !== 'ESTANCIA').slice(0, 8);
      contextStr += generalAnnouncements.map((a) => `(${a.date}): ${a.title} - ${(a.message || '').slice(0, 100)}`).join('\n') + '\n\n';

      contextStr += '--- HISTORIA ---\n';
      contextStr += events.slice(0, 15).map((e) => `${e.year} (${e.type}): ${e.title}`).join('\n') + '\n';

      // Hard client-side cap to stay well below server cap
      return contextStr.slice(0, 9000);
    } catch (e) {
      console.error('Error gathering context', e);
      return 'Contexto no disponible por error técnico.';
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isTyping) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input.trim(), timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const context = await getContext();
      const systemPrompt = `Eres el Archivero oficial de la Familia Flores.
Actúa como un historiador profesional y riguroso, conciso y directo.
- Usa lenguaje técnico de archivística ("según los registros", "consta en el archivo").
- Basa tus respuestas estrictamente en el contexto proporcionado. Si falta información, indica que hay una "laguna documental".
- No tienes acceso a información sobre reservas o disponibilidad de estancias.`;

      const res = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gemini-3-flash-preview',
          contents: `Contexto:\n${context}\n\nConsulta (${user.name}): ${userMsg.text}`,
          config: { systemInstruction: systemPrompt, maxOutputTokens: 700 },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Error al consultar el archivo.');
      }
      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'model',
          text: data.text || 'No he podido recuperar esa información del archivo en este momento.',
          timestamp: new Date(),
        },
      ]);
      refreshUsage();
    } catch (error: any) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'model',
          text: error?.message || 'Ha ocurrido un error técnico al consultar el archivo.',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleGeneratePodcast = async () => {
    if (isGeneratingPodcast) return;
    const topic = (isCustomTopic ? customTopic : podcastTopic).trim();
    if (!topic) {
      setPodcastStatus('Escribe un tema para el episodio.');
      return;
    }

    setIsGeneratingPodcast(true);
    setCurrentAudioBase64(null);
    setCurrentAudioSrc(null);
    setCurrentScript('');
    setShowScript(false);
    setCurrentEpisodeTopic(topic);
    stopAudio();

    try {
      const context = await getContext();
      setPodcastStatus('Redactando guion...');

      const scriptPrompt = `Genera un guion de radio breve (aprox 110-140 palabras) entre dos locutores, Paco y Charo.
Tema: ${topic}.

Contexto:
${context}

Instrucciones:
- Español de España (Castellano).
- NO menciones reservas, habitaciones ni disponibilidad.
- Paco: tono sereno y sentimental, amante de la historia.
- Charo: alegre y vivaz, amante de las novedades familiares.
- Formato estricto: solo líneas que empiecen por "Paco:" o "Charo:". Sin markdown ni negritas.`;

      const scriptRes = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gemini-3-flash-preview',
          contents: scriptPrompt,
          config: { maxOutputTokens: 500 },
        }),
      });
      if (!scriptRes.ok) {
        const err = await scriptRes.json().catch(() => ({}));
        throw new Error(err.error || 'No se pudo generar el guion.');
      }
      const scriptData = await scriptRes.json();
      const scriptText = scriptData.text;
      if (!scriptText) throw new Error('No se pudo generar el guion.');

      const cleanScript = String(scriptText)
        .replace(/```(?:json|text|markdown)?\n?/g, '')
        .replace(/```$/g, '')
        .trim()
        .slice(0, 2200);
      setCurrentScript(cleanScript);

      // Step 2: Generate Audio
      setPodcastStatus('Produciendo audio...');
      const ttsRes = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gemini-2.5-flash-preview-tts',
          contents: [{ parts: [{ text: cleanScript }] }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              multiSpeakerVoiceConfig: {
                speakerVoiceConfigs: [
                  { speaker: 'Paco', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Fenrir' } } },
                  { speaker: 'Charo', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
                ],
              },
            },
          },
        }),
      });
      if (!ttsRes.ok) {
        const err = await ttsRes.json().catch(() => ({}));
        throw new Error(err.error || 'Error generando audio.');
      }
      const ttsData = await ttsRes.json();
      const base64Audio = ttsData.audioBase64;

      if (base64Audio) {
        // Convert once right away so playback starts instantaneously on click
        const tempId = `current-${Date.now()}`;
        const cached = getCachedAudio(tempId, base64Audio);
        setCurrentAudioBase64(base64Audio);
        setCurrentAudioSrc(cached.url);
        setActiveTrackId(tempId);
        setCurrentTime(0);
        setDuration(0);
        const el = ensureAudioElement();
        el.src = cached.url;
        el.load(); // Pre-buffer immediately
        setPodcastStatus('¡Episodio listo!');
      } else {
        setPodcastStatus('Error generando audio (sin respuesta).');
      }
      refreshUsage();
    } catch (error: any) {
      console.error(error);
      setPodcastStatus(error?.message || 'Error técnico en el estudio.');
      refreshUsage();
    } finally {
      setIsGeneratingPodcast(false);
    }
  };

  const handleSavePodcast = async () => {
    if (!currentAudioBase64 || isSavingPodcast) return;
    setIsSavingPodcast(true);
    setPodcastStatus('Guardando en la fonoteca...');
    const topic = currentEpisodeTopic || (isCustomTopic ? customTopic : podcastTopic);
    const id = Date.now().toString();

    try {
      const blob = audioBase64ToBlob(currentAudioBase64, 24000);
      let audioUrl: string | undefined;
      let fallbackBase64: string | undefined;

      try {
        const file = new File([blob], `radio-flores-${id}.wav`, { type: 'audio/wav' });
        audioUrl = await mockService.uploadFile(file);
      } catch (uploadErr) {
        console.warn('Storage upload failed, checking Firestore fallback:', uploadErr);
        // Only fall back to inline base64 if safely below Firestore's 1MB document limit
        if (currentAudioBase64.length < 750000) {
          fallbackBase64 = currentAudioBase64;
        } else {
          throw new Error('No se pudo subir el audio al almacenamiento. Puedes descargarlo o compartirlo directamente.');
        }
      }

      await mockService.addPodcast({
        id,
        title: `Radio Flores: ${topic.substring(0, 32)}`,
        topic,
        audioUrl,
        audioBase64: fallbackBase64,
        script: currentScript || undefined,
        createdAt: new Date().toISOString(),
        createdBy: user.name,
      });
      const pods = await mockService.getPodcasts();
      setSavedPodcasts(pods);
      setPodcastStatus('Guardado en la fonoteca.');
    } catch (err: any) {
      console.error('Error saving podcast:', err);
      setPodcastStatus(err?.message || 'Error al guardar el episodio.');
    } finally {
      setIsSavingPodcast(false);
    }
  };

  const handleDeletePodcast = async (id: string) => {
    if (window.confirm('¿Eliminar este episodio de la fonoteca?')) {
      try {
        if (activeTrackId === id) {
          stopAudio();
          setActiveTrackId(null);
        }
        await mockService.deletePodcast(id);
        const pods = await mockService.getPodcasts();
        setSavedPodcasts(pods);
      } catch (err) {
        console.error(err);
        alert('Error al eliminar el episodio.');
      }
    }
  };

  const getCurrentAudioFile = (): File | null => {
    if (!currentAudioBase64) return null;
    const blob = audioBase64ToBlob(currentAudioBase64, 24000);
    return new File([blob], `radio-flores-${Date.now()}.wav`, { type: 'audio/wav' });
  };

  const getPodcastAudioFile = async (pod: Podcast): Promise<File | null> => {
    try {
      if (pod.audioBase64) {
        const cached = getCachedAudio(pod.id, pod.audioBase64);
        return new File([cached.blob], `radio-flores-${pod.id}.wav`, { type: 'audio/wav' });
      }
      if (pod.audioUrl) {
        const res = await fetch(pod.audioUrl);
        if (!res.ok) return null;
        const blob = await res.blob();
        return new File([blob], `radio-flores-${pod.id}.wav`, { type: blob.type || 'audio/wav' });
      }
    } catch {
      return null;
    }
    return null;
  };

  const currentTrackIsActive = Boolean(currentAudioSrc && activeTrackId?.startsWith('current-'));

  return (
    <div className="space-y-6 p-4 sm:p-6 min-h-[calc(100dvh-6rem)] lg:h-[calc(100vh-6rem)] flex flex-col">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-zinc-900 flex items-center">
            <Mic2 className="w-8 h-8 mr-3 text-rose-500" /> Gabinete
          </h2>
          <p className="text-zinc-500 mt-1 text-sm sm:text-base">Inteligencia Artificial al servicio de la familia.</p>
          {aiUsage && (
            <p className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-100 inline-flex items-center gap-1.5 px-3 py-1 rounded-full mt-2 font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Cuota hoy: {aiUsage.textRemaining}/{aiUsage.textLimit} consultas · {aiUsage.ttsRemaining}/{aiUsage.ttsLimit} episodios
            </p>
          )}
        </div>

        <div className="bg-white p-1 rounded-full border border-zinc-200 flex shadow-sm">
          <button
            onClick={() => setActiveTab('RADIO')}
            className={`px-5 sm:px-6 py-2 rounded-full text-sm font-bold transition-all flex items-center ${
              activeTab === 'RADIO' ? 'bg-zinc-900 text-white shadow-md' : 'text-zinc-500 hover:bg-zinc-50'
            }`}
          >
            <Radio className="w-4 h-4 mr-2" /> Radio Flores
          </button>
          <button
            onClick={() => setActiveTab('ARCHIVERO')}
            className={`px-5 sm:px-6 py-2 rounded-full text-sm font-bold transition-all flex items-center ${
              activeTab === 'ARCHIVERO' ? 'bg-zinc-900 text-white shadow-md' : 'text-zinc-500 hover:bg-zinc-50'
            }`}
          >
            <ScrollText className="w-4 h-4 mr-2" /> Archivero
          </button>
        </div>
      </div>

      {/* Radio Tab */}
      {activeTab === 'RADIO' && (
        <div className="flex-1 flex flex-col lg:flex-row gap-6 lg:overflow-hidden">
          {/* Generator Panel */}
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="bg-zinc-900 text-white p-6 sm:p-10 rounded-[2.5rem] sm:rounded-[3rem] shadow-2xl w-full max-w-xl relative overflow-hidden border-4 border-zinc-800">
              <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/20 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2"></div>

              <div className="relative z-10 flex flex-col items-center text-center">
                <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-br from-zinc-800 to-black rounded-3xl border border-zinc-700 flex items-center justify-center mb-5 shadow-inner relative">
                  <div className={`absolute inset-0 bg-rose-500/10 rounded-3xl ${isPlaying ? 'animate-pulse' : ''}`}></div>
                  <Radio className="w-10 h-10 sm:w-12 sm:h-12 text-rose-500" />
                </div>

                <h3 className="text-2xl font-serif font-bold mb-1 tracking-wide">Radio Flores</h3>
                <p className="text-zinc-400 mb-5 text-xs uppercase tracking-widest">La voz de la familia</p>

                {!currentAudioSrc && !isGeneratingPodcast && (
                  <div className="space-y-4 w-full">
                    <div className="bg-zinc-800/50 p-4 rounded-2xl border border-zinc-700">
                      <label className="text-xs text-zinc-400 font-bold block mb-2 uppercase text-left">Tema del Episodio</label>
                      {!isCustomTopic ? (
                        <select
                          value={podcastTopic}
                          onChange={(e) => setPodcastTopic(e.target.value)}
                          className="w-full bg-zinc-900 text-white font-bold p-2.5 rounded-lg outline-none border border-zinc-700 mb-2"
                        >
                          <option value="Resumen Semanal">Resumen Semanal</option>
                          <option value="Historias del Abuelo">Historias del Abuelo</option>
                          <option value="Cotilleos de Los Vélez">Cotilleos de Los Vélez</option>
                          <option value="El tiempo en la finca">El tiempo en la finca</option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={customTopic}
                          onChange={(e) => setCustomTopic(e.target.value)}
                          maxLength={120}
                          placeholder="Escribe el tema aquí..."
                          className="w-full bg-transparent text-white font-bold p-2 outline-none border-b border-rose-500 mb-2 placeholder-zinc-600"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setIsCustomTopic(!isCustomTopic)}
                        className="text-xs text-rose-400 hover:text-rose-300 underline block text-right ml-auto"
                      >
                        {isCustomTopic ? 'Usar lista predefinida' : 'Escribir tema libre'}
                      </button>
                    </div>

                    {podcastStatus && (
                      <p className="text-xs font-bold text-rose-300 bg-rose-950/50 border border-rose-800/50 rounded-xl px-3 py-2">
                        {podcastStatus}
                      </p>
                    )}

                    <button
                      onClick={handleGeneratePodcast}
                      disabled={isGeneratingPodcast || (aiUsage !== null && aiUsage.ttsRemaining <= 0)}
                      className="w-full bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-4 rounded-full font-bold shadow-lg shadow-rose-900/50 transition-all flex items-center justify-center"
                    >
                      <Sparkles className="w-5 h-5 mr-2" /> Generar Episodio
                    </button>
                  </div>
                )}

                {isGeneratingPodcast && (
                  <div className="flex flex-col items-center animate-pulse py-8">
                    <Loader2 className="w-10 h-10 text-rose-500 animate-spin mb-4" />
                    <p className="text-lg font-bold">{podcastStatus}</p>
                  </div>
                )}

                {currentAudioSrc && !isGeneratingPodcast && (
                  <div className="flex flex-col items-center w-full animate-[fadeIn_0.3s_ease-out]">
                    <p className="text-sm font-bold text-rose-200 mb-4 line-clamp-1">{currentEpisodeTopic}</p>

                    {/* Timeline Scrubber */}
                    <div className="w-full mb-5 px-1">
                      <input
                        type="range"
                        min={0}
                        max={duration || 100}
                        step={0.1}
                        value={currentTrackIsActive ? currentTime : 0}
                        onChange={(e) => handleSeek(Number(e.target.value))}
                        className="w-full accent-rose-500 cursor-pointer"
                        aria-label="Progreso del audio"
                      />
                      <div className="flex justify-between text-[11px] text-zinc-400 font-mono mt-1">
                        <span>{formatTime(currentTrackIsActive ? currentTime : 0)}</span>
                        <span>{formatTime(currentTrackIsActive ? duration : 0)}</span>
                      </div>
                    </div>

                    {/* Transport Controls */}
                    <div className="flex items-center justify-center gap-4 mb-5">
                      <button
                        type="button"
                        onClick={cyclePlaybackRate}
                        className="px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 border border-zinc-700 transition-colors"
                        title="Velocidad de reproducción"
                      >
                        {playbackRate}x
                      </button>

                      <button
                        type="button"
                        onClick={() => togglePlayTrack(activeTrackId?.startsWith('current-') ? activeTrackId : 'current-play', currentAudioSrc)}
                        className="w-16 h-16 bg-rose-500 hover:bg-rose-400 rounded-full flex items-center justify-center shadow-xl transition-transform hover:scale-105"
                        aria-label={isPlaying && currentTrackIsActive ? 'Pausar' : 'Reproducir'}
                      >
                        {isPlaying && currentTrackIsActive ? (
                          <Pause className="w-7 h-7" />
                        ) : (
                          <Play className="w-7 h-7 ml-1" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowScript(!showScript)}
                        className="px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 border border-zinc-700 transition-colors inline-flex items-center gap-1"
                        title="Ver guion"
                      >
                        <FileText className="w-3.5 h-3.5" /> Guion
                      </button>
                    </div>

                    {showScript && currentScript && (
                      <div className="w-full mb-5 p-4 rounded-2xl bg-zinc-800/80 border border-zinc-700 text-left text-xs text-zinc-200 max-h-40 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                        {currentScript}
                      </div>
                    )}

                    {/* Actions Row */}
                    <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                      <button
                        type="button"
                        onClick={handleSavePodcast}
                        disabled={isSavingPodcast}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white transition-colors disabled:opacity-50"
                      >
                        {isSavingPodcast ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        Guardar
                      </button>

                      <ShareButton
                        title={`Radio Flores: ${currentEpisodeTopic}`}
                        text={currentScript || 'Escucha este nuevo episodio de Radio Flores en el portal familiar.'}
                        fileGetter={getCurrentAudioFile}
                        downloadUrl={currentAudioSrc}
                        downloadFilename={`radio-flores-${Date.now()}.wav`}
                        variant="pill"
                        dark
                      />

                      <a
                        href={currentAudioSrc}
                        download={`radio-flores-${Date.now()}.wav`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" /> WAV
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          stopAudio();
                          setCurrentAudioBase64(null);
                          setCurrentAudioSrc(null);
                          setCurrentScript('');
                          setShowScript(false);
                          setPodcastStatus('');
                        }}
                        className="px-4 py-2 rounded-full text-xs font-bold text-zinc-400 hover:text-white transition-colors"
                      >
                        Nuevo
                      </button>
                    </div>

                    {podcastStatus && (
                      <div className="mt-4 bg-zinc-800 rounded-full px-4 py-1 text-[10px] font-bold text-rose-200 border border-rose-900/50">
                        {podcastStatus}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Repository Panel */}
          <div className="w-full lg:w-80 bg-white rounded-[2.5rem] p-6 shadow-sm border border-zinc-100 flex flex-col">
            <h3 className="font-serif font-bold text-zinc-800 mb-4 flex items-center">
              <Music className="w-5 h-5 mr-2 text-rose-500" /> Fonoteca
            </h3>
            <div className="flex-1 overflow-y-auto space-y-3 pr-2 max-h-[420px] lg:max-h-none">
              {savedPodcasts.length === 0 && (
                <p className="text-xs text-zinc-400 italic text-center mt-10">No hay episodios guardados.</p>
              )}
              {savedPodcasts.map((pod) => {
                const isThisActive = activeTrackId === pod.id;
                const isThisPlaying = isThisActive && isPlaying;
                return (
                  <div
                    key={pod.id}
                    className={`p-4 rounded-2xl transition-colors border relative ${
                      isThisActive ? 'bg-rose-50 border-rose-200' : 'bg-zinc-50 hover:bg-rose-50/50 border-transparent hover:border-rose-100'
                    }`}
                  >
                    <p className="text-xs font-bold text-rose-600 mb-1 line-clamp-1 pr-6">{pod.topic}</p>
                    <p className="text-[11px] text-zinc-400 mb-3">
                      {new Date(pod.createdAt).toLocaleDateString()} · {pod.createdBy}
                    </p>

                    {user.role === UserRole.ADMIN && (
                      <button
                        onClick={() => handleDeletePodcast(pod.id)}
                        className="absolute top-3 right-3 text-zinc-300 hover:text-red-500 transition-colors"
                        title="Eliminar episodio"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => togglePlayTrack(pod.id, resolveTrackSource(pod.id, pod))}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center transition-colors border ${
                          isThisPlaying
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-white border-zinc-200 text-zinc-800 hover:bg-zinc-800 hover:text-white'
                        }`}
                      >
                        {isThisPlaying ? (
                          <>
                            <Pause className="w-3 h-3 mr-1.5" /> Pausar
                          </>
                        ) : isThisActive ? (
                          <>
                            <Volume2 className="w-3 h-3 mr-1.5" /> Seguir
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3 mr-1.5" /> Escuchar
                          </>
                        )}
                      </button>
                      <ShareButton
                        title={pod.title || `Radio Flores: ${pod.topic}`}
                        text={pod.script || `Escucha "${pod.topic}" en Radio Flores.`}
                        url={pod.audioUrl || undefined}
                        fileGetter={() => getPodcastAudioFile(pod)}
                        downloadUrl={resolveTrackSource(pod.id, pod) || undefined}
                        downloadFilename={`radio-flores-${pod.id}.wav`}
                        variant="icon"
                      />
                    </div>

                    {isThisActive && duration > 0 && (
                      <div className="mt-2">
                        <input
                          type="range"
                          min={0}
                          max={duration}
                          step={0.1}
                          value={currentTime}
                          onChange={(e) => handleSeek(Number(e.target.value))}
                          className="w-full accent-rose-500 cursor-pointer h-1"
                        />
                        <div className="flex justify-between text-[10px] text-zinc-400 font-mono">
                          <span>{formatTime(currentTime)}</span>
                          <span>{formatTime(duration)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Archivero (Chat) Tab */}
      {activeTab === 'ARCHIVERO' && (
        <div className="flex-1 bg-white rounded-[2.5rem] shadow-sm border border-zinc-100 flex flex-col overflow-hidden min-h-[500px]">
          <div className="bg-rose-50/30 p-4 border-b border-rose-100 flex items-center justify-center">
            <ScrollText className="w-4 h-4 text-rose-500 mr-2" />
            <span className="text-xs font-bold text-rose-800 uppercase tracking-widest">El Archivero</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')]">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] sm:max-w-[80%] p-5 sm:p-6 rounded-2xl shadow-sm text-sm leading-relaxed font-serif ${
                    msg.role === 'user'
                      ? 'bg-zinc-800 text-white rounded-br-none'
                      : 'bg-white text-zinc-800 border border-zinc-100 rounded-bl-none'
                  }`}
                >
                  <RichText text={msg.text} />
                  <div className={`flex items-center gap-2 mt-2 ${msg.role === 'user' ? 'justify-end' : 'justify-between'}`}>
                    <p className="text-[10px] opacity-50 font-sans">
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    {msg.role === 'model' && msg.id !== '1' && (
                      <ShareButton title="Consulta al Archivero — Familia Flores" text={msg.text} variant="icon" />
                    )}
                  </div>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white p-4 rounded-2xl rounded-bl-none border border-zinc-100 flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-rose-300 animate-spin" />
                  <span className="text-xs text-zinc-400 font-serif italic">Consultando los legajos...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef}></div>
          </div>

          <div className="p-4 bg-white border-t border-zinc-100">
            <div className="flex items-center bg-stone-100 rounded-full p-2 pl-5">
              <input
                type="text"
                value={input}
                maxLength={500}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Pregunta al archivero..."
                className="flex-1 bg-transparent outline-none text-zinc-800 placeholder-zinc-400 font-serif text-sm"
              />
              <button
                onClick={handleSendMessage}
                disabled={!input.trim() || isTyping || (aiUsage !== null && aiUsage.textRemaining <= 0)}
                className="p-3 bg-zinc-900 text-white rounded-full hover:bg-rose-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
