import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';
import { HomePage } from './home.page';

describe('HomePage', () => {
  let component: HomePage;
  let fixture: ComponentFixture<HomePage>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [HomePage],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [IonicModule.forRoot(), RouterTestingModule, HttpClientTestingModule, FormsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(HomePage);
    component = fixture.componentInstance;
    // Don't call detectChanges — ngOnInit starts intervals and HTTP calls
  }));

  afterEach(() => {
    // Clean up any intervals to prevent test zone timeout
    component.ngOnDestroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should set initial category', () => {
    expect(component.category).toBe('audiobook');
  });

  describe('paging and search', () => {
    const names = (count: number, prefix: string) =>
      Array.from({ length: count }, (_, i) => ({
        name: `${prefix} ${i}`,
        albumCount: '0',
        cover: 'test.jpg',
        coverMedia: { title: `${prefix} ${i}`, artist: 'Test', cover: 'test.jpg', type: 'spotify', category: 'music' },
      }));

    it('should reach every artist by loading further pages', () => {
      component.artists = names(40, 'Test');
      component.onSearch();
      expect(component.filteredArtists.length).toBe(16);

      component.loadMoreArtists();
      component.loadMoreArtists();
      expect(component.filteredArtists.length).toBe(40);

      component.loadMoreArtists();
      expect(component.filteredArtists.length).toBe(40);
    });

    it('should only load matching artists while searching', () => {
      component.artists = [...names(20, 'Alice'), ...names(20, 'Max')];
      component.searchTerm = 'max';
      component.onSearch();
      component.loadMoreArtists();
      expect(component.filteredArtists.length).toBe(20);
      expect(component.filteredArtists.every(artist => artist.name.startsWith('Max'))).toBeTrue();
    });
  });
});
