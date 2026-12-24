import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewInit, NgZone } from '@angular/core';
import { Router, NavigationExtras } from '@angular/router';
import { IonContent, ModalController, ToastController } from '@ionic/angular';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { environment } from '../../environments/environment';
import { MediaService } from '../media.service';
import { ArtworkService } from '../artwork.service';
import { PlayerService } from '../player.service';
import { ActivityIndicatorService } from '../activity-indicator.service';
import { ClientService } from '../client.service';
import { PinDialogComponent } from '../pin-dialog/pin-dialog.component';
import { AlarmManagerComponent } from '../alarm-manager/alarm-manager.component';
import { AlarmEditComponent } from '../alarm-edit/alarm-edit.component';
import { AlarmService } from '../alarm.service';
import { KioskService } from '../kiosk.service';
import { RadioSearchComponent } from '../radio-search/radio-search.component';
import { UnifiedSearchComponent, SearchMode } from '../unified-search/unified-search.component';
import { Artist } from '../artist';
import { Media } from '../media';
import { ThemeService } from '../theme.service';
import { ScrollPager } from '../scroll-pager';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
})
export class HomePage implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('scrollTrigger', { read: ElementRef }) scrollTrigger: ElementRef;
  @ViewChild(IonContent) content: IonContent;
  private pager = new ScrollPager(() => this.loadMoreArtists());
  private scheduleCheckInterval: any;
  private clockInterval: any;
  private nowPlayingInterval: any;
  private failedCover = '';
  nowPlaying: { title: string; cover: string; playing: boolean } | null = null;
  private clockTapCount = 0;
  private clockTapTimeout: any;
  private categorySub: Subscription;
  currentTime = '';
  isLoadingCategories = false;
  libraryLoaded = false;
  readonly categories = [
    { id: 'audiobook', icon: 'book', label: 'Hörbuch' },
    { id: 'music', icon: 'musical-notes', label: 'Musik' },
    { id: 'playlist', icon: 'list', label: 'Playlist' },
    { id: 'radio', icon: 'radio', label: 'Radio' },
    { id: 'podcast', icon: 'mic', label: 'Podcast' },
    { id: 'radioplay', icon: 'play-circle', label: 'Hörspiel' },
  ];
  category = 'audiobook';
  artists: Artist[] = [];
  media: Media[] = [];
  covers = {};
  activityIndicatorVisible = false;
  needsUpdate = false;
  availableCategories: string[] = [];
  showKeyboard = false;

  showSearch = false;
  searchTerm = '';
  activeInput = '';
  filteredArtists: Artist[] = [];
  filteredMedia: Media[] = [];
  clientName = '';
  enableAlarmClock = true;
  enableContentSearch = false;
  spotifyConfigured = false;
  blockedCategories: string[] = [];
  hasMoreArtists = true;
  currentPage = 0;
  pageSize = 16;
  private matchingArtists: Artist[] = [];

  constructor(
    private mediaService: MediaService,
    private artworkService: ArtworkService,
    private playerService: PlayerService,
    private activityIndicatorService: ActivityIndicatorService,
    private clientService: ClientService,
    private router: Router,
    private modalController: ModalController,
    private toastController: ToastController,
    private alarmService: AlarmService,
    private http: HttpClient,
    public kioskService: KioskService,
    private zone: NgZone,
    public themeService: ThemeService
  ) {}

  ngOnInit() {
    this.loadAvailableCategories();
    this.loadClientName();
    this.loadDefaultSpeaker();

    // Check schedule restrictions every minute
    this.scheduleCheckInterval = setInterval(() => this.checkScheduleRestrictions(), 60000);

    this.updateClock();
    // Outside the zone: otherwise every tick re-checks the whole app
    this.zone.runOutsideAngular(() => {
      this.clockInterval = setInterval(() => this.updateClock(), 1000);
    });
  }

  ngOnDestroy() {
    if (this.scheduleCheckInterval) {
      clearInterval(this.scheduleCheckInterval);
    }
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
    }
    this.stopNowPlaying();
    this.categorySub?.unsubscribe();
    this.pager.destroy();
  }

  private updateClock() {
    const now = new Date();
    const h = now.getHours().toString().padStart(2, '0');
    const m = now.getMinutes().toString().padStart(2, '0');
    const time = `${h}:${m}`;
    if (time !== this.currentTime) {
      this.zone.run(() => (this.currentTime = time));
    }
  }

  loadDefaultSpeaker() {
    const clientId = this.getClientId();
    const configUrl = `${environment.apiUrl}/config`;
    this.http
      .get<any>(configUrl, {
        params: { clientId },
      })
      .subscribe(config => {
        if (config.room) {
          localStorage.setItem(`selectedSpeaker_${clientId}`, config.room);
          localStorage.setItem('selectedSpeaker', config.room);
        }
      });
  }

  loadLibraryData() {
    const clientId = this.getClientId();
    console.log('Loading library for client:', clientId);
    console.log('Loading library for category:', this.category);

    // Clear previous data and reset pagination
    this.artists = [];
    this.media = [];
    this.libraryLoaded = false;
    this.filteredArtists = [];
    this.filteredMedia = [];
    this.currentPage = 0;

    // IMPORTANT: Set category BEFORE loading artists
    this.mediaService.setCategory(this.category);

    // Load artists directly without albums/tracks to avoid rate limiting
    this.mediaService.getArtists().subscribe(artists => {
      console.log('Artists loaded for category', this.category, ':', artists.length);
      this.artists = artists;
      this.libraryLoaded = true;
      this.onSearch();
    });
  }

  ionViewWillEnter() {
    console.log('Home page entering, reloading data');
    // Reload categories (which triggers loadLibraryData when done)
    this.loadAvailableCategories();
    this.loadClientName();
    this.needsUpdate = false;
    this.stopNowPlaying();
    this.updateNowPlaying();
    this.nowPlayingInterval = setInterval(() => this.updateNowPlaying(), 10000);
  }

  ionViewWillLeave() {
    this.stopNowPlaying();
  }

  private stopNowPlaying() {
    clearInterval(this.nowPlayingInterval);
  }

  private updateNowPlaying() {
    this.playerService.getCurrentTrack().subscribe({
      next: track => {
        const playing = track.playbackState === 'PLAYING';
        const active = playing || track.playbackState === 'PAUSED_PLAYBACK';
        this.nowPlaying =
          active && track.title !== 'Unknown'
            ? { title: track.title, cover: track.cover === this.failedCover ? '' : track.cover, playing }
            : null;
      },
      error: () => (this.nowPlaying = null),
    });
  }

  nowPlayingCoverFailed() {
    this.failedCover = this.nowPlaying.cover;
    this.nowPlaying.cover = '';
  }

  async ngAfterViewInit() {
    this.pager.attach(this.scrollTrigger.nativeElement, await this.content.getScrollElement());
  }

  ionViewDidLeave() {
    if (this.activityIndicatorVisible) {
      this.activityIndicatorService.dismiss();
      this.activityIndicatorVisible = false;
    }
  }

  selectCategory(category: string) {
    if (category === this.category) return;
    this.category = category;
    this.loadLibraryData();
  }

  update() {
    this.mediaService.getArtists().subscribe(artists => {
      this.artists = artists;
      this.onSearch();
    });
    this.needsUpdate = false;
  }

  artistCoverClicked(clickedArtist: Artist) {
    // Check schedule restrictions
    const category = clickedArtist.coverMedia?.category || this.category;
    if (this.blockedCategories.includes(category)) return;

    // Check if this is a radio station
    if (clickedArtist.coverMedia?.category === 'radio') {
      // For radio stations, navigate directly to player without calling playMedia here
      const navigationExtras: NavigationExtras = {
        state: {
          media: clickedArtist.coverMedia,
        },
      };
      this.router.navigate(['/player'], navigationExtras);
      return;
    }

    // For regular artists, go to medialist
    this.activityIndicatorService.create().then(indicator => {
      this.activityIndicatorVisible = true;
      indicator.present().then(() => {
        // Add client ID to artist data
        const artistWithClient = {
          ...clickedArtist,
          clientId: this.getClientId(),
        };

        const navigationExtras: NavigationExtras = {
          state: {
            artist: artistWithClient,
          },
        };
        this.router.navigate(['/medialist'], navigationExtras);
      });
    });
  }

  artistNameClicked(clickedArtist: Artist) {
    this.playerService.getConfig().subscribe(config => {
      if (config.tts == null || config.tts.enabled === true) {
        this.playerService.say(clickedArtist.name);
      }
    });
  }

  mediaCoverClicked(clickedMedia: Media) {
    // Check schedule restrictions
    if (this.blockedCategories.includes(clickedMedia.category)) return;

    // Start playing immediately
    this.playerService.playMedia(clickedMedia);

    const navigationExtras: NavigationExtras = {
      state: {
        media: clickedMedia,
      },
    };
    this.router.navigate(['/player'], navigationExtras);
  }

  mediaNameClicked(clickedMedia: Media) {
    this.playerService.getConfig().subscribe(config => {
      if (config.tts == null || config.tts.enabled === true) {
        this.playerService.say(clickedMedia.title);
      }
    });
  }

  private loadArtworkBatch(items: Media[]) {
    items.forEach(currentMedia => {
      this.artworkService.getArtwork(currentMedia).subscribe(url => {
        this.covers[currentMedia.title] = url;
      });
    });
  }

  private loadArtistArtworkBatch(artists: Artist[]) {
    artists.forEach(artist => {
      this.artworkService.getArtwork(artist.coverMedia).subscribe(url => {
        this.covers[artist.name] = url;
      });
    });
  }

  loadMoreMediaArtwork(items: Media[]) {
    this.loadArtworkBatch(items);
  }

  loadMoreArtistArtwork(items: Artist[]) {
    this.loadArtistArtworkBatch(items);
  }

  async openAlarmManager() {
    const modal = await this.modalController.create({
      component: AlarmManagerComponent,
      cssClass: 'alarm-manager-modal',
    });

    modal.onDidDismiss().then(async result => {
      if (result.role === 'open-edit' && result.data) {
        await this.openAlarmEdit(result.data.alarm, result.data.libraryItems, result.data.isNew);
      }
    });

    return await modal.present();
  }

  private async openAlarmEdit(alarm: any, libraryItems: any[], isNew: boolean) {
    const editModal = await this.modalController.create({
      component: AlarmEditComponent,
      componentProps: { alarm, libraryItems },
      cssClass: 'alarm-edit-modal',
    });

    editModal.onDidDismiss().then(async result => {
      if (result.data) {
        const obs = isNew
          ? this.alarmService.createAlarm(result.data)
          : this.alarmService.updateAlarm(result.data);
        obs.subscribe({
          next: async () => {
            const toast = await this.toastController.create({
              message: isNew ? 'Wecker angelegt' : 'Wecker geändert',
              duration: 2000,
              color: 'success',
            });
            toast.present();
          },
          error: async () => {
            const toast = await this.toastController.create({
              message: isNew ? 'Wecker konnte nicht angelegt werden' : 'Wecker konnte nicht geändert werden',
              duration: 2000,
              color: 'danger',
            });
            toast.present();
          },
        });
      }
      // Re-open the manager
      this.openAlarmManager();
    });

    return await editModal.present();
  }

  clockTapped() {
    this.clockTapCount++;
    clearTimeout(this.clockTapTimeout);
    if (this.clockTapCount >= 5) {
      this.clockTapCount = 0;
      this.configButtonPressed();
    } else {
      this.clockTapTimeout = setTimeout(() => { this.clockTapCount = 0; }, 3000);
    }
  }

  configButtonPressed() {
    this.router.navigate(['/config']);
  }

  isCategoryVisible(cat: string): boolean {
    if (!this.isCategoryAvailable(cat)) return false;
    if (this.availableCategories.includes(cat)) return true;
    if (!this.enableContentSearch) return false;
    return cat === 'radio' || (this.spotifyConfigured && ['audiobook', 'music', 'podcast'].includes(cat));
  }

  trackByCategory(index: number, cat: { id: string }) {
    return cat.id;
  }

  isCategoryAvailable(cat: string): boolean {
    return !this.blockedCategories.includes(cat);
  }

  getSearchLabel(): string {
    const labels: Record<string, string> = {
      radio: 'Radiosender',
      music: 'Musik',
      audiobook: 'Hörbuch',
      podcast: 'Podcast',
      playlist: 'Playlist',
      radioplay: 'Hörspiel',
    };
    return labels[this.category] || 'Inhalt';
  }

  private getSearchMode(): SearchMode {
    const modes: Record<string, SearchMode> = {
      radio: 'radio',
      music: 'album',
      audiobook: 'audiobook',
      podcast: 'podcast',
      playlist: 'album',
      radioplay: 'album',
    };
    return modes[this.category] || 'album';
  }

  async openContentSearch() {
    const mode = this.getSearchMode();
    const modal = await this.modalController.create({
      component: UnifiedSearchComponent,
      cssClass: 'unified-search-modal',
      componentProps: {
        mode: mode,
        source: this.category === 'radio' ? 'tunein' : 'spotify',
        category: this.category,
      },
    });

    await modal.present();

    const { data: result } = await modal.onDidDismiss();
    if (result) {
      if (this.category === 'radio') {
        await this.addToLibrary({
          title: result.name || result.title,
          artist: result.genre || 'Radio',
          type: 'tunein',
          category: 'radio',
          cover: result.image,
          id: result.id,
        });
      } else {
        await this.addToLibrary({
          title: result.title || result.name,
          artist: result.artist || result.artists?.[0]?.name || '',
          type: 'spotify',
          category: this.category,
          cover: result.cover || result.image,
          id: result.id,
          contentType: mode === 'podcast' ? 'show' : mode === 'audiobook' ? 'audiobook' : 'album',
        });
      }
    }
  }

  private async addToLibrary(item: any) {
    const clientId = this.clientService.getClientId();
    this.http.post(`${environment.apiUrl}/add`, { ...item, clientId }).subscribe({
      next: async () => {
        const toast = await this.toastController.create({
          message: `„${item.title}“ wurde hinzugefügt`,
          duration: 2000,
          color: 'success',
        });
        toast.present();
        // Reload library to show the new item
        this.loadLibraryData();
      },
      error: async () => {
        const toast = await this.toastController.create({
          message: 'Hinzufügen hat nicht geklappt',
          duration: 2000,
          color: 'danger',
        });
        toast.present();
      },
    });
  }

  loadAvailableCategories() {
    const clientId = this.getClientId();
    console.log('Loading categories for client:', clientId);

    this.isLoadingCategories = true;
    this.categorySub?.unsubscribe();
    this.mediaService.updateRawMedia();
    this.categorySub = this.mediaService.getRawMediaObservable().subscribe(libraryItems => {
      this.isLoadingCategories = false;
      console.log('Categories - library items:', libraryItems.length);

      this.availableCategories = [
        ...new Set(libraryItems.map((item: any) => item.category || 'audiobook')),
      ] as string[];

      if (this.availableCategories.length === 0) {
        this.availableCategories = ['audiobook', 'music', 'playlist', 'radio'];
      }

      if (!this.availableCategories.includes(this.category)) {
        this.category = this.availableCategories[0];
      }

      // Load library data after categories are known
      this.loadLibraryData();
    });
  }

  toggleKeyboard() {
    this.showKeyboard = !this.showKeyboard;
    if (this.showKeyboard) {
      this.activeInput = 'search';
    }
  }

  hideKeyboard() {
    this.showKeyboard = false;
  }

  toggleSearch() {
    this.showSearch = !this.showSearch;
    this.activeInput = 'search';
    if (this.showSearch) {
      this.showKeyboard = this.kioskService.isKioskMode;
    } else {
      this.searchTerm = '';
      this.showKeyboard = false;
      this.onSearch();
    }
  }

  setActiveInput(input: string) {
    this.activeInput = input;
  }

  onSearch() {
    const term = this.searchTerm.trim().toLowerCase();
    this.matchingArtists = term
      ? this.artists.filter(artist => artist.name.toLowerCase().includes(term))
      : this.artists;
    this.loadInitialArtists();
  }

  addKey(key: string) {
    switch (this.activeInput) {
      case 'search':
        this.searchTerm += key;
        this.onSearch();
        break;
    }
  }

  backspace() {
    switch (this.activeInput) {
      case 'search':
        this.searchTerm = this.searchTerm.slice(0, -1);
        this.onSearch();
        break;
    }
  }

  getClientId(): string {
    // Use ClientService to get current client ID
    const clientId = this.clientService.getClientId();
    console.log('Current client ID from service:', clientId);
    return clientId;
  }

  loadClientName() {
    this.clientService.getClientDisplayName().subscribe(name => {
      this.clientName = name;
      console.log('Loaded client display name:', name);
    });

    // Load client settings
    const clientId = this.clientService.getClientId();
    this.http
      .get<any>(`${environment.apiUrl}/config/client`, {
        params: { clientId },
      })
      .subscribe(config => {
        this.enableAlarmClock = config.enableAlarmClock !== false;
        this.enableContentSearch = !!config.enableContentSearch;
        this.kioskService.setKioskMode(!!config.kioskMode);
        this.themeService.setMode(config.theme);
      });

    // Load spotify config status
    this.http.get<any>(`${environment.apiUrl}/config/full`).subscribe(config => {
      this.spotifyConfigured = !!(config.spotify?.clientId && config.spotify?.clientSecret);
    });

    // Load schedule restrictions
    this.checkScheduleRestrictions();
  }

  private checkScheduleRestrictions() {
    const clientId = this.clientService.getClientId();
    this.http
      .get<any>(`${environment.apiUrl}/schedules/available`, { params: { clientId } })
      .subscribe({
        next: result => {
          const newBlocked = result.blocked || [];
          const wasBlocked = this.blockedCategories;
          this.blockedCategories = newBlocked;

          // If current category is blocked, switch to first available
          if (newBlocked.includes(this.category)) {
            const allCats =
              this.availableCategories.length > 0
                ? this.availableCategories
                : ['audiobook', 'music', 'playlist', 'radio', 'podcast', 'radioplay'];
            const available = allCats.filter(c => !newBlocked.includes(c));
            if (available.length > 0) {
              this.category = available[0];
            }
            this.loadLibraryData();
          }
        },
        error: () => {
          // On error, don't block anything
          this.blockedCategories = [];
        },
      });
  }

  goToPlayer() {
    const navigationExtras: NavigationExtras = {
      state: {
        fromShortcut: true,
      },
    };
    this.router.navigate(['/player'], navigationExtras);
  }

  loadInitialArtists() {
    this.currentPage = 0;
    this.filteredArtists = this.matchingArtists.slice(0, this.pageSize);
    this.hasMoreArtists = this.matchingArtists.length > this.pageSize;
    this.loadArtistArtworkBatch(this.filteredArtists);
    this.pager.check();
  }

  loadMoreArtists() {
    if (!this.hasMoreArtists) return;

    this.currentPage++;
    const startIndex = this.currentPage * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    const newArtists = this.matchingArtists.slice(startIndex, endIndex);

    this.filteredArtists = [...this.filteredArtists, ...newArtists];
    this.hasMoreArtists = this.matchingArtists.length > endIndex;

    this.loadArtistArtworkBatch(newArtists);
    this.pager.check();
  }

  nextInput() {
    const inputOrder = ['search'];

    const currentIndex = inputOrder.indexOf(this.activeInput);
    if (currentIndex >= 0 && currentIndex < inputOrder.length - 1) {
      this.activeInput = inputOrder[currentIndex + 1];
    } else {
      this.activeInput = inputOrder[0];
    }
  }
}
