import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ConfigPage } from './config.page';
import { ClientService } from '../client.service';
import { Alarm } from '../alarm.service';

describe('ConfigPage alarms per profile', () => {
  let component: ConfigPage;
  let http: HttpTestingController;

  const alarm = (clientId: string): Alarm => ({
    id: `alarm-${clientId}`,
    clientId,
    name: 'Test',
    time: '07:00',
    enabled: true,
    days: [],
  });
  const alarmRequest = (clientId: string) =>
    http.expectOne(r => r.url.endsWith('/alarms') && r.params.get('clientId') === clientId);

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ConfigPage],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [IonicModule.forRoot(), HttpClientTestingModule, FormsModule],
    });
    // Keep the test from writing the profile cookie
    spyOn(TestBed.inject(ClientService), 'setClientId');
    component = TestBed.createComponent(ConfigPage).componentInstance;
    http = TestBed.inject(HttpTestingController);
    component.clientId = 'max';
    component.alarms = [alarm('max')];
  });

  it('should show the alarms of the profile switched to', () => {
    component.switchToClient('alice');
    expect(component.alarms).toEqual([]);

    alarmRequest('alice').flush([alarm('alice')]);
    expect(component.alarms.map(a => a.clientId)).toEqual(['alice']);
  });

  it('should ignore a late answer for the previous profile', () => {
    component.loadAlarms();
    const late = alarmRequest('max');
    component.switchToClient('alice');
    alarmRequest('alice').flush([alarm('alice')]);

    late.flush([alarm('max')]);
    expect(component.alarms.map(a => a.clientId)).toEqual(['alice']);
  });

  it('should not carry alarms over to a new profile', () => {
    component.newClientName = 'Alice';
    component.createNewClient();
    http.expectOne(r => r.url.endsWith('/clients/create')).flush('ok');

    expect(component.alarms).toEqual([]);
    alarmRequest(component.clientId).flush([]);
    expect(component.clientId).not.toBe('max');
  });
});
