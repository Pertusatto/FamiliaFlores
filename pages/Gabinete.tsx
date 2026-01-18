
import React, { useState, useEffect, useRef } from 'react';
import { User, ChatMessage, Podcast, UserRole } from '../types';
import { mockService } from '../services/mockService';
import { GoogleGenAI, Modality } from "@google/genai";
import { Mic2, Send, Sparkles, Play, Pause, Radio, MessageSquare, Loader2, Volume2, Save, ScrollText, Music, AlertTriangle, Trash2 } from 'lucide-react';
import { RichText } from '../components/RichText';

interface GabineteProps {
  user: User;
}

// Robust Audio Decoding Helper
async function decodeAudio(base64: string, ctx: AudioContext): Promise<AudioBuffer> {
  const binaryString = atob(base64);
  const len = binaryString.length;
  // Ensure we have an even number of bytes for 16-bit PCM
  const safeLen = len - (len % 2);
  const bytes = new Uint8Array(safeLen);
  
  for (let i = 0; i < safeLen; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  // Create Int16 view of the PCM data
  const pcmData = new Int16Array(bytes.buffer);
  
  // Gemini TTS model uses 24kHz sample rate
  const sampleRate = 24000; 
  
  const audioBuffer = ctx.createBuffer(1, pcmData.length, sampleRate);
  const channelData = audioBuffer.getChannelData(0);
  
  for (let i = 0; i < pcmData.length; i++) {
    // Normalize 16-bit signed integer to float range [-1.0, 1.0]
    channelData[i] = pcmData[i] / 32768.0;
  }
  
  return audioBuffer;
}

export const Gabinete: React.FC<GabineteProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'RADIO' | 'ARCHIVERO'>('RADIO');
  
  // Archivero (Chat) State
  const [messages, setMessages] = useState<ChatMessage[]>([
      { id: '1', role: 'model', text: `Saludos, ${user.name}. Soy el Archivero de la Familia Flores. El fondo documental está a su disposición. ¿Qué registro o dato histórico desea consultar hoy?`, timestamp: new Date() }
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
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  
  const [savedPodcasts, setSavedPodcasts] = useState<Podcast[]>([]);

  useEffect(() => {
    mockService.getPodcasts().then(setSavedPodcasts);
    
    // Cleanup audio context on unmount
    return () => {
        if (audioContextRef.current) {
            audioContextRef.current.close();
        }
    };
  }, []);

  useEffect(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getContext = async () => {
      try {
          // 1. Fetch data from all sections except Estancias
          const members = await mockService.getTreeMembers();
          const posts = await mockService.getPosts();
          const velez = await mockService.getVelezContent();
          const media = await mockService.getAllMedia();
          const announcements = await mockService.getAnnouncements();
          const events = await mockService.getHistoricalEvents();

          let contextStr = "--- CONTEXTO COMPLETO DEL PORTAL FAMILIA FLORES ---\n\n";

          // 2. Genealogy Summary
          contextStr += "--- ÁRBOL GENEALÓGICO ---\n";
          contextStr += members.map(m => `${m.name} (${m.birthDate || '?'}${m.deathDate ? ' - ' + m.deathDate : ''}): ${m.description || 'Sin bio'}`).join('\n') + "\n\n";

          // 3. Memories / Posts
          contextStr += "--- MEMORIAS Y POSTS RECIENTES ---\n";
          contextStr += posts.slice(0, 10).map(p => `Título: "${p.title}" por ${p.authorName} (${new Date(p.date).toLocaleDateString()}). Contenido: ${p.content.substring(0, 100)}...`).join('\n') + "\n\n";

          // 4. Album Highlights
          contextStr += "--- ÁLBUM FAMILIAR (MUESTRA) ---\n";
          const photoMedia = media.filter(m => m.type === 'PHOTO').slice(0, 5);
          contextStr += photoMedia.map(m => `Foto: "${m.title}" subida por usuario ID ${m.uploaderId}. Descripción: ${m.description || 'Ninguna'}`).join('\n') + "\n\n";

          // 5. Los Vélez Info
          contextStr += "--- INFORMACIÓN DE LOS VÉLEZ ---\n";
          contextStr += `Descripción: ${velez.description}\nPuntos de interés: ${velez.highlights.map(h => h.title).join(', ')}\n\n`;

          // 6. Estancias / Bookings (STRICTLY EXCLUDED)
          // Do not fetch bookings or room details.

          // 7. Announcements (Filtered to exclude ESTANCIA type)
          contextStr += "--- TABLÓN DE ANUNCIOS ---\n";
          const generalAnnouncements = announcements.filter(a => a.type !== 'ESTANCIA');
          contextStr += generalAnnouncements.map(a => `Anuncio (${a.date}): ${a.title} - ${a.message}`).join('\n') + "\n\n";

          // 8. Historical Events
          contextStr += "--- HISTORIA (ESPAÑA Y VÉLEZ) ---\n";
          contextStr += events.map(e => `${e.year} (${e.type}): ${e.title} - ${e.description}`).join('\n') + "\n";

          return contextStr;
      } catch (e) {
          console.error("Error gathering context", e);
          return "Contexto no disponible por error técnico.";
      }
  };

  const handleSendMessage = async () => {
      if(!input.trim()) return;
      
      const apiKey = process.env.API_KEY;
      if (!apiKey) {
          setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: 'Error: API Key no configurada.', timestamp: new Date() }]);
          return;
      }

      const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: new Date() };
      setMessages(prev => [...prev, userMsg]);
      setInput('');
      setIsTyping(true);

      try {
          const ai = new GoogleGenAI({ apiKey: apiKey });
          const context = await getContext();
          const systemPrompt = `
            Eres el Archivero oficial de la Familia Flores.
            Tu función es actuar como un historiador profesional y riguroso encargado de custodiar y divulgar la memoria familiar.
            
            Instrucciones de tono y estilo:
            - Utiliza un lenguaje técnico propio de la historiografía y la archivística (ej. "según los registros", "consta en el archivo", "fuentes documentales").
            - Mantén un tono formal, preciso y académico, pero evita ser excesivamente florido, poético o dramático. Sé conciso y directo.
            - Basa tus respuestas estrictamente en los datos proporcionados en el contexto (árbol genealógico, memorias, cronologías).
            - Si te preguntan por datos que no existen en el contexto, indica que existe una "laguna documental" o que "no constan registros" al respecto.
            - **IMPORTANTE**: No tienes acceso a información sobre reservas, ocupación de habitaciones o disponibilidad de estancias. Si te preguntan por ello, indica que no es de tu competencia.
          `;
          
          const response = await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: `Contexto del Portal:\n${context}\n\nConsulta del usuario (${user.name}): ${userMsg.text}`,
              config: {
                  systemInstruction: systemPrompt
              }
          });

          const aiMsg: ChatMessage = { 
              id: (Date.now()+1).toString(), 
              role: 'model', 
              text: response.text || 'No he podido recuperar esa información del archivo en este momento.', 
              timestamp: new Date() 
          };
          setMessages(prev => [...prev, aiMsg]);

      } catch (error) {
          console.error(error);
          setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: 'Ha ocurrido un error técnico al consultar el archivo.', timestamp: new Date() }]);
      } finally {
          setIsTyping(false);
      }
  };

  const handleGeneratePodcast = async () => {
      const apiKey = process.env.API_KEY;
      if(!apiKey) {
          setPodcastStatus('Error: Falta API Key');
          return;
      }

      setIsGeneratingPodcast(true);
      setAudioUrl(null);
      stopAudio(); // Stop any currently playing audio
      
      const topic = isCustomTopic ? customTopic : podcastTopic;

      try {
          const ai = new GoogleGenAI({ apiKey: apiKey });
          const context = await getContext();

          // Step 1: Generate Script
          setPodcastStatus('Redactando guion...');
          
          const scriptPrompt = `
            Genera un guion de radio breve (aprox 120-150 palabras) entre dos locutores, Paco y Charo.
            Tema del programa: ${topic}.
            
            Usa la siguiente información del portal para enriquecer el guion:
            ${context}
            
            Instrucciones:
            - **IMPORTANTE: El idioma debe ser ESPAÑOL DE ESPAÑA (Castellano). Usa expresiones y vocabulario típico de España.**
            - **NO MENCIONES reservas, habitaciones ni disponibilidad de la casa.**
            - Paco tiene un tono profundo, sereno y un poco sentimental. Le gusta la historia.
            - Charo es alegre, vivaz y le encanta el cotilleo familiar y las novedades.
            - Deben mencionar datos reales del contexto (nombres, fechas, eventos) si es pertinente al tema.
            - Si el tema es "Resumen Semanal", menciona los últimos posts o anuncios.
            - Formato estricto: Solo líneas que empiecen por "Paco:" o "Charo:".
            - NO incluyas markdown, negritas ni bloques de código. Solo texto plano.
            
            Ejemplo:
            Paco: Hola familia Flores, hoy el viento sopla fuerte en el Castillo.
            Charo: ¡Así es Paco! Y hablando de vientos, ¿viste la foto que subió Carlos? ¡Qué guapo está!
          `;

          const scriptResponse = await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: scriptPrompt
          });
          
          const scriptText = scriptResponse.text;
          
          if (!scriptText) throw new Error("No se pudo generar el guion.");

          // Clean potential markdown or extra whitespace
          let cleanScript = scriptText.replace(/```(?:json|text|markdown)?\n/g, '').replace(/```$/g, '');
          cleanScript = cleanScript.trim();

          // Step 2: Generate Audio
          setPodcastStatus('Produciendo audio...');
          
          const ttsResponse = await ai.models.generateContent({
              model: 'gemini-2.5-flash-preview-tts',
              contents: [{ parts: [{ text: cleanScript }] }],
              config: {
                responseModalities: ['AUDIO'],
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
                setPodcastStatus('Error generando audio (sin respuesta).');
            }

      } catch (error) {
          console.error(error);
          setPodcastStatus('Error técnico en el estudio.');
      } finally {
          setIsGeneratingPodcast(false);
      }
  };

  const stopAudio = () => {
      if (audioSourceRef.current) {
          try {
            audioSourceRef.current.stop();
          } catch(e) {
              // Ignore already stopped errors
          }
          audioSourceRef.current = null;
      }
      setIsPlaying(false);
  };

  const playAudio = async (base64: string) => {
      try {
        if (isPlaying) {
            stopAudio();
            // If clicking the same one, just stop. If different (future feature), we would play.
            if (audioUrl === base64 && isPlaying) return;
        }

        setIsPlaying(true);
        
        // Initialize Context on user gesture without hardcoded sampleRate to allow system default
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        
        if (audioContextRef.current.state === 'suspended') {
            await audioContextRef.current.resume();
        }

        // Decode using the robust helper
        const audioBuffer = await decodeAudio(base64, audioContextRef.current);
        
        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContextRef.current.destination);
        source.onended = () => setIsPlaying(false);
        source.start();
        
        audioSourceRef.current = source;

      } catch (e) {
          console.error("Playback error", e);
          setIsPlaying(false);
          setPodcastStatus('Error al reproducir audio.');
      }
  };

  const handleSavePodcast = async () => {
      if(!audioUrl) return;
      const topic = isCustomTopic ? customTopic : podcastTopic;
      await mockService.addPodcast({
          id: Date.now().toString(),
          title: `Radio Flores: ${topic.substring(0, 20)}...`,
          topic: topic,
          audioBase64: audioUrl,
          createdAt: new Date().toISOString(),
          createdBy: user.name
      });
      const pods = await mockService.getPodcasts();
      setSavedPodcasts(pods);
      setAudioUrl(null); // Clear current player
      setPodcastStatus('Guardado en la fonoteca.');
  };

  const handleDeletePodcast = async (id: string) => {
      if(window.confirm('¿Eliminar este episodio de la fonoteca?')) {
          await mockService.deletePodcast(id);
          const pods = await mockService.getPodcasts();
          setSavedPodcasts(pods);
      }
  };

  return (
    <div className="space-y-6 p-6 h-[calc(100vh-6rem)] flex flex-col">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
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
           <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden">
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
                                     className="w-full bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-4 rounded-full font-bold shadow-lg shadow-rose-900/50 transition-all flex items-center justify-center"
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
                               <div className="flex flex-col items-center w-full animate-[fadeIn_0.5s_ease-out]">
                                   <div className="flex items-center gap-4 mb-6">
                                       <button onClick={() => { stopAudio(); setAudioUrl(null); }} className="text-zinc-500 hover:text-white transition-colors text-sm font-bold">
                                           Descartar
                                       </button>
                                       <button 
                                         onClick={() => playAudio(audioUrl)}
                                         className="w-16 h-16 bg-rose-500 hover:bg-rose-400 rounded-full flex items-center justify-center shadow-xl transition-transform hover:scale-105"
                                       >
                                           {isPlaying ? <Pause className="w-6 h-6 ml-1" /> : <Play className="w-6 h-6 ml-1" />}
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
               <div className="w-full lg:w-80 bg-white rounded-[2.5rem] p-6 shadow-sm border border-zinc-100 flex flex-col">
                   <h3 className="font-serif font-bold text-zinc-800 mb-4 flex items-center">
                       <Music className="w-5 h-5 mr-2 text-rose-500"/> Fonoteca
                   </h3>
                   <div className="flex-1 overflow-y-auto space-y-3 pr-2 max-h-[400px] lg:max-h-none">
                       {savedPodcasts.length === 0 && <p className="text-xs text-zinc-400 italic text-center mt-10">No hay episodios guardados.</p>}
                       {savedPodcasts.map(pod => (
                           <div key={pod.id} className="bg-zinc-50 p-4 rounded-2xl hover:bg-rose-50/50 transition-colors group border border-transparent hover:border-rose-100 relative">
                               <p className="text-xs font-bold text-rose-500 mb-1 line-clamp-1 pr-6">{pod.topic}</p>
                               <p className="text-xs text-zinc-400 mb-2">{new Date(pod.createdAt).toLocaleDateString()}</p>
                               
                               {/* Delete Button for Admin */}
                               {user.role === UserRole.ADMIN && (
                                   <button 
                                     onClick={() => handleDeletePodcast(pod.id)}
                                     className="absolute top-3 right-3 text-zinc-300 hover:text-red-500 transition-colors"
                                   >
                                       <Trash2 size={14}/>
                                   </button>
                               )}

                               <button 
                                  onClick={() => playAudio(pod.audioBase64)}
                                  className="w-full bg-white border border-zinc-200 text-zinc-800 py-2 rounded-xl text-xs font-bold flex items-center justify-center hover:bg-zinc-800 hover:text-white transition-colors"
                               >
                                   {isPlaying && audioUrl === pod.audioBase64 ? <Volume2 className="w-3 h-3 mr-2 animate-pulse"/> : <Play className="w-3 h-3 mr-2"/>} Reproducir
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
                               <RichText text={msg.text} />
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
