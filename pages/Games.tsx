
import React, { useState, useEffect } from 'react';
import { User, Question, QuizResult, MediaType, UserRole } from '../types';
import { mockService } from '../services/mockService';
import { Trophy, Play, CheckCircle, XCircle, BrainCircuit, Trash2 } from 'lucide-react';

interface GamesProps {
  user: User;
}

export const Games: React.FC<GamesProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'QUIZ' | 'LEADERBOARD'>('QUIZ');
  const [isPlaying, setIsPlaying] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [leaderboard, setLeaderboard] = useState<QuizResult[]>([]);

  useEffect(() => {
    mockService.getLeaderboard().then(setLeaderboard);
  }, []);

  const generateQuiz = async () => {
    // "AI" Generation from mock data
    const members = await mockService.getTreeMembers();
    const posts = await mockService.getPosts();
    const allMedia = await mockService.getAllMedia();
    const media = allMedia.filter(m => m.type === MediaType.PHOTO);
    const users = await mockService.getUsers();
    
    const newQuestions: Question[] = [];

    // Helper to shuffle array
    const shuffle = (array: any[]) => array.sort(() => Math.random() - 0.5);

    // 1. Photo Questions from Tree (Who is this?) - Attempt to get 2
    const membersWithPhoto = shuffle(members.filter(m => !!m.photoUrl));
    for(let i=0; i<3 && i<membersWithPhoto.length; i++) {
        const target = membersWithPhoto[i];
        const others = shuffle(members.filter(m => m.id !== target.id).map(m => m.name)).slice(0, 3);
        
        newQuestions.push({
            id: `q-p-${i}`,
            text: '¿Quién es este familiar?',
            imageUrl: target.photoUrl,
            correctAnswer: target.name,
            options: shuffle([target.name, ...others])
        });
    }

    // 2. Photo Questions from Album (Title or Tag) - Attempt to get 2
    const shuffledMedia = shuffle(media);
    for(let i=0; i<3 && i<shuffledMedia.length; i++) {
        const item = shuffledMedia[i];
        // Guess the title
        const otherTitles = shuffle(media.filter(m => m.id !== item.id).map(m => m.title)).slice(0, 3);
        // Fallback for distractions if not enough media
        while(otherTitles.length < 3) otherTitles.push("Recuerdo Familiar " + Math.random().toString().substr(2,3));

        newQuestions.push({
            id: `q-m-${i}`,
            text: '¿Cuál es el título de este recuerdo?',
            imageUrl: item.url,
            correctAnswer: item.title,
            options: shuffle([item.title, ...otherTitles])
        });
    }

    // 3. Text Questions (Genealogy)
    for(let i=0; i<4; i++) {
        if(members.length < 3) break;
        const target = members[Math.floor(Math.random() * members.length)];
        const type = Math.random();
        
        let q: Question = { id: `q-g-${i}`, text: '', options: [], correctAnswer: '' };

        if(type < 0.25 && target.birthDate) {
            const year = target.birthDate.split('-')[0];
            q.text = `¿En qué año nació ${target.name}?`;
            q.correctAnswer = year;
            q.options = shuffle([year, (parseInt(year)-2).toString(), (parseInt(year)+5).toString(), (parseInt(year)+1).toString()]);
        } else if (type < 0.50 && target.fatherId) {
             const father = members.find(m => m.id === target.fatherId);
             if(father) {
                 q.text = `¿Quién es el padre de ${target.name}?`;
                 q.correctAnswer = father.name;
                 const others = members.filter(m => m.id !== father.id).slice(0,3).map(m => m.name);
                 q.options = shuffle([father.name, ...others]);
             }
        } else if (type < 0.75 && target.motherId) {
             const mother = members.find(m => m.id === target.motherId);
             if(mother) {
                 q.text = `¿Quién es la madre de ${target.name}?`;
                 q.correctAnswer = mother.name;
                 const others = members.filter(m => m.id !== mother.id).slice(0,3).map(m => m.name);
                 q.options = shuffle([mother.name, ...others]);
             }
        } else if (target.birthPlace) {
             q.text = `¿Dónde nació ${target.name}?`;
             q.correctAnswer = target.birthPlace;
             // Generate distractors based on other members' birthplaces or generic ones
             const knownPlaces = Array.from(new Set(members.map(m => m.birthPlace).filter(p => p && p !== target.birthPlace))) as string[];
             const genericPlaces = ['Vélez-Blanco', 'Lorca', 'Granada', 'Almería', 'Madrid', 'Murcia'];
             const pool = [...knownPlaces, ...genericPlaces].filter(p => p !== target.birthPlace);
             const others = shuffle(pool).slice(0, 3);
             q.options = shuffle([target.birthPlace, ...others]);
        }
        
        if(q.text) newQuestions.push(q);
    }

    // 4. Text Questions (Memories)
    for(let i=0; i<2; i++) {
        if(posts.length === 0) break;
        const target = posts[Math.floor(Math.random() * posts.length)];
        const snippet = target.content.substring(0, 30) + "...";
        
        let q: Question = { id: `q-mem-${i}`, text: '', options: [], correctAnswer: '' };
        
        // Guess author
        q.text = `¿Quién escribió la memoria que empieza con: "${snippet}"?`;
        q.correctAnswer = target.authorName;
        const otherUsers = users.filter(u => u.name !== target.authorName).slice(0,3).map(u => u.name);
        // Fill options if not enough users
        while(otherUsers.length < 3) otherUsers.push('Familiar Anónimo');
        
        q.options = shuffle([target.authorName, ...otherUsers]);
        
        newQuestions.push(q);
    }

    // Ensure we have at least 10 (fill with generic if not enough data)
    let fillIndex = 0;
    while(newQuestions.length < 10) {
        newQuestions.push({
            id: `q-gen-${fillIndex++}`,
            text: '¿En qué provincia está Vélez-Blanco?',
            options: shuffle(['Almería', 'Granada', 'Murcia', 'Jaén']),
            correctAnswer: 'Almería'
        });
    }

    setQuestions(shuffle(newQuestions).slice(0, 10));
    setIsPlaying(true);
    setScore(0);
    setCurrentQuestionIndex(0);
    setShowResult(false);
  };

  const handleAnswer = (option: string) => {
      if(option === questions[currentQuestionIndex].correctAnswer) {
          setScore(score + 1);
      }
      
      if(currentQuestionIndex < questions.length - 1) {
          setCurrentQuestionIndex(currentQuestionIndex + 1);
      } else {
          finishQuiz(score + (option === questions[currentQuestionIndex].correctAnswer ? 1 : 0));
      }
  };

  const finishQuiz = async (finalScore: number) => {
      setShowResult(true);
      setIsPlaying(false);
      await mockService.addScore({
          userId: user.id,
          userName: user.name,
          score: finalScore,
          date: new Date().toISOString()
      });
      const lb = await mockService.getLeaderboard();
      setLeaderboard(lb);
  };

  const handleDeleteScore = async (id: string) => {
      if(window.confirm("¿Eliminar este resultado del ranking?")) {
          await mockService.deleteScore(id);
          const lb = await mockService.getLeaderboard();
          setLeaderboard(lb);
      }
  };

  return (
    <div className="p-6 space-y-8">
       <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-4xl font-serif font-bold text-zinc-900">Reto Familiar</h2>
            <p className="text-zinc-500 mt-1">Demuestra cuánto conoces a los Flores.</p>
          </div>
          
          <div className="bg-white p-1 rounded-full border border-zinc-200 flex">
             <button onClick={() => setActiveTab('QUIZ')} className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${activeTab === 'QUIZ' ? 'bg-zinc-900 text-white shadow-md' : 'text-zinc-500 hover:bg-zinc-50'}`}>Quiz</button>
             <button onClick={() => setActiveTab('LEADERBOARD')} className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${activeTab === 'LEADERBOARD' ? 'bg-zinc-900 text-white shadow-md' : 'text-zinc-500 hover:bg-zinc-50'}`}>Ranking</button>
          </div>
       </div>

       {activeTab === 'QUIZ' && (
           <div className="max-w-2xl mx-auto">
               {!isPlaying && !showResult && (
                   <div className="bg-white rounded-[2.5rem] p-12 text-center border border-zinc-100 shadow-xl shadow-zinc-200/50">
                       <div className="w-24 h-24 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-6">
                           <BrainCircuit className="w-12 h-12 text-rose-500" />
                       </div>
                       <h3 className="text-3xl font-serif font-bold text-zinc-800 mb-4">Trivia Familiar AI</h3>
                       <p className="text-zinc-500 mb-8 leading-relaxed">
                           10 preguntas generadas automáticamente sobre nuestro árbol genealógico, fotos y memorias. 
                           ¿Estás listo para el reto?
                       </p>
                       <button onClick={generateQuiz} className="bg-zinc-900 text-white px-10 py-4 rounded-full font-bold text-lg hover:bg-black transition-transform hover:scale-105 shadow-lg flex items-center mx-auto">
                           <Play className="w-5 h-5 mr-2" /> Comenzar Reto
                       </button>
                   </div>
               )}

               {isPlaying && questions.length > 0 && (
                   <div className="bg-white rounded-[2.5rem] p-10 border border-zinc-100 shadow-xl">
                       <div className="flex justify-between items-center mb-6">
                           <span className="text-xs font-bold text-rose-500 uppercase tracking-widest bg-rose-50 px-3 py-1 rounded-full">Pregunta {currentQuestionIndex + 1} / {questions.length}</span>
                           <span className="text-zinc-400 font-serif italic text-sm">Puntos: {score}</span>
                       </div>
                       
                       {questions[currentQuestionIndex].imageUrl && (
                           <div className="w-full h-48 md:h-64 mb-6 rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200 shadow-inner flex items-center justify-center">
                               <img 
                                 src={questions[currentQuestionIndex].imageUrl} 
                                 alt="Trivia Hint" 
                                 className="h-full w-full object-contain bg-zinc-900" 
                               />
                           </div>
                       )}
                       
                       <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-8 leading-snug min-h-[60px]">
                           {questions[currentQuestionIndex].text}
                       </h3>

                       <div className="grid grid-cols-1 gap-4">
                           {questions[currentQuestionIndex].options.map((opt, idx) => (
                               <button 
                                key={idx}
                                onClick={() => handleAnswer(opt)}
                                className="p-5 text-left rounded-2xl border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300 transition-all font-bold text-zinc-700"
                               >
                                   {opt}
                               </button>
                           ))}
                       </div>
                   </div>
               )}

               {showResult && (
                   <div className="bg-white rounded-[2.5rem] p-12 text-center border border-zinc-100 shadow-xl">
                       <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
                           <Trophy className="w-12 h-12 text-emerald-500" />
                       </div>
                       <h3 className="text-3xl font-serif font-bold text-zinc-800 mb-2">¡Reto Completado!</h3>
                       <p className="text-5xl font-bold text-rose-500 font-serif mb-6">{score} <span className="text-2xl text-zinc-300">/ 10</span></p>
                       
                       <div className="flex gap-4 justify-center">
                           <button onClick={() => { setShowResult(false); setActiveTab('LEADERBOARD'); }} className="text-zinc-500 font-bold hover:text-zinc-900 px-6 py-3">Ver Ranking</button>
                           <button onClick={generateQuiz} className="bg-zinc-900 text-white px-8 py-3 rounded-full font-bold hover:bg-black transition-colors">Jugar Otra Vez</button>
                       </div>
                   </div>
               )}
           </div>
       )}

       {activeTab === 'LEADERBOARD' && (
           <div className="bg-white rounded-[2.5rem] border border-zinc-100 shadow-sm overflow-hidden max-w-3xl mx-auto">
               <div className="bg-zinc-50 p-6 border-b border-zinc-100 text-center">
                   <h3 className="font-serif font-bold text-xl text-zinc-800">Tabla de Clasificación</h3>
               </div>
               <div className="divide-y divide-zinc-50">
                   {leaderboard.map((entry, idx) => (
                       <div key={idx} className="p-6 flex items-center justify-between hover:bg-rose-50/30 transition-colors group">
                           <div className="flex items-center space-x-6">
                               <span className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm
                                   ${idx === 0 ? 'bg-yellow-100 text-yellow-700' : 
                                     idx === 1 ? 'bg-gray-100 text-gray-600' :
                                     idx === 2 ? 'bg-orange-100 text-orange-700' : 'text-zinc-400'}`}>
                                   {idx + 1}
                               </span>
                               <div>
                                   <p className="font-bold text-zinc-800">{entry.userName}</p>
                                   <p className="text-xs text-zinc-400">{new Date(entry.date).toLocaleDateString()}</p>
                               </div>
                           </div>
                           <div className="flex items-center gap-4">
                               <div className="font-serif font-bold text-xl text-rose-500">
                                   {entry.score} pts
                               </div>
                               {user.role === UserRole.ADMIN && entry.id && (
                                   <button 
                                       onClick={() => handleDeleteScore(entry.id!)}
                                       className="p-2 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                                       title="Eliminar resultado"
                                   >
                                       <Trash2 size={16}/>
                                   </button>
                               )}
                           </div>
                       </div>
                   ))}
                   {leaderboard.length === 0 && (
                       <div className="p-8 text-center text-zinc-400 italic">No hay resultados todavía.</div>
                   )}
               </div>
           </div>
       )}
    </div>
  );
};
