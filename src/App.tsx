/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useAnimation } from 'motion/react';
import { Flag, Trophy, RotateCcw, Play, Home, Settings, Zap, User, Bot, Info, Globe, Smartphone, Calculator, AlertCircle, ShoppingCart, CheckCircle2, XCircle, Volume2, VolumeX } from 'lucide-react';
import confetti from 'canvas-confetti';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { playButtonSound, playCorrectSound, playVictorySound, getSoundEnabled, setSoundEnabled, getVictoryEnabled, setVictoryEnabled } from './utils/audio';

const getPaypalClientId = () => {
  const envId = import.meta.env.VITE_PAYPAL_CLIENT_ID;
  if (!envId || envId.trim().toLowerCase().includes("your_") || envId.trim().toLowerCase().includes("placeholder") || envId === "test" || envId.length < 20) {
    return "AURei1APJ-AJPboYkrH39y41geW3-03aGRNmzQ67txROcqx035ErcLGUKXLFRoHZZrRV6m0YxFB6z4Uy";
  }
  return envId.trim();
};

// --- TYPES & LOGIC ---

type GameState = 'SPLASH' | 'MENU' | 'LOBBY' | 'PLAYING' | 'GAMEOVER' | 'QUIT_SCREEN';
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
    lifetimeStats: "Statistiques Globales",
    gamesPlayed: "Parties Jouées",
    totalCorrect: "Réponses Correctes",
    difficultyLabel: "Difficulté",
    levelEasy: "Facile 🌱",
    levelMedium: "Moyen ⚡",
    levelHard: "Difficile 🔥",
    levelExpert: "Expert 💀",
    soundEffects: "Effets Sonores",
    victorySound: "Musique de Victoire",
    quitApp: "Quitter",
    quitTitle: "Quitter l'application",
    quitConfirm: "Êtes-vous sûr de vouloir quitter le jeu ?",
    quitKeepPlaying: "Rester ici",
    thanksPlaying: "Merci d'avoir joué !",
    restartAfterQuit: "Rejouer",
    closeTabReminder: "Vous pouvez fermer cet onglet en toute sécurité quand vous le souhaitez.",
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
    lifetimeStats: "Lifetime Stats",
    gamesPlayed: "Games Played",
    totalCorrect: "Correct Answers",
    difficultyLabel: "Difficulty",
    levelEasy: "Easy 🌱",
    levelMedium: "Medium ⚡",
    levelHard: "Hard 🔥",
    levelExpert: "Expert 💀",
    soundEffects: "Sound Effects",
    victorySound: "Victory Anthems",
    quitApp: "Quit",
    quitTitle: "Exit Application",
    quitConfirm: "Are you sure you want to exit the game?",
    quitKeepPlaying: "Stay here",
    thanksPlaying: "Thanks for playing!",
    restartAfterQuit: "Play Again",
    closeTabReminder: "You can safely close this browser tab whenever you wish.",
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
    lifetimeStats: "Estadísticas Globales",
    gamesPlayed: "Partidas Jugadas",
    totalCorrect: "Respuestas Correctas",
    difficultyLabel: "Dificultad",
    levelEasy: "Fácil 🌱",
    levelMedium: "Medio ⚡",
    levelHard: "Difícil 🔥",
    levelExpert: "Experto 💀",
    soundEffects: "Efectos de Sonido",
    victorySound: "Música de Victoria",
    quitApp: "Salir",
    quitTitle: "Salir de la aplicación",
    quitConfirm: "¿Seguro que quieres salir del juego?",
    quitKeepPlaying: "Quedarse aquí",
    thanksPlaying: "¡Gracias por jugar!",
    restartAfterQuit: "Jugar de nuevo",
    closeTabReminder: "Puede cerrar esta pestaña del navegador de forma segura cuando lo desee.",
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
    lifetimeStats: "Estatísticas Globais",
    gamesPlayed: "Partidas Jogadas",
    totalCorrect: "Respostas Corretas",
    difficultyLabel: "Dificuldade",
    levelEasy: "Fácil 🌱",
    levelMedium: "Médio ⚡",
    levelHard: "Difícil 🔥",
    levelExpert: "Especialista 💀",
    soundEffects: "Efeitos Sonoros",
    victorySound: "Sons de Vitória",
    quitApp: "Sair",
    quitTitle: "Sair do aplicativo",
    quitConfirm: "Tem certeza de que deseja sair do jogo?",
    quitKeepPlaying: "Ficar aqui",
    thanksPlaying: "Obrigado por jogar!",
    restartAfterQuit: "Jogar novamente",
    closeTabReminder: "Você pode fechar esta aba do navegador com segurança quando quiser.",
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
    lifetimeStats: "Lebenslange Statistiken",
    gamesPlayed: "Gespielte Spiele",
    totalCorrect: "Richtige Antworten",
    difficultyLabel: "Schwierigkeit",
    levelEasy: "Einfach 🌱",
    levelMedium: "Mittel ⚡",
    levelHard: "Schwer 🔥",
    levelExpert: "Experte 💀",
    soundEffects: "Soundeffekte",
    victorySound: "Sieg-Arpeggien",
    quitApp: "Beenden",
    quitTitle: "Anwendung beenden",
    quitConfirm: "Sind Sie sicher, dass Sie das Spiel beenden möchten?",
    quitKeepPlaying: "Hier bleiben",
    thanksPlaying: "Danke fürs Spielen!",
    restartAfterQuit: "Erneut spielen",
    closeTabReminder: "Sie können diesen Browser-Tab nun sicher schließen.",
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
    
    // Play sound on button press
    playButtonSound();
    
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
  const isBlue = playerName.toLowerCase().includes("bleu") || playerName.toLowerCase().includes("blue") || playerName.toLowerCase().includes("azul") || playerName.toLowerCase().includes("blau");

  return (
    <motion.div 
      animate={controls}
      className={`flex-1 flex flex-col items-center justify-center p-6 h-full relative overflow-hidden bg-cyber-grid ${isRotated ? 'rotate-180' : ''}`}
      style={{
        background: isBlue 
          ? 'radial-gradient(circle at center, #0f172a 0%, #020617 100%)' 
          : 'radial-gradient(circle at center, #1b0505 0%, #040101 100%)'
      }}
    >
      {/* Decorative localized ambient glowing blob */}
      <div className={`absolute w-64 h-64 rounded-full filter blur-[120px] opacity-15 -z-10 ${isBlue ? 'bg-blue-500' : 'bg-red-500'}`} />

      <AnimatePresence>
        {isShaking && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.25 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-red-650 z-10 pointer-events-none"
          />
        )}
        {isBlocked && (
          <motion.div 
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(8px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            className="absolute inset-0 bg-black/85 z-55 flex flex-col items-center justify-center pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.7, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", damping: 12 }}
              className="flex flex-col items-center"
            >
              <AlertCircle className="text-red-500 mb-3 drop-shadow-[0_0_15px_rgba(239,68,68,0.6)] animate-bounce" size={54} />
              <span className="text-white font-black text-3xl uppercase tracking-tighter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">{lang.blocked}</span>
              <span className="text-red-400 font-bold text-xs uppercase tracking-widest mt-1.5">{lang.antiSpam}</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute top-6 text-white select-none z-10 flex items-center gap-2 px-4 py-1.5 bg-white/5 border border-white/10 rounded-full backdrop-blur-md shadow-lg">
        <span className={`w-2.5 h-2.5 rounded-full ${isBlue ? 'bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.8)]' : 'bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]'}`} />
        <span className="text-xs uppercase font-extrabold tracking-widest text-white/90 flex items-center gap-1.5">
          {isAI ? <Bot size={13} className="text-red-400" /> : <User size={13} className={isBlue ? "text-blue-400" : "text-red-400"} />}
          {playerName}
        </span>
      </div>
      
      <div className={`mb-6 w-full max-w-[240px] h-20 bg-black/45 rounded-3xl border ${isBlue ? 'border-blue-500/20 shadow-[inset_0_2px_12px_rgba(59,130,246,0.15)]' : 'border-red-500/20 shadow-[inset_0_2px_12px_rgba(239,68,68,0.15)]'} flex items-center justify-center relative overflow-hidden z-10`}>
        <div className={`absolute inset-x-0 bottom-0 h-[2px] ${isBlue ? 'bg-gradient-to-r from-transparent via-blue-500 to-transparent' : 'bg-gradient-to-r from-transparent via-red-500 to-transparent'}`} />
        <span className={`text-5xl font-black tabular-nums tracking-wider ${isBlue ? 'text-blue-400 drop-shadow-[0_0_12px_rgba(59,130,246,0.45)]' : 'text-red-400 drop-shadow-[0_0_12px_rgba(239,68,68,0.45)]'}`}>
          {isAI ? "•••" : (input || "")}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 w-full max-w-[280px] z-10">
        {keys.map((key) => {
          const isOK = key === "OK";
          const isC = key === "C";
          return (
            <motion.button
              key={key}
              disabled={isAI || isBlocked}
              whileTap={{ scale: isAI || isBlocked ? 1 : 0.92 }}
              onClick={() => handleKey(key)}
              className={`
                aspect-square rounded-2xl text-xl font-bold transition-all flex items-center justify-center relative overflow-hidden select-none active:scale-90
                ${(isAI || isBlocked) ? "opacity-20 cursor-not-allowed" : "cursor-pointer"}
                ${isOK 
                  ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-[0_4px_14px_rgba(16,185,129,0.35)] hover:shadow-[0_0_15px_rgba(16,185,129,0.5)] font-black text-sm border border-emerald-400/20" 
                  : isC 
                  ? "bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-[0_4px_14px_rgba(249,115,22,0.35)] hover:shadow-[0_0_15px_rgba(249,115,22,0.5)] font-black border border-orange-400/20" 
                  : `bg-white/[0.03] border border-white/10 hover:border-white/20 text-white hover:bg-white/[0.08] ${isBlue ? 'hover:shadow-[0_0_10px_rgba(59,130,246,0.25)] hover:border-blue-500/25' : 'hover:shadow-[0_0_10px_rgba(239,68,68,0.25)] hover:border-red-500/25'}`
                }
              `}
            >
              {key}
            </motion.button>
          );
        })}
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
  const [selectedDifficulty, setSelectedDifficulty] = useState<number>(3); // 2: Easy, 4: Medium, 7: Hard, 10: Expert
  const [ropePosition, setRopePosition] = useState(0.5);
  const [currentQuestion, setCurrentQuestion] = useState<MathQuestion>(MathEngine.generateQuestion(1));
  const [winner, setWinner] = useState<'BLUE' | 'RED' | null>(null);
  const [isLandscape, setIsLandscape] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState<'SUCCESS' | 'CANCEL' | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    return localStorage.getItem('tug_of_war_unlocked') === 'true';
  });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [paypalClientId, setPaypalClientId] = useState<string>("");
  const [soundOn, setSoundOn] = useState(() => getSoundEnabled());
  const [victorySoundOn, setVictorySoundOn] = useState(() => getVictoryEnabled());
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  
  const toggleSound = () => {
    const nextVal = !soundOn;
    setSoundOn(nextVal);
    setSoundEnabled(nextVal);
    if (nextVal) {
      setTimeout(() => playButtonSound(), 10);
    }
  };

  const toggleVictorySound = () => {
    const nextVal = !victorySoundOn;
    setVictorySoundOn(nextVal);
    setVictoryEnabled(nextVal);
    if (nextVal) {
      setTimeout(() => playButtonSound(), 10);
    }
  };
  
  const t = TRANSLATIONS[language];

  // Save language preference
  useEffect(() => {
    localStorage.setItem('tug_of_war_lang', language);
  }, [language]);

  // Fetch server's active client ID to ensure perfect client/server matching
  useEffect(() => {
    fetch("/api/paypal/config")
      .then(res => res.json())
      .then(data => {
        if (data && data.clientId) {
          setPaypalClientId(data.clientId);
        } else {
          setPaypalClientId(getPaypalClientId());
        }
      })
      .catch((err) => {
        console.error("Failed to load PayPal active config:", err);
        setPaypalClientId(getPaypalClientId());
      });
  }, []);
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

  // Lifetime stats across sessions
  const [lifetimeGames, setLifetimeGames] = useState<number>(() => {
    const saved = localStorage.getItem('tug_of_war_lifetime_games');
    return saved ? parseInt(saved, 10) : 0;
  });

  const [lifetimeCorrect, setLifetimeCorrect] = useState<number>(() => {
    const saved = localStorage.getItem('tug_of_war_lifetime_correct');
    return saved ? parseInt(saved, 10) : 0;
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
      setIsUnlocked(true);
      localStorage.setItem('tug_of_war_unlocked', 'true');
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

    setLifetimeGames(prev => {
      const next = prev + 1;
      localStorage.setItem('tug_of_war_lifetime_games', next.toString());
      return next;
    });
  };

  const handleAnswer = useCallback((val: number, isBlue: boolean) => {
    if (isBlue && blueBlocked) return;
    if (!isBlue && redBlocked) return;

    setStats(prev => ({ ...prev, totalQuestions: prev.totalQuestions + 1 }));

    if (val === currentQuestion.answer) {
      if (isBlue || gameMode === 'DUEL') {
        playCorrectSound();
      }
      
      if (isBlue) {
        setStats(prev => ({ ...prev, correctAnswers: prev.correctAnswers + 1 }));
        setLifetimeCorrect(prev => {
          const next = prev + 1;
          localStorage.setItem('tug_of_war_lifetime_correct', next.toString());
          return next;
        });
      } else if (!isBlue && gameMode !== 'SOLO') {
        setStats(prev => ({ ...prev, correctAnswers: prev.correctAnswers + 1 }));
        setLifetimeCorrect(prev => {
          const next = prev + 1;
          localStorage.setItem('tug_of_war_lifetime_correct', next.toString());
          return next;
        });
      }
      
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
        playVictorySound();
      } else if (newPos >= 0.9) {
        setWinner('RED');
        setGameState('GAMEOVER');
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#ef4444', '#ffffff'] });
        playVictorySound();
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
  }, [currentQuestion, ropePosition, difficulty, blueBlocked, redBlocked, gameMode]);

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
            <button onClick={() => { playButtonSound(); setPaymentStatus(null); }} className="ml-2 opacity-50 hover:opacity-100">×</button>
          </motion.div>
        )}
        {gameState === 'SPLASH' && (
          <motion.div 
            key="splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-tr from-[#020617] via-[#030712] to-[#110c1f] relative overflow-hidden bg-cyber-grid"
          >
            {/* Ambient glowing radial light */}
            <div className="absolute w-[40rem] h-[40rem] rounded-full bg-yellow-500/5 filter blur-[150px] -z-10 animate-pulse" />
            
            {/* Spinning decorative math symbols */}
            <div className="absolute top-1/4 left-1/4 opacity-10 text-6xl font-black select-none pointer-events-none text-white font-display rotate-12">+</div>
            <div className="absolute bottom-1/4 right-1/4 opacity-10 text-6xl font-black select-none pointer-events-none text-white font-display -rotate-12">÷</div>
            <div className="absolute top-1/3 right-1/5 opacity-10 text-5xl font-black select-none pointer-events-none text-white font-display rotate-45">×</div>
            <div className="absolute bottom-1/3 left-1/5 opacity-10 text-5xl font-black select-none pointer-events-none text-white font-display -rotate-6">-</div>

            <motion.div className="relative mb-6 animate-wave">
              <Calculator size={110} className="text-yellow-400 filter drop-shadow-[0_0_20px_rgba(234,179,8,0.4)]" />
              <motion.div 
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-2 bg-yellow-400/35 blur-xl"
                animate={{ scaleX: [1, 1.6, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
              />
            </motion.div>
            
            <h1 className="text-5xl font-black italic tracking-tighter uppercase font-display select-none">
              MATH <span className="text-yellow-400 text-6xl block sm:inline drop-shadow-[0_0_15px_rgba(234,179,8,0.3)]">TUG-OF-WAR</span>
            </h1>
            
            <div className="mt-10 w-52 h-1.5 bg-white/5 border border-white/15 rounded-full overflow-hidden p-[1px]">
              <motion.div 
                className="h-full bg-gradient-to-r from-yellow-500 to-amber-300 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ duration: 2.6, ease: "easeInOut" }}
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
            className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0c142c] via-[#020617] to-[#240c10] p-6 text-center relative overflow-hidden bg-cyber-grid"
          >
            {/* Top Right Floating Language Switcher */}
            <button 
              onClick={() => {
                playButtonSound();
                setShowSettings(true);
                if (navigator.vibrate) navigator.vibrate(20);
              }}
              className="absolute top-6 right-6 p-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white rounded-full transition-all flex items-center gap-2 font-extrabold text-xs uppercase tracking-widest cursor-pointer backdrop-blur-md shadow-lg z-50 hover:scale-105"
            >
              <Globe size={15} className="text-yellow-400 animate-pulse" />
              <span>{language}</span>
            </button>

            {/* Soft glowing team background ambient lights */}
            <div className="absolute -left-36 top-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-blue-600/10 filter blur-[120px] -z-10" />
            <div className="absolute -right-36 top-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-red-600/10 filter blur-[120px] -z-10" />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", damping: 15 }}
              className="relative mb-8"
            >
              <div className="relative inline-block mb-3">
                <Calculator size={72} className="mx-auto text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.25)]" />
              </div>
              <h1 className="text-6xl md:text-7xl font-black tracking-tighter italic leading-none font-display uppercase">
                MATH<br/>
                <span className="text-yellow-400 text-5xl md:text-6xl tracking-tight drop-shadow-[0_0_25px_rgba(234,179,8,0.45)]">TUG-OF-WAR</span>
              </h1>
              <p className="text-white/40 mt-3.5 uppercase tracking-widest text-[11px] font-extrabold max-w-xs mx-auto border-t border-b border-white/5 py-1">{t.tagline}</p>
            </motion.div>

            {/* Premium Unified Difficulty Selector in Main Menu */}
            <div className="w-full max-w-sm mb-6 bg-white/[0.03] border border-white/10 rounded-3xl p-4 backdrop-blur-md shadow-lg">
              <div className="text-xs font-extrabold uppercase tracking-widest text-zinc-400 mb-2.5 flex items-center gap-1 justify-center">
                <Zap size={12} className="text-yellow-400" />
                {t.difficultyLabel}
              </div>
              <div className="grid grid-cols-4 gap-1.5 p-0.5 bg-black/30 rounded-2xl border border-white/5">
                {([
                  { val: 2, label: t.levelEasy.split(" ")[0], emoji: "🌱" },
                  { val: 4, label: t.levelMedium.split(" ")[0], emoji: "⚡" },
                  { val: 7, label: t.levelHard.split(" ")[0], emoji: "🔥" },
                  { val: 10, label: t.levelExpert.split(" ")[0], emoji: "💀" }
                ]).map((level) => {
                  const isLocked = level.val === 10 && !isUnlocked;
                  return (
                    <button
                      key={level.val}
                      onClick={() => {
                        playButtonSound();
                        if (isLocked) {
                          setShowPaymentModal(true);
                          return;
                        }
                        setSelectedDifficulty(level.val);
                        if (navigator.vibrate) navigator.vibrate(25);
                      }}
                      className={`
                        py-2 rounded-xl text-xs font-black transition-all flex flex-col items-center justify-center gap-0.5 select-none relative
                        ${selectedDifficulty === level.val 
                          ? 'bg-yellow-400 text-zinc-950 scale-105 shadow-md drop-shadow-[0_2px_8px_rgba(234,179,8,0.3)]' 
                          : 'text-white/60 hover:text-white hover:bg-white/5'
                        }
                      `}
                    >
                      <span className="text-sm">
                        {isLocked ? "🔒" : level.emoji}
                      </span>
                      <span className="text-[9px] uppercase tracking-wider">
                        {level.label}
                      </span>
                      {isLocked && (
                        <span className="absolute -top-1 -right-1 flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3.5 w-full max-w-sm z-10">
              <button
                onClick={() => {
                  playButtonSound();
                  startGame(selectedDifficulty, 'SOLO');
                }}
                className="group flex items-center gap-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-500 text-zinc-950 p-4 rounded-2xl transition-all hover:scale-[1.02] active:scale-95 shadow-md hover:shadow-orange-500/20 shadow-lg border border-orange-400/20"
              >
                <div className="bg-zinc-950/20 p-2.5 rounded-xl"><Bot size={22} className="text-zinc-950" /></div>
                <div className="flex flex-col text-left flex-1">
                  <span className="text-xl font-black uppercase tracking-tighter leading-none">{t.soloVsIA}</span>
                  <span className="text-[10px] font-bold text-zinc-950/60 uppercase tracking-widest mt-0.5">CPU Duel Arena</span>
                </div>
              </button>

              <button
                onClick={() => {
                  playButtonSound();
                  startGame(selectedDifficulty, 'DUEL');
                }}
                className="group flex items-center gap-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-zinc-950 p-4 rounded-2xl transition-all hover:scale-[1.02] active:scale-95 shadow-md hover:shadow-emerald-500/20 shadow-lg border border-emerald-400/20"
              >
                <div className="bg-zinc-950/20 p-2.5 rounded-xl"><User size={22} className="text-zinc-950" /></div>
                <div className="flex flex-col text-left flex-1">
                  <span className="text-xl font-black uppercase tracking-tighter leading-none">{t.duelLocal}</span>
                  <span className="text-[10px] font-bold text-zinc-950/60 uppercase tracking-widest mt-0.5">Split Keyboard PvP</span>
                </div>
              </button>

              {isUnlocked ? (
                <div
                  className="group flex items-center gap-4 bg-gradient-to-r from-emerald-500/10 to-teal-500/15 border border-emerald-500/30 text-emerald-400 p-4 rounded-2xl select-none"
                >
                  <div className="bg-emerald-500/20 p-2.5 rounded-xl text-emerald-400">
                    <CheckCircle2 size={22} className="animate-pulse" />
                  </div>
                  <div className="flex flex-col text-left flex-1">
                    <span className="text-xl font-black uppercase tracking-tighter leading-none text-emerald-400">PREMIUM ACTIVE</span>
                    <span className="text-[10px] font-bold text-emerald-500/70 uppercase tracking-widest mt-0.5">All features unlocked</span>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => {
                    playButtonSound();
                    setShowPaymentModal(true);
                  }}
                  disabled={isPaying}
                  className="group flex items-center gap-4 bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-zinc-950 p-4 rounded-2xl transition-all hover:scale-[1.02] active:scale-95 shadow-md disabled:opacity-50 border border-yellow-300/20"
                >
                  <div className="bg-zinc-950/20 p-2.5 rounded-xl">
                    {isPaying ? <RotateCcw className="animate-spin" size={22} /> : <ShoppingCart size={22} className="text-zinc-950" />}
                  </div>
                  <div className="flex flex-col text-left flex-1">
                    <span className="text-xl font-black uppercase tracking-tighter leading-none">{t.unlockAll}</span>
                    <span className="text-[10px] font-bold text-zinc-950/60 uppercase tracking-widest mt-0.5">Premium math options</span>
                  </div>
                </button>
              )}

              <button
                onClick={() => {
                  playButtonSound();
                  setShowQuitConfirm(true);
                }}
                className="group flex items-center gap-4 bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/35 text-white p-4 rounded-2xl transition-all hover:scale-[1.02] active:scale-95 shadow-md"
              >
                <div className="bg-white/10 group-hover:bg-red-500/20 p-2.5 rounded-xl text-red-400 font-bold transition-all">
                  <XCircle size={22} />
                </div>
                <div className="flex flex-col text-left flex-1">
                  <span className="text-xl font-black uppercase tracking-tighter leading-none group-hover:text-red-400 transition-colors">{t.quitApp}</span>
                  <span className="text-[10px] font-bold text-white/40 group-hover:text-red-400/55 uppercase tracking-widest mt-0.5">{t.quitTitle}</span>
                </div>
              </button>
            </div>

            {/* Lifetime Stats Card */}
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-6 bg-white/[0.02] border border-white/10 rounded-3xl w-full max-w-sm p-4.5 backdrop-blur-md flex flex-col items-center shadow-lg relative overflow-hidden"
            >
              <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/15 to-transparent" />
              <div className="text-xs font-black uppercase tracking-widest text-zinc-400 mb-2.5 flex items-center gap-1.5 justify-center">
                <Trophy size={14} className="text-yellow-400 shrink-0" />
                {t.lifetimeStats}
              </div>
              <div className="flex w-full justify-around divide-x divide-white/5 text-center">
                <div className="flex-1 px-2">
                  <span className="block text-2xl font-extrabold text-yellow-400 tabular-nums drop-shadow-[0_0_8px_rgba(234,179,8,0.25)]">{lifetimeGames}</span>
                  <span className="text-[10px] font-extrabold text-white/50 uppercase tracking-widest leading-none">{t.gamesPlayed}</span>
                </div>
                <div className="flex-1 px-2">
                  <span className="block text-2xl font-extrabold text-emerald-400 tabular-nums drop-shadow-[0_0_8px_rgba(52,211,153,0.25)]">{lifetimeCorrect}</span>
                  <span className="text-[10px] font-extrabold text-white/50 uppercase tracking-widest leading-none">{t.totalCorrect}</span>
                </div>
              </div>
            </motion.div>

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
                      onClick={() => {
                        playButtonSound();
                        setShowSettings(false);
                      }}
                      className="absolute top-4 right-4 text-white/40 hover:text-white"
                    >
                      <XCircle size={24} />
                    </button>

                    <h2 className="text-3xl font-black italic tracking-tighter mb-5 uppercase">{t.selectLanguage}</h2>
                    
                    {/* Unique Sound Toggle Switch */}
                    <div className="mb-4 p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {soundOn ? (
                          <Volume2 className="text-yellow-400 animate-pulse" size={24} />
                        ) : (
                          <VolumeX className="text-white/40" size={24} />
                        )}
                        <span className="font-extrabold uppercase text-sm tracking-widest text-white/90">
                          {t.soundEffects}
                        </span>
                      </div>
                      <button
                        onClick={() => toggleSound()}
                        className={`w-14 h-8 rounded-full transition-all duration-300 relative flex items-center p-1 cursor-pointer outline-none ${soundOn ? 'bg-yellow-400 shadow-[0_0_12px_rgba(234,179,8,0.2)]' : 'bg-zinc-800 border border-white/10'}`}
                      >
                        <motion.div 
                          layout
                          transition={{ type: "spring", stiffness: 500, damping: 30 }}
                          className={`w-6 h-6 rounded-full shadow-md ${soundOn ? 'bg-zinc-950' : 'bg-white/40'}`} 
                          style={{
                            marginLeft: soundOn ? 'auto' : '0px'
                          }}
                        />
                      </button>
                    </div>

                    {/* Unique Victory Celebration Toggle Switch */}
                    <div className="mb-6 p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {(victorySoundOn && soundOn) ? (
                          <Trophy className="text-yellow-400 animate-bounce" size={24} />
                        ) : (
                          <Trophy className="text-white/40" size={24} />
                        )}
                        <span className="font-extrabold uppercase text-sm tracking-widest text-white/90">
                          {t.victorySound}
                        </span>
                      </div>
                      <button
                        onClick={() => toggleVictorySound()}
                        disabled={!soundOn}
                        className={`w-14 h-8 rounded-full transition-all duration-300 relative flex items-center p-1 cursor-pointer outline-none ${!soundOn ? 'opacity-40 cursor-not-allowed bg-zinc-900 border border-white/5' : victorySoundOn ? 'bg-yellow-400 shadow-[0_0_12px_rgba(234,179,8,0.2)]' : 'bg-zinc-800 border border-white/10'}`}
                      >
                        <motion.div 
                          layout
                          transition={{ type: "spring", stiffness: 500, damping: 30 }}
                          className={`w-6 h-6 rounded-full shadow-md ${!soundOn ? 'bg-white/20' : victorySoundOn ? 'bg-zinc-950' : 'bg-white/40'}`} 
                          style={{
                            marginLeft: (soundOn && victorySoundOn) ? 'auto' : '0px'
                          }}
                        />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      {(['FR', 'EN', 'ES', 'PT', 'DE'] as Language[]).map((lang) => (
                        <button
                          key={lang}
                          onClick={() => {
                            playButtonSound();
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
                        {paypalClientId ? (
                          <PayPalScriptProvider options={{ "clientId": paypalClientId, "currency": "USD" }} key={paypalClientId}>
                            <PayPalButtons 
                              style={{ layout: "vertical", shape: "pill", label: "pay" }}
                              createOrder={async (data, actions) => {
                                try {
                                  const response = await fetch("/api/paypal/create-order", {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json"
                                    }
                                  });
                                  
                                  if (!response.ok) {
                                    throw new Error("Proxy order creation failed");
                                  }
                                  
                                  const orderData = await response.json();
                                  return orderData.id;
                                } catch (err) {
                                  console.error("PayPal Create Order API failed, falling back to client-side", err);
                                  return actions.order.create({
                                    intent: "CAPTURE",
                                    purchase_units: [
                                      {
                                        amount: {
                                          currency_code: "USD",
                                          value: "5.00",
                                        },
                                        description: "Math Tug-of-War: Full Version"
                                      },
                                    ],
                                  });
                                }
                              }}
                              onApprove={async (data, actions) => {
                                try {
                                  const response = await fetch("/api/paypal/capture-order", {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json"
                                    },
                                    body: JSON.stringify({ orderID: data.orderID })
                                  });

                                  if (!response.ok) {
                                    throw new Error("Proxy verification failed");
                                  }

                                  const captureResult = await response.json();
                                  if (captureResult.status === "COMPLETED" || captureResult.status === "APPROVED" || captureResult.id) {
                                    setPaymentStatus('SUCCESS');
                                    setIsUnlocked(true);
                                    localStorage.setItem('tug_of_war_unlocked', 'true');
                                  } else {
                                    throw new Error("Capture status not completed");
                                  }
                                } catch (err) {
                                  console.error("PayPal Capture API failed, falling back to client-side tracking", err);
                                  if (actions.order) {
                                    await actions.order.capture();
                                    setPaymentStatus('SUCCESS');
                                    setIsUnlocked(true);
                                    localStorage.setItem('tug_of_war_unlocked', 'true');
                                  } else {
                                    setPaymentStatus('CANCEL');
                                  }
                                } finally {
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
                        ) : (
                          <div className="flex flex-col items-center justify-center p-4 min-h-[150px] text-center">
                            <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mb-3"></div>
                            <span className="text-white/60 text-sm">Loading Payment Methods...</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Gorgeous Cinematic Quit Confirmation Modal */}
            <AnimatePresence>
              {showQuitConfirm && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[150] bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
                >
                  <motion.div 
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    className="bg-zinc-900 border border-white/10 p-8 rounded-[2rem] w-full max-w-sm relative overflow-hidden text-center"
                  >
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 via-yellow-400 to-red-600 animate-pulse" />
                    
                    <button 
                      onClick={() => {
                        playButtonSound();
                        setShowQuitConfirm(false);
                      }}
                      className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
                    >
                      <XCircle size={24} />
                    </button>

                    <h2 className="text-3xl font-black italic tracking-tighter mb-2 uppercase text-red-500">{t.quitTitle}</h2>
                    <p className="text-white/70 text-sm mb-8 font-semibold leading-normal">{t.quitConfirm}</p>

                    <div className="flex flex-col gap-3">
                      <button
                        onClick={() => {
                          playButtonSound();
                          setShowQuitConfirm(false);
                          setGameState('QUIT_SCREEN');
                        }}
                        className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-400 hover:to-red-500 text-white font-black py-4 rounded-xl transition-all cursor-pointer text-center uppercase tracking-wider text-sm active:scale-95 shadow-lg shadow-red-500/10"
                      >
                        {t.quitApp}
                      </button>
                      <button
                        onClick={() => {
                          playButtonSound();
                          setShowQuitConfirm(false);
                        }}
                        className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white font-black py-4 rounded-xl transition-all cursor-pointer text-center uppercase tracking-wider text-sm active:scale-95"
                      >
                        {t.quitKeepPlaying}
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-12 flex gap-6">
              <button onClick={() => { playButtonSound(); setShowSettings(true); }} className="p-3 bg-white/5 rounded-full hover:bg-white/10 transition-colors"><Settings size={24} /></button>
              <button onClick={() => { playButtonSound(); }} className="p-3 bg-white/5 rounded-full hover:bg-white/10 transition-colors"><Trophy size={24} /></button>
              <button onClick={() => { playButtonSound(); }} className="p-3 bg-white/5 rounded-full hover:bg-white/10 transition-colors"><Smartphone size={24} /></button>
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
            <button onClick={() => { playButtonSound(); setGameState('MENU'); }} className="mt-12 text-zinc-500 font-bold hover:text-white transition-colors">{t.cancel}</button>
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
            <PlayerZone color="#0f172a" isRotated playerName={t.blueCamp} isShaking={blueShaking} isBlocked={blueBlocked} onAnswer={(v) => handleAnswer(v, true)} lang={t} />
            <PlayerZone color="#1b0505" playerName={gameMode === 'SOLO' ? t.redAI : t.redCamp} isShaking={redShaking} isAI={gameMode === 'SOLO'} isBlocked={redBlocked} onAnswer={(v) => handleAnswer(v, false)} lang={t} />

            {/* Glowing Tug of War Rope Ribbon */}
            <motion.div 
              className="absolute top-0 bottom-0 w-3 bg-gradient-to-b from-yellow-350 via-yellow-500 to-yellow-350 z-30 shadow-[0_0_20px_rgba(250,204,21,0.6)] flex items-center justify-center"
              animate={{ left: `${ropePosition * 100}%` }}
              transition={{ type: 'spring', stiffness: 125, damping: 15 }}
            >
              <div className="w-12 h-12 bg-zinc-950 rounded-full border-4 border-yellow-400 flex items-center justify-center shadow-xl shadow-yellow-500/20 active:scale-110">
                <Zap className="text-yellow-400 fill-current animate-pulse" size={20} />
              </div>
            </motion.div>

            {/* Glowing Holo Question Display */}
            <div className="absolute top-12 left-1/2 -translate-x-1/2 z-40 w-full max-w-xs px-4 flex flex-col items-center gap-2">
              <motion.div 
                key={currentQuestion.text} 
                initial={{ y: -20, opacity: 0, scale: 0.95 }} 
                animate={{ y: 0, opacity: 1, scale: 1 }} 
                className="bg-black/90 border border-yellow-400/30 text-white p-5 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-xl text-center relative overflow-hidden w-full"
              >
                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-yellow-400/50 to-transparent" />
                <div className="text-[10px] font-black text-yellow-500/80 uppercase tracking-widest mb-1.5">{t.question}</div>
                <div className="text-5xl font-extrabold tabular-nums tracking-tighter text-yellow-400 drop-shadow-[0_0_12px_rgba(234,179,8,0.45)]">{currentQuestion.text}</div>
              </motion.div>

              {/* Surrender / Back to Menu Button */}
              <button
                onClick={() => {
                  playButtonSound();
                  setGameState('MENU');
                }}
                className="px-3.5 py-1.5 bg-zinc-950/95 border border-white/10 hover:border-red-500/40 text-white/60 hover:text-white rounded-full text-[10px] font-extrabold uppercase tracking-widest transition-all cursor-pointer shadow-lg active:scale-95 flex items-center gap-1.5 backdrop-blur-md"
              >
                <XCircle size={12} className="text-red-500" />
                <span>{t.quitApp}</span>
              </button>
            </div>

            <div className="absolute bottom-0 left-0 w-full h-2 bg-black/40 z-40 font-mono">
              <motion.div className="h-full bg-yellow-400 shadow-[0_0_8px_rgba(234,179,8,0.8)]" animate={{ width: `${ropePosition * 100}%` }} />
            </div>
          </motion.div>
        )}

        {gameState === 'GAMEOVER' && (
          <motion.div 
            key="gameover"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-tr from-[#020617] via-[#030712] to-[#110c1f] relative overflow-hidden bg-cyber-grid"
          >
            {/* Soft backdrop radial bloom depending on who won */}
            <div className={`absolute w-[45rem] h-[45rem] rounded-full filter blur-[150px] -z-10 opacity-30 animate-pulse ${winner === 'BLUE' ? 'bg-blue-600/20' : 'bg-red-600/20'}`} />

            <motion.div initial={{ scale: 0.85, rotate: -15 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', bounce: 0.45 }} className="mb-6 relative">
              <Trophy size={140} className="text-yellow-400 drop-shadow-[0_0_45px_rgba(234,179,8,0.55)]" />
              <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute -top-3 -right-3 bg-yellow-400 text-zinc-950 w-11 h-11 rounded-full flex items-center justify-center font-black text-lg shadow-xl shadow-yellow-500/20">🏆</motion.div>
            </motion.div>
            
            <h2 className="text-7xl font-black mb-3.5 uppercase italic tracking-tighter leading-none font-display">
              {t.victory}
            </h2>
            <p className={`text-xl font-black mb-8 uppercase tracking-wide px-5 py-2.5 rounded-2xl border ${winner === 'BLUE' ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-red-500/10 border-red-500/30 text-red-400'}`}>
              {gameMode === 'SOLO' && winner === 'RED' ? t.aiFaster : (winner === 'BLUE' ? t.winnerBlue : t.winnerRed)}
            </p>

            <div className="grid grid-cols-2 gap-4 mb-9 w-full max-w-sm">
              <div className="bg-white/[0.03] border border-white/10 p-4 rounded-2xl backdrop-blur-md shadow-lg">
                <div className="text-[10px] uppercase font-black tracking-widest text-[#94a3b8] mb-1">{t.questions}</div>
                <div className="text-3xl font-black text-white">{stats.totalQuestions}</div>
              </div>
              <div className="bg-white/[0.03] border border-white/10 p-4 rounded-2xl backdrop-blur-md shadow-lg">
                <div className="text-[10px] uppercase font-black tracking-widest text-[#94a3b8] mb-1">{t.accuracy}</div>
                <div className="text-3xl font-black text-white">{stats.totalQuestions > 0 ? Math.round((stats.correctAnswers / stats.totalQuestions) * 100) : 0}%</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm">
              <button 
                onClick={() => { playButtonSound(); startGame(difficulty, gameMode); }} 
                className="flex-1 flex items-center justify-center gap-2 bg-yellow-400 text-zinc-950 px-6 py-4 rounded-2xl text-lg font-black hover:bg-yellow-300 transition-all active:scale-95 shadow-lg shadow-yellow-500/10 cursor-pointer select-none"
              >
                <RotateCcw size={18} /> {t.rematch}
              </button>
              <button 
                onClick={() => { playButtonSound(); setGameState('MENU'); }} 
                className="flex-1 flex items-center justify-center gap-2 bg-white/5 border border-white/10 text-white px-6 py-4 rounded-2xl text-lg font-black hover:bg-white/10 transition-all active:scale-95 cursor-pointer select-none"
              >
                <Home size={18} /> {t.menu}
              </button>
            </div>
          </motion.div>
        )}

        {gameState === 'QUIT_SCREEN' && (
          <motion.div 
            key="quit_screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#120404] via-[#090303] to-[#010101] relative p-6 text-center select-none overflow-hidden"
          >
            {/* Spinning decorative math symbols floating down */}
            <div className="absolute top-1/4 left-1/4 opacity-10 text-6xl font-black text-red-500 rotate-12 pointer-events-none">+</div>
            <div className="absolute bottom-1/4 right-1/4 opacity-10 text-6xl font-black text-red-500 -rotate-12 pointer-events-none">÷</div>
            <div className="absolute top-1/3 right-1/5 opacity-10 text-5xl font-black text-red-500 rotate-45 pointer-events-none">×</div>
            <div className="absolute bottom-1/3 left-1/5 opacity-10 text-5xl font-black text-red-500 -rotate-6 pointer-events-none">-</div>

            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 100, damping: 15 }}
              className="z-10 max-w-md bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-10 backdrop-blur-xl shadow-2xl relative"
            >
              <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-red-500/25 to-transparent" />
              
              <motion.div 
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                className="mb-6 inline-block text-red-500"
              >
                <Calculator size={96} />
              </motion.div>

              <h1 className="text-4xl md:text-5xl font-black italic tracking-tighter mb-4 uppercase drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
                {t.thanksPlaying}
              </h1>
              <p className="text-zinc-400 font-medium mb-8 max-w-xs mx-auto text-sm leading-relaxed">
                {t.closeTabReminder}
              </p>

              <button
                onClick={() => {
                  playButtonSound();
                  setGameState('MENU');
                }}
                className="w-full bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-zinc-950 px-6 py-4 rounded-2xl text-lg font-black transition-all active:scale-95 shadow-lg shadow-yellow-500/10 cursor-pointer select-none uppercase tracking-tight"
              >
                {t.restartAfterQuit}
              </button>
            </motion.div>

            <span className="absolute bottom-8 text-[10px] font-mono tracking-widest text-[#ef4444]/40 uppercase">Math Tug-Of-War Exit Screen</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
