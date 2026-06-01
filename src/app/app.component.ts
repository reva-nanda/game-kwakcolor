import { Component } from '@angular/core';
import {
  IonApp,
  IonRouterOutlet,
  NavController,
  Platform
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  standalone: true,
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {

  constructor(
    private platform: Platform,
    private navCtrl: NavController
  ) {
    this.initializeApp();
  }

  initializeApp() {
    this.platform.ready().then(() => {

      // Tombol back Android selalu kembali ke Home
      this.platform.backButton.subscribeWithPriority(10, () => {
        this.navCtrl.navigateRoot('/home');
      });

    });
  }
}