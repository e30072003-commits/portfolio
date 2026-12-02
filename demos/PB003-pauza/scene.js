window.PauzaScene={
 point(x,y,z=0){return[480+(x-y)*31,75+(x+y)*17-z*18]},
 svg(){const P=this.point,pt=(x,y,z=0)=>P(x,y,z).join(','),poly=(coords,fill,extra='')=>`<polygon points="${coords.map(a=>pt(...a)).join(' ')}" fill="${fill}" ${extra}/>`;let s='<svg preserveAspectRatio="none" viewBox="0 0 1000 560" role="img" aria-label="Авторская изометрическая схема вымышленного района: дома, дворы, деревья и река"><title>Район для шести небольших историй</title>';
 s+=poly([[-1,-1,-.3],[13,-1,-.3],[13,11,-.3],[-1,11,-.3]],'#D8E0D6');s+=poly([[-1,-1],[13,-1],[13,11],[-1,11]],'#E7ECE4');
 s+=poly([[-1,8],[13,8],[13,11],[-1,11]],'#A4C6D2');
 for(let j=0;j<7;j++){const z=j*.42+8.15;s+=`<path d="M${P(-.8,z)} L${P(12.8,z)}" fill="none" stroke="#BED8DE" stroke-width="1.5"/>`;}
 s+=poly([[5,-1],[6.35,-1],[6.35,8],[5,8]],'#CDD7CB');s+=poly([[-1,4],[13,4],[13,5.15],[-1,5.15]],'#CDD7CB');
 s+=poly([[3.5,7.8],[4.35,7.8],[4.35,11],[3.5,11]],'#D8D6C5');s+=poly([[8.6,7],[9.5,7],[9.5,8],[8.6,8]],'#D8D6C5');
 let cells=[];for(let x=0;x<12;x++)for(let y=0;y<8;y++)if(!(x>=5&&x<=6)&&y!==4&&!(x===9&&y===7)&&!(x===7&&y===3))cells.push({x,y});cells.sort((a,b)=>a.x+a.y-b.x-b.y);
 for(const{x,y}of cells){const park=x<4&&y<4||x<3&&y>4,plaza=x>8&&y<3;if(park){const q=P(x+.5,y+.5);s+=`<ellipse cx="${q[0]+8}" cy="${q[1]+3}" rx="19" ry="8" fill="#C4D1C1"/><path d="M${q[0]},${q[1]}v-30" stroke="#798E78" stroke-width="3"/><circle cx="${q[0]}" cy="${q[1]-31}" r="${15+(x+y)%4}" fill="${(x+y)%2?'#90AF98':'#AAC4A4'}"/>`;continue;}if(plaza)continue;const z=1.1+((x*3+y*7)%5)*.37,a=x+.13,b=y+.13,c=x+.82,d=y+.82;s+=poly([[a,b],[a,d],[a,d,z],[a,b,z]],'#B7C3B5');s+=poly([[a,d],[c,d],[c,d,z],[a,d,z]],'#C9D0C2');s+=poly([[a,b,z],[c,b,z],[c,d,z],[a,d,z]],(x+y)%3===0?'#D8C3AC':'#EEF0E3');for(let k=.4;k<z-.2;k+=.5){const q=P(a+.04,d+.005,k);s+=`<path d="M${q[0]+4},${q[1]}l13,-7" stroke="#78908B" stroke-width="2" opacity=".65"/>`;}}
 for(let step=0;step<5;step++){const yy=7.05+step*.18;s+=poly([[8.65,yy],[9.5,yy],[9.5,yy+.09],[8.65,yy+.09]],step%2?'#E7D8C0':'#CEBDA5');}
 s+=poly([[-.15,4.85],[.8,4.85],[.8,5.1],[-.15,5.1]],'#A77C58');s+=poly([[-.15,4.85,.2],[.8,4.85,.2],[.8,5.1,.2],[-.15,5.1,.2]],'#C7A47E');
 s+=`<g fill="#203B36" font-family="Arial" font-size="13"><text x="792" y="484" transform="rotate(-29 792 484)">Вода</text><text x="175" y="109">Дворы</text></g><g stroke="#203B36" fill="none" stroke-width="1.2"><path d="M908 60v-28m-5 9 5-9 5 9"/></g><text x="899" y="80" font-family="Arial" font-size="12" fill="#203B36">С</text></svg>`;return s;}
};
