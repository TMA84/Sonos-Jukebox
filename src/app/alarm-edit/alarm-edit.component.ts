import { Component, Input, OnInit } from '@angular/core';
import { ModalController, ToastController } from '@ionic/angular';
import { HttpClient } from '@angular/common/http';
import { Alarm } from '../alarm.service';
import { KioskService } from '../kiosk.service';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-alarm-edit',
  templateUrl: './alarm-edit.component.html',
  styleUrls: ['./alarm-edit.component.css'],
})
export class AlarmEditComponent implements OnInit {
  @Input() alarm: Alarm = {
    clientId: '',
    name: '',
    time: '07:00',
    enabled: true,
    days: [],
    volume: 30,
    fadeIn: true,
    fadeDuration: 30,
  };
  @Input() libraryItems: any[] = [];

  schedules: any[] = [];

  selectedHour = '07';
  selectedMinute = '00';

  weekDays = [
    { label: 'Mo', value: 1 },
    { label: 'Di', value: 2 },
    { label: 'Mi', value: 3 },
    { label: 'Do', value: 4 },
    { label: 'Fr', value: 5 },
    { label: 'Sa', value: 6 },
    { label: 'So', value: 0 },
  ];

  constructor(
    private modalController: ModalController,
    private toastController: ToastController,
    private http: HttpClient,
    public kioskService: KioskService
  ) {}

  ngOnInit() {
    // Parse existing time
    if (this.alarm.time) {
      const parts = this.alarm.time.split(':');
      this.selectedHour = parts[0] || '07';
      this.selectedMinute = parts[1] || '00';
      // Snap minute to nearest 5
      const m = parseInt(this.selectedMinute, 10);
      this.selectedMinute = String(Math.round(m / 5) * 5).padStart(2, '0');
      if (this.selectedMinute === '60') this.selectedMinute = '55';
    }

    if (!this.alarm.name) {
      this.alarm.name = this.generateAlarmName();
    }

    // Load schedules for this client
    if (this.alarm.clientId) {
      this.http
        .get<
          any[]
        >(`${environment.apiUrl}/schedules`, { params: { clientId: this.alarm.clientId } })
        .subscribe(s => (this.schedules = s));
    }
  }

  generateAlarmName(): string {
    const time = this.alarm.time || '07:00';
    const days = this.alarm.days || [];

    if (days.length === 0) {
      return `Wecker ${time}`;
    } else if (days.length === 7) {
      return `Täglich ${time}`;
    } else if (days.length === 5 && days.every(d => d >= 1 && d <= 5)) {
      return `Mo–Fr ${time}`;
    } else if (days.length === 2 && days.includes(0) && days.includes(6)) {
      return `Wochenende ${time}`;
    } else {
      const dayNames = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
      const dayStr = days.map(d => dayNames[d]).join(', ');
      return `${dayStr} ${time}`;
    }
  }

  // Wraps around midnight
  stepTime(minutes: number) {
    const day = 24 * 60;
    const current = Number(this.selectedHour) * 60 + Number(this.selectedMinute);
    const next = (current + minutes + day) % day;
    this.selectedHour = String(Math.floor(next / 60)).padStart(2, '0');
    this.selectedMinute = String(next % 60).padStart(2, '0');
    this.onTimeChange();
  }

  onTimeChange() {
    this.alarm.time = `${this.selectedHour}:${this.selectedMinute}`;
    this.alarm.name = this.generateAlarmName();
  }

  isDaySelected(day: number): boolean {
    return this.alarm.days.includes(day);
  }

  toggleDay(day: number) {
    const index = this.alarm.days.indexOf(day);
    if (index >= 0) {
      this.alarm.days.splice(index, 1);
    } else {
      this.alarm.days.push(day);
    }
    this.alarm.days.sort();
    // Update name when days change
    this.alarm.name = this.generateAlarmName();
  }

  onMediaChange() {
    const selectedItem = this.libraryItems.find(
      item => (item.id || item.title) === this.alarm.mediaId
    );
    if (selectedItem) {
      this.alarm.mediaTitle = `${selectedItem.title} - ${selectedItem.artist}`;
    }
  }

  selectMedia(item: any) {
    this.alarm.mediaId = item.id || item.title;
    this.alarm.mediaTitle = `${item.title} - ${item.artist}`;
  }

  getContentIcon(item: any): string {
    const cat = (item.category || '').toLowerCase();
    const type = (item.type || '').toLowerCase();
    if (cat === 'radio' || type === 'tunein') return 'radio-outline';
    if (cat === 'podcast') return 'mic-outline';
    if (cat === 'audiobook' || cat === 'radioplay') return 'book-outline';
    if (cat === 'playlist') return 'list-outline';
    return 'musical-notes-outline';
  }

  setDayPreset(preset: string) {
    if (preset === 'weekdays') {
      this.alarm.days = [1, 2, 3, 4, 5];
    } else if (preset === 'weekend') {
      this.alarm.days = [0, 6];
    } else if (preset === 'daily') {
      this.alarm.days = [0, 1, 2, 3, 4, 5, 6];
    }
    this.alarm.name = this.generateAlarmName();
  }

  isDayPreset(preset: string): boolean {
    const d = this.alarm.days;
    if (preset === 'weekdays') return d.length === 5 && d.every(v => v >= 1 && v <= 5);
    if (preset === 'weekend') return d.length === 2 && d.includes(0) && d.includes(6);
    if (preset === 'daily') return d.length === 7;
    return false;
  }

  async saveAlarm() {
    if (!this.alarm.name) {
      this.alarm.name = this.generateAlarmName();
    }

    // Validate: check if selected content is allowed at alarm time
    const selectedItem = this.libraryItems.find(
      item => (item.id || item.title) === this.alarm.mediaId
    );
    if (selectedItem && this.schedules.length > 0) {
      const schedule = this.schedules.find(s => s.category === selectedItem.category && s.enabled);
      if (schedule) {
        const alarmTime = this.alarm.time;
        const alarmDays = this.alarm.days || [];
        const scheduleDays = (schedule.days || '').split(',').map(d => d.trim());
        const dayMap = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

        // Check if any alarm day + time falls outside the schedule
        const blocked = alarmDays.some(dayNum => {
          const dayName = dayMap[dayNum];
          return (
            !scheduleDays.includes(dayName) ||
            alarmTime < schedule.startTime ||
            alarmTime >= schedule.endTime
          );
        });

        // Also check if no days selected (one-time alarm) — use current day
        if (alarmDays.length === 0) {
          const now = new Date();
          const dayName = dayMap[now.getDay()];
          const blocked2 =
            !scheduleDays.includes(dayName) ||
            alarmTime < schedule.startTime ||
            alarmTime >= schedule.endTime;
          if (blocked2) {
            const toast = await this.toastController.create({
              message: `Um ${alarmTime} ist „${selectedItem.title}“ gesperrt. Erlaubt von ${schedule.startTime} bis ${schedule.endTime} Uhr.`,
              duration: 3000,
              color: 'warning',
            });
            toast.present();
            return;
          }
        }

        if (blocked) {
          const toast = await this.toastController.create({
            message: `Um ${alarmTime} ist „${selectedItem.title}“ gesperrt. Erlaubt von ${schedule.startTime} bis ${schedule.endTime} Uhr.`,
            duration: 3000,
            color: 'warning',
          });
          toast.present();
          return;
        }
      }
    }

    this.alarm.enabled = true;
    this.modalController.dismiss(this.alarm);
  }

  closeModal() {
    this.modalController.dismiss();
  }
}
