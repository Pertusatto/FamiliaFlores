import React, { useState, useEffect, useRef } from 'react';
import { User, ChatMessage, Podcast } from '../types';
import { dbService } from '../services/database';
import { GoogleGenAI, Modality } from "@google/genai";
import { Mic2, Send, Sparkles, Play, Pause, Radio, MessageSquare, Loader2, Volume2, Save, ScrollText, Music } from 'lucide-react';
import { getDocs, collection } from 'firebase/firestore';
import { db } from '../services/firebase';

interface GabineteProps {
  user: User;
}

// Audio Decoding Helpers
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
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

export const Gabinete: React.FC<GabineteProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'RADIO' | 'ARCHIVERO'>('RADIO');
  
  // Archivero (Chat) State
  const [messages, setMessages] = useState<ChatMessage[]>([
      { id: '1', role: 'model', text: `Bienvenido al gabinete, ${user.name}. Soy el Archivero de la Familia Flores. Guardo los ecos del pasado y las historias que el viento de Los Vélez nos susurra. ¿Qué memoria deseas despertar hoy?`, timestamp: new Date() }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Radio State
  const [podcastTopic, setPodcastTopic] = useState('Resumen Semanal');
  const [customTopic, setCustomTopic] = useState('');
  const [isCustomTopic, setIsCustomTopic] = useState(false);
  
  const [isGeneratingPodcast, setIsGeneratingPodcast] = useState(false);
  const [podcastStatus, setPodcastStatus] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const [savedPodcasts, setSavedPodcasts] = useState<Podcast[]>([]);

  useEffect(() => {
    const unsubscribe = dbService.subscribeToPodcasts(setSavedPodcasts);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getContext = async () => {
      const treeSnap = await getDocs(collection(db, 'family_members'));
      const tree = treeSnap.docs.map(d => { const m = d.data(); return `${m.name} (n. ${m.birthDate || '?'}) - ${m.description || ''}`}).join('; ');
      
      const postsSnap = await getDocs(collection(db, 'posts'));
      const posts = postsSnap.docs.map(d => { const p = d.data(); return `Post de ${p.authorName}: ${p.title} - ${p.content}`}).join('; ');
      
      const velez = await dbService.getVelezContent();
      
      return `DATOS FAMILIARES:\nÁrbol: ${tree}\nMemorias: ${posts}\nLugar: ${velez.description}\n`;
  };

  const handleSendMessage = async () => {
      if(!input.trim()) return;

      const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: new Date() };
      setMessages(prev => [...prev, userMsg]);
      setInput('');
      setIsTyping(true);

      try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || 'TEST_KEY_NO_ENV' });
          const context = await getContext();
          const systemPrompt = `
            Eres el "Archivero de la Familia Flores", una entidad atemporal y romántica. 
            No eres un asistente robotico, sino un guardián de recuerdos.
            Tu tono es nostálgico, poético, cálido y ligeramente solemne, como si narraras un cuento antiguo junto a una chimenea.
            Usas metáforas relacionadas con el tiempo, la naturaleza de Los Vélez (almendros, nieve, castillo) y los lazos de sangre.
            Responde basándote estrictamente en los datos proporcionados, pero adórnalos con tu estilo único.
          `;
          
          const response = await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: `Contexto:\n${context}\n\nPregunta del familiar: ${userMsg.text}`,
              config: {
                  systemInstruction: systemPrompt
              }
          });

          const aiMsg: ChatMessage = { 
              id: (Date.now()+1).toString(), 
              role: 'model', 
              text: response.text || 'Mis pergaminos están borrosos... no encuentro esa respuesta en la niebla del tiempo.', 
              timestamp: new Date() 
          };
          setMessages(prev => [...prev, aiMsg]);

      } catch (error) {
          console.error(error);
          setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: 'El viento ha cortado la conexión con los archivos antiguos...', timestamp: new Date() }]);
      } finally {
          setIsTyping(false);
      }
  };

  const handleGeneratePodcast = async () => {
      setIsGeneratingPodcast(true);
      setAudioUrl(null);
      
      const topic = isCustomTopic ? customTopic : podcastTopic;

      try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || 'TEST_KEY_NO_ENV' });
          const context = await getContext();

          // Step 1: Generate Script
          setPodcastStatus('Conectando con el estudio...');
          
          const scriptPrompt = `
            Genera un guion de radio breve (aprox 120 palabras) entre dos locutores amables, Paco y Charo.
            Tema: ${topic}.
            Datos familiares: ${context.substring(0, 1000)}...
            
            IMPORTANTE:
            - Debes usar Español de España (Castellano).
            - Usa un tono coloquial pero educado, típico de una radio local española.
            - Usa expresiones típicas de España (ej: "pues nada", "hombre", "madre mía").
            - El tono debe ser alegre y respetuoso, celebrando la unión de la Familia Flores.
            
            Formato exacto:
            Paco: [texto]
            Charo: [texto]
          `;

          const scriptResponse = await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: scriptPrompt
          });
          
          const scriptText = scriptResponse.text || "Paco: Hola familia. Charo: Bienvenidos a nuestra radio.";
          
          // Step 2: Generate Audio
          setPodcastStatus('Grabando en estudio...');
          
          const ttsResponse = await ai.models.generateContent({
              model: 'gemini-2.5-flash-preview-tts',
              contents: [{ parts: [{ text: `TTS the following conversation:\n${scriptText}` }] }],
              config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    multiSpeakerVoiceConfig: {
                      speakerVoiceConfigs: [
                            {
                                speaker: 'Paco',
                                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Fenrir' } } // Deeper voice
                            },
                            {
                                speaker: 'Charo',
                                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } // Female voice
                            }
                      ]
                    }
                }
              }
            });

            const base64Audio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            
            if (base64Audio) {
                setAudioUrl(base64Audio);
                setPodcastStatus('¡Episodio listo!');
            } else {
                setPodcastStatus('Error generando audio.');
            }

      } catch (error) {
          console.error(error);
          setPodcastStatus('Error en el servicio AI.');
      } finally {
          setIsGeneratingPodcast(false);
      }
  };

  const playAudio = async (base64: string) => {
      try {
        setIsPlaying(true);
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
        const audioBuffer = await decodeAudioData(
            decode(base64),
            audioContext,
            24000,
            1
        );
        
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.start();
        source.onended = () => setIsPlaying(false);
      } catch (e) {
          console.error("Playback error", e);
          setIsPlaying(false);
      }
  };

  const handleSavePodcast = async () => {
      if(!audioUrl) return;
      const topic = isCustomTopic ? customTopic : podcastTopic;
      await dbService.addPodcast({
          id: '',
          title: `Radio Flores: ${topic.substring(0, 20)}...`,
          topic: topic,
          audioBase64: audioUrl,
          createdAt: '', // DB handles
          createdBy: user.name
      });
      setAudioUrl(null); 
      setPodcastStatus('Guardado en el repositorio.');
  };

  return (
    <div className="space-y-6 p-6 h-[calc(100vh-6rem)] flex flex-col">
       <div className="flex justify-between items-center">
          <div>
            <h2 className="text-4xl font-serif font-bold text-zinc-900 flex items-center">
                <Mic2 className="w-8 h-8 mr-3 text-rose-500" /> Gabinete
            </h2>
            <p className="text-zinc-500 mt-1">Inteligencia Artificial al servicio de la familia.</p>
          </div>
          
          <div className="bg-white p-1 rounded-full border border-zinc-200 flex shadow-sm">
             <button onClick={() => setActiveTab('RADIO')} className={`px-6 py-2 rounded-full text-sm font-bold transition-all flex items-center ${activeTab === 'RADIO' ? 'bg-zinc-900 text-white shadow-md' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                <Radio className="w-4 h-4 mr-2"/> Radio Flores
             </button>
             <button onClick={() => setActiveTab('ARCHIVERO')} className={`px-6 py-2 rounded-full text-sm font-bold transition-all flex items-center ${activeTab === 'ARCHIVERO' ? 'bg-zinc-900 text-white shadow-md' : 'text-zinc-500 hover:bg-zinc-50'}`}>
                <ScrollText className="w-4 h-4 mr-2"/> Archivero
             </button>
          </div>
       </div>

       {/* Radio Tab */}
       {activeTab === 'RADIO' && (
           <div className="flex-1 flex gap-6 overflow-hidden">
               {/* Generator Panel */}
               <div className="flex-1 flex flex-col items-center justify-center">
                   <div className="bg-zinc-900 text-white p-10 rounded-[3rem] shadow-2xl w-full max-w-xl relative overflow-hidden border-4 border-zinc-800">
                       <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/20 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2"></div>
                       <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl -translate-x-1/2 translate-y-1/2"></div>
                       
                       <div className="relative z-10 flex flex-col items-center text-center">
                           <div className="w-24 h-24 bg-gradient-to-br from-zinc-800 to-black rounded-3xl border border-zinc-700 flex items-center justify-center mb-6 shadow-inner relative group">
                               <div className="absolute inset-0 bg-rose-500/10 animate-pulse rounded-3xl"></div>
                               <Radio className="w-12 h-12 text-rose-500" />
                           </div>
                           
                           <h3 className="text-2xl font-serif font-bold mb-2 tracking-wide">Radio Flores</h3>
                           <p className="text-zinc-400 mb-6 text-xs uppercase tracking-widest">La voz de la familia</p>

                           {!audioUrl && !isGeneratingPodcast && (
                               <div className="space-y-4 w-full">
                                   <div className="bg-zinc-800/50 p-4 rounded-2xl border border-zinc-700">
                                       <label className="text-xs text-zinc-500 font-bold block mb-2 uppercase text-left">Tema del Episodio</label>
                                       {!isCustomTopic ? (
                                           <select 
                                             value={podcastTopic} 
                                             onChange={(e) => setPodcastTopic(e.target.value)}
                                             className="w-full bg-transparent text-white font-bold p-2 outline-none border-b border-zinc-600 mb-2"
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
                                             placeholder="Escribe el tema aquí..."
                                             className="w-full bg-transparent text-white font-bold p-2 outline-none border-b border-rose-500 mb-2 placeholder-zinc-600"
                                           />
                                       )}
                                       <button 
                                          onClick={() => setIsCustomTopic(!isCustomTopic)}
                                          className="text-xs text-rose-400 hover:text-rose-300 underline block text-right"
                                       >
                                           {isCustomTopic ? "Usar lista predefinida" : "Escribir tema libre"}
                                       </button>
                                   </div>
                                   <button 
                                     onClick={handleGeneratePodcast}
                                     className="w-full bg-rose-600 hover:bg-rose-700 text-white py-4 rounded-full font-bold shadow-lg shadow-rose-900/50 transition-all flex items-center justify-center"
                                   >
                                       <Sparkles className="w-5 h-5 mr-2"/> Generar Episodio
                                   </button>
                               </div>
                           )}

                           {isGeneratingPodcast && (
                               <div className="flex flex-col items-center animate-pulse py-8">
                                   <Loader2 className="w-10 h-10 text-rose-500 animate-spin mb-4" />
                                   <p className="text-lg font-bold">{podcastStatus}</p>
                               </div>
                           )}

                           {audioUrl && !isGeneratingPodcast && (
                               <div className="flex flex-col items-center w-full">
                                   <div className="flex items-center gap-4 mb-6">
                                       <button onClick={() => setAudioUrl(null)} className="text-zinc-500 hover:text-white transition-colors text-sm font-bold">
                                           Descartar
                                       </button>
                                       <button 
                                         onClick={() => playAudio(audioUrl)}
                                         disabled={isPlaying}
                                         className="w-16 h-16 bg-rose-500 hover:bg-rose-400 rounded-full flex items-center justify-center shadow-xl transition-transform hover:scale-105 disabled:opacity-50 disabled:scale-100"
                                       >
                                           {isPlaying ? <Volume2 className="w-6 h-6 animate-pulse"/> : <Play className="w-6 h-6 ml-1" />}
                                       </button>
                                       <button onClick={handleSavePodcast} className="text-rose-400 hover:text-rose-300 transition-colors text-sm font-bold flex items-center">
                                           <Save className="w-4 h-4 mr-1"/> Guardar
                                       </button>
                                   </div>
                                   <div className="bg-zinc-800 rounded-full px-4 py-1 text-[10px] font-bold text-rose-200 border border-rose-900/50">
                                       {isPlaying ? 'Reproduciendo...' : 'Episodio Listo'}
                                   </div>
                               </div>
                           )}
                       </div>
                   </div>
               </div>

               {/* Repository Panel */}
               <div className="w-80 bg-white rounded-[2.5rem] p-6 shadow-sm border border-zinc-100 flex flex-col">
                   <h3 className="font-serif font-bold text-zinc-800 mb-4 flex items-center">
                       <Music className="w-5 h-5 mr-2 text-rose-500"/> Fonoteca
                   </h3>
                   <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                       {savedPodcasts.length === 0 && <p className="text-xs text-zinc-400 italic text-center mt-10">No hay episodios guardados.</p>}
                       {savedPodcasts.map(pod => (
                           <div key={pod.id} className="bg-zinc-50 p-4 rounded-2xl hover:bg-rose-50/50 transition-colors group border border-transparent hover:border-rose-100">
                               <p className="text-xs font-bold text-rose-500 mb-1 line-clamp-1">{pod.topic}</p>
                               <p className="text-[10px] text-zinc-400 mb-2">{new Date(pod.createdAt).toLocaleDateString()}</p>
                               <button 
                                  onClick={() => playAudio(pod.audioBase64)}
                                  disabled={isPlaying}
                                  className="w-full bg-white border border-zinc-200 text-zinc-800 py-2 rounded-xl text-xs font-bold flex items-center justify-center hover:bg-zinc-800 hover:text-white transition-colors"
                               >
                                   <Play className="w-3 h-3 mr-2"/> Reproducir
                               </button>
                           </div>
                       ))}
                   </div>
               </div>
           </div>
       )}

       {/* Archivero (Chat) Tab */}
       {activeTab === 'ARCHIVERO' && (
           <div className="flex-1 bg-white rounded-[2.5rem] shadow-sm border border-zinc-100 flex flex-col overflow-hidden">
               {/* Chat Header */}
               <div className="bg-rose-50/30 p-4 border-b border-rose-100 flex items-center justify-center">
                   <ScrollText className="w-4 h-4 text-rose-500 mr-2"/>
                   <span className="text-xs font-bold text-rose-800 uppercase tracking-widest">El Archivero</span>
               </div>
               
               <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')]">
                   {messages.map((msg) => (
                       <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                           <div className={`max-w-[80%] p-6 rounded-2xl shadow-sm text-sm leading-relaxed font-serif ${
                               msg.role === 'user' 
                               ? 'bg-zinc-800 text-white rounded-br-none' 
                               : 'bg-white text-zinc-800 border border-zinc-100 rounded-bl-none'
                           }`}>
                               {msg.text}
                               <p className={`text-[10px] mt-2 opacity-50 font-sans ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                                   {msg.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                               </p>
                           </div>
                       </div>
                   ))}
                   {isTyping && (
                       <div className="flex justify-start">
                           <div className="bg-white p-4 rounded-2xl rounded-bl-none border border-zinc-100 flex items-center space-x-2">
                               <Sparkles className="w-4 h-4 text-rose-300 animate-spin"/>
                               <span className="text-xs text-zinc-400 font-serif italic">Consultando los legajos...</span>
                           </div>
                       </div>
                   )}
                   <div ref={chatEndRef}></div>
               </div>

               <div className="p-4 bg-white border-t border-zinc-100">
                   <div className="flex items-center bg-stone-100 rounded-full p-2 pl-6">
                       <input 
                         type="text" 
                         value={input}
                         onChange={(e) => setInput(e.target.value)}
                         onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                         placeholder="Pregunta al archivero..."
                         className="flex-1 bg-transparent outline-none text-zinc-800 placeholder-zinc-400 font-serif"
                       />
                       <button 
                         onClick={handleSendMessage}
                         disabled={!input.trim() || isTyping}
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