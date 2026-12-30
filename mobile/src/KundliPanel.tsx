import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { calculate, type Birth } from './kundli';
import { Patrika } from './Patrika';

const cities: Record<string,number[]> = {
  Delhi:[28.614,77.209], Mumbai:[19.076,72.878], Bengaluru:[12.972,77.595], Kolkata:[22.573,88.364],
  Chennai:[13.083,80.271], Hyderabad:[17.385,78.487], Ahmedabad:[23.023,72.571], Pune:[18.52,73.857],
  Jaipur:[26.912,75.787], Lucknow:[26.847,80.946], Patna:[25.594,85.138], Varanasi:[25.318,82.974],
  Noida:[28.535,77.391], Gurugram:[28.46,77.027], Ranchi:[23.344,85.31], Bhopal:[23.26,77.413],
  Indore:[22.72,75.858], Kanpur:[26.45,80.332], Surat:[21.17,72.831], Chandigarh:[30.733,76.779]
};

const themes = ['pehchaan aur swabhav','parivaar aur bachat','baatcheet aur himmat','ghar aur sukoon','padhai aur creativity','roz ki zimmedariyan','shaadi aur partnership','badlaav aur shared finances','seekhna aur vichaar','career aur kaam','dosti aur lakshya','aaraam aur kharch'];
const traits:Record<string,string> = {
  Mesh:'pahal aur seedhi baat', Vrishabh:'stability aur patience', Mithun:'curiosity aur communication',
  Kark:'care aur emotional security', Singh:'confidence aur expression', Kanya:'planning aur details',
  Tula:'balance aur fairness', Vrishchik:'depth aur trust', Dhanu:'freedom aur learning',
  Makar:'discipline aur responsibility', Kumbh:'independent thinking aur naye ideas', Meen:'empathy aur imagination'
};
const dashaThemes:Record<string,string> = {
  Ketu:'self-reflection', Shukra:'rishton aur creativity', Surya:'identity aur leadership',
  Chandra:'emotions aur family', Mangal:'energy aur initiative', Rahu:'ambition aur naye experiences',
  Guru:'learning aur guidance', Shani:'discipline aur patience', Budh:'communication aur skills'
};
export function Kundli({name,dob,horoscope}:{name:string;dob:string;horoscope:string}) {
  const [period,changePeriod] = useState('AM');
  const [advanced,expand] = useState(false);
  const [details,showDetails] = useState(false);
  const [visible,show] = useState(false);
  const [birth,set] = useState<Birth>({dob:String(dob).replace(/^(\d{4})-(\d\d)-(\d\d).*$/,'$3$2$1').replace(/\D/g,'').slice(0,8),time:'',place:'',lat:'',lon:'',offset:''});
  const [report,result] = useState<ReturnType<typeof calculate>>();
  const [error,warn] = useState('');
  const close = ()=>show(false);
  const open = ()=>{
    if (!birth.place && !birth.time) {
      const city = Object.keys(cities).find(c=>c.toLowerCase()===horoscope?.split(/[,·]/)[0].trim().toLowerCase());
      if (city) select(city);
    }
    show(true);
  };
  function select(city:string) {
    const [lat,lon] = cities[city];
    set({...birth,place:city,lat:String(lat),lon:String(lon),offset:'+05:30'});
    expand(false);
    warn('');
  }
  function input(key:keyof Birth,label:string,hint:string) {
    return <View style={{flex:1,gap:6}}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} keyboardType={key==='dob'||key==='time'?'number-pad':'default'}
        maxLength={key==='dob'?10:key==='time'?5:undefined}
        value={key==='dob'?birth.dob.replace(/^(\d{2})(\d)/,'$1/$2').replace(/^(\d{2}\/\d{2})(\d)/,'$1/$2'):
          key==='time'?birth.time.replace(/^(\d{2})(\d)/,'$1:$2'):birth[key]} style={s.input} placeholder={hint}
        placeholderTextColor="#798582" autoCorrect={false} onChangeText={value=>{
          warn('');
          if(key==='time'||key==='dob') value=value.replace(/\D/g,'');
          set({...birth,...(key==='place'?{lat:'',lon:'',offset:''}:{}),[key]:value});
        }}/>
    </View>;
  }
  return <>
    <Pressable accessibilityRole="button" onPress={open} style={[s.hero,s.row,{marginTop:16,marginBottom:84}]}>
      <Text style={{fontSize:30,color:'#f5cf88'}}>✧</Text>
      <View style={{flex:1}}><Text style={s.gold}>VEDIC ASTROLOGY</Text>
        <Text style={s.white}>Janam Kundli dekhein</Text></View><Text style={s.white}>›</Text>
    </Pressable>
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView style={{flex:1,backgroundColor:'#f7f5ef'}} behavior={Platform.OS==='ios'?'padding':'height'}>
        <View style={[s.row,{paddingHorizontal:18,paddingTop:Platform.OS==='ios'?58:32,backgroundColor:'#fff'}]}>
          <Text style={[s.title,{flex:1}]}>Janam Kundli</Text>
          <Pressable accessibilityRole="button" onPress={close} style={{paddingVertical:16}}><Text style={s.link}>Close</Text></Pressable>
        </View>
        <ScrollView key={report?'report':'form'} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:14,paddingBottom:56}}>
          <View style={s.hero}>
            <Text style={s.gold}>{report?'JANAM PATRI   •   D1':'BIRTH DETAILS'}</Text>
            <Text style={s.white}>{name}</Text>
            <Text style={{color:'#e1eee8',lineHeight:21}}>{report?
              [birth.dob.replace(/^(..)(..)(....)$/,'$1/$2/$3'),birth.time.replace(/^(..)(..)$/,'$1:$2')+' '+period,birth.place].join('  ·  '):
              'Janam ka exact local time aur jagah confirm karein. Calculation isi device par hogi.'}</Text>
          </View>
          {!report ? <View style={s.card}>
            {input('dob','1. Janam ki tareekh','DD/MM/YYYY')}
            <Text style={s.copy}>Pehle din, phir mahina aur saal. Jaise 12/04/1997.</Text>
            {input('time','2. Janam ka samay','08:30')}
            <View style={s.row}>{['AM','PM'].map(p=><Pressable key={p} accessibilityRole="button" accessibilityState={{selected:period===p}}
              onPress={()=>changePeriod(p)} style={[s.chip,{flex:1},period===p&&{backgroundColor:'#103936'}]}>
              <Text style={[s.link,period===p&&{color:'white'}]}>{p==='AM'?'AM · Subah':'PM · Dopahar / Shaam'}</Text>
            </Pressable>)}</View>
            <Text style={s.copy}>8:30 ke liye 0830 type karein. Raat 12 baje AM, dopahar 12 baje PM. Exact time pata na ho toh lagna galat ho sakta hai.</Text>
            {input('place','3. Janam kis shehar mein hua?','Shehar likhein aur neeche select karein')}
            <View style={[s.row,{flexWrap:'wrap'}]}>
              {Object.keys(cities).filter(c=>c.toLowerCase().includes(birth.place.trim().toLowerCase())).slice(0,5).map(city=>
                <Pressable key={city} onPress={()=>select(city)} style={s.chip}><Text style={s.link}>{city}</Text></Pressable>)}
            </View>
            {!!birth.lat && !advanced && <Text style={s.link}>✓ {birth.place}, India · IST</Text>}
            <Pressable onPress={()=>expand(!advanced)} style={{paddingVertical:10}}><Text style={s.link}>{advanced?'Manual details chhupayein':'Shehar nahi mila? Manual location daalein ›'}</Text></Pressable>
            {advanced && <>
            <Text style={s.copy}>Birthplace ke map se coordinates lein. South aur West ke liye minus lagayein. India ke liye UTC offset +05:30 hai.</Text>
            <View style={s.row}>{input('lat','Latitude','28.614')}{input('lon','Longitude','77.209')}</View>
            {input('offset','UTC offset at birth  ·  India +05:30','+05:30')}</>}
            {!!error && <Text accessibilityLiveRegion="polite" style={{color:'#a23f29'}}>{error}</Text>}
            <Pressable accessibilityRole="button" style={s.button} onPress={()=>{
              try {
                const day=birth.dob.replace(/^(..)(..)(....)$/,'$3-$2-$1');
                if(!/^\d{8}$/.test(birth.dob)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day||Number(day.slice(0,4))<1900)
                  throw Error('Tareekh DD/MM/YYYY mein check karein. Saal 1900 ya uske baad ka hona chahiye.');
                if(!/^(0[1-9]|1[0-2])[0-5]\d$/.test(birth.time)) throw Error('Samay 4 digits mein daalein, jaise 0830. AM/PM bhi check karein.');
                const hour=Number(birth.time.slice(0,2))%12+(period==='PM'?12:0);
                const city=Object.keys(cities).find(c=>c.toLowerCase()===birth.place.trim().toLowerCase());
                if(!advanced && !city) throw Error('List se shehar select karein ya manual location kholein.');
                const coords=!advanced && city?{lat:String(cities[city][0]),lon:String(cities[city][1]),offset:'+05:30'}:{};
                showDetails(false);
                result(calculate({...birth,...coords,dob:day,time:String(hour).padStart(2,'0')+':'+birth.time.slice(2)}));
              } catch(e) {warn(e instanceof Error?e.message:'Birth details check karein.');}
            }}><Text style={{color:'white',fontWeight:'700'}}>Kundli banayein  →</Text></Pressable>
          </View> : <>
            <Pressable onPress={()=>result(undefined)} style={s.chip}><Text style={s.link}>Edit birth details</Text></Pressable>
            <Text style={s.copy}>App se bani janam patri · Paramparik vyakhya, pandit dwara review nahi hui hai.</Text>
            <Patrika report={report}/>
            <View style={s.card}>
              <Text style={s.title}>Aapki kundli ka matlab</Text>
              <Text style={s.copy}>Ye paramparik jyotish ki vyakhya hai. Isse kisi ke swabhav ya future ki guarantee nahi milti.</Text>
              <Text style={s.label}>Mann aur feelings · {report.moon}</Text>
              <Text style={s.copy}>Janam ke waqt Chandra {report.moon} mein tha. Ise aapki janam rashi kehte hain. Is rashi ko {traits[report.moon]} se joda jaata hai.</Text>
              <Text style={s.label}>Pehli impression · {report.lagna} lagna</Text>
              <Text style={s.copy}>Janam ke waqt purab mein {report.lagna} rashi ubhar rahi thi. Jyotish mein ise {traits[report.lagna]} se jodte hain.</Text>
              <Text style={s.label}>Nakshatra · {report.nakshatra}, pada {report.pada}</Text>
              <Text style={s.copy}>Chandra ki position ko 27 hisson mein baanta jaata hai. Har hisse ko nakshatra aur uske chaar chhote hisson ko pada kehte hain.</Text>
            </View>
            <View style={s.card}>
              <Text style={s.title}>Shaadi aur partnership</Text>
              <Text style={s.copy}>Kundli ka 7va bhav rishton se juda maana jaata hai. Yahan {report.houses[6]} rashi hai, jiska sambandh {traits[report.houses[6]]} se maana jaata hai.</Text>
              <Text style={s.label}>{report.rows.filter(r=>r.house===7).map(r=>r.name).join(', ')||'Is bhav mein koi grah nahi hai.'}</Text>
              <Text style={s.copy}>Khaali bhav bhi aam hai. Partner ke saath expectations aur values par khulkar baat karein. Ye individual report hai, dono ka kundli milan alag hota hai.</Text>
            </View>
            <View style={s.card}>
              <Text style={s.title}>Abhi kis grah ki mahadasha hai?</Text>
              <Text style={s.label}>{report.dasha.current} · lagbhag {report.dasha.end.split('-').reverse().join('/')} tak</Text>
              <Text style={s.copy}>Mahadasha ek paramparik samay chakra hai. Janam par {report.dasha.first} ki dasha thi. Abhi ke daur ko {dashaThemes[report.dasha.current]} se joda jaata hai. Agli mahadasha {report.dasha.next} ki hai.</Text>
            </View>
            <View style={[s.card,s.row,{flexWrap:'wrap'}]}>
              {[['Lagna',report.lagna],['Chandra rashi',report.moon],['Surya rashi',report.sun],['Nakshatra',report.nakshatra],['Pada',report.pada],['Tithi',report.tithi]].map(([label,value])=>
                <View key={label} style={{width:'47%',gap:4}}><Text style={s.copy}>{label}</Text><Text style={s.title}>{value}</Text></View>)}
            </View>
            <View style={s.card}><Text style={s.title}>Dhyan dene wali baatein</Text>
              {report.checks.map(([title,found,reason])=><View key={title} style={s.line}>
                <Text style={[s.label,found && {color:'#955018'}]}>{title} · {found?'Sanket mila':'Sanket nahi mila'}</Text>
                <Text style={s.copy}>{reason}</Text>
                <Text style={s.copy}>{title==='Mangal dosh'?'Is check mein shaadi ke liye Mangal ki jagah dekhi jaati hai.':title==='Kaal Sarp'?'Is check mein dekha jaata hai ki saare grah ek taraf hain ya dono taraf.':'Ye sirf ek rashi mein grahon ka saath hai. Isse asli grahan confirm nahi hota.'}</Text>
              </View>)}
              <Text style={s.copy}>Ye 3 paramparik checks hain. Dosh bhang aur anya exceptions include nahi hain. Inse shaadi ka natija tay nahi hota.</Text>
            </View>
            <Pressable style={s.button} onPress={()=>showDetails(!details)}><Text style={{color:'white'}}>{details?'Chart band karein':'12 bhav aur 9 grahon ki details dekhein'}</Text></Pressable>
            {details && <>
            <View style={s.card}><Text style={s.title}>Lagna chart · 12 bhav</Text>
              <View style={[s.row,{flexWrap:'wrap'}]}>{report.houses.map((sign,i)=>
                <View key={sign} style={{width:'47%',padding:10,borderRadius:10,backgroundColor:'#f6f2e9'}}>
                  <Text style={s.label}>{i+1} · {sign}</Text><Text style={s.copy}>{themes[i]}</Text>
                  <Text style={s.copy}>{report.rows.filter(r=>r.house===i+1).map(r=>r.name).join(', ')||'—'}</Text>
                </View>)}</View>
            </View>
            <View style={s.card}><Text style={s.title}>Navgraha</Text>
              {report.rows.map(r=><View key={r.name} style={s.line}>
                <Text style={s.label}>{r.name}  ·  {r.sign} {r.degree}</Text>
                <Text style={s.copy}>{r.star}  ·  Bhav {r.house}</Text>
              </View>)}
            </View>
            <Text style={s.copy}>Approx. Lahiri ayanamsha · Mean Rahu/Ketu · Whole sign houses. Birth time ya coordinates badalne se lagna aur bhav badal sakte hain. Astrology scientifically proven prediction nahi hai.</Text></>
            }
          </>}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  </>;
}

const s = StyleSheet.create({
  hero:{backgroundColor:'#103936',borderRadius:20,padding:19,gap:7},
  row:{flexDirection:'row',alignItems:'center',gap:10},
  gold:{fontWeight:'700',fontSize:11,letterSpacing:1.4,color:'#f5cf88'},
  white:{fontWeight:'700',fontSize:21,color:'#fff'},
  title:{fontWeight:'700',fontSize:18,color:'#103936'},
  label:{fontWeight:'600',fontSize:14,color:'#163935'},
  link:{fontWeight:'700',fontSize:14,color:'#176759'},
  copy:{fontSize:13,lineHeight:20,color:'#536663'},
  chip:{paddingHorizontal:12,paddingVertical:12,backgroundColor:'#e2efe9',borderRadius:12,alignSelf:'flex-start'},
  card:{backgroundColor:'white',borderRadius:18,padding:16,gap:15},
  line:{borderTopWidth:1,borderColor:'#eee8dc',paddingTop:12,gap:5},
  input:{borderWidth:1,borderColor:'#d6dcd7',borderRadius:11,padding:12,fontSize:16,color:'#103936'},
  button:{backgroundColor:'#103936',borderRadius:12,padding:16,alignItems:'center'}
});
