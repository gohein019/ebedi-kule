// Özgün piksel kalıpları. Harfler çizgi, gölge, gövde, ışık ve göz paletini seçer.
import { hex, shade } from '../core/math.js';

const ART = {
  humanoid: [
    '   XX     XX', '   XHXXXXXHX', '   XSLLLLSSX', '  XXSMMLMMSXX', '  XMSXESEXSMX', '   XXMMMMSXX',
    '    XSDDSX', '   XSSHHSSX', '  XSMDLLDMSX', '  XMMDSDMMMX', '   XXMDDMXX', '    XSHHSX', '    XSSSSX',
  ],
  skeleton: [
    '     XXXXX', '    XHLLLSX', '    XLLSLLX', '    XEXXXEX', '     XLDLX', '     XHLHX',
    '   XX XDX XX', '  XLXXXXXXSLX', '  XH XLXLX HX', '  XS XLLLX SX', '  XX  XDX  XX', '    XXLXLXX', '    XHXXXHX',
  ],
  blob: [
    '       XXXX', '     XXHLLSX', '   XXLHLLLMSXX', '  XHLLLLMMMMSX', ' XLLHLMMMMMMMSX', ' XLMMMEMMMEMMSX',
    'XHMSSMMMDMMSSMSX', 'XMSSSSMSSSSSSMSX', ' XSSMMMMMMMMSSX', '  XXXXXXXXXXXX',
  ],
  quad: [
    '   XX       XX  XX', '   XMX     XHLXXHX', '   XMMXXXXXMMMMMSX', '  XXSHHLMMMMMLMEMSX', ' XXSMMLMMMSSSMMMLLX',
    'XSSMMMSSMMMMMXXDDX', ' XXSSMMMMMSSSX XX', '   XXSSSSSSSX', '    XX XXX XX',
  ],
  spider: [
    '      XXXXXX', '    XXHLLLMSXX', '   XMLLLLMMMMSX', '  XMMMLMMMSSMSX', '  XMSMMMMMSSSSX',
    '   XMMMSXXSSSX', '    XXMSEEEMX', '      XEXXEX', '      XX  XX',
  ],
  imp: [
    ' XX   XX   XX   XX', ' XMX  XHXXXHX  XMX', ' XLMXXXLMMLXXXXMSX', ' XMMMSXMLEMLXSSMSX',
    '  XLMXXMMDMMXMSMX', '   XMX XSHSX XMX', '    X XMMLMSX X', '     XSMHHMSX', '     XXSMMSXX', '       XSSX',
  ],
  golem: [
    '      XXXXXXX', '    XXHHLLLSSX', '    XLMMMMSMSX', '    XSEXXEXMSX', '   XXMSDSSSXXX', ' XXXLLXXXXLHLLXX',
    'XHHLLMMSMLMMMLLSX', 'XLMMSXSMEEMMSSMSX', 'XMSSSXSMEDMMSMSMX', ' XSSXXMSDMSSXXSSX', 'XXXX XSSMMSSX XXX', '     XXSSSSXX',
  ],
  wraith: [
    '      XXXX', '    XXHLLSX', '   XHLLMMMSX', '  XLLMXXXXMSX', '  XLMXEXEXMSX', '   XMSXDXSXX',
    '   XMMXXXXMSX', '  XLLMSDHMSMSX', ' XLMXMSHDMSSMSX', ' XX XMSSDMX XX', '   XMSMSMSX', '  XMSX XSSMX', '  XX    XX X',
  ],
};
const frames = new Map();
const ink = '#282032';

function paint(shape, color, boss, pose, flash, look) {
  const canvas = document.createElement('canvas');
  canvas.width = 32; canvas.height = 28;
  const c = canvas.getContext('2d');
  const palette = { X: ink, S: shade(color,-.42), M: hex(color), L: shade(color,.27),
    H: shade(color,.56), E: boss ? '#fed17c' : '#efc7a4', D: '#9c755d' };
  const pixels = (tone,x,y,w=1,h=1) => {
    c.fillStyle = flash && tone !== 'X' ? '#fff5dc' : palette[tone] || tone;
    c.fillRect(x,y,w,h);
  };
  const art = ART[shape] || ART.humanoid;
  const width = Math.max(...art.map(line => line.length));
  const stride = pose === 'walk' ? 2 : 0, lunge = pose === 'attack' ? 2 : 0;
  const floating = shape === 'wraith' || shape === 'imp';
  const foot = floating ? 22 : shape === 'blob' ? 25 : 21;
  const by = foot - art.length + (pose === 'idle2' ? 1 : 0) - (floating && stride ? 2 : 0);
  const bx = Math.floor((32-width)/2) + lunge;
  if (shape === 'spider') {
    for (let i=0; i<4; i++) for (const side of [-1,1]) {
      const x = 15 + side*(5+i), y=by+2+i;
      pixels('X',x+(side<0?-4:0),y,5,2);
      pixels('S',x+side*4,y+1,2,5);
      pixels('X',x+side*(5+(i%2 ? stride : 0)),y+5,2,3);
    }
  } else if (!floating && shape !== 'blob') {
    const legs = shape === 'quad' ? [-6,-3,3,6] : [-3,3];
    legs.forEach((x,i)=>{
      const step=(i%2 ? stride : -stride);
      pixels('X',15+x,foot-1,3,5+step);
      pixels('S',16+x,foot-1,1,3+step);
      pixels('L',15+x,foot+2+step,2);
    });
  }
  art.forEach((line,y)=>[...line].forEach((tone,x)=>{
    if (tone!==' ') pixels(tone,bx+x,by+y);
  }));
  if (shape === 'humanoid' || shape === 'skeleton') {
    const x=bx+width, y=by+6;
    if (look.weapon==='bow') {
      pixels('H',x,y,1,6); pixels('S',x+1,y+1,1,4); pixels('D',x-1,y+3,3);
    } else if (look.weapon==='staff') {
      pixels('D',x,y-1,1,10); pixels('E',x-1,y-2,3,3);
    } else if (pose==='attack') {
      pixels('X',x-1,y+2,7,3); pixels('H',x,y+2,6); pixels('D',x,y+1,1,4);
    } else {
      pixels('X',x,y-2,2,9); pixels('H',x,y-2,1,6); pixels('D',x-1,y+4,4);
    }
  }
  if (boss) {
    const top=by-1;
    pixels('D',12+lunge,top,8,2);
    for (const x of [12,15,18]) pixels('E',x+lunge,top-2,2,3);
    if (shape==='quad') {
      for(let i=0;i<4;i++) pixels('L',bx+3+i*2,by+2-i,3,2+i);
    }
  }
  if (pose==='attack' && shape!=='humanoid' && shape!=='skeleton') {
    pixels('H',bx+width-2,by+art.length-5,4,2);
    pixels('E',bx+width+2,by+art.length-6,2,1);
  }
  return canvas;
}

export function drawPixelEnemy(ctx,r,e,time) {
  const pose = e.attackAnim>.15 || e.casting>.12 ? 'attack'
    : e.moving ? (Math.sin(e.walkPhase || 0)>0 ? 'walk' : 'idle')
      : (Math.floor(time*2+(e.id || 0))%2 ? 'idle2' : 'idle');
  const color=e.color ?? 0x807796, flash=e.flash>.05, look=e.look || {};
  const key=[e.shape,color,+!!e.isBoss,look.weapon,pose,+flash].join('/');
  let sprite=frames.get(key);
  if (!sprite) {
    if (frames.size >= 420) frames.delete(frames.keys().next().value);
    frames.set(key, sprite=paint(e.shape,color,e.isBoss,pose,flash,look));
  }
  const p=r.toScreen(e.x,e.z,e.lift || 0), pixel=r.S*(e.scale || 1)/14;
  r.groundCircle(e.x,e.z,e.radius || .52,'#20172868');
  ctx.save();
  ctx.translate(Math.round(p.x),Math.round(p.y));
  ctx.scale(Math.cos(e.facing || 0)>=0 ? 1 : -1,1);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(sprite,-16*pixel,-25*pixel,32*pixel,28*pixel);
  ctx.restore();
}
