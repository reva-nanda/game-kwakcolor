import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { IonContent, IonButton } from '@ionic/angular/standalone';
import { GameService, GameState, ColorItem, GamePhase } from '../services/game.service';
import { SoundService } from '../services/sound.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonButton],
})
export class HomePage implements OnInit, OnDestroy {

  phase: GamePhase = 'idle';
  score: number = 0;
  highScore: number = 0;
  streak: number = 0;
  question: GameState['question'] = null;
  timeLeft: number = 5;
  maxTime: number = 5;
  lastAnswerCorrect: boolean | null = null;
  focusCountdown: number = 3;
  selectedOption: ColorItem | null = null;

  private sub!: Subscription;
  private prevPhase: GamePhase = 'idle';
  private prevFocusCountdown: number = 3;
  private prevScore: number = 0;

  constructor(
    private gameService: GameService,
    private sound: SoundService,
  ) {}

  ngOnInit(): void {
    this.sub = this.gameService.state$.subscribe((s: GameState) => {

      // Sound: deteksi perubahan phase
      if (s.phase !== this.prevPhase) {
        this.handlePhaseSound(s.phase, this.prevScore, s.score);
        this.prevPhase = s.phase;
      }

      // Sound: bip tiap countdown focus berubah
      if (s.phase === 'focus' && s.focusCountdown !== this.prevFocusCountdown) {
        this.sound.playFocusBip();
        this.prevFocusCountdown = s.focusCountdown;
      }
      
      this.prevScore = this.score;
      this.phase             = s.phase;
      this.score             = s.score;
      this.highScore         = s.highScore;
      this.streak            = s.streak;
      this.question          = s.question;
      this.timeLeft          = s.timeLeft;
      this.maxTime           = s.maxTime;
      this.lastAnswerCorrect = s.lastAnswerCorrect;
      this.focusCountdown    = s.focusCountdown;

      if (s.phase === 'playing') this.selectedOption = null;
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.gameService.resetGame();
  }

  // Computed

  get isPlaying(): boolean  { return this.phase === 'playing'; }
  get isGameOver(): boolean { return this.phase === 'gameover'; }
  get isFocus(): boolean    { return this.phase === 'focus'; }
  get isPaused(): boolean   { return this.phase === 'paused'; }

  get isInGame(): boolean {
    return !['idle', 'focus', 'gameover'].includes(this.phase);
  }

  get timerPercent(): number {
    return (this.timeLeft / this.maxTime) * 100;
  }

  get timerColor(): string {
    if (this.timerPercent > 60) return '#3BFF8A';
    if (this.timerPercent > 30) return '#FFE03B';
    return '#FF3B5C';
  }

  get showFeedback(): boolean {
    return ['correct', 'wrong', 'timeout'].includes(this.phase);
  }

  get feedbackMessage(): string {
    if (this.phase === 'correct') {
      const hitMilestone = this.score > 0 && this.score % 10 === 0;
      return hitMilestone ? `STREAK ${this.streak}x!` : 'CORRECT!';
    }
    if (this.phase === 'wrong')   return 'WRONG!';
    if (this.phase === 'timeout') return 'TOO SLOW!';
    return '';
  }

  get isNewRecord(): boolean {
    return this.isGameOver && this.score > 0 && this.score >= this.highScore;
  }

  //Action

  startGame(): void {
    this.sound.playStart();
    this.gameService.startGame();
  }

  selectAnswer(option: ColorItem): void {
    if (!this.isPlaying) return;
    this.selectedOption = option;
    this.gameService.submitAnswer(option);
  }

  //pause & resume

  pauseGame(): void  { this.gameService.pauseGame(); }
  resumeGame(): void { this.gameService.resumeGame(); }

  resetGame(): void  { this.gameService.resetGame(); }

  //UI Helpers

  getOptionClass(option: ColorItem): string {
    if (!this.selectedOption) return '';
    const isSelected = this.selectedOption.hex === option.hex;
    const isCorrect  = this.question?.textColor.hex === option.hex;
    if (isSelected && this.lastAnswerCorrect)  return 'opt--correct';
    if (isSelected && !this.lastAnswerCorrect) return 'opt--wrong';
    if (isCorrect  && !this.lastAnswerCorrect) return 'opt--reveal';
    return 'opt--dim';
  }

  trackByHex(_: number, item: ColorItem): string { return item.hex; }

  // Sound 

  private handlePhaseSound(phase: GamePhase, prevScore: number, newScore: number): void {
    switch (phase) {
      case 'correct':
        const hitMilestone = Math.floor(newScore / 10) > Math.floor(prevScore / 10);
        hitMilestone ? this.sound.playStreak() : this.sound.playCorrect();
        break;
      case 'wrong':
      case 'timeout':
        this.sound.playWrong();
        break;
      case 'gameover':
        this.sound.playGameOver();
        break;
    }
  }
}