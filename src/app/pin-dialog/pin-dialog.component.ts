import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ModalController } from '@ionic/angular';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-pin-dialog',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './pin-dialog.component.html',
  styleUrls: ['./pin-dialog.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class PinDialogComponent implements OnInit {
  readonly digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  pin = '';
  wrongPin = false;

  // PINs have at least 4 digits; the row grows with longer ones
  get dots(): number[] {
    return Array.from({ length: Math.max(4, this.pin.length) }, (_, i) => i);
  }

  constructor(private modalController: ModalController, private http: HttpClient) {}

  ngOnInit() {
    // No need to fetch PIN - we'll verify on server
  }

  addDigit(digit: string) {
    if (this.pin.length < 12) {
      this.pin += digit;
      this.wrongPin = false;
    }
  }

  checkPinManually() {
    if (this.pin.length >= 1) {
      this.checkPin();
    }
  }

  clearPin() {
    this.pin = '';
  }

  checkPin() {
    const pinUrl = `${environment.apiUrl}/pin/verify`;

    this.http.post<{ valid: boolean }>(pinUrl, { pin: this.pin }).subscribe({
      next: response => {
        if (response.valid) {
          this.modalController.dismiss({ authenticated: true });
        } else {
          this.wrongPin = true;
          this.pin = '';
        }
      },
      error: () => {
        this.pin = '';
      },
    });
  }

  closeModal() {
    this.modalController.dismiss({ authenticated: false });
  }
}
