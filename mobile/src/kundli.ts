import { Body, Ecliptic, GeoVector, SiderealTime } from 'astronomy-engine';

export type Birth = { dob:string; time:string; place:string; lat:string; lon:string; offset:string };
const signs = 'Mesh Vrishabh Mithun Kark Singh Kanya Tula Vrishchik Dhanu Makar Kumbh Meen'.split(' ');
const stars = 'Ashwini|Bharani|Krittika|Rohini|Mrigashira|Ardra|Punarvasu|Pushya|Ashlesha|Magha|Purva Phalguni|Uttara Phalguni|Hasta|Chitra|Swati|Vishakha|Anuradha|Jyeshtha|Mula|Purva Ashadha|Uttara Ashadha|Shravana|Dhanishta|Shatabhisha|Purva Bhadrapada|Uttara Bhadrapada|Revati'.split('|');
const wrap = (x:number) => ((x % 360) + 360) % 360;
const sign = (x:number) => Math.floor(wrap(x)/30);
const star = (x:number) => stars[Math.floor(x*27/360)];
const rad = Math.PI/180;

export function calculate(b:Birth) {
  const midnight = new Date(b.dob+'T00:00:00Z');
  if (!/^\d{4}-\d\d-\d\d$/.test(b.dob) || !Number.isFinite(+midnight) ||
      midnight.toISOString().slice(0,10)!==b.dob || midnight.getUTCFullYear()<1900)
    throw Error('Valid DOB YYYY-MM-DD mein daalein (1900 se aage).');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time)) throw Error('Exact time HH:MM mein daalein, jaise 18:45.');
  if (!b.place.trim()) throw Error('Birthplace select ya enter karein.');
  const lat = Number(b.lat), lon = Number(b.lon);
  if (![b.lat,b.lon].every(x=>/^[+-]?\d+(\.\d+)?$/.test(x)) || Math.abs(lat)>66 || Math.abs(lon)>180)
    throw Error('Latitude −66 se 66 aur longitude −180 se 180 tak supported hain.');
  if (!/^[+-]\d\d:[0-5]\d$/.test(b.offset) || Number(b.offset.slice(1,3))+Number(b.offset.slice(4))/60 > (b.offset[0]==='-'?12:14))
    throw Error('Birth time ka UTC offset check karein, jaise +05:30.');
  const date = new Date(b.dob+'T'+b.time+':00'+b.offset);
  if (!Number.isFinite(+date) || +date>Date.now()) throw Error('Birth date aur time check karein.');
  // Julian centuries since J2000. Approximate Lahiri precession and mean lunar nodes.
  const t = (+date - Date.UTC(2000,0,1,12))/86400000/36525;
  const ayan = 23.8571 + 1.39697*t + 0.00031*t*t;
  const theta = (SiderealTime(date)*15+lon)*rad;
  const eps = (23.43929-0.013*t)*rad;
  const asc = wrap(Math.atan2(Math.cos(theta),-Math.sin(theta)*Math.cos(eps)-Math.tan(lat*rad)*Math.sin(eps))/rad-ayan);
  const planets = [Body.Sun,Body.Moon,Body.Mars,Body.Mercury,Body.Jupiter,Body.Venus,Body.Saturn]
    .map(body=>wrap(Ecliptic(GeoVector(body,date,true)).elon-ayan));
  const [sun,moon,mars] = planets;
  const rahu = wrap(125.04455-1934.13626*t+0.00207*t*t-ayan);
  const sides = planets.map(x=>wrap(x-rahu));
  const sarp = sides.every(x=>x<=180) || sides.every(x=>x>=180);
  const house = (x:number,from=asc)=>(sign(x)-sign(from)+12)%12+1;
  const names = 'Surya Chandra Mangal Budh Guru Shukra Shani Rahu Ketu'.split(' ');
  const rows = [...planets,rahu,wrap(rahu+180)].map((x,i)=>({
    name:names[i], sign:signs[sign(x)], degree:Math.floor(x%30)+'° '+Math.floor((x%1)*60)+'′',
    house:house(x), star:star(x)
  }));
  const tithi = Math.floor(wrap(moon-sun)/12);
  const checks = [
    ['Mangal dosh', [1,2,4,7,8,12].includes(house(mars)), 'Mangal bhav '+house(mars)+' mein hai. Lagna se 1, 2, 4, 7, 8 ya 12 ko gina hai.'],
    ['Kaal Sarp', sarp, sarp?'Saare saat grah Rahu–Ketu axis ki ek taraf hain.':'Rahu–Ketu axis ke dono taraf grah hain.'],
    ['Grahan yog', [sun,moon].some(x=>house(x,rahu)===1 || house(x,rahu)===7), 'Surya ya Chandra ki Rahu ya Ketu ke saath ek hi rashi check ki gayi hai.']
  ] as const;
  // Vimshottari starts with the remaining fraction of the Moon's birth star.
  const lords = ['Ketu','Shukra','Surya','Chandra','Mangal','Rahu','Guru','Shani','Budh'];
  const years = [7,20,6,10,7,18,16,19,17];
  const part = moon*27/360;
  let lord = Math.floor(part)%9;
  const yearMs = 365.25*86400000;
  let end = +date + (1-part%1)*years[lord]*yearMs;
  const first = lords[lord];
  while (end <= Date.now()) {
    lord = (lord+1)%9;
    end += years[lord]*yearMs;
  }
  const dasha = { first, current:lords[lord], next:lords[(lord+1)%9], end:new Date(end).toISOString().slice(0,7) };
  return { dasha, lagna:signs[sign(asc)], moon:signs[sign(moon)], sun:signs[sign(sun)],
    nakshatra:star(moon), pada:Math.floor(moon*108/360)%4+1,
    tithi:(tithi<15?'Shukla':'Krishna')+' '+(tithi%15+1), rows, checks,
    houses:Array.from({length:12},(_,i)=>signs[(sign(asc)+i)%12]) };
}
