function createProductArtwork(product) {
  const canvas=document.createElement('canvas');canvas.width=180;canvas.height=150;
  const c=canvas.getContext('2d');
  if(!c)return '';
  const colors={A:['#ecf6df','#dceacb'],B:['#f7efe0','#eee0c7'],C:['#e8f3fa','#d7e8f1'],D:['#edf1f8','#dfe7ef']};
  const bg=c.createLinearGradient(0,0,180,150);bg.addColorStop(0,colors[product.zoneId][0]);bg.addColorStop(1,colors[product.zoneId][1]);c.fillStyle=bg;c.fillRect(0,0,180,150);
  function ellipse(x,y,rx,ry,color,angle=0){c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fillStyle=color;c.fill();}
  function round(x,y,w,h,r,paint){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else {c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}c.fillStyle=paint;c.fill();}
  function gradient(x,y,w,h,a,b){const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;}
  function poly(points,color){c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.closePath();c.fillStyle=color;c.fill();}
  function stroke(color,width,draw){c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';draw();c.stroke();}
  function caption(label,x,y,width=90,color='#253b31',size=13){c.textAlign='center';c.textBaseline='middle';c.font='800 '+size+'px system-ui, sans-serif';c.fillStyle=color;c.fillText(label,x,y,width);}
  function fruit(x,y,r,light,dark){const g=c.createRadialGradient(x-r*.38,y-r*.45,2,x,y,r);g.addColorStop(0,light);g.addColorStop(1,dark);ellipse(x,y,r,r*.95,g);ellipse(x-r*.28,y-r*.38,r*.18,r*.11,'#ffffff35',-.6);}
  function leaf(x,y,length=17,angle=-.3){ellipse(x,y,length*0.62,length*.25,'#3d783c',angle);}
  function packageBox(label,a,b,accent){
    poly([[54,32],[122,32],[136,45],[136,119],[122,130],[54,130]],b);
    round(40,32,82,98,4,gradient(40,32,82,98,a,b));
    poly([[122,32],[136,45],[136,119],[122,130]],accent);
    round(47,47,68,38,4,'#ffffffdf');caption(label,81,65,62,accent,14);
    round(53,92,56,23,4,'#ffffff6b');for(let i=0;i<5;i++)ellipse(62+i*9,103,3,8,accent,.5);
  }
  function pouch(label,a,b,grain){
    poly([[53,30],[126,30],[126,42],[133,119],[122,130],[55,130],[47,119],[53,42]],gradient(46,25,85,100,a,b));
    round(52,30,76,10,3,b);round(56,49,66,32,5,'#fffdf6');caption(label,89,65,60,b,14);
    round(58,87,62,32,5,'#f8e4b9');
    for(let i=0;i<24;i++)ellipse(63+(i*13%53),93+(i*7%21),3.1,1.8,grain,(i%3)*.6);
  }
  function cup(label,a,b){
    ellipse(90,118,40,10,'#183c2c18');
    poly([[49,51],[131,51],[120,119],[60,119]],gradient(49,49,82,76,a,b));
    ellipse(90,51,45,11,'#f7fbfc');round(46,43,88,10,5,b);
    round(60,70,60,29,5,'#ffffffd9');caption(label,90,84,57,b,12);
  }
  function bottle(label,body,shade,cap){
    round(77,24,26,19,4,cap);round(80,39,20,20,3,shade);
    c.beginPath();c.moveTo(80,49);c.bezierCurveTo(79,58,57,61,55,75);c.lineTo(55,119);c.quadraticCurveTo(55,130,66,130);c.lineTo(114,130);c.quadraticCurveTo(125,130,125,119);c.lineTo(125,75);c.bezierCurveTo(123,61,101,58,100,49);c.closePath();
    c.fillStyle=gradient(55,60,70,65,body,shade);c.fill();
    round(61,81,58,30,6,'#fffef5e8');caption(label,90,96,55,shade,12);
    round(60,71,6,36,3,'#ffffff40');
  }
  ellipse(90,130,58,7,'#153f281c');
  switch(product.id){
    case 'bananas':
      for(let i=0;i<3;i++){
        const k=i*9;
        const shape=()=>{c.moveTo(52+k,42+i*2);c.bezierCurveTo(56+k,111-i*3,111+k,130-i*10,136+i*2,74-i*8);};
        stroke('#b17e22',18,shape);stroke(gradient(50,40,90,75,'#fff29a','#e9ab28'),14,shape);
      }
      round(52,31,16,21,4,'#6c8c3e');break;
    case 'apples':
      fruit(67,91,32,'#f88c76','#bd302f');fruit(112,91,30,'#f65f59','#a92230');
      stroke('#644529',4,()=>{c.moveTo(67,65);c.lineTo(72,49);c.moveTo(111,64);c.lineTo(109,48);});leaf(82,53,22,-.5);leaf(121,53);break;
    case 'cucumber':
      c.save();c.translate(85,80);c.rotate(-.52);round(-54,-17,108,34,17,gradient(-54,-17,108,34,'#6aa14a','#2f633a'));
      for(let i=0;i<8;i++)round(-46+i*11,-8,4,16,2,'#b0d18b44');c.restore();
      ellipse(115,107,24,12,'#38703a',-.2);ellipse(115,105,21,10,'#dcebb9',-.2);for(let i=0;i<5;i++)ellipse(103+i*6,105,2,3,'#91ad54');break;
    case 'tomatoes':
      fruit(66,92,30,'#ff9476','#be3029');fruit(112,82,33,'#ff8265','#bc2824');
      for(const p of [[66,65],[112,53]]){const [x,y]=p;poly([[x-20,y+6],[x-6,y],[x,y-12],[x+4,y],[x+19,y+6],[x+5,y+7],[x,y+15],[x-3,y+6]],'#397340');}break;
    case 'oranges':
      fruit(62,90,29,'#ffc465','#e47d1a');fruit(111,85,33,'#ffbb53','#d86e13');leaf(113,48,25,-.5);ellipse(63,60,4,3,'#5c7e40');break;
    case 'pasta': packageBox('PASTA','#f7d875','#e19c27','#a26722');break;
    case 'rice': pouch('RICE','#e9dfc1','#596c42','#fff7de');break;
    case 'oats': packageBox('OATS','#d5bd91','#a98a59','#6a4c29');break;
    case 'lentils': pouch('LENTILS','#f3d398','#b96338','#da7b45');break;
    case 'olive-oil': bottle('OLIVE OIL','#b9a84d','#697a34','#31462a');break;
    case 'milk':
      round(50,46,73,85,4,gradient(50,46,73,85,'#ffffff','#b9d5e7'));poly([[50,46],[71,25],[107,25],[123,46]],'#f2f9ff');poly([[123,46],[139,40],[139,112],[123,131]],'#9cbacc');poly([[71,25],[107,25],[124,39],[139,40],[123,46]],'#789bb5');round(58,72,57,45,4,'#4d86ac');caption('MILK',86,93,52,'#fff',16);break;
    case 'yogurt': cup('YOGURT','#ffffff','#709fb7');break;
    case 'cheese':
      poly([[37,82],[111,37],[146,76],[72,118]],gradient(35,40,100,80,'#ffe19b','#e1a344'));
      poly([[37,82],[72,118],[72,131],[37,99]],'#d39c38');poly([[72,118],[146,76],[146,93],[72,131]],'#c58b28');
      for(const [x,y,r] of [[68,75,5],[97,69,7],[119,80,5],[84,96,5]])ellipse(x,y,r,r*.55,'#c08b36');break;
    case 'butter':
      poly([[42,64],[116,45],[139,64],[64,83]],'#fff5c7');poly([[64,83],[139,64],[139,113],[64,132]],gradient(64,83,75,49,'#ffdb76','#c99b31'));poly([[42,64],[64,83],[64,132],[42,112]],'#e3b943');caption('BUTTER',101,100,69,'#6a4d17',12);break;
    case 'labneh': cup('LABNEH','#f2f7ff','#557eae');break;
    case 'tissues':
      poly([[37,88],[112,68],[144,88],[66,108]],'#b0d0e3');poly([[37,88],[66,108],[66,130],[37,110]],'#7babc6');poly([[66,108],[144,88],[144,111],[66,130]],'#83b7d1');
      poly([[68,85],[76,48],[97,64],[114,43],[119,82],[94,96]],'#fffdf9');caption('TISSUES',106,112,60,'#244c62',10);break;
    case 'dish-soap': bottle('DISH SOAP','#b7d46b','#4f8e53','#2c6c42');break;
    case 'laundry-detergent':
      bottle('LAUNDRY','#86bfea','#356dba','#1d518e');round(102,61,19,30,8,'#e6eff7');break;
    case 'sponges':
      for(let i=2;i>=0;i--){const y=65+i*21;round(44+i*5,y,89,24,6,gradient(44,y,89,24,'#f9df61','#dca72e'));round(44+i*5,y,89,7,3,'#497b52');}break;
    case 'paper-towels':
      for(const x of [66,112]){round(x-25,43,50,83,13,gradient(x-25,43,50,83,'#ffffff','#bfcdd2'));ellipse(x,43,25,10,'#f9fafb');ellipse(x,43,8,4,'#a6b4ba');for(let y=57;y<124;y+=11)stroke('#dde4e7',.65,()=>{c.moveTo(x-20,y);c.lineTo(x+20,y);});}break;
    default: packageBox('PRODUCT','#f0f4e9','#85a98e','#4d7354');
  }
  return canvas.toDataURL('image/png');
}
