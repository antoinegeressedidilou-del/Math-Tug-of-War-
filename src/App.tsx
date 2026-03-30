/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useAnimation } from 'motion/react';
import { Flag, Trophy, RotateCcw, Play, Home, Settings, Zap, User, Bot, Info, Globe, Smartphone, Calculator, AlertCircle, ShoppingCart, CheckCircle2, XCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";

// --- TYPES & LOGIC ---

type GameState = 'SPLASH' | 'MENU' | 'LOBBY' | 'PLAYING' | 'GAMEOVER';
type GameMode = 'DUEL' | 'SOLO' | 'ONLINE';
type Language = 'FR' | 'EN' | 'ES' | 'PT' | 'DE';

const TRANSLATIONS = {
  FR: {
    blocked: "BLOQUÉ !",
    antiSpam: "Anti-Spam",
    blueCamp: "Camp Bleu",
    redAI: "IA Rouge",
    redCamp: "Camp Rouge",
    question: "Question",
    landscapeRequired: "Mode Paysage Requis",
    landscapeDesc: "Pour une expérience de duel optimale, veuillez faire pivoter votre appareil en mode paysage.",
    paymentSuccess: "Paiement Réussi ! Merci pour votre achat.",
    paymentCancel: "Paiement Annulé.",
    tagline: "Le duel de calcul ultime",
    soloVsIA: "SOLO VS IA",
    duelLocal: "DUEL LOCAL (1v1)",
    unlockAll: "DÉBLOQUER TOUT",
    unlockGame: "DÉBLOQUER LE JEU",
    unlockDesc: "Débloque l'Expert Mode, retire les pubs et supporte le développement !",
    matchmaking: "MATCHMAKING",
    searching: "Recherche d'un adversaire en ligne...",
    cancel: "ANNULER",
    victory: "VICTOIRE !",
    aiFaster: "L'IA a été plus rapide cette fois !",
    winnerBlue: "Le camp BLEU a dominé le duel mathématique !",
    winnerRed: "Le camp ROUGE a dominé le duel mathématique !",
    questions: "Questions",
    accuracy: "Précision",
    rematch: "REVANCHE",
    menu: "MENU",
    selectLanguage: "Langue",
  },
  EN: {
    blocked: "BLOCKED!",
    antiSpam: "Anti-Spam",
    blueCamp: "Blue Team",
    redAI: "Red AI",
    redCamp: "Red Team",
    question: "Question",
    landscapeRequired: "Landscape Mode Required",
    landscapeDesc: "For an optimal duel experience, please rotate your device to landscape mode.",
    paymentSuccess: "Payment Successful! Thank you for your purchase.",
    paymentCancel: "Payment Canceled.",
    tagline: "The ultimate math duel",
    soloVsIA: "SOLO VS AI",
    duelLocal: "LOCAL DUEL (1v1)",
    unlockAll: "UNLOCK ALL",
    unlockGame: "UNLOCK GAME",
    unlockDesc: "Unlock Expert Mode, remove ads, and support development!",
    matchmaking: "MATCHMAKING",
    searching: "Searching for an online opponent...",
    cancel: "CANCEL",
    victory: "VICTORY!",
    aiFaster: "The AI was faster this time!",
    winnerBlue: "The BLUE team dominated the math duel!",
    winnerRed: "The RED team dominated the math duel!",
    questions: "Questions",
    accuracy: "Accuracy",
    rematch: "REMATCH",
    menu: "MENU",
    selectLanguage: "Language",
  },
  ES: {
    blocked: "¡BLOQUEADO!",
    antiSpam: "Anti-Spam",
    blueCamp: "Equipo Azul",
    redAI: "IA Roja",
    redCamp: "Equipo Rojo",
    question: "Pregunta",
    landscapeRequired: "Modo Horizontal Requerido",
    landscapeDesc: "Para una experiencia de duelo óptima, gire su dispositivo al modo horizontal.",
    paymentSuccess: "¡Pago Exitoso! Gracias por su compra.",
    paymentCancel: "Pago Cancelado.",
    tagline: "El duelo matemático definitivo",
    soloVsIA: "SOLO VS IA",
    duelLocal: "DUELO LOCAL (1v1)",
    unlockAll: "DESBLOQUEAR TODO",
    unlockGame: "DESBLOQUEAR JUEGO",
    unlockDesc: "¡Desbloquea el modo experto, elimina anuncios y apoya el desarrollo!",
    matchmaking: "MATCHMAKING",
    searching: "Buscando oponente en línea...",
    cancel: "CANCELAR",
    victory: "¡VICTORIA!",
    aiFaster: "¡La IA fue más rápida esta vez!",
    winnerBlue: "¡El equipo AZUL dominó el duelo matemático!",
    winnerRed: "¡El equipo ROJO dominó el duelo matemático!",
    questions: "Preguntas",
    accuracy: "Precisión",
    rematch: "REVANCHA",
    menu: "MENÚ",
    selectLanguage: "Idioma",
  },
  PT: {
    blocked: "BLOQUEADO!",
    antiSpam: "Anti-Spam",
    blueCamp: "Equipa Azul",
    redAI: "IA Vermelha",
    redCamp: "Equipa Vermelha",
    question: "Pergunta",
    landscapeRequired: "Modo Paisagem Necessário",
    landscapeDesc: "Para uma experiência de duelo ideal, rode o seu dispositivo para o modo paisagem.",
    paymentSuccess: "Pagamento bem-sucedido! Obrigado pela sua compra.",
    paymentCancel: "Pagamento cancelado.",
    tagline: "O duelo matemático definitivo",
    soloVsIA: "SOLO VS IA",
    duelLocal: "DUELO LOCAL (1v1)",
    unlockAll: "DESBLOQUEAR TUDO",
    unlockGame: "DESBLOQUEAR JOGO",
    unlockDesc: "Desbloqueie o Modo Especialista, remova anúncios e apoie o desenvolvimento!",
    matchmaking: "MATCHMAKING",
    searching: "A procurar um adversário online...",
    cancel: "CANCELAR",
    victory: "VITÓRIA!",
    aiFaster: "A IA foi mais rápida desta vez!",
    winnerBlue: "A equipa AZUL dominou o duelo matemático!",
    winnerRed: "A equipa VERMELHA dominou o duelo matemático!",
    questions: "Perguntas",
    accuracy: "Precisão",
    rematch: "REVANCHE",
    menu: "MENU",
    selectLanguage: "Idioma",
  },
  DE: {
    blocked: "BLOCKIERT!",
    antiSpam: "Anti-Spam",
    blueCamp: "Blaues Team",
    redAI: "Rote KI",
    redCamp: "Rotes Team",
    question: "Frage",
    landscapeRequired: "Querformat Erforderlich",
    landscapeDesc: "Für ein optimales Duell-Erlebnis drehen Sie Ihr Gerät bitte ins Querformat.",
    paymentSuccess: "Zahlung erfolgreich! Vielen Dank für Ihren Kauf.",
    paymentCancel: "Zahlung abgebrochen.",
    tagline: "Das ultimative Mathe-Duell",
    soloVsIA: "SOLO VS KI",
    duelLocal: "LOKALES DUELL (1v1)",
    unlockAll: "ALLES FREISCHALTEN",
    unlockGame: "SPIEL FREISCHALTEN",
    unlockDesc: "Expertenmodus freischalten, Werbung entfernen und Entwicklung unterstützen!",
    matchmaking: "MATCHMAKING",
    searching: "Suche nach einem Online-Gegner...",
    cancel: "ABBRECHEN",
    victory: "SIEG!",
    aiFaster: "Die KI war diesmal schneller!",
    winnerBlue: "Das BLAUE Team hat das Mathe-Duell dominiert!",
    winnerRed: "Das ROTE Team hat das Mathe-Duell dominiert!",
    questions: "Fragen",
    accuracy: "Genauigkeit",
    rematch: "REVANCHE",
    menu: "MENÜ",
    selectLanguage: "Sprache",
  }
};

interface MathQuestion {
  text: string;
  answer: number;
}

class MathEngine {
  private static random = () => Math.random();

  static generateQuestion(difficulty: number): MathQuestion {
    // difficulty from 1 (easy) to 10 (expert)
    const type = Math.floor(this.random() * (difficulty > 5 ? 4 : 2)); // 0: +, 1: -, 2: x, 3: /
    
    let a: number, b: number;
    
    switch (type) {
      case 2: // Multiplication
        a = Math.floor(this.random() * (5 + difficulty)) + 2;
        b = Math.floor(this.random() * (5 + difficulty)) + 2;
        return { text: `${a} × ${b}`, answer: a * b };
        
      case 3: // Division (always integer result)
        b = Math.floor(this.random() * (5 + difficulty)) + 2;
        const res = Math.floor(this.random() * (5 + difficulty)) + 1;
        a = b * res;
        return { text: `${a} ÷ ${b}`, answer: res };
        
      case 1: // Subtraction
        a = Math.floor(this.random() * (20 * difficulty)) + 10;
        b = Math.floor(this.random() * a); 
        return { text: `${a} - ${b}`, answer: a - b };
        
      default: // Addition
        a = Math.floor(this.random() * (20 * difficulty)) + 1;
        b = Math.floor(this.random() * (20 * difficulty)) + 1;
        return { text: `${a} + ${b}`, answer: a + b };
    }
  }
}

// --- COMPONENTS ---

interface PlayerZoneProps {
  color: string;
  isRotated?: boolean;
  onAnswer: (val: number) => void;
  playerName: string;
  isShaking: boolean;
  isAI?: boolean;
  isBlocked: boolean;
  lang: any;
}

const PlayerZone: React.FC<PlayerZoneProps> = ({ color, isRotated, onAnswer, playerName, isShaking, isAI, isBlocked, lang }) => {
  const [input, setInput] = useState("");
  const controls = useAnimation();

  useEffect(() => {
    if (isShaking) {
      controls.start({
        x: [0, -10, 10, -10, 10, 0],
        transition: { duration: 0.4 }
      });
      if (navigator.vibrate) navigator.vibrate(100);
    }
  }, [isShaking, controls]);

  const handleKey = (key: string) => {
    if (isAI || isBlocked) return;
    
    // Haptic feedback on every key press
    if (navigator.vibrate) navigator.vibrate(20);

    if (key === "C") {
      setInput("");
    } else if (key === "OK") {
      if (input !== "") {
        onAnswer(parseInt(input));
        setInput("");
      }
    } else if (input.length < 5) {
      setInput(prev => prev + key);
    }
  };

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"];

  return (
    <motion.div 
      animate={controls}
      className={`flex-1 flex flex-col items-center justify-center p-4 h-full relative overflow-hidden ${isRotated ? 'rotate-180' : ''}`}
      style={{ backgroundColor: color }}
    >
      <AnimatePresence>
        {isShaking && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.3 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-red-600 z-0 pointer-events-none"
          />
        )}
        {isBlocked && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.8 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center pointer-events-none"
          >
            <AlertCircle className="text-red-500 mb-2" size={48} />
            <span className="text-white font-black text-xl uppercase tracking-tighter">{lang.blocked}</span>
            <span className="text-white/50 text-xs uppercase tracking-widest mt-1">{lang.antiSpam}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute top-12 text-white/20 font-black text-3xl uppercase tracking-widest select-none z-10 flex items-center gap-2">
        {isAI ? <Bot size={24} /> : <User size={24} />}
        {playerName}
      </div>
      
      <div className="mb-6 w-full max-w-[240px] h-20 bg-black/30 rounded-2xl border border-white/10 flex items-center justify-center shadow-inner z-10">
        <span className="text-5xl font-bold text-white drop-shadow-lg tabular-nums">
          {isAI ? "???" : (input || "")}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-4 w-full max-w-[280px] z-10">
        {keys.map((key) => (
          <button
            key={key}
            disabled={isAI || isBlocked}
            onClick={() => handleKey(key)}
            className={`
              aspect-square rounded-full text-2xl font-bold transition-all active:scale-90 flex items-center justify-center
              ${(isAI || isBlocked) ? "opacity-20 cursor-not-allowed" : ""}
              ${key === "OK" ? "bg-emerald-500 hover:bg-emerald-400 text-white shadow-[0_4px_0_rgb(16,185,129)] active:shadow-none active:translate-y-1" : 
                key === "C" ? "bg-orange-500 hover:bg-orange-400 text-white shadow-[0_4px_0_rgb(249,115,22)] active:shadow-none active:translate-y-1" : 
                "bg-white/10 hover:bg-white/20 text-white border border-white/20 shadow-[0_4px_0_rgba(255,255,255,0.1)] active:shadow-none active:translate-y-1"}
            `}
          >
            {key}
          </button>
        ))}
      </div>
    </motion.div>
  );
};

// --- MAIN APP ---

export default function App() {
  const [gameState, setGameState] = useState<GameState>('SPLASH');
  const [gameMode, setGameMode] = useState<GameMode>('DUEL');
  const [language, setLanguage] = useState<Language>(() => {
    // 1. Check localStorage
    const saved = localStorage.getItem('tug_of_war_lang') as Language;
    if (saved && TRANSLATIONS[saved]) return saved;
    
    // 2. Detect browser language
    const browserLang = navigator.language.split('-')[0].toUpperCase();
    if (TRANSLATIONS[browserLang as Language]) return browserLang as Language;
    
    // 3. Default to FR
    return 'FR';
  });
  const [difficulty, setDifficulty] = useState(1);
  const [ropePosition, setRopePosition] = useState(0.5);
  const [currentQuestion, setCurrentQuestion] = useState<MathQuestion>(MathEngine.generateQuestion(1));
  const [winner, setWinner] = useState<'BLUE' | 'RED' | null>(null);
  const [isLandscape, setIsLandscape] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState<'SUCCESS' | 'CANCEL' | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
  const t = TRANSLATIONS[language];

  // Save language preference
  useEffect(() => {
    localStorage.setItem('tug_of_war_lang', language);
  }, [language]);
  const [blueShaking, setBlueShaking] = useState(false);
  const [redShaking, setRedShaking] = useState(false);
  const [blueBlocked, setBlueBlocked] = useState(false);
  const [redBlocked, setRedBlocked] = useState(false);

  // Stats
  const [stats, setStats] = useState({
    totalQuestions: 0,
    correctAnswers: 0,
    startTime: 0,
  });

  // Check orientation and payment status from URL
  useEffect(() => {
    const checkOrientation = () => {
      setIsLandscape(window.innerWidth > window.innerHeight);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('payment') === 'success') {
      setPaymentStatus('SUCCESS');
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (urlParams.get('payment') === 'cancel') {
      setPaymentStatus('CANCEL');
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  // Splash Screen Timer
  useEffect(() => {
    if (gameState === 'SPLASH') {
      const timer = setTimeout(() => setGameState('MENU'), 3000);
      return () => clearTimeout(timer);
    }
  }, [gameState]);

  // AI Logic
  useEffect(() => {
    if (gameState === 'PLAYING' && gameMode === 'SOLO' && !redBlocked) {
      const getAIDelay = () => {
        if (difficulty <= 3) return 5000 + Math.random() * 3000;
        if (difficulty <= 7) return 3000 + Math.random() * 2000;
        return 1500 + Math.random() * 1000;
      };

      const aiTimer = setTimeout(() => {
        const errorChance = difficulty <= 3 ? 0.2 : (difficulty <= 7 ? 0.1 : 0.02);
        if (Math.random() > errorChance) {
          handleAnswer(currentQuestion.answer, false);
        } else {
          handleAnswer(-1, false);
        }
      }, getAIDelay());

      return () => clearTimeout(aiTimer);
    }
  }, [gameState, gameMode, currentQuestion, difficulty, redBlocked]);

  const startGame = (diff: number, mode: GameMode) => {
    setDifficulty(diff);
    setGameMode(mode);
    setRopePosition(0.5);
    setCurrentQuestion(MathEngine.generateQuestion(diff));
    setWinner(null);
    setBlueBlocked(false);
    setRedBlocked(false);
    setStats({
      totalQuestions: 0,
      correctAnswers: 0,
      startTime: Date.now(),
    });
    setGameState('PLAYING');
  };

  const handleAnswer = useCallback((val: number, isBlue: boolean) => {
    if (isBlue && blueBlocked) return;
    if (!isBlue && redBlocked) return;

    setStats(prev => ({ ...prev, totalQuestions: prev.totalQuestions + 1 }));

    if (val === currentQuestion.answer) {
      if (isBlue) setStats(prev => ({ ...prev, correctAnswers: prev.correctAnswers + 1 }));
      
      const moveAmount = 0.1;
      const newPos = isBlue ? Math.max(0, ropePosition - moveAmount) : Math.min(1, ropePosition + moveAmount);
      
      setRopePosition(newPos);
      setCurrentQuestion(MathEngine.generateQuestion(difficulty));

      if (isBlue) {
        setRedShaking(true);
        setTimeout(() => setRedShaking(false), 400);
      } else {
        setBlueShaking(true);
        setTimeout(() => setBlueShaking(false), 400);
      }

      if (newPos <= 0.1) {
        setWinner('BLUE');
        setGameState('GAMEOVER');
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#3b82f6', '#ffffff'] });
      } else if (newPos >= 0.9) {
        setWinner('RED');
        setGameState('GAMEOVER');
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#ef4444', '#ffffff'] });
      }
    } else {
      if (isBlue) {
        setBlueBlocked(true);
        setBlueShaking(true);
        setTimeout(() => {
          setBlueBlocked(false);
          setBlueShaking(false);
        }, 2000);
      } else {
        setRedBlocked(true);
        setRedShaking(true);
        setTimeout(() => {
          setRedBlocked(false);
          setRedShaking(false);
        }, 2000);
      }
      if (navigator.vibrate) navigator.vibrate(500);
    }
  }, [currentQuestion, ropePosition, difficulty, blueBlocked, redBlocked]);

  return (
    <div className="h-screen w-screen overflow-hidden bg-zinc-950 font-sans text-white select-none">
      <AnimatePresence mode="wait">
        {!isLandscape && (
          <motion.div 
            key="landscape-warning"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-zinc-950 flex flex-col items-center justify-center p-12 text-center"
          >
            <Smartphone className="text-yellow-400 mb-6 animate-bounce" size={64} />
            <h2 className="text-3xl font-black uppercase tracking-tighter mb-4">{t.landscapeRequired}</h2>
            <p className="text-zinc-500 max-w-xs">{t.landscapeDesc}</p>
          </motion.div>
        )}

        {paymentStatus && (
          <motion.div 
            key="payment-status"
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-[110] px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl border ${paymentStatus === 'SUCCESS' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-red-500/20 border-red-500 text-red-400'}`}
          >
            {paymentStatus === 'SUCCESS' ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
            <span className="font-bold uppercase tracking-tighter">
              {paymentStatus === 'SUCCESS' ? t.paymentSuccess : t.paymentCancel}
            </span>
            <button onClick={() => setPaymentStatus(null)} className="ml-2 opacity-50 hover:opacity-100">×</button>
          </motion.div>
        )}

        {gameState === 'SPLASH' && (
          <motion.div 
            key="splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full w-full flex flex-col items-center justify-center bg-zinc-950"
          >
            <motion.div className="relative mb-8 animate-wave">
              <Calculator size={120} className="text-yellow-400" />
              <motion.div 
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-2 bg-yellow-400/20 blur-xl"
                animate={{ scaleX: [1, 1.5, 1] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
              />
            </motion.div>
            <h1 className="text-5xl font-black italic tracking-tighter">
              MATH <span className="text-yellow-400">TUG-OF-WAR</span>
            </h1>
            <div className="mt-8 w-48 h-1 bg-zinc-900 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-yellow-400"
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ duration: 2.5 }}
              />
            </div>
          </motion.div>
        )}

        {gameState === 'MENU' && (
          <motion.div 
            key="menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-950 via-zinc-950 to-red-950 p-6 text-center"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="relative mb-6"
            >
              <Calculator size={80} className="mx-auto mb-4 text-white" />
              <h1 className="text-6xl md:text-8xl font-black tracking-tighter italic leading-none">
                MATH<br/>
                <span className="text-yellow-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.4)]">TUG-OF-WAR</span>
              </h1>
              <p className="text-white/60 mt-2 uppercase tracking-widest text-sm font-bold">{t.tagline}</p>
            </motion.div>

            <div className="flex flex-col gap-3 w-full max-w-sm">
              <button
                onClick={() => startGame(5, 'SOLO')}
                className="group flex items-center gap-4 bg-orange-500 hover:bg-orange-400 text-zinc-950 p-4 rounded-full transition-all active:scale-95 shadow-lg"
              >
                <div className="bg-zinc-950/20 p-2 rounded-full"><Bot size={24} /></div>
                <span className="text-xl font-black uppercase tracking-tighter flex-1 text-left">{t.soloVsIA}</span>
              </button>

              <button
                onClick={() => startGame(3, 'DUEL')}
                className="group flex items-center gap-4 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 p-4 rounded-full transition-all active:scale-95 shadow-lg"
              >
                <div className="bg-zinc-950/20 p-2 rounded-full"><User size={24} /></div>
                <span className="text-xl font-black uppercase tracking-tighter flex-1 text-left">{t.duelLocal}</span>
              </button>

              <button
                onClick={() => setShowPaymentModal(true)}
                disabled={isPaying}
                className="group flex items-center gap-4 bg-yellow-400 hover:bg-yellow-300 text-zinc-950 p-4 rounded-full transition-all active:scale-95 shadow-lg disabled:opacity-50"
              >
                <div className="bg-zinc-950/20 p-2 rounded-full">
                  {isPaying ? <RotateCcw className="animate-spin" size={24} /> : <ShoppingCart size={24} />}
                </div>
                <span className="text-xl font-black uppercase tracking-tighter flex-1 text-left">{t.unlockAll}</span>
              </button>
            </div>

            <AnimatePresence>
              {showSettings && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
                >
                  <motion.div 
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    className="bg-zinc-900 border border-white/10 p-8 rounded-[2rem] w-full max-w-md relative"
                  >
                    <button 
                      onClick={() => setShowSettings(false)}
                      className="absolute top-4 right-4 text-white/40 hover:text-white"
                    >
                      <XCircle size={24} />
                    </button>

                    <h2 className="text-3xl font-black italic tracking-tighter mb-8 uppercase">{t.selectLanguage}</h2>
                    
                    <div className="grid grid-cols-1 gap-3">
                      {(['FR', 'EN', 'ES', 'PT', 'DE'] as Language[]).map((lang) => (
                        <button
                          key={lang}
                          onClick={() => {
                            setLanguage(lang);
                            setShowSettings(false);
                          }}
                          className={`p-4 rounded-2xl font-black text-xl transition-all flex items-center justify-between ${language === lang ? 'bg-yellow-400 text-zinc-950 scale-105' : 'bg-white/5 text-white hover:bg-white/10'}`}
                        >
                          <span>
                            {lang === 'FR' ? 'FRANÇAIS' : 
                             lang === 'EN' ? 'ENGLISH' : 
                             lang === 'ES' ? 'ESPAÑOL' : 
                             lang === 'PT' ? 'PORTUGUÊS' : 'DEUTSCH'}
                          </span>
                          <span className="text-2xl">
                            {lang === 'FR' ? '🇫🇷' : 
                             lang === 'EN' ? '🇺🇸' : 
                             lang === 'ES' ? '🇪🇸' : 
                             lang === 'PT' ? '  🇵🇹' : '🇩🇪'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showPaymentModal && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
                >
                  <motion.div 
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    className="bg-zinc-900 border border-white/10 p-8 rounded-[2rem] w-full max-w-md relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-yellow-400 to-red-500" />
                    
                    <button 
                      onClick={() => setShowPaymentModal(false)}
                      className="absolute top-4 right-4 text-white/40 hover:text-white"
                    >
                      <XCircle size={24} />
                    </button>

                    <h2 className="text-3xl font-black italic tracking-tighter mb-2">{t.unlockGame}</h2>
                    <p className="text-white/50 text-sm mb-8">{t.unlockDesc}</p>

                    <div className="flex flex-col gap-4">
                      <div className="min-h-[150px]">
                        <PayPalScriptProvider options={{ "clientId": import.meta.env.VITE_PAYPAL_CLIENT_ID || "test" }}>
                          <PayPalButtons 
                            style={{ layout: "vertical", shape: "pill", label: "pay" }}
                            createOrder={(data, actions) => {
                              return actions.order.create({
                                intent: "CAPTURE",
                                purchase_units: [
                                  {
                                    amount: {
                                      currency_code: "EUR",
                                      value: "4.99",
                                    },
                                    description: "Math Tug-of-War: Full Version"
                                  },
                                ],
                              });
                            }}
                            onApprove={async (data, actions) => {
                              if (actions.order) {
                                await actions.order.capture();
                                setPaymentStatus('SUCCESS');
                                setShowPaymentModal(false);
                              }
                            }}
                            onCancel={() => {
                              setPaymentStatus('CANCEL');
                              setShowPaymentModal(false);
                            }}
                            onError={(err) => {
                              console.error("PayPal Error:", err);
                              setPaymentStatus('CANCEL');
                              setShowPaymentModal(false);
                            }}
                          />
                        </PayPalScriptProvider>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-12 flex gap-6">
              <button onClick={() => setShowSettings(true)} className="p-3 bg-white/5 rounded-full hover:bg-white/10 transition-colors"><Settings size={24} /></button>
              <button className="p-3 bg-white/5 rounded-full hover:bg-white/10 transition-colors"><Trophy size={24} /></button>
              <button className="p-3 bg-white/5 rounded-full hover:bg-white/10 transition-colors"><Smartphone size={24} /></button>
            </div>
          </motion.div>
        )}

        {gameState === 'LOBBY' && (
          <motion.div 
            key="lobby"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            className="h-full w-full flex flex-col items-center justify-center bg-zinc-950 p-6 text-center"
          >
            <Globe size={80} className="text-blue-500 mb-6 animate-pulse" />
            <h2 className="text-4xl font-black italic mb-2">{t.matchmaking}</h2>
            <p className="text-zinc-500 mb-8">{t.searching}</p>
            <button onClick={() => setGameState('MENU')} className="mt-12 text-zinc-500 font-bold hover:text-white transition-colors">{t.cancel}</button>
          </motion.div>
        )}

        {gameState === 'PLAYING' && (
          <motion.div 
            key="game"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full w-full flex relative"
          >
            <PlayerZone color="#172554" isRotated playerName={t.blueCamp} isShaking={blueShaking} isBlocked={blueBlocked} onAnswer={(v) => handleAnswer(v, true)} lang={t} />
            <PlayerZone color="#450a0a" playerName={gameMode === 'SOLO' ? t.redAI : t.redCamp} isShaking={redShaking} isAI={gameMode === 'SOLO'} isBlocked={redBlocked} onAnswer={(v) => handleAnswer(v, false)} lang={t} />

            <motion.div 
              className="absolute top-0 bottom-0 w-3 bg-yellow-400 z-30 shadow-[0_0_20px_rgba(250,204,21,0.6)] flex items-center justify-center"
              animate={{ left: `${ropePosition * 100}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 14 }}
            >
              <div className="w-12 h-12 bg-zinc-900 rounded-full border-4 border-yellow-400 flex items-center justify-center shadow-xl">
                <Zap className="text-yellow-400 fill-current" size={20} />
              </div>
            </motion.div>

            <div className="absolute top-12 left-1/2 -translate-x-1/2 z-40 w-full max-w-xs px-4">
              <motion.div key={currentQuestion.text} initial={{ y: -20, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} className="bg-white text-zinc-950 p-6 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.4)] border-b-8 border-zinc-300 text-center">
                <div className="text-xs font-black text-zinc-400 uppercase tracking-widest mb-1">{t.question}</div>
                <div className="text-5xl font-black tabular-nums tracking-tighter">{currentQuestion.text}</div>
              </motion.div>
            </div>

            <div className="absolute bottom-0 left-0 w-full h-2 bg-black/40 z-40">
              <motion.div className="h-full bg-yellow-400" animate={{ width: `${ropePosition * 100}%` }} />
            </div>
          </motion.div>
        )}

        {gameState === 'GAMEOVER' && (
          <motion.div 
            key="gameover"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`h-full w-full flex flex-col items-center justify-center p-6 text-center ${winner === 'BLUE' ? 'bg-blue-900' : 'bg-red-900'}`}
          >
            <motion.div initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', bounce: 0.5 }} className="mb-8 relative">
              <Trophy size={160} className="text-yellow-400 drop-shadow-[0_0_40px_rgba(250,204,21,0.6)]" />
              <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute -top-4 -right-4 bg-white text-zinc-900 w-12 h-12 rounded-full flex items-center justify-center font-black text-xl shadow-xl">#1</motion.div>
            </motion.div>
            
            <h2 className="text-8xl font-black mb-4 uppercase italic tracking-tighter leading-none">{t.victory}</h2>
            <p className="text-2xl font-bold mb-8 opacity-80 max-w-md">
              {gameMode === 'SOLO' && winner === 'RED' ? t.aiFaster : (winner === 'BLUE' ? t.winnerBlue : t.winnerRed)}
            </p>

            <div className="grid grid-cols-2 gap-4 mb-12 w-full max-w-sm">
              <div className="bg-black/20 p-4 rounded-2xl">
                <div className="text-xs uppercase font-bold opacity-50">{t.questions}</div>
                <div className="text-3xl font-black">{stats.totalQuestions}</div>
              </div>
              <div className="bg-black/20 p-4 rounded-2xl">
                <div className="text-xs uppercase font-bold opacity-50">{t.accuracy}</div>
                <div className="text-3xl font-black">{stats.totalQuestions > 0 ? Math.round((stats.correctAnswers / stats.totalQuestions) * 100) : 0}%</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-6">
              <button onClick={() => startGame(difficulty, gameMode)} className="flex items-center justify-center gap-3 bg-white text-zinc-900 px-10 py-5 rounded-2xl text-2xl font-black hover:bg-zinc-100 transition-all active:scale-95 shadow-xl">
                <RotateCcw size={28} /> {t.rematch}
              </button>
              <button onClick={() => setGameState('MENU')} className="flex items-center justify-center gap-3 bg-zinc-900/40 text-white px-10 py-5 rounded-2xl text-2xl font-black hover:bg-zinc-900/60 transition-all active:scale-95 border-2 border-white/20">
                <Home size={28} /> {t.menu}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
