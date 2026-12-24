import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ToastController, ModalController, AlertController } from '@ionic/angular';
import { environment } from '../../environments/environment';
import { ClientService } from '../client.service';
import { AlbumSearchComponent } from '../album-search/album-search.component';
import { ArtistSearchComponent } from '../artist-search/artist-search.component';
import { ServiceSearchComponent } from '../service-search/service-search.component';
import { RadioSearchComponent } from '../radio-search/radio-search.component';
import { AlarmEditComponent } from '../alarm-edit/alarm-edit.component';
import { AlarmService, Alarm } from '../alarm.service';
import { UnifiedSearchComponent, SearchMode } from '../unified-search/unified-search.component';
import { ThemeService } from '../theme.service';
import { THEMES } from '../themes';
import { KioskService } from '../kiosk.service';
import { ArtworkService } from '../artwork.service';

@Component({
  selector: 'app-config',
  templateUrl: './config.page.html',
  styleUrls: ['./config.page.scss'],
})
export class ConfigPage implements OnInit {
  speakers: any[] = [];
  selectedSpeaker = '';
  sleepTimer = 0;
  isLoading = false;
  currentPin = '';
  newPin = '';
  confirmPin = '';
  clientId = '';
  clientName = '';
  newClientName = '';
  availableClients: any[] = [];
  spotifyConfig = { clientId: '', clientSecret: '' };
  sonosConfig = { server: '', port: '' };
  readonly tabs = [
    { id: 'library', icon: 'albums', label: 'Bibliothek' },
    { id: 'clients', icon: 'people', label: 'Profile' },
    { id: 'speakers', icon: 'volume-high', label: 'Lautsprecher' },
    { id: 'alarms', icon: 'alarm', label: 'Wecker' },
    { id: 'schedules', icon: 'time', label: 'Hörzeiten' },
    { id: 'services', icon: 'cloud', label: 'Dienste' },
    { id: 'security', icon: 'lock-closed', label: 'PIN' },
  ];
  selectedTab = 'library';
  showKeyboard = false;
  selectedService = 'spotify';

  activeInput = '';

  libraryCategory = 'audiobook';
  librarySource = 'spotify';
  searchType = 'album';
  libraryArtist = '';
  libraryTitle = '';
  libraryItems: any[] = [];
  editingIndex: number = -1;
  enableSpeakerSelection = true;
  enableAlarmClock = true;
  kioskMode = false;
  enableContentSearch = false;
  selectedClientId = '';
  serviceConfigured = {
    spotify: false,
    tunein: true, // TuneIn doesn't need configuration
  };
  alarms: Alarm[] = [];
  schedules: any[] = [];
  allCategories = ['audiobook', 'music', 'playlist', 'podcast', 'radioplay', 'radio'];
  weekDayOptions = [
    { value: 'mon', label: 'Mo' },
    { value: 'tue', label: 'Di' },
    { value: 'wed', label: 'Mi' },
    { value: 'thu', label: 'Do' },
    { value: 'fri', label: 'Fr' },
    { value: 'sat', label: 'Sa' },
    { value: 'sun', label: 'So' },
  ];
  showManualAdd = false;
  readonly themes = THEMES;
  libraryFilter = 'audiobook';
  libCovers: { [key: string]: string } = {};

  constructor(
    private http: HttpClient,
    private clientService: ClientService,
    private router: Router,
    private toastController: ToastController,
    private modalController: ModalController,
    private alertController: AlertController,
    private alarmService: AlarmService,
    private artworkService: ArtworkService,
    public kioskService: KioskService,
    public themeService: ThemeService
  ) {}

  ngOnInit() {
    this.clientId = this.clientService.getClientId();
    this.selectedClientId = this.clientId;
    this.loadClients();
    this.loadCurrentConfig();
    this.loadFullConfig();
    this.loadClientName();
    this.loadLibraryItems();
    this.loadSpeakerSelectionSetting();
    this.loadAlarms();
    this.loadSchedules();
    this.findSpeakers(); // Automatically load speakers on page load
  }

  get tabTitle(): string {
    return this.tabs.find(tab => tab.id === this.selectedTab)?.label || '';
  }

  selectTab(id: string) {
    this.selectedTab = id;
    this.showKeyboard = false;
  }

  // One choice for both: what is listed and what gets added
  selectLibrary(category: string) {
    this.clearForm();
    this.libraryFilter = category;
    if (category !== 'all') this.setLibraryCategory(category);
  }

  private async confirmDelete(message: string): Promise<boolean> {
    const alert = await this.alertController.create({
      header: 'Wirklich löschen?',
      message,
      cssClass: 'dark-alert',
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        { text: 'Löschen', role: 'destructive' },
      ],
    });
    await alert.present();
    return (await alert.onDidDismiss()).role === 'destructive';
  }

  private async showToast(message: string, color: string) {
    const toast = await this.toastController.create({ message, color, duration: 2500 });
    await toast.present();
  }

  loadCurrentConfig() {
    const configUrl = `${environment.apiUrl}/config/client`;
    this.http
      .get<any>(configUrl, {
        params: { clientId: this.clientId },
      })
      .subscribe(config => {
        this.selectedSpeaker = config.room || '';
        this.sleepTimer = config.sleepTimer || 0;
      });
  }

  findSpeakers() {
    this.isLoading = true;
    const speakersUrl = `${environment.apiUrl}/speakers`;

    this.http.get<any[]>(speakersUrl).subscribe({
      next: speakers => {
        this.speakers = speakers;

        // Save available speakers for home page
        const speakerNames = speakers.map(s => this.getSpeakerName(s));
        const sonosConfig = {
          rooms: speakerNames,
          server: this.sonosConfig.server,
          port: this.sonosConfig.port,
        };
        localStorage.setItem('sonosConfig', JSON.stringify(sonosConfig));

        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.speakers = [];
      },
    });
  }

  selectSpeaker(speaker: string) {
    this.selectedSpeaker = speaker;

    // Save to localStorage for home page access (client-specific)
    localStorage.setItem(`selectedSpeaker_${this.clientId}`, speaker);
    localStorage.setItem('selectedSpeaker', speaker);

    const saveUrl = `${environment.apiUrl}/config/speaker`;

    this.http
      .post(saveUrl, {
        speaker,
        clientId: this.clientId,
      })
      .subscribe({
        next: () => {
          console.log('Speaker saved for client:', this.clientId, speaker);
        },
        error: err => {
          console.error('Failed to save speaker:', err);
        },
      });
  }

  saveSleepTimer() {
    const saveUrl = `${environment.apiUrl}/config/sleepTimer`;

    this.http
      .post(saveUrl, {
        sleepTimer: this.sleepTimer,
        clientId: this.clientId,
      })
      .subscribe({
        next: () => {
          console.log('Sleep timer saved for client:', this.clientId, this.sleepTimer);
        },
        error: err => {
          console.error('Failed to save sleep timer:', err);
        },
      });
  }

  incrementTimer() {
    if (this.sleepTimer < 180) {
      this.sleepTimer += 5;
      this.saveSleepTimer();
    }
  }

  decrementTimer() {
    if (this.sleepTimer > 0) {
      this.sleepTimer = Math.max(0, this.sleepTimer - 5);
      this.saveSleepTimer();
    }
  }

  changePin() {
    if (!/^\d{4,8}$/.test(this.newPin)) {
      this.showToast('Die neue PIN braucht 4 bis 8 Ziffern', 'danger');
      return;
    }
    if (this.newPin !== this.confirmPin) {
      this.showToast('Die neuen PINs stimmen nicht überein', 'danger');
      return;
    }

    this.http
      .post(`${environment.apiUrl}/config/pin`, {
        currentPin: this.currentPin,
        newPin: this.newPin,
      })
      .subscribe({
        next: () => {
          this.currentPin = '';
          this.newPin = '';
          this.confirmPin = '';
          this.showToast('PIN geändert', 'success');
        },
        error: () => {
          this.currentPin = '';
          this.showToast('PIN nicht geändert. Stimmt die aktuelle PIN?', 'danger');
        },
      });
  }

  getSpeakerName(speaker: any): string {
    return (
      speaker.roomName ||
      speaker.coordinator?.roomName ||
      speaker.coordinator?.playerName ||
      'Unknown Speaker'
    );
  }

  getSpeakerDetails(speaker: any): string {
    const track = speaker.coordinator?.state?.currentTrack;
    if (!track?.title) return 'Gerade läuft nichts';
    return track.artist ? `${track.artist}: ${track.title}` : track.title;
  }

  loadFullConfig() {
    const configUrl = `${environment.apiUrl}/config/full`;
    this.http.get<any>(configUrl).subscribe(config => {
      this.spotifyConfig = {
        clientId: config.spotify?.clientId || '',
        clientSecret: config.spotify?.clientSecret || '',
      };
      this.sonosConfig = {
        server: config['node-sonos-http-api']?.server || '',
        port: config['node-sonos-http-api']?.port || '',
      };

      // Update service configuration status
      this.serviceConfigured.spotify = !!(
        this.spotifyConfig.clientId && this.spotifyConfig.clientSecret
      );
      this.serviceConfigured.tunein = true; // TuneIn uses public API, always available
    });
  }

  saveSpotifyConfig() {
    const saveUrl = `${environment.apiUrl}/config/spotify`;
    this.http.post(saveUrl, this.spotifyConfig).subscribe({
      next: () => console.log('Spotify configuration saved'),
      error: err => console.error('Failed to save Spotify config:', err),
    });
  }

  saveSonosConfig() {
    const saveUrl = `${environment.apiUrl}/config/sonos`;
    this.http.post(saveUrl, this.sonosConfig).subscribe({
      next: () => console.log('Sonos configuration saved'),
      error: err => console.error('Failed to save Sonos config:', err),
    });
  }

  tabChanged(event: any) {
    this.selectedTab = event.detail.value;
  }

  loadClientName() {
    this.clientService.getClientName().subscribe(name => {
      this.clientName = name;
    });
  }

  async saveClientName() {
    const saveUrl = `${environment.apiUrl}/config/client`;
    this.http
      .post(
        saveUrl,
        {
          clientId: this.clientId,
          name: this.clientName,
        },
        { responseType: 'text' }
      )
      .subscribe({
        next: async response => {
          console.log('Client name saved:', response);
          // Clear cache to force reload of updated name
          this.clientService['clientNameCache'] = null;
          const toast = await this.toastController.create({
            message: 'Profil gespeichert',
            duration: 2000,
            color: 'success',
          });
          toast.present();
        },
        error: async err => {
          console.error('Failed to save client name:', err);
          const toast = await this.toastController.create({
            message: 'Profil konnte nicht gespeichert werden',
            duration: 2000,
            color: 'danger',
          });
          toast.present();
        },
      });
  }

  loadClients() {
    const clientsUrl = `${environment.apiUrl}/clients`;
    this.http.get<any[]>(clientsUrl).subscribe(clients => {
      this.availableClients = clients.map(client => {
        const displayName =
          client.name || `Client ${client.id.replace('client-', '').replace('client_', '')}`;
        return {
          ...client,
          name: displayName,
        };
      });
    });
  }

  async switchToClient(clientId: string) {
    this.clientService.setClientId(clientId);
    this.clientId = clientId;
    this.selectedClientId = clientId;
    this.loadCurrentConfig();
    this.loadClientName();
    this.loadLibraryItems(); // Reload library for new client
    this.loadSpeakerSelectionSetting(); // Reload speaker setting for new client
    this.loadSchedules(); // Reload schedules for new client

    const toast = await this.toastController.create({
      message: 'Profil gewechselt',
      duration: 2000,
      color: 'success',
    });
    toast.present();
  }

  toggleKeyboard() {
    this.showKeyboard = !this.showKeyboard;
    if (this.showKeyboard) {
      this.setFirstInputForCurrentTab();
    }
  }

  setFirstInputForCurrentTab() {
    switch (this.selectedTab) {
      case 'clients':
        this.activeInput = 'clientName';
        break;
      case 'speakers':
        this.activeInput = '';
        break;
      case 'services':
        this.activeInput = this.getFirstServiceInput();
        break;
      case 'library':
        this.activeInput = 'libraryArtist';
        break;
      case 'security':
        this.activeInput = 'currentPin';
        break;
      default:
        this.activeInput = 'clientName';
    }
  }

  getFirstServiceInput(): string {
    switch (this.selectedService) {
      case 'spotify':
        return 'spotifyClientId';
      case 'amazon':
        return 'amazonAccessKey';
      case 'apple':
        return 'appleDeveloperToken';
      case 'tunein':
        return 'tuneinApiKey';
      case 'sonos':
        return 'sonosServer';
      default:
        return 'spotifyClientId';
    }
  }

  hideKeyboard() {
    this.showKeyboard = false;
  }

  setActiveInput(inputName: string) {
    this.activeInput = inputName;
    if (!this.kioskService.isKioskMode) return;
    this.showKeyboard = true;
    // The keyboard covers the lower half, keep the field in sight
    const field = document.activeElement;
    setTimeout(() => field?.scrollIntoView({ block: 'center' }), 50);
  }

  addKey(key: string) {
    switch (this.activeInput) {
      case 'currentPin':
        this.currentPin += key;
        break;
      case 'newPin':
        this.newPin += key;
        break;
      case 'confirmPin':
        this.confirmPin += key;
        break;
      case 'clientName':
        this.clientName += key;
        break;
      case 'spotifyClientId':
        this.spotifyConfig.clientId += key;
        break;
      case 'spotifyClientSecret':
        this.spotifyConfig.clientSecret += key;
        break;
      case 'sonosServer':
        this.sonosConfig.server += key;
        break;
      case 'sonosPort':
        this.sonosConfig.port += key;
        break;
      case 'newClientName':
        this.newClientName += key;
        break;
      case 'libraryArtist':
        this.libraryArtist += key;
        break;
      case 'libraryTitle':
        this.libraryTitle += key;
        break;
    }
  }

  backspace() {
    switch (this.activeInput) {
      case 'currentPin':
        this.currentPin = this.currentPin.slice(0, -1);
        break;
      case 'newPin':
        this.newPin = this.newPin.slice(0, -1);
        break;
      case 'confirmPin':
        this.confirmPin = this.confirmPin.slice(0, -1);
        break;
      case 'clientName':
        this.clientName = this.clientName.slice(0, -1);
        break;
      case 'spotifyClientId':
        this.spotifyConfig.clientId = this.spotifyConfig.clientId.slice(0, -1);
        break;
      case 'spotifyClientSecret':
        this.spotifyConfig.clientSecret = this.spotifyConfig.clientSecret.slice(0, -1);
        break;
      case 'sonosServer':
        this.sonosConfig.server = this.sonosConfig.server.slice(0, -1);
        break;
      case 'sonosPort':
        this.sonosConfig.port = this.sonosConfig.port.slice(0, -1);
        break;
      case 'newClientName':
        this.newClientName = this.newClientName.slice(0, -1);
        break;
      case 'libraryArtist':
        this.libraryArtist = this.libraryArtist.slice(0, -1);
        break;
      case 'libraryTitle':
        this.libraryTitle = this.libraryTitle.slice(0, -1);
        break;
    }
  }

  async deleteClient(clientId: string) {
    if (!(await this.confirmDelete(`Profil „${this.getClientName(clientId)}“ mit seiner Bibliothek`))) return;
    if (clientId === this.clientId) {
      const toast = await this.toastController.create({
        message: 'Das aktive Profil kann nicht gelöscht werden',
        duration: 2000,
        color: 'warning',
      });
      toast.present();
      return;
    }

    const deleteUrl = `${environment.apiUrl}/clients/delete`;

    this.http.post(deleteUrl, { clientId }, { responseType: 'text' }).subscribe({
      next: async response => {
        console.log('Client deleted:', response);
        this.loadClients();
        const toast = await this.toastController.create({
          message: 'Profil gelöscht',
          duration: 2000,
          color: 'success',
        });
        toast.present();
      },
      error: async err => {
        console.error('Failed to delete client:', err);
        const toast = await this.toastController.create({
          message: 'Profil konnte nicht gelöscht werden',
          duration: 2000,
          color: 'danger',
        });
        toast.present();
      },
    });
  }

  async createNewClient() {
    const newClientId = 'client_' + Date.now();
    const createUrl = `${environment.apiUrl}/clients/create`;

    this.http
      .post(
        createUrl,
        {
          clientId: newClientId,
          name: this.newClientName,
        },
        { responseType: 'text' }
      )
      .subscribe({
        next: async response => {
          console.log('Client created:', response);

          this.clientService.setClientId(newClientId);
          this.clientId = newClientId;
          this.selectedClientId = newClientId;
          this.clientName = this.newClientName;
          this.newClientName = '';
          this.loadClients();
          this.loadLibraryItems(); // Load library for new client

          const toast = await this.toastController.create({
            message: 'Profil angelegt',
            duration: 2000,
            color: 'success',
          });
          toast.present();
        },
        error: async err => {
          console.error('Failed to create client:', err);
          const toast = await this.toastController.create({
            message: 'Profil konnte nicht angelegt werden',
            duration: 2000,
            color: 'danger',
          });
          toast.present();
        },
      });
  }

  loadLibraryItems() {
    // Load from server API
    const dataUrl = `${environment.apiUrl}/data`;
    this.http
      .get<any[]>(dataUrl, {
        params: { clientId: this.clientId },
      })
      .subscribe({
        next: items => {
          this.libraryItems = (items || []).map(item => {
            // For radio items, extract real cover from metadata (same logic as MediaService)
            if (item.category === 'radio' && item.metadata) {
              const realCover = this.getRadioCover(item.metadata);
              if (realCover) {
                item.cover = realCover;
              }
            }
            return item;
          });
          console.log('Loaded library items from server:', this.libraryItems.length);
          // Resolve covers via ArtworkService for items without cover
          this.libraryItems.forEach(item => {
            this.artworkService.getArtwork(item).subscribe(url => {
              this.libCovers[item.id || item.title] = url;
            });
          });
        },
        error: err => {
          console.error('Failed to load library items:', err);
          this.libraryItems = [];
        },
      });
  }

  private getRadioCover(metadata: string): string | null {
    try {
      const meta = typeof metadata === 'string' ? JSON.parse(metadata) : metadata;
      if (meta.cover && !meta.cover.startsWith('data:')) return meta.cover;
      if (meta.image && !meta.image.startsWith('data:')) return meta.image;
      if (meta.logo) return meta.logo;
      if (meta.id) return `https://cdn-radiotime-logos.tunein.com/${meta.id}q.png`;
      return null;
    } catch {
      return null;
    }
  }

  editLibraryItem(index: number) {
    const item = this.libraryItems[index];
    this.editingIndex = index;
    this.libraryArtist = item.artist;
    this.libraryTitle = item.title;
    this.libraryCategory = item.category;
    this.librarySource = item.type;
    this.searchType = item.contentType || 'album';
  }

  addToLibrary() {
    if (!this.libraryArtist || !this.libraryTitle) return;

    const item = {
      artist: this.libraryArtist,
      title: this.libraryTitle,
      type: this.librarySource,
      category: this.libraryCategory,
      contentType: this.searchType,
      clientId: this.clientId,
    };

    if (this.editingIndex >= 0) {
      // Update existing item
      const updateUrl = `${environment.apiUrl}/update`;
      this.http
        .post(updateUrl, {
          index: this.editingIndex,
          item: item,
        })
        .subscribe({
          next: () => {
            console.log('Item updated on server:', item);
            this.loadLibraryItems();
            this.clearForm();
          },
          error: err => {
            console.error('Failed to update item on server:', err);
          },
        });
    } else {
      // Add new item
      const addUrl = `${environment.apiUrl}/add`;
      this.http.post(addUrl, item).subscribe({
        next: () => {
          console.log('Manual item added to server:', item);
          this.loadLibraryItems();
          this.clearForm();
        },
        error: err => {
          console.error('Failed to add manual item to server:', err);
        },
      });
    }
  }

  clearForm() {
    this.libraryArtist = '';
    this.libraryTitle = '';
    this.editingIndex = -1;
  }

  async removeFromLibrary(index: number) {
    if (!(await this.confirmDelete(`„${this.libraryItems[index].title}“`))) return;
    this.clearForm();
    const deleteUrl = `${environment.apiUrl}/delete`;
    this.http
      .post(deleteUrl, {
        index: index,
        clientId: this.clientId,
      })
      .subscribe({
        next: () => {
          console.log('Item deleted from server');
          this.loadLibraryItems(); // Reload from server
        },
        error: err => {
          console.error('Failed to delete item:', err);
        },
      });
  }

  openAddPage() {
    this.router.navigate(['/add']);
  }

  openEditPage() {
    this.router.navigate(['/edit']);
  }

  async openAlbumSearch() {
    const modal = await this.modalController.create({
      component: AlbumSearchComponent,
      cssClass: 'album-search-modal',
    });

    modal.onDidDismiss().then(result => {
      if (result.data) {
        this.addAlbumFromSearch(result.data);
      }
    });

    return await modal.present();
  }

  async openArtistSearch() {
    const modal = await this.modalController.create({
      component: ArtistSearchComponent,
      cssClass: 'artist-search-modal',
    });

    modal.onDidDismiss().then(result => {
      if (result.data) {
        this.addArtistFromSearch(result.data);
      }
    });

    return await modal.present();
  }

  addAlbumFromSearch(album: any) {
    const item = {
      artist: album.artist,
      title: album.title,
      type: 'spotify',
      category: this.libraryCategory,
      cover: album.cover,
      id: album.id,
      contentType: 'album',
      clientId: this.clientId,
    };

    // Save to server via API
    const addUrl = `${environment.apiUrl}/add`;
    this.http.post(addUrl, item).subscribe({
      next: () => {
        console.log('Album added to server:', item);
        this.loadLibraryItems(); // Reload from server
      },
      error: err => {
        console.error('Failed to add album to server:', err);
      },
    });
  }

  addArtistFromSearch(artist: any) {
    const item = {
      artist: artist.name,
      title: `All ${artist.name} Albums`,
      type: 'spotify',
      category: this.libraryCategory,
      cover: artist.image,
      artistid: artist.id,
      contentType: 'artist',
      clientId: this.clientId,
    };

    // Save to server via API
    const addUrl = `${environment.apiUrl}/add`;
    this.http.post(addUrl, item).subscribe({
      next: () => {
        console.log('Artist added to server:', item);
        this.loadLibraryItems(); // Reload from server
      },
      error: err => {
        console.error('Failed to add artist to server:', err);
      },
    });
  }

  setLibraryCategory(category: string) {
    this.libraryCategory = category;
    // Always set a canonical source so openUnifiedSearch picks the right provider
    if (category === 'radio') {
      this.librarySource = 'tunein';
    } else if (category === 'audiobook') {
      this.librarySource = 'spotify';
      this.searchType = 'audiobook';
    } else if (category === 'podcast') {
      this.librarySource = 'spotify';
      this.searchType = 'podcast';
    } else if (category === 'music') {
      if (this.librarySource === 'tunein') this.librarySource = 'spotify';
      this.searchType = 'album';
    } else if (category === 'radioplay') {
      if (this.librarySource === 'tunein') this.librarySource = 'spotify';
      this.searchType = 'album';
    } else {
      // playlist / other — tunein makes no sense here
      if (this.librarySource === 'tunein') this.librarySource = 'library';
    }
  }

  setLibrarySource(source: string) {
    this.librarySource = source;
    // Smart default — tunein implies radio
    if (source === 'tunein') {
      this.libraryCategory = 'radio';
    }
  }

  setSearchType(type: string) {
    this.searchType = type;
  }

  getSearchTypeLabel(): string {
    switch (this.searchType) {
      case 'album':    return 'Albums';
      case 'artist':   return 'Artists';
      case 'podcast':  return 'Podcast';
      case 'audiobook': return 'Hörbuch';
      default:         return 'Content';
    }
  }

  getAddButtonLabel(): string {
    switch (this.libraryCategory) {
      case 'audiobook': return 'Hörbuch suchen';
      case 'music':     return 'Musik suchen';
      case 'radio':     return 'Radio suchen';
      case 'podcast':   return 'Podcast suchen';
      case 'radioplay': return 'Hörspiel suchen';
      case 'playlist':  return 'Playlist suchen';
      default:          return 'Suchen';
    }
  }

  get filteredLibraryItems(): any[] {
    if (this.libraryFilter === 'all') return this.libraryItems;
    return this.libraryItems.filter(item => item.category === this.libraryFilter);
  }

  getOriginalIndex(item: any): number {
    return this.libraryItems.indexOf(item);
  }

  async openUnifiedSearch() {
    const mode: SearchMode =
      this.librarySource === 'tunein' ? 'radio' : (this.searchType as SearchMode);

    const modal = await this.modalController.create({
      component: UnifiedSearchComponent,
      componentProps: {
        mode,
        source: this.librarySource,
        category: this.libraryCategory,
      },
      cssClass: 'unified-search-modal',
    });

    modal.onDidDismiss().then(result => {
      if (result.data) {
        if (mode === 'radio') {
          this.addRadioStationFromSearch(result.data);
        } else if (mode === 'artist') {
          this.addArtistFromSearch(result.data);
        } else if (mode === 'podcast' || mode === 'audiobook') {
          this.addServiceFromSearch(result.data);
        } else {
          this.addAlbumFromSearch(result.data);
        }
      }
    });

    return await modal.present();
  }

  async openServiceSearch() {
    const modal = await this.modalController.create({
      component: ServiceSearchComponent,
      componentProps: {
        service: this.librarySource,
        category: this.libraryCategory,
        searchType:
          this.searchType === 'podcast'
            ? 'show'
            : this.searchType === 'audiobook'
              ? 'audiobook'
              : 'album',
      },
      cssClass: 'service-search-modal',
    });

    modal.onDidDismiss().then(result => {
      if (result.data) {
        this.addServiceFromSearch(result.data);
      }
    });

    return await modal.present();
  }

  async openRadioSearch() {
    const modal = await this.modalController.create({
      component: RadioSearchComponent,
      cssClass: 'radio-search-modal',
    });

    modal.onDidDismiss().then(result => {
      if (result.data) {
        this.addRadioStationFromSearch(result.data);
      }
    });

    return await modal.present();
  }

  addRadioStationFromSearch(station: any) {
    const item = {
      artist: station.genre || 'Radio',
      title: station.name,
      type: 'tunein',
      category: this.libraryCategory,
      cover: station.image,
      id: station.id,
      contentType: 'radio',
      clientId: this.clientId,
      streamUrl: station.streamUrl,
    };

    // Save to server via API
    const addUrl = `${environment.apiUrl}/add`;
    this.http.post(addUrl, item).subscribe({
      next: () => {
        console.log('Radio station added to server:', item);
        this.loadLibraryItems(); // Reload from server
      },
      error: err => {
        console.error('Failed to add radio station to server:', err);
      },
    });
  }

  addServiceFromSearch(content: any) {
    const item = {
      artist: content.artist || '',
      title: content.title,
      type: this.librarySource,
      category: this.libraryCategory,
      cover:
        this.librarySource === 'tunein' && content.id
          ? content.cover || `https://cdn-radiotime-logos.tunein.com/${content.id}q.png`
          : content.cover,
      id: content.id,
      contentType:
        this.searchType === 'podcast'
          ? 'show'
          : this.searchType === 'audiobook'
            ? 'audiobook'
            : 'album',
      clientId: this.clientId,
      ...(content.streamUrl && { streamUrl: content.streamUrl }),
    };

    // Save to server via API
    const addUrl = `${environment.apiUrl}/add`;
    this.http.post(addUrl, item).subscribe({
      next: () => {
        console.log('Service content added to server:', item);
        this.loadLibraryItems(); // Reload from server
      },
      error: err => {
        console.error('Failed to add service content to server:', err);
      },
    });
  }

  getServiceName(): string {
    switch (this.librarySource) {
      case 'amazonmusic':
        return 'Amazon Music';
      case 'applemusic':
        return 'Apple Music';
      case 'tunein':
        return 'TuneIn Radio';
      default:
        return '';
    }
  }

  loadSpeakerSelectionSetting() {
    const configUrl = `${environment.apiUrl}/config/client`;
    this.http
      .get<any>(configUrl, {
        params: { clientId: this.clientId },
      })
      .subscribe(config => {
        this.enableSpeakerSelection = config.enableSpeakerSelection !== false;
        this.enableAlarmClock = config.enableAlarmClock !== false;
        this.kioskMode = !!config.kioskMode;
        this.kioskService.setKioskMode(this.kioskMode);
        this.themeService.setMode(config.theme);
        this.enableContentSearch = !!config.enableContentSearch;
      });
  }
  async saveSpeakerSelectionSetting() {
    const saveUrl = `${environment.apiUrl}/config/client`;
    this.http
      .post(
        saveUrl,
        {
          clientId: this.clientId,
          enableSpeakerSelection: this.enableSpeakerSelection,
        },
        { responseType: 'text' }
      )
      .subscribe({
        next: async response => {
          console.log('Speaker selection setting saved:', response);
          const toast = await this.toastController.create({
            message: 'Gespeichert',
            duration: 2000,
            color: 'success',
          });
          toast.present();
        },
        error: async error => {
          console.error('Error saving speaker selection setting:', error);
          const toast = await this.toastController.create({
            message: 'Speichern hat nicht geklappt',
            duration: 2000,
            color: 'danger',
          });
          toast.present();
        },
      });
  }

  async saveAlarmClockSetting() {
    const saveUrl = `${environment.apiUrl}/config/client`;
    this.http
      .post(
        saveUrl,
        {
          clientId: this.clientId,
          enableAlarmClock: this.enableAlarmClock,
        },
        { responseType: 'text' }
      )
      .subscribe({
        next: async response => {
          console.log('Alarm clock setting saved:', response);
          const toast = await this.toastController.create({
            message: 'Gespeichert',
            duration: 2000,
            color: 'success',
          });
          toast.present();
        },
        error: async err => {
          console.error('Failed to save speaker selection setting:', err);
          const toast = await this.toastController.create({
            message: 'Speichern hat nicht geklappt',
            duration: 2000,
            color: 'danger',
          });
          toast.present();
        },
      });
  }

  // Shown at once, taken back if it could not be saved
  selectTheme(mode: string) {
    const previous = this.themeService.mode;
    this.themeService.setMode(mode);
    this.http
      .post(`${environment.apiUrl}/config/client`, { clientId: this.clientId, theme: mode })
      .subscribe({
        error: () => {
          this.themeService.setMode(previous);
          this.showToast('Speichern hat nicht geklappt', 'danger');
        },
      });
  }

  async saveKioskModeSetting() {
    this.kioskService.setKioskMode(this.kioskMode);
    const saveUrl = `${environment.apiUrl}/config/client`;
    this.http
      .post(
        saveUrl,
        {
          clientId: this.clientId,
          kioskMode: this.kioskMode,
        },
        { responseType: 'text' }
      )
      .subscribe({
        next: async response => {
          console.log('Kiosk mode setting saved:', response);
          const toast = await this.toastController.create({
            message: this.kioskMode ? 'Kiosk-Modus ist an' : 'Kiosk-Modus ist aus',
            duration: 2000,
            color: 'success',
          });
          toast.present();
        },
        error: async err => {
          console.error('Failed to save kiosk mode setting:', err);
          const toast = await this.toastController.create({
            message: 'Speichern hat nicht geklappt',
            duration: 2000,
            color: 'danger',
          });
          toast.present();
        },
      });
  }

  async saveContentSearchSetting() {
    const saveUrl = `${environment.apiUrl}/config/client`;
    this.http
      .post(
        saveUrl,
        {
          clientId: this.clientId,
          enableContentSearch: this.enableContentSearch,
        },
        { responseType: 'text' }
      )
      .subscribe({
        next: async response => {
          const toast = await this.toastController.create({
            message: this.enableContentSearch
              ? 'Hinzufügen erlaubt'
              : 'Hinzufügen gesperrt',
            duration: 2000,
            color: 'success',
          });
          toast.present();
        },
        error: async err => {
          const toast = await this.toastController.create({
            message: 'Speichern hat nicht geklappt',
            duration: 2000,
            color: 'danger',
          });
          toast.present();
        },
      });
  }

  // ─── Schedule Methods ──────────────────────────────────────────

  loadSchedules() {
    this.http
      .get<
        any[]
      >(`${environment.apiUrl}/schedules`, { params: { clientId: this.selectedClientId || this.clientId } })
      .subscribe(schedules => {
        this.schedules = schedules;
      });
  }

  getSchedule(category: string): any {
    return this.schedules.find(s => s.category === category);
  }

  addSchedule(category: string) {
    const schedule = {
      clientId: this.selectedClientId || this.clientId,
      category,
      startTime: '08:00',
      endTime: '20:00',
      days: 'mon,tue,wed,thu,fri,sat,sun',
    };
    this.http.post(`${environment.apiUrl}/schedules`, schedule).subscribe(() => {
      this.loadSchedules();
    });
  }

  removeSchedule(category: string) {
    const clientId = this.selectedClientId || this.clientId;
    this.http.delete(`${environment.apiUrl}/schedules/${clientId}/${category}`).subscribe(() => {
      this.loadSchedules();
    });
  }

  updateScheduleTime(category: string, field: string, event: any) {
    const schedule = this.getSchedule(category);
    if (!schedule) return;
    schedule[field] = event.target.value;
    this.saveSchedule(schedule);
  }

  toggleScheduleDay(category: string, day: string) {
    const schedule = this.getSchedule(category);
    if (!schedule) return;
    const days = (schedule.days || '').split(',').filter(d => d);
    const idx = days.indexOf(day);
    if (idx >= 0) {
      days.splice(idx, 1);
    } else {
      days.push(day);
    }
    schedule.days = days.join(',');
    this.saveSchedule(schedule);
  }

  isScheduleDaySelected(category: string, day: string): boolean {
    const schedule = this.getSchedule(category);
    if (!schedule) return false;
    return (schedule.days || '').split(',').includes(day);
  }

  private saveSchedule(schedule: any) {
    this.http.post(`${environment.apiUrl}/schedules`, schedule).subscribe(() => {
      this.loadSchedules();
    });
  }

  getCategoryIcon(cat: string): string {
    const icons = {
      audiobook: 'book',
      music: 'musical-notes',
      playlist: 'list',
      podcast: 'mic',
      radioplay: 'play-circle',
      radio: 'radio',
    };
    return icons[cat] || 'folder';
  }

  getCategoryLabel(cat: string): string {
    const labels = {
      audiobook: 'Hörbuch',
      music: 'Musik',
      playlist: 'Playlist',
      podcast: 'Podcast',
      radioplay: 'Hörspiel',
      radio: 'Radio',
    };
    return labels[cat] || cat;
  }

  clientSelectionChanged(event: any) {
    const newClientId = event.detail.value;
    this.switchToClient(newClientId);
    this.selectedClientId = newClientId;
  }

  getClientName(id: string): string {
    const client = this.availableClients.find(c => c.id === id);
    return client ? client.name : id;
  }

  async openClientPicker() {
    const alert = await this.alertController.create({
      header: 'Profil wählen',
      cssClass: 'client-picker-alert',
      inputs: this.availableClients.map(client => ({
        type: 'radio' as const,
        label: client.name,
        value: client.id,
        checked: client.id === this.selectedClientId,
      })),
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        {
          text: 'OK',
          handler: (selectedId: string) => {
            if (selectedId && selectedId !== this.selectedClientId) {
              this.selectedClientId = selectedId;
              this.switchToClient(selectedId);
            }
          },
        },
      ],
    });
    await alert.present();
  }

  nextInput() {
    const inputOrder = [
      'clientName',
      'newClientName',
      'spotifyClientId',
      'spotifyClientSecret',
      'amazonAccessKey',
      'amazonSecretKey',
      'appleDeveloperToken',
      'appleTeamId',
      'tuneinApiKey',
      'tuneinPartnerId',
      'sonosServer',
      'sonosPort',
      'libraryArtist',
      'libraryTitle',
      'currentPin',
      'newPin',
      'confirmPin',
    ];

    const currentIndex = inputOrder.indexOf(this.activeInput);
    if (currentIndex >= 0 && currentIndex < inputOrder.length - 1) {
      this.activeInput = inputOrder[currentIndex + 1];
    } else {
      this.activeInput = inputOrder[0];
    }
  }

  private getTuneInStationImage(stationId: string): string {
    return stationId
      ? `https://cdn-radiotime-logos.tunein.com/${stationId}q.png`
      : 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iNCIgZmlsbD0iIzMzNzNkYyIvPgo8cGF0aCBkPSJNOC4yNSAxNi4yNWMtLjQxNC0uNDE0LS40MTQtMS4wODYgMC0xLjVhNS4yNSA1LjI1IDAgMCAxIDcuNSAwYy40MTQuNDE0LjQxNCAxLjA4NiAwIDEuNXMtMS4wODYuNDE0LTEuNSAwYTIuMjUgMi4yNSAwIDAgMC0zIDAgYy0uNDE0LjQxNC0xLjA4Ni40MTQtMS41IDB6IiBmaWxsPSIjMzM3M2RjIi8+CjxwYXRoIGQ9Ik02IDIwYy0uNTUyIDAtMS0uNDQ4LTEtMXMuNDQ4LTEgMS0xYzMuMzE0IDAgNi0yLjY4NiA2LTZzMi42ODYtNiA2LTZjLjU1MiAwIDEgLjQ0OCAxIDFzLS40NDggMS0xIDFjLTIuMjEgMC00IDEuNzktNCA0cy0xLjc5IDQtNCA0eiIgZmlsbD0iIzMzNzNkYyIvPgo8L3N2Zz4K';
  }

  // Alarm methods
  loadAlarms() {
    this.alarmService.getAlarms(this.clientId).subscribe({
      next: alarms => {
        this.alarms = alarms;
      },
      error: err => {
        console.error('Failed to load alarms:', err);
        this.alarms = [];
      },
    });
  }

  async createNewAlarm() {
    const modal = await this.modalController.create({
      component: AlarmEditComponent,
      componentProps: {
        alarm: {
          clientId: this.clientId,
          name: '',
          time: '07:00',
          enabled: true,
          days: [],
          volume: 30,
          fadeIn: true,
          fadeDuration: 30,
        },
        libraryItems: this.libraryItems,
      },
      cssClass: 'alarm-edit-modal',
    });

    modal.onDidDismiss().then(result => {
      if (result.data) {
        this.alarmService.createAlarm(result.data).subscribe({
          next: async () => {
            this.loadAlarms();
            const toast = await this.toastController.create({
              message: 'Wecker angelegt',
              duration: 2000,
              color: 'success',
            });
            toast.present();
          },
          error: async err => {
            console.error('Failed to create alarm:', err);
            const toast = await this.toastController.create({
              message: 'Wecker konnte nicht angelegt werden',
              duration: 2000,
              color: 'danger',
            });
            toast.present();
          },
        });
      }
    });

    return await modal.present();
  }

  async editAlarm(alarm: Alarm) {
    const modal = await this.modalController.create({
      component: AlarmEditComponent,
      componentProps: {
        alarm: { ...alarm },
        libraryItems: this.libraryItems,
      },
      cssClass: 'alarm-edit-modal',
    });

    modal.onDidDismiss().then(result => {
      if (result.data) {
        this.alarmService.updateAlarm(result.data).subscribe({
          next: async () => {
            this.loadAlarms();
            const toast = await this.toastController.create({
              message: 'Wecker geändert',
              duration: 2000,
              color: 'success',
            });
            toast.present();
          },
          error: async err => {
            console.error('Failed to update alarm:', err);
            const toast = await this.toastController.create({
              message: 'Wecker konnte nicht geändert werden',
              duration: 2000,
              color: 'danger',
            });
            toast.present();
          },
        });
      }
    });

    return await modal.present();
  }

  async deleteAlarm(alarm: Alarm) {
    if (!(await this.confirmDelete(`Wecker um ${alarm.time} Uhr`))) return;
    if (!alarm.id) return;

    this.alarmService.deleteAlarm(alarm.id).subscribe({
      next: async () => {
        this.loadAlarms();
        const toast = await this.toastController.create({
          message: 'Wecker gelöscht',
          duration: 2000,
          color: 'success',
        });
        toast.present();
      },
      error: async err => {
        console.error('Failed to delete alarm:', err);
        const toast = await this.toastController.create({
          message: 'Wecker konnte nicht gelöscht werden',
          duration: 2000,
          color: 'danger',
        });
        toast.present();
      },
    });
  }

  toggleAlarmEnabled(alarm: Alarm) {
    if (!alarm.id) return;

    this.alarmService.toggleAlarm(alarm.id, alarm.enabled).subscribe({
      next: () => {
        console.log('Alarm toggled:', alarm.enabled);
      },
      error: err => {
        console.error('Failed to toggle alarm:', err);
        alarm.enabled = !alarm.enabled; // Revert on error
      },
    });
  }

  getAlarmDaysText(alarm: Alarm): string {
    if (alarm.days.length === 0) {
      return 'Einmalig';
    }
    if (alarm.days.length === 7) {
      return 'Jeden Tag';
    }
    const dayNames = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    return alarm.days.map(d => dayNames[d]).join(', ');
  }
}
