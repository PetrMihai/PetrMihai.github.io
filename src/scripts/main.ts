import { boot, registerMini } from './board';
import { initMap } from './map';
import { initBrief } from './minis/brief';
import { initHome } from './minis/home';
import { initCandles } from './minis/candles';
import { initShots } from './minis/shots';

registerMini('brief', initBrief);
registerMini('home', initHome);
registerMini('candles', initCandles);
registerMini('shots', initShots);
initMap();
void boot();
