/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useAnimation } from 'motion/react';
import { Flag, Trophy, RotateCcw, Play, Home, Settings, Zap, User, Bot, Info, Globe, Smartphone, Calculator, AlertCircle, ShoppingCart, CheckCircle2, XCircle, Volume2, VolumeX, Share, Pause } from 'lucide-react';
import confetti from 'canvas-confetti';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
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
    playNow: "JOUER MAINTENANT",
    howToPlay: "Comment Jouer ?",
    howToPlayDesc: "Tirez la corde vers votre camp en résolvant les calculs ! Solo contre une IA maligne ou en Duel 1v1 local sur écran partagé.",
    benefits: "Bénéfices scientifiques du jeu",
    benefit1Title: "⚡ Agilité Mentale",
    benefit1Desc: "Stimule les réflexes cérébraux et accélère le calcul face aux additions, soustractions, multiplications, divisions.",
    benefit2Title: "🧠 Concentration active",
    benefit2Desc: "Améliore l'attention en conditions réelles et évite le spam grâce au système de pénalité anti-spam.",
    benefit3Title: "👥 Édu-Play universel",
    benefit3Desc: "Parfait pour l'apprentissage actif des enfants comme le renforcement de la plasticité cérébrale des adultes.",
    share: "Partager l'application",
    shareSuccess: "Lien de partage copié avec succès !",
    gameDesc: "Entraînez votre calcul mental avec un défi de tir à la corde amusant. Pratiquez additions, soustractions, multiplications et divisions.",
    levelUpProgress: "Progression de niveau",
    levelUpReady: "PRÊT POUR MONTER ! ⚡",
    promoteTo: "Passer au niveau supérieur :",
    winRateLabel: "Taux de Victoire :",
    winsLabel: "Victoires :",
    mathLegend: "Légende Mathématique ! 👑",
    pause: "Pause",
    resume: "Reprendre",
    gamePaused: "Jeu en Pause",
    recentProgress: "Progression récente",
    noRecentGames: "Terminez une partie pour voir vos progrès",
    topicEasy: "Addition & Soustraction",
    topicMedium: "Add/Sous Intermédiaire",
    topicHard: "Calculs Mixtes (+, -, ×, ÷)",
    topicExpert: "Quatre Opérations Avancées",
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
    playNow: "PLAY NOW",
    howToPlay: "How to Play?",
    howToPlayDesc: "Pull the rope to your side by solving math problems. Play Solo against a smart AI or Local 1v1 split-screen with a friend.",
    benefits: "Active Brain Benefits",
    benefit1Title: "⚡ Cognitive Speed",
    benefit1Desc: "Stimulates structural brain reflexes and speeds up calculations under healthy positive pressure.",
    benefit2Title: "🧠 Focused Concentration",
    benefit2Desc: "Improves overall attention spans and discourages wild guessing through our anti-spam freeze.",
    benefit3Title: "👥 Inclusive Learning",
    benefit3Desc: "Excellent pedagogical resource for students learning arithmetic as well as dynamic adult sparring.",
    share: "Share with Friends",
    shareSuccess: "Share link copied to clipboard!",
    gameDesc: "Train your mental math skills with a fun tug-of-war game. Practice addition, subtraction, multiplication and division.",
    levelUpProgress: "Level Up Progress",
    levelUpReady: "READY TO LEVEL UP! ⚡",
    promoteTo: "Advance to:",
    winRateLabel: "Win Rate:",
    winsLabel: "Wins:",
    mathLegend: "Ultimate Math Master! 👑",
    pause: "Pause",
    resume: "Resume",
    gamePaused: "Game Paused",
    recentProgress: "Recent Progress",
    noRecentGames: "Complete a game to visualize progress",
    topicEasy: "Addition & Subtraction",
    topicMedium: "Intermediate Add/Sub",
    topicHard: "Mixed Operations (+, -, ×, ÷)",
    topicExpert: "Advanced Quick Arithmetic",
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
    playNow: "JUGAR AHORA",
    howToPlay: "¿Cómo Jugar?",
    howToPlayDesc: "¡Tira de la cuerda hacia tu lado resolviendo cálculos! Juega en Solo contra la IA o en Duelo 1v1 local en pantalla compartida.",
    benefits: "Beneficios de Entrenamiento Mental",
    benefit1Title: "⚡ Rapidez Mental",
    benefit1Desc: "Estimula los reflejos cognitivos y acelera el procesamiento de adición, sustracción, multiplicación y división.",
    benefit2Title: "🧠 Enfoque de Precisión",
    benefit2Desc: "Aumenta la atención sostenida bajo presión y penaliza el spam con bloqueos de seguridad.",
    benefit3Title: "👥 Edu-Play Universal",
    benefit3Desc: "Herramienta educativa ideal tanto para niños en la escuela como para competiciones lúdicas de adultos.",
    share: "Compartir juego",
    shareSuccess: "¡Enlace de compartir copiado al portapapeles!",
    gameDesc: "Entrena tus habilidades de cálculo mental con una divertida soga de tirar. Practica suma, resta, multiplicación y división.",
    levelUpProgress: "Progreso de nivel",
    levelUpReady: "¡LISTO PARA SUBIR! ⚡",
    promoteTo: "Avanzar a:",
    winRateLabel: "Tasa de Victoria:",
    winsLabel: "Victorias:",
    mathLegend: "¡Leyenda matemática! 👑",
    pause: "Pausa",
    resume: "Reanudar",
    gamePaused: "Juego en Pausa",
    recentProgress: "Progreso Reciente",
    noRecentGames: "Completa una partida para ver tu progreso",
    topicEasy: "Suma y Resta Básica",
    topicMedium: "Suma y Resta Intermedia",
    topicHard: "Operaciones Mixtas (+, -, ×, ÷)",
    topicExpert: "Aritmética Rápida Avanzada",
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
    playNow: "JOGAR AGORA",
    howToPlay: "Como Jogar?",
    howToPlayDesc: "Puxe o cabo de guerra para o seu lado resolvendo as contas! Jogue Solo contra a nossa IA ou em Duelo 1v1 local no mesmo ecrã.",
    benefits: "Benefícios Cognitivos do Jogo",
    benefit1Title: "⚡ Agilidade de Cálculo",
    benefit1Desc: "Ativa as sinapses neurais e acelera as operações matemáticas sob um ambiente lúdico e empolgante.",
    benefit2Title: "🧠 Foco & Atenção",
    benefit2Desc: "Reforça a concentração estratégica e pune cliques impulsivos com a barreira anti-spam.",
    benefit3Title: "👥 Edu-Play para Todos",
    benefit3Desc: "Estímulo didático perfeito para crianças treinarem aritmética e desafios recreativos para adultos.",
    share: "Partilhar Jogo",
    shareSuccess: "Link de partilha copiado com sucesso!",
    gameDesc: "Treine a sua mente com um divertido jogo de cabo de guerra matemático. Pratique somas, subtrações, multiplicações e divisões.",
    levelUpProgress: "Progresso do nível",
    levelUpReady: "PRONTO PARA SUBIR! ⚡",
    promoteTo: "Avançar para:",
    winRateLabel: "Taxa de Vitória:",
    winsLabel: "Vitórias:",
    mathLegend: "Lenda da matemática! 👑",
    pause: "Pausa",
    resume: "Retomar",
    gamePaused: "Jogo em Pausa",
    recentProgress: "Progresso Reciente",
    noRecentGames: "Complete uma partida para ver seu progresso",
    topicEasy: "Soma & Subtração Básicas",
    topicMedium: "Soma & Subtração Intermédias",
    topicHard: "Operações Mistas (+, -, ×, ÷)",
    topicExpert: "Aritmética Rápida Avançada",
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
    soloVsKI: "SOLO VS KI",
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
    playNow: "JETZT SPIELEN",
    howToPlay: "Spielanleitung?",
    howToPlayDesc: "Ziehe das Seil auf deine Seite, indem du Rechenaufgaben löst! Spiele solo gegen die KI oder im lokalen 1v1-Duell.",
    benefits: "Vorteile des Gehirntrainings",
    benefit1Title: "⚡ Mentale Agilität",
    benefit1Desc: "Schult kognitive Reaktionen und beschleunigt die Lösung algebraischer Basisschritte.",
    benefit2Title: "🧠 Konzentration",
    benefit2Desc: "Trainiert die Aufmerksamkeit unter gesundem Druck und verhindert wildes Raten via Spam-Schutz.",
    benefit3Title: "👥 Edu-Play für alle",
    benefit3Desc: "Ideale Hilfestellung für Schüler zum Rechnenlernen sowie geistig anregender Freizeitspaß für Erwachsene.",
    share: "Spiel teilen",
    shareSuccess: "Schnittstellen-Link in die Zwischenablage kopiert!",
    gameDesc: "Trainiere dein Kopfrechnen mit einem unterhaltsamen Tauziehen-Spiel. Übe Addition, Subtraktion, Multiplikation und Division.",
    levelUpProgress: "Level-Up-Fortschritt",
    levelUpReady: "BEREIT ZUM AUFSTIEG! ⚡",
    promoteTo: "Aufsteigen zu:",
    winRateLabel: "Siegquote:",
    winsLabel: "Siege:",
    mathLegend: "Ultimativer Mathemeister! 👑",
    soloVsIA: "SOLO VS KI",
    pause: "Pause",
    resume: "Fortsetzen",
    gamePaused: "Spiel Pausiert",
    recentProgress: "Kürzlicher Fortschritt",
    noRecentGames: "Beende ein Spiel, um Fortschritt zu sehen",
    topicEasy: "Addition & Subtraktion",
    topicMedium: "Mittlere Addition/Subtraktion",
    topicHard: "Gemischtes Rechnen (+, -, ×, ÷)",
    topicExpert: "Schnelle Arithmetik für Profis",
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

interface KeypadButtonProps {
  val: string;
  isAI?: boolean;
  isBlocked: boolean;
  isPaused?: boolean;
  isBlue: boolean;
  onPress: (val: string) => void;
}

const KeypadButton: React.FC<KeypadButtonProps> = ({ val, isAI, isBlocked, isPaused, isBlue, onPress }) => {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isAI || isBlocked || isPaused) return;

    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const newRipple = {
        id: Date.now() + Math.random(),
        x,
        y
      };

      setRipples(prev => [...prev, newRipple]);
    }
  };

  const isOK = val === "OK";
  const isC = val === "C";

  return (
    <motion.button
      ref={buttonRef}
      disabled={isAI || isBlocked || isPaused}
      whileTap={{ scale: isAI || isBlocked || isPaused ? 1 : 0.94 }}
      onPointerDown={handlePointerDown}
      onClick={() => {
        if (!isAI && !isBlocked && !isPaused) {
          onPress(val);
        }
      }}
      className={`
        aspect-square rounded-2xl text-xl font-bold transition-all flex items-center justify-center relative overflow-hidden select-none active:scale-90 touch-manipulation
        ${(isAI || isBlocked || isPaused) ? "opacity-20 cursor-not-allowed" : "cursor-pointer"}
        ${isOK 
          ? "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-[0_4px_14px_rgba(16,185,129,0.35)] hover:shadow-[0_0_15px_rgba(16,185,129,0.5)] font-black text-sm border border-emerald-400/20" 
          : isC 
          ? "bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-[0_4px_14px_rgba(249,115,22,0.35)] hover:shadow-[0_0_15px_rgba(249,115,22,0.5)] font-black border border-orange-400/20" 
          : `bg-white/[0.03] border border-white/10 hover:border-white/20 text-white hover:bg-white/[0.08] ${isBlue ? 'hover:shadow-[0_0_10px_rgba(59,130,246,0.25)] hover:border-blue-500/25' : 'hover:shadow-[0_0_10px_rgba(239,68,68,0.25)] hover:border-red-500/25'}`
        }
      `}
    >
      <AnimatePresence>
        {ripples.map((ripple) => (
          <motion.span
            key={ripple.id}
            initial={{ scale: 0, opacity: 0.6 }}
            animate={{ scale: 4, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            onAnimationComplete={() => {
              setRipples(prev => prev.filter(r => r.id !== ripple.id));
            }}
            className="absolute rounded-full pointer-events-none"
            style={{
              left: ripple.x - 12,
              top: ripple.y - 12,
              width: 24,
              height: 24,
              backgroundColor: isOK 
                ? 'rgba(255, 255, 255, 0.45)' 
                : isC 
                ? 'rgba(255, 255, 255, 0.45)' 
                : isBlue 
                ? 'rgba(96, 165, 250, 0.45)' 
                : 'rgba(248, 113, 113, 0.45)',
            }}
          />
        ))}
      </AnimatePresence>
      <span className="relative z-10">{val}</span>
    </motion.button>
  );
};

interface PlayerZoneProps {
  color: string;
  isRotated?: boolean;
  onAnswer: (val: number) => void;
  playerName: string;
  isShaking: boolean;
  isAI?: boolean;
  isBlocked: boolean;
  lang: any;
  isPaused?: boolean;
}

const PlayerZone: React.FC<PlayerZoneProps> = ({ color, isRotated, onAnswer, playerName, isShaking, isAI, isBlocked, lang, isPaused }) => {
  const [input, setInput] = useState("");
  const controls = useAnimation();
  const [cooldownTimeLeft, setCooldownTimeLeft] = useState(0); // Cooldown remaining in ms
  const blockStartTime = useRef<number | null>(null);

  useEffect(() => {
    if (isBlocked) {
      setCooldownTimeLeft(2000);
      blockStartTime.current = Date.now();
      
      let animationFrameId: number;
      const updateCooldown = () => {
        if (!blockStartTime.current) return;
        const elapsed = Date.now() - blockStartTime.current;
        const remaining = Math.max(0, 2000 - elapsed);
        setCooldownTimeLeft(remaining);
        
        if (remaining > 0) {
          animationFrameId = requestAnimationFrame(updateCooldown);
        }
      };
      
      animationFrameId = requestAnimationFrame(updateCooldown);
      
      return () => {
        cancelAnimationFrame(animationFrameId);
      };
    } else {
      setCooldownTimeLeft(0);
      blockStartTime.current = null;
    }
  }, [isBlocked]);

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
    if (isAI || isBlocked || isPaused) return;
    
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
            animate={{ opacity: 1, backdropFilter: "blur(3px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            className="absolute inset-0 bg-black/60 z-20 flex flex-col items-center justify-start pt-16 pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.7, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", damping: 12 }}
              className="flex flex-col items-center select-none"
            >
              <AlertCircle className="text-red-500 mb-2 drop-shadow-[0_0_15px_rgba(239,68,68,0.6)] animate-bounce" size={42} />
              <span className="text-white font-black text-2xl uppercase tracking-tighter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">{lang.blocked}</span>
              <span className="text-red-400 font-bold text-[10px] uppercase tracking-widest mt-1">{lang.antiSpam}</span>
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

      {/* Keypad Container with high Z-index to render cleanly in high contrast above the blurred backdrop */}
      <div className="relative w-full max-w-[280px] z-30 p-1">
        {/* Glowing visual border animation indicating active penalty cooldown */}
        {isBlocked && cooldownTimeLeft > 0 && (
          <div className="absolute inset-0 rounded-[28px] border-2 border-red-500/40 animate-pulse pointer-events-none" />
        )}

        <div className="grid grid-cols-3 gap-3 w-full">
          {keys.map((key) => {
            return (
              <KeypadButton
                key={key}
                val={key}
                isAI={isAI}
                isBlocked={isBlocked}
                isPaused={isPaused}
                isBlue={isBlue}
                onPress={handleKey}
              />
            );
          })}
        </div>

        {/* Keypad Cooldown Overlay */}
        <AnimatePresence>
          {isBlocked && cooldownTimeLeft > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 rounded-[24px] bg-zinc-950/90 backdrop-blur-sm border border-red-500/25 flex flex-col items-center justify-center pointer-events-none select-none"
            >
              {/* Radial circular progress loader displaying exact seconds left */}
              <div className="relative flex items-center justify-center w-20 h-20">
                <svg className="absolute inset-0 w-20 h-20 -rotate-90">
                  {/* Outer circle track */}
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    className="stroke-white/5 fill-none"
                    strokeWidth="4"
                  />
                  {/* Actively shrinking progress ring */}
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    className="stroke-red-500 fill-none drop-shadow-[0_0_10px_rgba(239,68,68,0.55)]"
                    strokeWidth="4"
                    strokeDasharray={2 * Math.PI * 34}
                    strokeDashoffset={2 * Math.PI * 34 * (1 - cooldownTimeLeft / 2000)}
                    strokeLinecap="round"
                  />
                </svg>

                {/* Counter clock label */}
                <div className="flex flex-col items-center justify-center z-10">
                  <span className="text-lg font-black font-mono tracking-tight text-white tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                    {(cooldownTimeLeft / 1000).toFixed(2)}
                  </span>
                  <span className="text-[7.5px] font-black uppercase tracking-widest text-red-400">
                    SEC
                  </span>
                </div>
              </div>

              {/* Progress Bar under clock */}
              <div className="mt-3.5 flex flex-col items-center w-full px-12">
                <div className="flex items-center gap-1 justify-center mb-1">
                  <Zap size={10} className="text-red-400 animate-pulse" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-zinc-300">
                    {lang.antiSpam}
                  </span>
                </div>
                <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-red-500 to-rose-600 transition-all duration-75"
                    style={{
                      width: `${(cooldownTimeLeft / 2000) * 100}%`
                    }}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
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
  const [showCopyBanner, setShowCopyBanner] = useState(false);
  const [analyticsStats, setAnalyticsStats] = useState<any>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [gameTime, setGameTime] = useState(0);

  // Helper to trigger backend event logs
  const trackEvent = useCallback((event: string) => {
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event })
    })
    .then(res => res.json())
    .catch(() => {});
  }, []);

  // Helper to fetch backend analytics stats
  const loadAnalyticsStats = useCallback(() => {
    fetch("/api/analytics/stats")
      .then(res => res.json())
      .then(data => setAnalyticsStats(data))
      .catch(() => {});
  }, []);

  // Track page views on session launch
  useEffect(() => {
    trackEvent("pageViews");
  }, [trackEvent]);

  // Game timer loop that pauses when the game is paused or is not playing
  useEffect(() => {
     let interval: any = null;
     if (gameState === 'PLAYING' && !isPaused) {
       interval = setInterval(() => {
         setGameTime(prev => prev + 1);
       }, 1000);
     } else if (gameState !== 'PLAYING') {
       setGameTime(0);
     }
     return () => {
       if (interval) clearInterval(interval);
     };
  }, [gameState, isPaused]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  // Reactive fetch to pull fresh analytics whenever settings is viewed
  useEffect(() => {
    if (showSettings) {
      loadAnalyticsStats();
    }
  }, [showSettings, loadAnalyticsStats]);
  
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

  const handleShare = () => {
    const shareUrl = window.location.href.split('?')[0];
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl)
        .then(() => {
          playCorrectSound();
          setShowCopyBanner(true);
          trackEvent('shares');
          setTimeout(() => setShowCopyBanner(false), 3000);
          if (navigator.vibrate) navigator.vibrate([40, 10, 40]);
        })
        .catch(() => {
          const input = document.createElement('input');
          input.value = shareUrl;
          document.body.appendChild(input);
          input.select();
          document.execCommand('copy');
          document.body.removeChild(input);
          playCorrectSound();
          setShowCopyBanner(true);
          trackEvent('shares');
          setTimeout(() => setShowCopyBanner(false), 3000);
        });
    } else {
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      playCorrectSound();
      setShowCopyBanner(true);
      trackEvent('shares');
      setTimeout(() => setShowCopyBanner(false), 3000);
    }
  };
  
  const t = TRANSLATIONS[language];

  const getDifficultyProgression = (diffVal: number) => {
    const statsForSelected = difficultyHistory[diffVal] || { wins: 0, total: 0 };
    const winRate = statsForSelected.total > 0 ? Math.round((statsForSelected.wins / statsForSelected.total) * 100) : 0;
    
    let targetWins = 3;
    let nextLevelVal: number | null = 4;
    let nextName = t.levelMedium?.split(" ")[0] || "Medium";
    let minRate = 60;

    if (diffVal === 4) {
      targetWins = 4;
      nextLevelVal = 7;
      nextName = t.levelHard?.split(" ")[0] || "Hard";
      minRate = 65;
    } else if (diffVal === 7) {
      targetWins = 5;
      nextLevelVal = 10;
      nextName = t.levelExpert?.split(" ")[0] || "Expert";
      minRate = 70;
    } else if (diffVal === 10) {
      targetWins = 10;
      nextLevelVal = null;
      nextName = "";
      minRate = 80;
    }

    const winsProgress = Math.min(100, Math.round((statsForSelected.wins / targetWins) * 100));
    const isReady = statsForSelected.wins >= targetWins && winRate >= minRate;

    return {
      wins: statsForSelected.wins,
      total: statsForSelected.total,
      winRate,
      targetWins,
      minRate,
      nextLevelVal,
      nextName,
      winsProgress,
      isReady
    };
  };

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

  const [recentGames, setRecentGames] = useState<{
    id: number;
    correctAnswers: number;
    totalQuestions: number;
    won: boolean;
    timestamp: string;
  }[]>(() => {
    const saved = localStorage.getItem('tug_of_war_recent_games');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [
      { id: 1, correctAnswers: 2, totalQuestions: 4, won: true, timestamp: "G1" },
      { id: 2, correctAnswers: 4, totalQuestions: 6, won: false, timestamp: "G2" },
      { id: 3, correctAnswers: 3, totalQuestions: 5, won: true, timestamp: "G3" },
      { id: 4, correctAnswers: 6, totalQuestions: 8, won: true, timestamp: "G4" },
      { id: 5, correctAnswers: 8, totalQuestions: 10, won: true, timestamp: "G5" },
    ];
  });

  // Difficulty history for leveling up based on win rate
  const [difficultyHistory, setDifficultyHistory] = useState<{
    [key: number]: { wins: number; total: number };
  }>(() => {
    const saved = localStorage.getItem('tug_of_war_diff_history');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return {
      2: { wins: 0, total: 0 },
      4: { wins: 0, total: 0 },
      7: { wins: 0, total: 0 },
      10: { wins: 0, total: 0 },
    };
  });

  const recordGameResult = (playerWon: boolean) => {
    setDifficultyHistory(prev => {
      const currentStats = prev[difficulty] || { wins: 0, total: 0 };
      const updatedStats = {
        wins: currentStats.wins + (playerWon ? 1 : 0),
        total: currentStats.total + 1
      };
      const nextHistory = { ...prev, [difficulty]: updatedStats };
      localStorage.setItem('tug_of_war_diff_history', JSON.stringify(nextHistory));
      return nextHistory;
    });

    setRecentGames(prev => {
      const newGame = {
        id: Date.now(),
        correctAnswers: stats.correctAnswers,
        totalQuestions: stats.totalQuestions,
        won: playerWon,
        timestamp: `G${prev.length + 1}`
      };
      const nextRecent = [...prev, newGame].slice(-5);
      localStorage.setItem('tug_of_war_recent_games', JSON.stringify(nextRecent));
      return nextRecent;
    });
  };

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

  // Splash Screen is now an interactive homepage, no auto timer is needed

  // AI Logic
  useEffect(() => {
    if (gameState === 'PLAYING' && gameMode === 'SOLO' && !redBlocked && !isPaused) {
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
  }, [gameState, gameMode, currentQuestion, difficulty, redBlocked, isPaused]);

  const startGame = (diff: number, mode: GameMode) => {
    setDifficulty(diff);
    setGameMode(mode);
    setRopePosition(0.5);
    setCurrentQuestion(MathEngine.generateQuestion(diff));
    setWinner(null);
    setBlueBlocked(false);
    setRedBlocked(false);
    setIsPaused(false);
    setGameTime(0);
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
    if (isPaused) return;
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
        recordGameResult(true);
      } else if (newPos >= 0.9) {
        setWinner('RED');
        setGameState('GAMEOVER');
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#ef4444', '#ffffff'] });
        playVictorySound();
        recordGameResult(false);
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
  }, [currentQuestion, ropePosition, difficulty, blueBlocked, redBlocked, gameMode, isPaused]);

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

        {showCopyBanner && (
          <motion.div 
            key="share-status"
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[160] px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl border bg-emerald-500/20 border-emerald-500 text-emerald-400 backdrop-blur-md"
          >
            <CheckCircle2 size={20} className="text-emerald-400" />
            <span className="font-extrabold uppercase tracking-tighter sm:text-sm text-xs">
              {t.shareSuccess}
            </span>
          </motion.div>
        )}

        {isPaused && (
          <motion.div
            key="pause-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              transition={{ type: "spring", damping: 15 }}
              className="bg-zinc-950 border border-yellow-500/25 p-8 rounded-3xl max-w-sm w-full shadow-[0_0_50px_rgba(234,179,8,0.15)] flex flex-col items-center relative overflow-hidden"
            >
              <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-yellow-400 to-transparent" />
              
              <div className="bg-yellow-400/10 p-4 rounded-full text-yellow-500 mb-5 relative">
                <Pause size={48} className="animate-pulse" />
              </div>
              
              <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white mb-2">
                {t.gamePaused}
              </h3>
              
              <p className="text-xs text-white/60 uppercase tracking-widest font-extrabold mb-4 flex items-center gap-1.5 bg-white/5 px-3.5 py-1.5 rounded-full border border-white/5">
                <span>⏱️</span>
                <span>{formatTime(gameTime)}</span>
              </p>

              <p className="text-sm text-zinc-400 mb-8 max-w-xs leading-relaxed">
                {language === 'FR' ? "La partie est suspendue. Préparez vos calculs !" :
                 language === 'DE' ? "Das Spiel ist pausiert. Bereiten Sie Ihre Berechnungen vor!" :
                 language === 'ES' ? "El juego está en pausa. ¡Prepara tus cálculos!" :
                 language === 'PT' ? "O jogo está pausado. Prepare as suas capacidades mentais!" :
                 "The match is temporarily suspended. Prepare your mental arithmetic!"}
              </p>

              <div className="flex flex-col gap-3 w-full">
                <button
                  onClick={() => {
                    playButtonSound();
                    setIsPaused(false);
                  }}
                  className="w-full bg-gradient-to-r from-yellow-400 to-amber-500 hover:brightness-110 active:scale-95 text-zinc-950 font-black text-xs uppercase tracking-widest py-3.5 px-6 rounded-2xl transition-all shadow-[0_0_24px_rgba(234,179,8,0.25)] flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02]"
                >
                  <Play size={14} fill="currentColor" />
                  <span>{t.resume}</span>
                </button>

                <button
                  onClick={() => {
                    playButtonSound();
                    setIsPaused(false);
                    setGameState('MENU');
                  }}
                  className="w-full bg-white/5 hover:bg-white/10 active:scale-95 border border-white/10 hover:border-white/20 text-white font-extrabold text-xs uppercase tracking-widest py-3.5 px-6 rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <XCircle size={14} className="text-red-500" />
                  <span>{t.quitApp}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {gameState === 'SPLASH' && (
          <motion.div 
            key="splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full w-full overflow-y-auto bg-gradient-to-tr from-[#020617] via-[#030712] to-[#110c1f] relative bg-cyber-grid py-8 px-4 flex flex-col items-center"
          >
            {/* Ambient glowing radial light */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[40rem] h-[40rem] rounded-full bg-yellow-500/[0.03] filter blur-[150px] -z-10 animate-pulse pointer-events-none" />
            
            {/* Page Header / Lang Selection */}
            <div className="w-full max-w-4xl flex justify-between items-center mb-8 px-4 z-20">
              <div className="flex items-center gap-2">
                <Calculator size={18} className="text-yellow-400" />
                <span className="text-[10px] uppercase tracking-widest font-extrabold text-white/50">Tug of War mental Arena</span>
              </div>
              <button 
                onClick={() => {
                  playButtonSound();
                  setShowSettings(true);
                  if (navigator.vibrate) navigator.vibrate(20);
                }}
                className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white rounded-full transition-all flex items-center gap-2 font-extrabold text-xs uppercase tracking-widest cursor-pointer backdrop-blur-md shadow-lg"
              >
                <Globe size={14} className="text-yellow-400 animate-pulse" />
                <span>{language}</span>
              </button>
            </div>

            {/* Main Center Card/Section */}
            <div className="w-full max-w-3xl flex flex-col items-center text-center z-10 mb-12">
              <motion.div className="relative mb-6 animate-wave">
                <Calculator size={96} className="text-yellow-400 filter drop-shadow-[0_0_20px_rgba(234,179,8,0.4)]" />
                <motion.div 
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-2 bg-yellow-400/35 blur-xl pointer-events-none"
                  animate={{ scaleX: [1, 1.6, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                />
              </motion.div>
              
              <h1 className="text-4xl sm:text-6xl font-black italic tracking-tighter uppercase font-display select-none">
                MATH <span className="text-yellow-400 block sm:inline drop-shadow-[0_0_15px_rgba(234,179,8,0.3)]">TUG-OF-WAR</span>
              </h1>
              
              <p className="text-sm sm:text-base text-white/75 mt-4 max-w-xl leading-relaxed balance font-medium">
                {t.gameDesc}
              </p>

              {/* Action Buttons Hub */}
              <div className="flex flex-col sm:flex-row gap-4 mt-8 w-full max-w-sm px-4">
                <button
                  onClick={() => {
                    playButtonSound();
                    trackEvent('clicksPlayNow');
                    setGameState('MENU');
                  }}
                  className="flex-1 bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 hover:brightness-110 active:scale-95 text-zinc-950 font-black text-sm uppercase tracking-widest py-3.5 px-6 rounded-2xl transition-all shadow-[0_0_24px_rgba(234,179,8,0.25)] flex items-center justify-center gap-2 cursor-pointer hover:scale-105"
                >
                  <Play size={16} fill="currentColor" />
                  {t.playNow}
                </button>

                <button
                  onClick={handleShare}
                  className="bg-white/5 hover:bg-white/10 active:scale-95 border border-white/10 hover:border-white/20 text-white font-extrabold text-xs uppercase tracking-widest py-3.5 px-6 rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Share size={14} />
                  {t.share}
                </button>
              </div>
            </div>

            {/* How to Play Section */}
            <div className="w-full max-w-4xl z-10 px-4 mb-12">
              <h2 className="text-xl font-black italic tracking-tighter uppercase mb-6 flex items-center gap-2 border-b border-white/5 pb-2">
                <Info size={18} className="text-yellow-400" />
                {t.howToPlay}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-orange-500/5 to-orange-500/10 border border-orange-500/15 p-6 rounded-3xl backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="bg-orange-500/25 p-2 rounded-xl text-orange-400">
                        <Bot size={22} />
                      </div>
                      <h3 className="text-base font-extrabold uppercase tracking-widest">{t.soloVsIA || (language === 'DE' ? "SOLO VS KI" : "SOLO VS AI")}</h3>
                    </div>
                    <p className="text-xs text-white/70 leading-relaxed">
                      {t.howToPlayDesc}
                    </p>
                  </div>
                  <div className="mt-6 flex gap-2 text-[9px] uppercase tracking-widest font-black text-white/30 border-t border-white/5 pt-3">
                    <span>• {t.levelEasy?.split(" ")[0] || "Easy"}</span>
                    <span>• {t.levelMedium?.split(" ")[0] || "Medium"}</span>
                    <span>• {t.levelHard?.split(" ")[0] || "Hard"}</span>
                    <span>• {t.levelExpert?.split(" ")[0] || "Expert"}</span>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-emerald-500/5 to-emerald-500/10 border border-emerald-500/15 p-6 rounded-3xl backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="bg-emerald-500/25 p-2 rounded-xl text-emerald-400">
                        <User size={22} />
                      </div>
                      <h3 className="text-base font-extrabold uppercase tracking-widest">{t.duelLocal || "LOCAL DUEL"}</h3>
                    </div>
                    <p className="text-xs text-white/70 leading-relaxed">
                      {language === 'FR' ? "Affrontez un ami en 1v1 sur le même écran ! Le plus rapide à soumettre la bonne réponse tire la corde vers son camp." :
                       language === 'ES' ? "¡Enfréntate a un amigo en pantalla dividida! El más rápido en responder correctamente jala de la cuerda." :
                       language === 'PT' ? "Desafie um amigo em 1v1 no mesmo ecrã! O mais rápido a submeter a resposta correta puxa a corda." :
                       language === 'DE' ? "Tritt im Duell auf geteiltem Bildschirm an! Wer die Rechenaufgabe schneller richtig löst, zieht das Seil." :
                       "Challenge a friend in local multiplayer! The fastest one to solve and submit the correct math answer pulls the rope."}
                    </p>
                  </div>
                  <div className="mt-6 text-[9px] uppercase tracking-widest font-black text-emerald-400 animate-pulse flex items-center gap-1.5 border-t border-white/5 pt-3">
                    <Smartphone size={10} />
                    <span>Dual Split Keyboard</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Scientific Cognitive Benefits Section */}
            <div className="w-full max-w-4xl z-10 px-4 mb-16">
              <h2 className="text-xl font-black italic tracking-tighter uppercase mb-6 flex items-center gap-2 border-b border-white/5 pb-2">
                <Zap size={18} className="text-yellow-400" />
                {t.benefits}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white/[0.02] border border-white/10 p-5 rounded-2xl flex flex-col gap-3">
                  <div className="text-xl">{t.benefit1Title.split(" ")[0]}</div>
                  <h3 className="font-extrabold text-xs uppercase tracking-widest text-white">{t.benefit1Title}</h3>
                  <p className="text-[11px] text-white/60 leading-relaxed">{t.benefit1Desc}</p>
                </div>

                <div className="bg-white/[0.02] border border-white/10 p-5 rounded-2xl flex flex-col gap-3">
                  <div className="text-xl">{t.benefit2Title.split(" ")[0]}</div>
                  <h3 className="font-extrabold text-xs uppercase tracking-widest text-white">{t.benefit2Title}</h3>
                  <p className="text-[11px] text-white/60 leading-relaxed">{t.benefit2Desc}</p>
                </div>

                <div className="bg-white/[0.02] border border-white/10 p-5 rounded-2xl flex flex-col gap-3">
                  <div className="text-xl">{t.benefit3Title.split(" ")[0]}</div>
                  <h3 className="font-extrabold text-xs uppercase tracking-widest text-white">{t.benefit3Title}</h3>
                  <p className="text-[11px] text-white/60 leading-relaxed">{t.benefit3Desc}</p>
                </div>
              </div>
            </div>

            {/* Subtle Footer credit and support badge */}
            <div className="w-full max-w-4xl text-center border-t border-white/5 pt-6 text-[9px] uppercase tracking-widest text-white/30 z-10 flex flex-col sm:flex-row items-center justify-between gap-4 px-4 pb-12">
              <span>Scientific Brain Training Platform</span>
              <span>© Math Tug-of-War. All Rights Reserved.</span>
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

              {/* Math Topics Syllabus Progression Guide */}
              <div className="mt-3.5 pt-3 border-t border-white/5 text-left flex flex-col gap-1.5">
                <div className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 flex items-center gap-1 leading-none select-none">
                  <span>🎓</span>
                  <span>Math Syllabus</span>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  {[
                    { val: 2, label: t.levelEasy.split(" ")[0], topic: t.topicEasy, bg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400", activeBg: "bg-emerald-500 text-zinc-950 shadow-[0_0_10px_rgba(16,185,129,0.25)] border-emerald-400" },
                    { val: 4, label: t.levelMedium.split(" ")[0], topic: t.topicMedium, bg: "bg-blue-500/10 border-blue-500/20 text-blue-400", activeBg: "bg-blue-500 text-zinc-950 shadow-[0_0_10px_rgba(59,130,246,0.25)] border-blue-400" },
                    { val: 7, label: t.levelHard.split(" ")[0], topic: t.topicHard, bg: "bg-orange-500/10 border-orange-500/20 text-orange-400", activeBg: "bg-orange-500 text-zinc-950 shadow-[0_0_10px_rgba(249,115,22,0.25)] border-orange-400" },
                    { val: 10, label: t.levelExpert.split(" ")[0], topic: t.topicExpert, bg: "bg-rose-500/10 border-rose-500/20 text-rose-400", activeBg: "bg-rose-500 text-zinc-950 shadow-[0_0_10px_rgba(244,63,94,0.25)] border-rose-400" },
                  ].map((item) => {
                    const isActive = selectedDifficulty === item.val;
                    const isLocked = item.val === 10 && !isUnlocked;
                    return (
                      <div 
                        key={item.val} 
                        onClick={() => {
                          playButtonSound();
                          if (isLocked) {
                            setShowPaymentModal(true);
                            return;
                          }
                          setSelectedDifficulty(item.val);
                        }}
                        className={`p-1.5 rounded-xl border text-[9px] cursor-pointer transition-all flex flex-col justify-center relative select-none hover:scale-[1.02] active:scale-95 ${
                          isActive 
                            ? item.activeBg + ' scale-102 font-bold' 
                            : 'bg-white/[0.01] border-white/5 text-zinc-400 hover:border-white/10'
                        }`}
                      >
                        <div className="flex justify-between items-center font-black uppercase tracking-wider text-[8px] opacity-75">
                          <span>{item.label}</span>
                          {isLocked && <span className="text-[7px]">🔒</span>}
                        </div>
                        <span className={`font-extrabold mt-0.5 truncate leading-tight ${isActive ? 'text-zinc-950' : 'text-white'}`}>
                          {item.topic}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Unique Math Level-up Dynamic Progress Dashboard */}
              {(() => {
                const prog = getDifficultyProgression(selectedDifficulty);
                return (
                  <div className="mt-4 pt-3.5 border-t border-white/5 flex flex-col gap-2.5 text-left">
                    <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-extrabold text-white/50">
                      <span>{t.levelUpProgress}</span>
                      <span className="text-yellow-400 font-black">{prog.wins} / {prog.targetWins} {t.winsLabel}</span>
                    </div>

                    <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden border border-white/5 relative">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${prog.winsProgress}%` }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className={`h-full rounded-full ${prog.isReady ? 'bg-gradient-to-r from-emerald-450 to-green-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-gradient-to-r from-yellow-400 to-amber-500'}`}
                      />
                    </div>

                    <div className="flex justify-between items-center text-[10px] font-bold text-white/40 uppercase tracking-wider">
                      <span>
                        {t.winRateLabel} <span className={prog.winRate >= prog.minRate ? 'text-emerald-400' : 'text-yellow-400/85'}>{prog.winRate}%</span>
                        <span className="text-[9px] lowercase font-normal ml-1">({t.winsLabel.toLowerCase()}: {prog.wins}/{prog.total})</span>
                      </span>
                      <span>Min: {prog.minRate}%</span>
                    </div>

                    {prog.isReady && prog.nextLevelVal && (
                      <button
                        onClick={() => {
                          playCorrectSound();
                          setSelectedDifficulty(prog.nextLevelVal);
                          if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
                        }}
                        className="mt-1.5 w-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-zinc-950 font-black text-[10px] uppercase tracking-wider py-2 px-3 rounded-xl transition-all shadow-[0_0_15px_rgba(16,185,129,0.25)] flex items-center justify-center gap-1.5 cursor-pointer hover:scale-[1.02] active:scale-95 border border-emerald-400/20"
                      >
                        <Zap size={10} className="text-zinc-950 fill-current animate-pulse" />
                        <span>{t.levelUpReady}</span>
                        <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-zinc-950/20 text-white/90">{t.promoteTo} {prog.nextName}</span>
                      </button>
                    )}

                    {prog.isReady && !prog.nextLevelVal && (
                      <div className="mt-1.5 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded-xl flex items-center justify-center gap-1.5 text-yellow-400 text-[10px] font-black uppercase tracking-wider text-center">
                        <span>🏆</span>
                        <span>{t.mathLegend}</span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="flex flex-col gap-3.5 w-full max-w-sm z-10">
              <button
                onClick={() => {
                  playButtonSound();
                  trackEvent('gameStartsSolo');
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
                  trackEvent('gameStartsDuel');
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

              {/* Recent Progress Section */}
              <div className="w-full border-t border-white/5 mt-4 pt-3 flex flex-col items-center">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2.5">
                  {t.recentProgress}
                </span>

                {recentGames.length === 0 ? (
                  <div className="w-full h-24 bg-white/[0.01] border border-dashed border-white/5 rounded-2xl flex flex-col items-center justify-center text-center p-3">
                    <Zap size={14} className="text-white/25 mb-1.5 animate-pulse" />
                    <span className="text-[9px] font-extrabold text-white/35 uppercase tracking-widest">
                      {t.noRecentGames}
                    </span>
                  </div>
                ) : (
                  <div className="w-full h-24 mt-1 select-none text-[8px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={recentGames}
                        margin={{ top: 5, right: 10, left: -25, bottom: 0 }}
                      >
                        <XAxis 
                          dataKey="timestamp" 
                          stroke="#ffffff" 
                          opacity={0.25} 
                          fontSize={8} 
                          tickLine={false} 
                          axisLine={false}
                        />
                        <YAxis 
                          stroke="#ffffff" 
                          opacity={0.25} 
                          fontSize={8} 
                          tickLine={false} 
                          axisLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip
                          contentStyle={{ 
                            backgroundColor: '#09090b', 
                            borderColor: 'rgba(255, 255, 255, 0.1)', 
                            borderRadius: '12px',
                            fontSize: '9px',
                            fontWeight: 'bold',
                            fontFamily: 'monospace'
                          }}
                          labelStyle={{ color: '#a1a1aa' }}
                          itemStyle={{ color: '#34d399', padding: 0 }}
                          cursor={{ stroke: 'rgba(255, 255, 255, 0.05)', strokeWidth: 1 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="correctAnswers"
                          stroke="#34d399"
                          strokeWidth={2}
                          dot={{ r: 3, fill: '#34d399', strokeWidth: 0 }}
                          activeDot={{ r: 5, fill: '#10b981', strokeWidth: 0 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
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

                    {/* Live Traffic & Activity Analytics Module */}
                    <div className="mt-6 pt-5 border-t border-white/10">
                      <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 mb-3 flex items-center gap-1.5 justify-center">
                        <Zap size={13} className="text-yellow-400 shrink-0" />
                        Live Traffic Analytics
                      </h3>
                      {analyticsStats ? (
                        <div className="grid grid-cols-2 gap-2 text-center text-[10px] font-black uppercase tracking-widest bg-black/40 p-3 rounded-2xl border border-white/5">
                          <div className="bg-zinc-800/40 p-2 rounded-xl flex flex-col justify-between">
                            <span className="text-zinc-500 text-[8px] mb-1">Page Views</span>
                            <span className="text-yellow-400 font-mono text-base tabular-nums">{analyticsStats.pageViews ?? 0}</span>
                          </div>
                          <div className="bg-zinc-800/40 p-2 rounded-xl flex flex-col justify-between">
                            <span className="text-zinc-500 text-[8px] mb-1">Play Clicks</span>
                            <span className="text-yellow-400 font-mono text-base tabular-nums">{analyticsStats.clicksPlayNow ?? 0}</span>
                          </div>
                          <div className="bg-zinc-800/40 p-2 rounded-xl flex flex-col justify-between">
                            <span className="text-zinc-500 text-[8px] mb-1">Solo Arena</span>
                            <span className="text-orange-400 font-mono text-base tabular-nums">{analyticsStats.gameStartsSolo ?? 0}</span>
                          </div>
                          <div className="bg-zinc-800/40 p-2 rounded-xl flex flex-col justify-between">
                            <span className="text-zinc-500 text-[8px] mb-1">Local Duel</span>
                            <span className="text-emerald-400 font-mono text-base tabular-nums">{analyticsStats.gameStartsDuel ?? 0}</span>
                          </div>
                          <div className="col-span-2 bg-zinc-800/40 p-2 rounded-xl flex items-center justify-between mt-1">
                            <span className="text-zinc-500 text-[8px]">Social Shares</span>
                            <span className="text-teal-400 font-mono text-base tabular-nums">{analyticsStats.shares ?? 0}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center text-xs text-white/50 py-3 font-bold">Loading live traffic stats...</div>
                      )}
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
            <PlayerZone color="#0f172a" isRotated playerName={t.blueCamp} isShaking={blueShaking} isBlocked={blueBlocked} onAnswer={(v) => handleAnswer(v, true)} lang={t} isPaused={isPaused} />
            <PlayerZone color="#1b0505" playerName={gameMode === 'SOLO' ? t.redAI : t.redCamp} isShaking={redShaking} isAI={gameMode === 'SOLO'} isBlocked={redBlocked} onAnswer={(v) => handleAnswer(v, false)} lang={t} isPaused={isPaused} />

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
                
                {/* Visual Game Timer */}
                <div className="mt-2 flex items-center justify-center gap-1.5 text-[10px] font-mono font-bold tracking-widest text-[#94a3b8] uppercase select-none">
                  <span className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${isPaused ? 'opacity-40 animate-none' : 'animate-pulse shadow-[0_0_6px_rgba(16,185,129,0.5)]'}`} />
                  <span>{formatTime(gameTime)}</span>
                </div>
              </motion.div>

              {/* Game Control Action Row */}
              <div className="flex gap-2.5">
                <button
                  onClick={() => {
                    playButtonSound();
                    setIsPaused(true);
                  }}
                  className="px-3.5 py-1.5 bg-zinc-950/95 border border-white/10 hover:border-yellow-500/30 text-yellow-500/80 hover:text-yellow-400 rounded-full text-[10px] font-extrabold uppercase tracking-widest transition-all cursor-pointer shadow-lg active:scale-95 flex items-center gap-1.5 backdrop-blur-md animate-fade-in"
                >
                  <Pause size={11} className="text-yellow-500" />
                  <span>{t.pause}</span>
                </button>
                <button
                  onClick={() => {
                    playButtonSound();
                    setGameState('MENU');
                  }}
                  className="px-3.5 py-1.5 bg-zinc-950/95 border border-white/10 hover:border-red-500/40 text-white/60 hover:text-white rounded-full text-[10px] font-extrabold uppercase tracking-widest transition-all cursor-pointer shadow-lg active:scale-95 flex items-center gap-1.5 backdrop-blur-md"
                >
                  <XCircle size={11} className="text-red-500" />
                  <span>{t.quitApp}</span>
                </button>
              </div>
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

            {/* Level up progress indicator in the GAMEOVER screen */}
            {(() => {
              const prog = getDifficultyProgression(difficulty);
              return (
                <div className="w-full max-w-sm mb-6 bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-left backdrop-blur-md shadow-lg">
                  <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-extrabold text-white/50 mb-2">
                    <span>{t.levelUpProgress}</span>
                    <span className="text-yellow-400 font-black">{prog.wins} / {prog.targetWins} {t.winsLabel}</span>
                  </div>

                  <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden border border-white/5 relative mb-2">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${prog.winsProgress}%` }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                      className={`h-full rounded-full ${prog.isReady ? 'bg-gradient-to-r from-emerald-450 to-green-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-gradient-to-r from-yellow-400 to-amber-500'}`}
                    />
                  </div>

                  <div className="flex justify-between items-center text-[9px] font-bold text-white/40 uppercase tracking-wider">
                    <span>
                      {t.winRateLabel} <span className={prog.winRate >= prog.minRate ? 'text-emerald-400' : 'text-yellow-400/85'}>{prog.winRate}%</span>
                      <span className="text-[8px] lowercase font-normal ml-1">({t.winsLabel.toLowerCase()}: {prog.wins}/{prog.total})</span>
                    </span>
                    <span>Min: {prog.minRate}%</span>
                  </div>
                </div>
              );
            })()}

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
