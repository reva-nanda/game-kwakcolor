import { Injectable } from '@angular/core';
import { BehaviorSubject, interval, Subscription } from 'rxjs';

// ── PERUBAHAN: tambah 'paused' ke GamePhase ──────────────
export type GamePhase = 'idle' | 'focus' | 'playing' | 'correct' | 'wrong' | 'timeout' | 'paused' | 'gameover';

export interface ColorItem {
  name: string;
  hex: string;
}

export interface StroopQuestion {
  wordColor: ColorItem;
  textColor: ColorItem;
  options: ColorItem[];
  isConflict: boolean;
}

export interface GameState {
  phase: GamePhase;
  score: number;
  highScore: number;
  streak: number;
  question: StroopQuestion | null;
  timeLeft: number;
  maxTime: number;
  lastAnswerCorrect: boolean | null;
  focusCountdown: number;
}

const STORAGE_KEY = 'stroop_hs';
const MAX_TIME = 3;

export const COLOR_POOL: ColorItem[] = [
  { name: 'Merah',  hex: '#FF3B5C' },
  { name: 'Hijau',  hex: '#3BFF8A' },
  { name: 'Biru',   hex: '#3BB5FF' },
  { name: 'Kuning', hex: '#FFE03B' },
];

@Injectable({ providedIn: 'root' })
export class GameService {

  private timerSub: Subscription | null = null;
  private focusSub: Subscription | null = null;

  private get initialState(): GameState {
    return {
      phase: 'idle',
      score: 0,
      highScore: this.loadHighScore(),
      streak: 0,
      question: null,
      timeLeft: MAX_TIME,
      maxTime: MAX_TIME,
      lastAnswerCorrect: null,
      focusCountdown: 3,
    };
  }

  private stateSubject = new BehaviorSubject<GameState>(this.initialState);
  public state$ = this.stateSubject.asObservable();

  get state(): GameState {
    return this.stateSubject.getValue();
  }

  //Public API

  startGame(): void {
    this.stopAll();
    this.patch({
      ...this.initialState,
      phase: 'focus',
      highScore: this.loadHighScore(),
      focusCountdown: 3,
    });
    this.startFocusCountdown();
  }

  submitAnswer(chosen: ColorItem): void {
    if (this.state.phase !== 'playing') return;
    this.stopTimer();
    const isCorrect = chosen.hex === this.state.question?.textColor.hex;
    isCorrect ? this.handleCorrect() : this.handleWrong();
  }

  nextQuestion(): void {
    const question = this.generateQuestion();
    this.patch({
      phase: 'playing',
      question,
      timeLeft: MAX_TIME,
      maxTime: MAX_TIME,
      lastAnswerCorrect: null,
    });
    this.startTimer();
  }

  //BARU: Pause & Resume

    pauseGame(): void {
    if (this.state.phase !== 'playing') return;
    this.stopTimer();
    this.patch({ phase: 'paused' });
  }

  resumeGame(): void {
    if (this.state.phase !== 'paused') return;
    this.patch({ phase: 'playing' });
    this.startTimer();
  }

  resetGame(): void {
    this.stopAll();
    this.stateSubject.next(this.initialState);
  }

  //Private: Answer Handlers

  private handleCorrect(): void {
    const prevScore = this.state.score;
    const newScore  = prevScore + 1;

    const crossedMilestone = Math.floor(newScore / 10) > Math.floor(prevScore / 10);
    const newStreak = crossedMilestone ? this.state.streak + 1 : this.state.streak;

    const newHighScore = Math.max(newScore, this.state.highScore);
    if (newScore > this.state.highScore) this.saveHighScore(newScore);

    this.patch({
      phase: 'correct',
      score: newScore,
      highScore: newHighScore,
      streak: newStreak,
      lastAnswerCorrect: true,
    });
    // Correct = lanjut ke soal berikutnya
    setTimeout(() => {
      if (this.state.phase === 'correct') this.nextQuestion();
    }, 600);
  }

  //salah = game over

  private handleWrong(): void {
    this.patch({ phase: 'wrong', streak: 0, lastAnswerCorrect: false });
    setTimeout(() => {
      if (this.state.phase === 'wrong') this.triggerGameOver();
    }, 700);
  }

  //timeout = game over 

  private handleTimeout(): void {
    this.patch({ phase: 'timeout', streak: 0, timeLeft: 0 });
    setTimeout(() => {
      if (this.state.phase === 'timeout') this.triggerGameOver();
    }, 700);
  }

  private triggerGameOver(): void {
    this.stopAll();
    this.patch({ phase: 'gameover' });
  }

  // Private: Focus Countdown

  private startFocusCountdown(): void {
    let count = 3;
    this.focusSub = interval(1000).subscribe(() => {
      count--;
      if (count <= 0) {
        this.focusSub?.unsubscribe();
        this.focusSub = null;
        this.patch({ phase: 'playing' });
        this.nextQuestion();
      } else {
        this.patch({ focusCountdown: count });
      }
    });
  }

  // Private: Timer

  private startTimer(): void {
    this.stopTimer();
    this.timerSub = interval(50).subscribe(() => {
      const newTimeLeft = Math.max(0, this.state.timeLeft - 0.05);
      this.patch({ timeLeft: newTimeLeft });
      if (newTimeLeft <= 0) {
        this.stopTimer();
        this.handleTimeout();
      }
    });
  }

  private stopTimer(): void {
    this.timerSub?.unsubscribe();
    this.timerSub = null;
  }

  private stopAll(): void {
    this.stopTimer();
    this.focusSub?.unsubscribe();
    this.focusSub = null;
  }

  //Private: Question Generator

  private generateQuestion(): StroopQuestion {
    const shuffled = [...COLOR_POOL].sort(() => Math.random() - 0.5);
    const textColor = shuffled[0];
    const isConflict = Math.random() < 0.75;
    let wordColor: ColorItem;
    if (isConflict) {
      const others = COLOR_POOL.filter(c => c.hex !== textColor.hex);
      wordColor = others[Math.floor(Math.random() * others.length)];
    } else {
      wordColor = textColor;
    }
    const options = [...COLOR_POOL].sort(() => Math.random() - 0.5);
    return { wordColor, textColor, options, isConflict };
  }

  //Private: Storage

  private loadHighScore(): number {
    try { return parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10); } catch { return 0; }
  }

  private saveHighScore(score: number): void {
    try { localStorage.setItem(STORAGE_KEY, score.toString()); } catch {}
  }

  private patch(partial: Partial<GameState>): void {
    this.stateSubject.next({ ...this.state, ...partial });
  }
}