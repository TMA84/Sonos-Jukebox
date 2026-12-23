import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { PlayerPage } from './player.page';

describe('PlayerPage', () => {
  let component: PlayerPage;
  let fixture: ComponentFixture<PlayerPage>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [PlayerPage],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [IonicModule.forRoot(), RouterTestingModule, HttpClientTestingModule],
    }).compileComponents();

    const router = TestBed.inject(Router);
    spyOn(router, 'getCurrentNavigation').and.returnValue({
      extras: {
        state: {
          media: { title: 'Test', artist: 'Test Artist', type: 'spotify', category: 'music' },
          fromShortcut: false,
        },
      },
    } as any);

    fixture = TestBed.createComponent(PlayerPage);
    component = fixture.componentInstance;
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should format times', () => {
    expect(component.formatTime(0)).toBe('0:00');
    expect(component.formatTime(75)).toBe('1:15');
    expect(component.formatTime(3725)).toBe('1:02:05');
  });

  it('should show the selected media until Sonos reports a track', () => {
    component.currentTrack = { title: 'Unknown', artist: 'Unknown Artist' };
    expect(component.trackTitle).toBe('Test');
    component.currentTrack = { title: 'Track', artist: 'Max', duration: 200, elapsed: 50 };
    expect(component.trackTitle).toBe('Track');
    expect(component.progress).toBe(0.25);
  });

  it('should keep the volume preview between 0 and 100', () => {
    component.volume = 98;
    component.volUp();
    expect(component.volume).toBe(100);
    component.volume = 3;
    component.volDown();
    expect(component.volume).toBe(0);
  });

  it('should fall back to the Sonos artwork and then to the placeholder', () => {
    component.cover = 'library.jpg';
    component.currentTrack = { cover: 'sonos.jpg' };
    expect(component.coverUrl).toBe('library.jpg');
    component.coverFailed();
    expect(component.coverUrl).toBe('sonos.jpg');
    component.coverFailed();
    expect(component.coverUrl).toContain('nocover');
  });
});
