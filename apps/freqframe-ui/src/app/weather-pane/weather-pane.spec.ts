import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { WeatherPane } from './weather-pane';

describe('WeatherPane', () => {
  let component: WeatherPane;
  let fixture: ComponentFixture<WeatherPane>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WeatherPane],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(WeatherPane);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    // Clean up to stop setInterval
    fixture.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have a currentDate signal', () => {
    expect(component.currentDate).toBeDefined();
    expect(typeof component.currentDate).toBe('function'); // Signals are functions
    expect(component.currentDate()).toBeInstanceOf(Date);
  });

  it('should update currentDate signal over time', fakeAsync(() => {
    const initialDate = component.currentDate();

    // Fast-forward 1 second
    tick(1000);

    const updatedDate = component.currentDate();
    expect(updatedDate.getTime()).toBeGreaterThanOrEqual(initialDate.getTime());
  }));

  it('should render the date in the template', () => {
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const dateElement = compiled.querySelector('h2');

    expect(dateElement).toBeTruthy();
    expect(dateElement?.textContent).toContain(new Date().getFullYear().toString());
  });

  describe('all-sky image', () => {
    it('should request the latest frame past the service worker', () => {
      const src = component.allskySrc();
      expect(src.startsWith('/allsky/latest.jpg?')).toBe(true);
      expect(src).toContain('ngsw-bypass=true');
    });

    it('should stay hidden until the image loads', () => {
      expect(component.allskyAvailable()).toBe(false);
      component.onAllskyLoad();
      expect(component.allskyAvailable()).toBe(true);
    });

    it('should hide again when a refresh fails', () => {
      component.onAllskyLoad();
      component.onAllskyError();
      expect(component.allskyAvailable()).toBe(false);
    });

    it('should re-request the frame on the refresh interval', fakeAsync(() => {
      // The component under test was built outside fakeAsync, so build one here
      // to put its timer on the fake clock.
      const f = TestBed.createComponent(WeatherPane);
      const before = f.componentInstance.allskySrc();
      tick(WeatherPane.ALLSKY_REFRESH_MS + 1);
      expect(f.componentInstance.allskySrc()).not.toBe(before);
      f.destroy();
    }));
  });

  describe('getWeatherIcon', () => {
    it('should map icon code 0 rather than reporting it as unknown', () => {
      // 0 is tornado; a falsy check used to render it as the unknown glyph.
      expect(component.getWeatherIcon(0)).toBe('🌪️');
    });

    it('should report a missing icon code as unknown', () => {
      expect(component.getWeatherIcon(undefined)).toBe('❓');
    });
  });

  describe('bearingToDirection', () => {
    it.each([
      [0, 'N'],
      [90, 'E'],
      [180, 'S'],
      [270, 'W'],
      [350, 'N'],
    ])('should map %i° to %s', (deg, expected) => {
      expect(component.bearingToDirection(deg)).toBe(expected);
    });

    it('should not index the table with NaN when direction is missing', () => {
      expect(component.bearingToDirection(undefined)).toBe('--');
    });
  });
});
