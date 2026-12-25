
import React, { useState, useEffect } from 'react';
import { User, Question, QuizResult, MediaType, UserRole, TreeMember, MediaItem, GameType, GlobalSettings } from '../types';
import { mockService } from '../services/mockService';
import { Trophy, Play, CheckCircle, XCircle, BrainCircuit, Trash2, Grid3X3, User as UserIcon, RefreshCw, Eye, Flag, HelpCircle, ImageIcon, Type } from 'lucide-react';

interface GamesProps {
  user: User;
}

// --- MEMORY GAME HELPERS ---
interface MemoryCard {
    id: string;        // Unique ID for the card instance (e.g. 'card-1')
    memberId: string;  // ID of the family member (to check match)
    type: 'PHOTO' | 'NAME';
    content: string;   // URL for photo, Name string for name
    isFlipped: boolean;
    isMatched: boolean;
}

// --- DETECTIVE GAME HELPERS ---
interface DetectiveRound {
    targetMember: TreeMember;
    availableClues: { type: string, text: string, icon: any }[];
    cluesRevealed: number; // Index of how many clues shown
    options: string[]; // 4 names
}

export const Games: React.FC<GamesProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'MENU' | 'TRIVIA' | 'MEMORY' | 'DETECTIVE' | 'LEADERBOARD'>('MENU');
  
  // Data
  const [leaderboard, setLeaderboard] = useState<QuizResult[]>([]);
  const [treeMembers, setTreeMembers] = useState<TreeMember[]>([]);
  const [globalSettings, setGlobalSettings] = useState<GlobalSettings>({});

  // Leaderboard Filter - No 'ALL'
  const [leaderboardFilter, setLeaderboardFilter] = useState<GameType>('TRIVIA');

  // Trivia State
  const [triviaQuestions, setTriviaQuestions] = useState<Question[]>([]);
  const [triviaIndex, setTriviaIndex] = useState(0);
  const [triviaScore, setTriviaScore] = useState(0);
  
  // Memory State
  const [memoryCards, setMemoryCards] = useState<MemoryCard[]>([]);
  const [memoryFlips, setMemoryFlips] = useState(0);
  const [firstCard, setFirstCard] = useState<string | null>(null);
  const [isProcessingMatch, setIsProcessingMatch] = useState(false);

  // Detective State
  const [detectiveRound, setDetectiveRound] = useState<DetectiveRound | null>(null);
  const [detectiveScore, setDetectiveScore] = useState(0);
  const [detectiveRoundCount, setDetectiveRoundCount] = useState(0);
  const [detectiveFeedback, setDetectiveFeedback] = useState<{ type: 'SUCCESS' | 'ERROR', message: string, subMessage?: string } | null>(null);

  // General Game Status
  const [gameStatus, setGameStatus] = useState<'IDLE' | 'PLAYING' | 'FINISHED'>('IDLE');

  useEffect(() => {
    mockService.getLeaderboard().then(setLeaderboard).catch(() => {});
    mockService.getTreeMembers().then(setTreeMembers).catch(() => {});
    mockService.getGlobalSettings().then(setGlobalSettings).catch(() => {});
  }, []);

  // --- GENERAL FUNCTIONS ---
  const saveScore = async (score: number, type: GameType) => {
      try {
          await mockService.addScore({
              userId: user.id,
              userName: user.name,
              score: score,
              gameType: type,
              date: new Date().toISOString()
          });
          const lb = await mockService.getLeaderboard();
          setLeaderboard(lb);
      } catch (err) {
          console.error('Error saving score:', err);
      }
  };

  const handleDeleteScore = async (id: string) => {
      if(window.confirm("¿Eliminar este resultado?")) {
          try {
              await mockService.deleteScore(id);
              const lb = await mockService.getLeaderboard();
              setLeaderboard(lb);
          } catch (err) {
              console.error('Error deleting score:', err);
              alert('Error al eliminar resultado.');
          }
      }
  };

  const shuffle = (array: any[]) => [...array].sort(() => Math.random() - 0.5);

  // --- TRIVIA LOGIC ---
  const startTrivia = async () => {
      const newQuestions: Question[] = [];
      const membersWithPhoto = shuffle(treeMembers.filter(m => !!m.photoUrl));
      
      // 1. Who is this?
      for(let i=0; i<3 && i<membersWithPhoto.length; i++) {
          const target = membersWithPhoto[i];
          const others = shuffle(treeMembers.filter(m => m.id !== target.id).map(m => m.name)).slice(0, 3);
          newQuestions.push({
              id: `q-p-${i}`, text: '¿Quién es este familiar?', imageUrl: target.photoUrl,
              correctAnswer: target.name, options: shuffle([target.name, ...others])
          });
      }
      
      // 2. Genealogy text
      for(let i=0; i<3; i++) {
          if(treeMembers.length < 3) break;
          const target = treeMembers[Math.floor(Math.random() * treeMembers.length)];
          if (target.birthPlace) {
              const places = ['Vélez-Blanco', 'Lorca', 'Granada', 'Madrid'];
              newQuestions.push({
                  id: `q-g-${i}`, text: `¿Dónde nació ${target.name}?`,
                  correctAnswer: target.birthPlace, options: shuffle([target.birthPlace, ...places.filter(p => p !== target.birthPlace).slice(0,3)])
              });
          }
      }

      const selectedQuestions = shuffle(newQuestions).slice(0, 5);
      if (selectedQuestions.length === 0) {
          alert("No hay suficientes datos en el árbol genealógico (fotos o lugares de nacimiento) para iniciar la Trivia.");
          return;
      }

      setTriviaQuestions(selectedQuestions);
      setTriviaIndex(0);
      setTriviaScore(0);
      setGameStatus('PLAYING');
      setActiveTab('TRIVIA');
  };

  const handleTriviaAnswer = (option: string) => {
      const q = triviaQuestions[triviaIndex];
      const isCorrect = option === q.correctAnswer;
      if (isCorrect) setTriviaScore(prev => prev + 10);

      if (triviaIndex < triviaQuestions.length - 1) {
          setTriviaIndex(prev => prev + 1);
      } else {
          setGameStatus('FINISHED');
          saveScore(triviaScore + (isCorrect ? 10 : 0), 'TRIVIA');
      }
  };

  // --- MEMORY LOGIC (PHOTO + NAME) ---
  const startMemory = () => {
      // 1. Filter members who have photos
      const membersWithPhotos = treeMembers.filter(m => m.photoUrl);
      
      if (membersWithPhotos.length < 6) {
          alert("Necesitamos al menos 6 familiares con fotos en el árbol para jugar a este modo.");
          return;
      }

      // 2. Select 6 random members
      const selectedMembers = shuffle(membersWithPhotos).slice(0, 6); 
      
      // 3. Create pairs: One Photo Card + One Name Card
      let cards: MemoryCard[] = [];
      selectedMembers.forEach((member, idx) => {
          // Card A: The Photo
          cards.push({ 
              id: `photo-${idx}`, 
              memberId: member.id,
              type: 'PHOTO',
              content: member.photoUrl!, 
              isFlipped: false, 
              isMatched: false 
          });
          // Card B: The Name
          cards.push({ 
              id: `name-${idx}`, 
              memberId: member.id, 
              type: 'NAME',
              content: member.name, 
              isFlipped: false, 
              isMatched: false 
          });
      });

      setMemoryCards(shuffle(cards));
      setMemoryFlips(0);
      setFirstCard(null);
      setGameStatus('PLAYING');
      setActiveTab('MEMORY');
  };

  const handleCardClick = (id: string) => {
      if (isProcessingMatch) return;
      const clickedCard = memoryCards.find(c => c.id === id);
      if (!clickedCard || clickedCard.isMatched || clickedCard.isFlipped) return;

      // Flip card
      setMemoryCards(prev => prev.map(c => c.id === id ? { ...c, isFlipped: true } : c));

      if (!firstCard) {
          setFirstCard(id);
      } else {
          const nextFlips = memoryFlips + 1;
          setMemoryFlips(nextFlips);
          const first = memoryCards.find(c => c.id === firstCard);
          
          if (first && first.memberId === clickedCard.memberId) {
              // Match! (IDs match, meaning it's the same person)
              setMemoryCards(prev => prev.map(c => (c.id === id || c.id === firstCard) ? { ...c, isMatched: true } : c));
              setFirstCard(null);
              
              // Check Win
              const allMatched = memoryCards.every(c => c.id === id || c.id === firstCard || c.isMatched);
              if (allMatched) {
                  const finalScore = Math.max(100 - (nextFlips * 5), 10); 
                  setTimeout(() => {
                      setGameStatus('FINISHED');
                      saveScore(finalScore, 'MEMORY');
                  }, 500);
              }
          } else {
              // No Match
              setIsProcessingMatch(true);
              setTimeout(() => {
                  setMemoryCards(prev => prev.map(c => (c.id === id || c.id === firstCard) ? { ...c, isFlipped: false } : c));
                  setFirstCard(null);
                  setIsProcessingMatch(false);
              }, 1500); // Slightly longer delay to see both
          }
      }
  };

  // --- DETECTIVE LOGIC (Strict Filtering) ---
  const startDetective = () => {
      // Pre-flight check: Do we have enough data?
      const candidates = treeMembers.filter(m => 
          m.photoUrl && (m.birthPlace || m.birthDate || m.spouseId || m.fatherId)
      );

      if (candidates.length < 4) {
          alert("No hay suficientes datos en el árbol (Fotos + Datos Biográficos) para iniciar el detective.");
          return;
      }

      setDetectiveRoundCount(0);
      setDetectiveScore(0);
      nextDetectiveRound(0, 0);
      setGameStatus('PLAYING');
      setActiveTab('DETECTIVE');
  };

  const nextDetectiveRound = (currentRound: number, currentScore: number) => {
      setDetectiveFeedback(null);
      
      if (currentRound >= 5) {
          setGameStatus('FINISHED');
          saveScore(currentScore, 'DETECTIVE');
          return;
      }

      // 1. Strict Filter: Must have Photo AND at least 2 usable text facts to be interesting
      const validCandidates = treeMembers.filter(m => {
          if (!m.photoUrl) return false;
          let facts = 0;
          if (m.birthPlace) facts++;
          if (m.birthDate) facts++;
          if (m.spouseId) facts++;
          if (m.fatherId) facts++;
          return facts >= 1;
      });

      if (validCandidates.length === 0) {
          setGameStatus('FINISHED'); // Should rarely happen due to pre-flight check
          return;
      }

      const target = validCandidates[Math.floor(Math.random() * validCandidates.length)];
      
      // 2. Generate Options
      const others = shuffle(treeMembers.filter(m => m.id !== target.id).map(m => m.name)).slice(0, 3);
      const options = shuffle([target.name, ...others]);

      // 3. Generate Dynamic Clues based on available data
      const possibleClues: { type: string, text: string, icon: any }[] = [];
      
      if (target.birthPlace) {
          possibleClues.push({ type: 'Lugar', text: `Nació en ${target.birthPlace}`, icon: Flag });
      }
      if (target.birthDate) {
          possibleClues.push({ type: 'Fecha', text: `Nació en el año ${target.birthDate.split('-')[0]}`, icon: Flag });
      }
      if (target.spouseId) {
          const spouseName = treeMembers.find(m => m.id === target.spouseId)?.name || 'Desconocido';
          possibleClues.push({ type: 'Relación', text: `Su cónyuge es ${spouseName}`, icon: UserIcon });
      } else if (target.fatherId) {
          const fatherName = treeMembers.find(m => m.id === target.fatherId)?.name || 'Desconocido';
          possibleClues.push({ type: 'Padre', text: `Hijo/a de ${fatherName}`, icon: UserIcon });
      }

      // Always allow photo as the final "giveaway" clue
      possibleClues.push({ type: 'Foto', text: 'Foto (Difuminada)', icon: Eye });

      setDetectiveRound({ 
          targetMember: target, 
          availableClues: possibleClues, 
          cluesRevealed: 1, // Start with 1 clue
          options 
      });
      setDetectiveRoundCount(currentRound + 1);
  };

  const handleDetectiveGuess = (name: string) => {
      if (!detectiveRound || detectiveFeedback) return; // Prevent double clicking
      
      const isCorrect = name === detectiveRound.targetMember.name;
      let points = 0;

      if (isCorrect) {
          // Score based on clues revealed. 
          const cluesUsed = detectiveRound.cluesRevealed;
          if (cluesUsed === 1) points = 30;
          else if (cluesUsed === 2) points = 15;
          else points = 5;
          
          setDetectiveFeedback({ 
              type: 'SUCCESS', 
              message: '¡Correcto!', 
              subMessage: `+${points} puntos`
          });
      } else {
          setDetectiveFeedback({ 
              type: 'ERROR', 
              message: 'Incorrecto...', 
              subMessage: `Era ${detectiveRound.targetMember.name}`
          });
      }

      setDetectiveScore(prev => prev + points);
      
      // Delay before next round to show feedback
      setTimeout(() => nextDetectiveRound(detectiveRoundCount, detectiveScore + points), 2500);
  };

  // --- RENDER HELPERS ---
  
  const renderMenu = () => (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          <button onClick={startTrivia} className="bg-white p-8 rounded-[2rem] shadow-sm hover:shadow-xl transition-all border border-zinc-100 flex flex-col items-center text-center group">
              <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <BrainCircuit className="w-10 h-10 text-rose-500" />
              </div>
              <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-2">Trivia Familiar</h3>
              <p className="text-zinc-500 text-sm">Pon a prueba tu conocimiento sobre la historia y genealogía.</p>
          </button>

          <button onClick={startMemory} className="bg-white p-8 rounded-[2rem] shadow-sm hover:shadow-xl transition-all border border-zinc-100 flex flex-col items-center text-center group">
              <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Grid3X3 className="w-10 h-10 text-emerald-500" />
              </div>
              <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-2">Rostros y Nombres</h3>
              <p className="text-zinc-500 text-sm">Empareja la foto del familiar con su nombre correcto.</p>
          </button>

          <button onClick={startDetective} className="bg-white p-8 rounded-[2rem] shadow-sm hover:shadow-xl transition-all border border-zinc-100 flex flex-col items-center text-center group">
              <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <UserIcon className="w-10 h-10 text-amber-500" />
              </div>
              <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-2">Detective</h3>
              <p className="text-zinc-500 text-sm">Adivina el familiar usando la menor cantidad de pistas.</p>
          </button>
      </div>
  );

  const renderLeaderboard = () => {
      // Treat missing gameType as 'TRIVIA' to support legacy scores
      const filtered = leaderboard.filter(l => (l.gameType || 'TRIVIA') === leaderboardFilter);

      return (
        <div className="bg-white rounded-[2.5rem] border border-zinc-100 shadow-sm overflow-hidden max-w-3xl mx-auto">
            <div className="bg-zinc-50 p-6 border-b border-zinc-100 text-center flex flex-col md:flex-row justify-between items-center gap-4">
                <h3 className="font-serif font-bold text-xl text-zinc-800">Ranking por Juego</h3>
                <div className="flex gap-2 text-xs font-bold flex-wrap justify-center">
                    <button 
                        onClick={() => setLeaderboardFilter('TRIVIA')}
                        className={`px-3 py-1 rounded-full transition-colors ${leaderboardFilter === 'TRIVIA' ? 'bg-rose-500 text-white' : 'bg-rose-100 text-rose-700 hover:bg-rose-200'}`}
                    >
                        Trivia
                    </button>
                    <button 
                        onClick={() => setLeaderboardFilter('MEMORY')}
                        className={`px-3 py-1 rounded-full transition-colors ${leaderboardFilter === 'MEMORY' ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'}`}
                    >
                        Rostros
                    </button>
                    <button 
                        onClick={() => setLeaderboardFilter('DETECTIVE')}
                        className={`px-3 py-1 rounded-full transition-colors ${leaderboardFilter === 'DETECTIVE' ? 'bg-amber-500 text-white' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'}`}
                    >
                        Detective
                    </button>
                </div>
            </div>
            <div className="divide-y divide-zinc-50">
                {filtered.map((entry, idx) => {
                    const type = entry.gameType || 'TRIVIA';
                    return (
                        <div key={idx} className="p-6 flex items-center justify-between hover:bg-zinc-50 transition-colors group">
                            <div className="flex items-center space-x-6">
                                <span className="font-bold text-zinc-300 w-6">{idx + 1}</span>
                                <div>
                                    <p className="font-bold text-zinc-800">{entry.userName}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase
                                            ${type === 'TRIVIA' ? 'bg-rose-50 text-rose-500' : 
                                            type === 'MEMORY' ? 'bg-emerald-50 text-emerald-500' :
                                            'bg-amber-50 text-amber-500'}`}>
                                            {type}
                                        </span>
                                        <p className="text-xs text-zinc-400">{new Date(entry.date).toLocaleDateString()}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="font-serif font-bold text-xl text-zinc-700">
                                    {entry.score} pts
                                </div>
                                {user.role === UserRole.ADMIN && entry.id && (
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); handleDeleteScore(entry.id!); }}
                                        className="p-2 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                                    >
                                        <Trash2 size={16}/>
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
                {filtered.length === 0 && (
                    <div className="p-8 text-center text-zinc-400 italic">No hay resultados para este juego.</div>
                )}
            </div>
        </div>
      );
  };

  return (
    <div className="p-6 space-y-8 min-h-[80vh] flex flex-col">
       {/* Header Navigation */}
       <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
          <div>
            <h2 className="text-4xl font-serif font-bold text-zinc-900">Sala de Juegos</h2>
            <p className="text-zinc-500 mt-1">Diversión y aprendizaje en familia.</p>
          </div>
          
          <div className="bg-white p-1 rounded-full border border-zinc-200 flex shadow-sm">
             <button onClick={() => { setActiveTab('MENU'); setGameStatus('IDLE'); }} className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${activeTab === 'MENU' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>Juegos</button>
             <button onClick={() => { setActiveTab('LEADERBOARD'); setGameStatus('IDLE'); }} className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${activeTab === 'LEADERBOARD' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'}`}>Ranking</button>
          </div>
       </div>

       {/* CONTENT AREA */}
       <div className="flex-1">
           {activeTab === 'MENU' && renderMenu()}
           {activeTab === 'LEADERBOARD' && renderLeaderboard()}

           {/* GAME: TRIVIA */}
           {activeTab === 'TRIVIA' && gameStatus === 'PLAYING' && triviaQuestions[triviaIndex] && (
               <div className="max-w-2xl mx-auto bg-white rounded-[2.5rem] p-10 border border-zinc-100 shadow-xl">
                   <div className="flex justify-between mb-6">
                       <span className="text-xs font-bold text-rose-500 uppercase tracking-widest">Pregunta {triviaIndex + 1} / {triviaQuestions.length}</span>
                       <span className="font-serif font-bold text-zinc-400">{triviaScore} pts</span>
                   </div>
                   
                   {triviaQuestions[triviaIndex].imageUrl && (
                       <div className="h-48 mb-6 rounded-2xl overflow-hidden bg-zinc-100 flex items-center justify-center">
                           <img src={triviaQuestions[triviaIndex].imageUrl} className="h-full object-contain"/>
                       </div>
                   )}
                   
                   <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-8">{triviaQuestions[triviaIndex].text}</h3>
                   <div className="grid gap-3">
                       {triviaQuestions[triviaIndex].options.map((opt, i) => (
                           <button key={i} onClick={() => handleTriviaAnswer(opt)} className="p-4 text-left border border-zinc-200 rounded-xl hover:bg-rose-50 hover:border-rose-200 font-bold text-zinc-600 transition-colors">
                               {opt}
                           </button>
                       ))}
                   </div>
               </div>
           )}

           {/* GAME: MEMORY (PHOTO & NAME) */}
           {activeTab === 'MEMORY' && gameStatus === 'PLAYING' && (
               <div className="max-w-4xl mx-auto">
                   <div className="mb-6 flex justify-between items-center px-4">
                       <h3 className="text-xl font-bold font-serif text-emerald-900">Encuentra: Foto y Nombre</h3>
                       <span className="text-sm font-bold text-emerald-600 bg-emerald-50 px-4 py-2 rounded-full">Intentos: {memoryFlips}</span>
                   </div>
                   <div className="grid grid-cols-3 md:grid-cols-4 gap-4">
                       {memoryCards.map((card) => (
                           <div 
                             key={card.id} 
                             onClick={() => handleCardClick(card.id)}
                             className={`aspect-[3/4] rounded-xl cursor-pointer transition-all duration-500 transform relative preserve-3d ${card.isFlipped || card.isMatched ? 'rotate-y-180' : ''}`}
                             style={{ perspective: '1000px' }}
                           >
                               {/* Back of Card (Using Admin Background or fallback) */}
                               <div 
                                  className={`absolute inset-0 rounded-xl flex items-center justify-center backface-hidden shadow-md border-2 border-zinc-200 ${(card.isFlipped || card.isMatched) ? 'hidden' : ''}`}
                                  style={{ 
                                      backgroundColor: '#292524', // stone-800 fallback
                                      backgroundImage: globalSettings.backgroundImage ? `url(${globalSettings.backgroundImage})` : undefined,
                                      backgroundSize: 'cover',
                                      backgroundPosition: 'center'
                                  }}
                               >
                                   {!globalSettings.backgroundImage && <Grid3X3 className="text-white/20 w-8 h-8"/>}
                               </div>
                               
                               {/* Front of Card */}
                               {(card.isFlipped || card.isMatched) && (
                                   <div className="absolute inset-0 bg-white rounded-xl overflow-hidden shadow-lg border-2 border-emerald-100 flex flex-col items-center justify-center text-center p-2">
                                       {card.type === 'PHOTO' ? (
                                           <img src={card.content} className="w-full h-full object-cover rounded-lg"/>
                                       ) : (
                                           <div className="w-full h-full flex flex-col items-center justify-center bg-stone-50 rounded-lg">
                                               <Type className="w-6 h-6 text-emerald-300 mb-2"/>
                                               <span className="font-serif font-bold text-zinc-800 text-sm md:text-base leading-tight">
                                                   {card.content}
                                               </span>
                                           </div>
                                       )}
                                       
                                       {card.isMatched && (
                                           <div className="absolute inset-0 bg-emerald-500/20 flex items-center justify-center">
                                               <CheckCircle className="text-emerald-600 w-10 h-10 drop-shadow-md bg-white rounded-full p-1"/>
                                           </div>
                                       )}
                                   </div>
                               )}
                           </div>
                       ))}
                   </div>
               </div>
           )}

           {/* GAME: DETECTIVE */}
           {activeTab === 'DETECTIVE' && gameStatus === 'PLAYING' && detectiveRound && (
               <div className="max-w-xl mx-auto bg-white rounded-[2.5rem] p-10 border border-zinc-100 shadow-xl relative overflow-hidden">
                   
                   {/* FEEDBACK OVERLAY - CLEAR VISUAL FEEDBACK */}
                   {detectiveFeedback && (
                       <div className={`absolute inset-0 z-10 flex flex-col items-center justify-center animate-[fadeIn_0.2s_ease-out] backdrop-blur-md transition-all ${detectiveFeedback.type === 'SUCCESS' ? 'bg-emerald-500/90' : 'bg-red-500/90'}`}>
                           <div className="bg-white p-4 rounded-full shadow-lg mb-4">
                               {detectiveFeedback.type === 'SUCCESS' ? <CheckCircle className="w-16 h-16 text-emerald-500"/> : <XCircle className="w-16 h-16 text-red-500"/>}
                           </div>
                           <h3 className="text-4xl font-serif font-bold text-white mb-2 drop-shadow-md">{detectiveFeedback.message}</h3>
                           {detectiveFeedback.subMessage && <p className="text-xl text-white/90 font-bold drop-shadow-md">{detectiveFeedback.subMessage}</p>}
                       </div>
                   )}

                   <div className="flex justify-between mb-6">
                       <span className="text-xs font-bold text-amber-500 uppercase tracking-widest">Ronda {detectiveRoundCount} / 5</span>
                       <span className="font-serif font-bold text-zinc-400">{detectiveScore} pts</span>
                   </div>

                   <div className="bg-amber-50 p-6 rounded-2xl mb-8 border border-amber-100">
                       <h4 className="font-bold text-amber-800 mb-4 flex items-center"><HelpCircle className="w-5 h-5 mr-2"/> Pistas Disponibles</h4>
                       <ul className="space-y-4">
                           {detectiveRound.availableClues.slice(0, detectiveRound.cluesRevealed).map((clue, idx) => (
                               <li key={idx} className="flex items-center text-sm text-amber-900 animate-[fadeIn_0.5s_ease-out] bg-white/50 p-3 rounded-xl border border-amber-100/50">
                                   <clue.icon className="w-4 h-4 mr-3 text-amber-600"/>
                                   <div className="flex-1">
                                       <span className="block text-[10px] font-bold text-amber-400 uppercase">{clue.type}</span>
                                       {clue.type === 'Foto' ? (
                                            <div className="mt-2 flex justify-center">
                                                <img src={detectiveRound.targetMember.photoUrl} className="w-20 h-20 rounded-full object-cover blur-sm border-2 border-white shadow-sm"/>
                                            </div>
                                       ) : (
                                            <span className="font-serif text-lg">{clue.text}</span>
                                       )}
                                   </div>
                               </li>
                           ))}
                       </ul>
                       
                       {detectiveRound.cluesRevealed < detectiveRound.availableClues.length && (
                           <button 
                             onClick={() => setDetectiveRound(prev => prev ? {...prev, cluesRevealed: prev.cluesRevealed + 1} : null)}
                             disabled={!!detectiveFeedback}
                             className="mt-6 w-full py-3 bg-amber-200 text-amber-900 rounded-xl text-xs font-bold hover:bg-amber-300 transition-colors uppercase tracking-wider disabled:opacity-50"
                           >
                               Revelar Siguiente Pista
                           </button>
                       )}
                   </div>

                   <div className="grid grid-cols-2 gap-3">
                       {detectiveRound.options.map((name, i) => (
                           <button 
                             key={i} 
                             onClick={() => handleDetectiveGuess(name)} 
                             disabled={!!detectiveFeedback}
                             className="p-4 text-center border border-zinc-200 rounded-xl hover:bg-amber-50 hover:border-amber-200 font-bold text-zinc-600 text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                           >
                               {name}
                           </button>
                       ))}
                   </div>
               </div>
           )}

           {/* GAME FINISHED SCREEN */}
           {gameStatus === 'FINISHED' && (
               <div className="bg-white rounded-[2.5rem] p-12 text-center border border-zinc-100 shadow-xl max-w-lg mx-auto animate-[fadeIn_0.5s_ease-out]">
                   <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
                       <Trophy className="w-12 h-12 text-emerald-500" />
                   </div>
                   <h3 className="text-3xl font-serif font-bold text-zinc-800 mb-2">¡Juego Terminado!</h3>
                   <p className="text-zinc-500 mb-6">Puntuación Final</p>
                   <p className="text-6xl font-bold text-rose-500 font-serif mb-8">
                       {activeTab === 'TRIVIA' ? triviaScore : activeTab === 'DETECTIVE' ? detectiveScore : Math.max(100 - (memoryFlips * 5), 10)}
                   </p>
                   
                   <div className="flex gap-4 justify-center">
                       <button 
                           onClick={() => { 
                               // Automatically select the filter for the game just played
                               if (activeTab === 'TRIVIA' || activeTab === 'MEMORY' || activeTab === 'DETECTIVE') {
                                   setLeaderboardFilter(activeTab);
                               }
                               setActiveTab('LEADERBOARD'); 
                               setGameStatus('IDLE'); 
                           }} 
                           className="text-zinc-500 font-bold hover:text-zinc-900 px-6 py-3"
                       >
                           Ver Ranking
                       </button>
                       <button onClick={() => { setActiveTab('MENU'); setGameStatus('IDLE'); }} className="bg-zinc-900 text-white px-8 py-3 rounded-full font-bold hover:bg-black transition-colors flex items-center">
                           <RefreshCw className="w-4 h-4 mr-2"/> Otro Juego
                       </button>
                   </div>
               </div>
           )}
       </div>
    </div>
  );
};
