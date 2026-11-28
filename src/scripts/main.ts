import { boot, registerMini } from './board';
import { initMap } from './map';
import { initBrief } from './minis/brief';
import { initChart } from './minis/chart';
import { initCandles } from './minis/candles';
import { initShots } from './minis/shots';

registerMini('brief', initBrief);
registerMini('chart', initChart);
registerMini('candles', initCandles);
registerMini('shots', initShots);
initMap();
void boot();
