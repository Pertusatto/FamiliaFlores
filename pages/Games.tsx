import React, { useState, useEffect } from 'react';
import { User, Question, QuizResult, TreeMember, Post, User as AppUser } from '../types';
import { dbService } from '../services/database';
import { Trophy, Play, CheckCircle, XCircle, BrainCircuit } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';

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
    const unsubscribe = dbService.subscribeToLeaderboard(setLeaderboard);
    return () => unsubscribe();
  }, []);

  const generateQuiz = async () => {
    setIsPlaying(true); // Show loading state implicitly or by UI
    // Fetch fresh data for quiz
    const memSnap = await getDocs(collection(db, "family_members"));
    const postSnap = await getDocs(collection(db, "posts"));
    const userSnap = await getDocs(collection(db, "users"));

    const members = memSnap.docs.map(d => ({id: d.id, ...d.data()} as TreeMember));
    const posts = postSnap.docs.map(d => ({id: d.id, ...d.data()} as Post));
    const users = userSnap.docs.map(d => ({id: d.id, ...d.data()} as AppUser));

    const newQuestions: Question[] = [];

    // Helper to shuffle array
    const shuffle = (array: any[]) => array.sort(() => Math.random() - 0.5);

    // Generate 5 Genealogy Questions
    for(let i=0; i<5; i++) {
        if(members.length < 3) break;
        const target = members[Math.floor(Math.random() * members.length)];
        const type = Math.random();
        
        let q: Question = { id: `q-g-${i}`, text: '', options: [], correctAnswer: '' };

        if(type < 0.33 && target.birthDate) {
            const year = target.birthDate.split('-')[0];
            q.text = `¿En qué año nació ${target.name}?`;
            q.correctAnswer = year;
            q.options = shuffle([year, (parseInt(year)-2).toString(), (parseInt(year)+5).toString(), (parseInt(year)+1).toString()]);
        } else if (type < 0.66 && target.fatherId) {
             const father = members.find(m => m.id === target.fatherId);
             if(father) {
                 q.text = `¿Quién es el padre de ${target.name}?`;
                 q.correctAnswer = father.name;
                 const others = members.filter(m => m.id !== father.id).slice(0,3).map(m => m.name);
                 q.options = shuffle([father.name, ...others]);
             } else { continue; } // Retry or skip
        } else {
             q.text = `¿Quién aparece en el árbol como "${target.name}"?`;
             q.correctAnswer = target.name; // Simple identity
             const others = members.filter(m => m.id !== target.id).slice(0,3).map(m => m.name);
             q.options = shuffle([target.name, ...others]);
        }
        if(q.text) newQuestions.push(q);
    }

    // Generate 5 Memory Questions
    for(let i=0; i<5; i++) {
        if(posts.length === 0) break;
        const target = posts[Math.floor(Math.random() * posts.length)];
        const snippet = target.content.substring(0, 20) + "...";
        
        let q: Question = { id: `q-m-${i}`, text: '', options: [], correctAnswer: '' };
        
        // Guess author
        q.text = `¿Quién escribió la memoria que empieza con: "${snippet}"?`;
        q.correctAnswer = target.authorName;
        const otherUsers = users.filter(u => u.name !== target.authorName).slice(0,3).map(u => u.name);
        q.options = shuffle([target.authorName, ...otherUsers]);
        
        newQuestions.push(q);
    }

    // Ensure we have 10 (fill with generic if not enough data)
    while(newQuestions.length < 10) {
        newQuestions.push({
            id: `q-gen-${newQuestions.length}`,
            text: '¿En qué provincia está Vélez-Blanco?',
            options: ['Almería', 'Granada', 'Murcia', 'Jaén'],
            correctAnswer: 'Almería'
        });
    }

    setQuestions(shuffle(newQuestions).slice(0, 10));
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
      await dbService.addScore({
          userId: user.id,
          userName: user.name,
          score: finalScore,
          date: '' // handled by DB
      });
  };

  return (
    <div className="p-6 space-y-8">
       <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-4xl font-serif font-bold text-zinc-900">Juegos Familiares</h2>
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
                           10 preguntas generadas automáticamente sobre nuestro árbol genealógico y las memorias compartidas. 
                           ¿Estás listo para el reto?
                       </p>
                       <button onClick={generateQuiz} className="bg-zinc-900 text-white px-10 py-4 rounded-full font-bold text-lg hover:bg-black transition-transform hover:scale-105 shadow-lg flex items-center mx-auto">
                           <Play className="w-5 h-5 mr-2" /> Comenzar Quiz
                       </button>
                   </div>
               )}

               {isPlaying && questions.length > 0 && (
                   <div className="bg-white rounded-[2.5rem] p-10 border border-zinc-100 shadow-xl">
                       <div className="flex justify-between items-center mb-8">
                           <span className="text-xs font-bold text-rose-500 uppercase tracking-widest bg-rose-50 px-3 py-1 rounded-full">Pregunta {currentQuestionIndex + 1} / {questions.length}</span>
                           <span className="text-zinc-400 font-serif italic text-sm">Puntos: {score}</span>
                       </div>
                       
                       <h3 className="text-2xl font-serif font-bold text-zinc-900 mb-8 leading-snug min-h-[80px]">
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
                       <h3 className="text-3xl font-serif font-bold text-zinc-800 mb-2">¡Quiz Completado!</h3>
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
                       <div key={entry.id || idx} className="p-6 flex items-center justify-between hover:bg-rose-50/30 transition-colors">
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
                           <div className="font-serif font-bold text-xl text-rose-500">
                               {entry.score} pts
                           </div>
                       </div>
                   ))}
               </div>
           </div>
       )}
    </div>
  );
};