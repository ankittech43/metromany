import React from 'react';
import {View, Text, StyleSheet, useWindowDimensions} from 'react-native';
import type {calculate} from './kundli';

type Report = ReturnType<typeof calculate>;
const centers = [[50,25],[25,9],[9,25],[25,50],[9,75],[25,91],[50,75],[75,91],[91,75],[75,50],[91,25],[75,9]];
const signs = 'Mesh Vrishabh Mithun Kark Singh Kanya Tula Vrishchik Dhanu Makar Kumbh Meen'.split(' ');
const rulers = 'Mangal Shukra Budh Chandra Surya Budh Shukra Mangal Guru Shani Shani Guru'.split(' ');
const short = 'Su Ch Ma Bu Gu Sh Sa Ra Ke'.split(' ');
const accents = [
  'apni pehchaan aur personal choices','parivaar ke sanskaar aur paison ki planning','baatcheet aur apni taraf se pahal',
  'ghar ka mahaul aur emotional security','creativity, padhai aur prem','daily routine aur zimmedariyon ka bantwara',
  'partnership aur aapsi samjhaute','bharosa aur shared savings','jeevan ke usool aur seekhne ki ichchha',
  'career aur public life','doston, network aur lambe samay ke goals','personal space, kharch aur aaraam'
];
const topics = [
  [1,'Lagnesh','Aapka nazariya'],[7,'Saptamesh','Vivah aur saajhedari'],[2,'Dwitesh','Parivaar aur dhan'],
  [4,'Chaturthesh','Ghar aur sukoon'],[10,'Dashamesh','Kaam aur career']
] as const;

export function Patrika({report}:{report:Report}) {
  const {width}=useWindowDimensions();
  const size=Math.min(width-72,410);
  return <View style={p.page}>
    <Text style={p.ornament}>✦   श्री गणेशाय नमः   ✦</Text>
    <Text style={p.title}>Janam Lagna Kundli</Text>
    <Text style={p.note}>D1  ·  Uttar Bharatiya shaili</Text>
    <View accessible accessibilityLabel="Lagna kundli. Grahon ki poori list chart ke neeche hai." style={{width:size,height:size,borderWidth:1.5,borderColor:'#994a32',alignSelf:'center',overflow:'hidden'}}>
      {['45deg','-45deg'].map(rotate=><View key={rotate} style={{position:'absolute',top:'50%',left:'-21%',width:'142%',height:1,backgroundColor:'#b77048',transform:[{rotate}]}}/>)}
      <View style={{position:'absolute',left:'14.65%',top:'14.65%',width:'70.7%',height:'70.7%',borderWidth:1,borderColor:'#b77048',transform:[{rotate:'45deg'}]}}/>
      {centers.map(([x,y],i)=>{
        const planets=report.rows.flatMap((r,j)=>r.house===i+1?[short[j]]:[]);
        return <View key={i} style={{position:'absolute',left:(size-3)*x/100-size*.12,top:(size-3)*y/100-size*.055,width:size*.24,height:size*.11,justifyContent:'center',alignItems:'center'}}>
          <Text allowFontScaling={false} style={{color:'#994a32',fontSize:size*.038,fontWeight:'700'}}>{signs.indexOf(report.houses[i])+1}</Text>
          {!!planets.length && <Text allowFontScaling={false} style={{color:'#452818',fontWeight:'700',fontSize:size*.036}}>{planets.length>2?planets[0]+' +'+(planets.length-1):planets.join(' ')}</Text>}
        </View>;
      })}
    </View>
    <Text style={p.body}>Upar beech ka khana pehla bhav hai. Wahan se baayi taraf ginte hain. Ank rashi ka number hai, jaise 1 Mesh aur 12 Meen.</Text>
    <Text style={p.note}>{report.rows.map((r,i)=>short[i]+' = '+r.name).join('   ·   ')}</Text>
    <Text style={p.title}>Bhav aur unke swami</Text>
    <Text style={p.body}>Har bhav ki rashi ka ek swami grah hota hai. Uski jagah se jyotish mein do vishayon ka sambandh padha jaata hai.</Text>
    {topics.map(([n,title,topic])=>{
      const sign=report.houses[n-1];
      const lord=report.rows.find(r=>r.name===rulers[signs.indexOf(sign)])!;
      const together=report.rows.filter(r=>r.house===lord.house && r.name!==lord.name).map(r=>r.name);
      return <View key={title} style={p.block}>
        <Text style={p.sub}>{topic}</Text>
        <Text style={p.note}>Bhav {n} · {sign} · {title} {lord.name}</Text>
        <Text style={p.body}>{lord.name} {lord.sign} rashi mein {lord.degree} par, bhav {lord.house} mein hai. {lord.house===n?'Swami apne hi bhav mein hai.':('Isliye is vishay ko '+accents[lord.house-1]+' se jodkar dekha jaata hai.')}{together.length?' Isi bhav mein '+together.join(', ')+' bhi hain.':''}</Text>
      </View>;
    })}
  </View>;
}

const p=StyleSheet.create({
  page:{backgroundColor:'#fff6df',borderWidth:1.5,borderColor:'#c59651',borderRadius:16,padding:15,gap:12},
  ornament:{color:'#984226',textAlign:'center',fontWeight:'700',fontSize:15},
  title:{color:'#752f20',textAlign:'center',fontFamily:'serif',fontWeight:'700',fontSize:22},
  sub:{color:'#752f20',fontWeight:'700',fontSize:17},
  note:{color:'#86552b',fontSize:13,lineHeight:20},
  body:{color:'#503629',fontSize:14,lineHeight:22},
  block:{gap:5,paddingTop:12,borderTopColor:'#debf88',borderTopWidth:1}
});
