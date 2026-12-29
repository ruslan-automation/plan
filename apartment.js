const assets={"desk": "assets/desk.webp?v=96d0b1c8ae", "materials": "assets/materials.webp?v=3177236412", "city": "assets/city.webp?v=5be414cba8", "sunset": "assets/sunset.webp?v=c3ff427ac7", "night": "assets/night.webp?v=741afad8b7"};
const T=THREE,PI=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),geoCache=new Map(),paint=new Map();
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(x,y,t)=>x+(y-x)*t,prog=(a,b,t)=>clamp((t-a)/(b-a)),smooth=(a,b,t)=>{let u=prog(a,b,t);return u*u*(3-2*u)};
let seed=48391;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let scene,cam,rend,world,table,ink,ground,backdrop,roof,photo,shade,slab,sun,sketch,mask,softShadow,cityImg,wood,fabric,marble,boards,slate,projector;
let anim=[],walls=[],pops=[],lights=[];
function group(g,x=0,y=0,z=0,rot=0){let a=new T.Group();a.position.set(x,y,z);a.rotation.y=rot;g.add(a);return a}
function flat(c){return new T.MeshBasicMaterial(typeof c==='number'?{color:c}:c)}
function std(c){if(c.isMaterial)return c;if(!paint.has(c))paint.set(c,new T.MeshStandardMaterial({color:c,roughness:.86}));return paint.get(c)}
function mesh(g,geometry,x,y,z,c){let a=new T.Mesh(geometry,std(c));a.castShadow=!a.material.isMeshBasicMaterial;a.receiveShadow=a.castShadow;a.position.set(x,y,z);g.add(a);return a}
function tile(w,h,f){let can=document.createElement('canvas');can.width=w;can.height=h;f(can.getContext('2d'),w,h);return can}
function tex(img){let m=new T.CanvasTexture(img);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;m.wrapT=m.wrapS=T.RepeatWrapping;return m}
function surface(img,nx=1,ny=1,col=0xffffff){let map=tex(img);map.repeat.set(nx,ny);return new T.MeshStandardMaterial({map,color:col,roughness:.86})}
function plane(g,x,y,z,w,h,m,axis=-PI/2){let a=mesh(g,new T.PlaneGeometry(w,h),x,y,z,m);a.rotation.x=axis;a.castShadow=false;return a}
function ao(g,x,z,w,d,opacity=.55,Y=.005){let a=plane(g,x,Y,z,w*1.65,d*1.65,flat({map:softShadow,color:0x321500,depthWrite:false,transparent:true,opacity}));a.renderOrder=2;return a}
function pop(x,z,t,rot=0,base=0,dur=.5){let g=group(world,x,base,z,rot);pops.push({g,t,dur});return g}
function textures(at){
 let crop=(x,y)=>tile(880,880,(c,w,h)=>c.drawImage(at,x*at.width*.5+7,y*at.height*.5+7,at.width*.5-14,at.height*.5-14,0,0,w,h));
 let walnut=crop(0,0),trav=crop(1,0),wool=crop(1,1);
 wood=surface(walnut,1,1,0xf6d8b8);marble=surface(trav,1,1);fabric=surface(wool,5,5);
 softShadow=tex(tile(128,128,c=>{let s=c.createRadialGradient(64,64,1,64,64,64);s.addColorStop(0,'#fff');s.addColorStop(.42,'#ffffffaa');s.addColorStop(.7,'#ffffff35');s.addColorStop(1,'#ffffff00');c.fillStyle=s;c.fillRect(0,0,128,128)}));
 const parquet=tile(2048,2048,(c,w,h)=>{
 c.fillStyle='#956d51';c.fillRect(0,0,w,h);let dw=2048/40; 
 for(let i=0;i<40;i++){let b=-rnd()*350;for(let j=0;j<7;j++){
 let l=336+rnd()*145;
 c.fillStyle='hsl('+(28+5*rnd())+',42%,'+(59+rnd()*12)+'%)';c.fillRect(dw*i+1,b+1,dw-1.6,l-1.7);
 c.globalCompositeOperation="soft-light";c.globalAlpha=.72;c.drawImage(walnut,rnd()*500,rnd()*145,115,725,dw*i,b,dw,l);c.globalAlpha=1;c.globalCompositeOperation='source-over';b+=l}}});
 boards=surface(parquet);
 slate=surface(tile(768,768,(c,w,h)=>{for(let x=0;x<4;x++)for(let y=0;y<4;y++)c.drawImage(trav,x*182,y*164,154,166,x*192+1,y*192+1,190,190)}),1,1,0xccc6c0)
}


function geom(key,make){if(!geoCache.has(key))geoCache.set(key,make());return geoCache.get(key)}
function rounded(w,h,d,r,k=4){
 let a=new T.BoxGeometry(w,h,d,k*2+1,k*2+1,k*2+1),A=a.attributes.position,D=a.attributes.normal;
 let size=V(w,h,d).multiplyScalar(.5),core=size.clone().subScalar(r),v=V(),base=V();
 for(let i=0;i<A.count;i++){
  v.fromBufferAttribute(A,i);
  for(let j of ['x','y','z']){
   let f=v[j]/size[j];v[j]=Math.sign(f)*(core[j]+r*clamp((Math.abs(f)*(2*k+1)-1)/(2*k)));
   base[j]=clamp(v[j],-core[j],core[j]);
  }
  let n=v.sub(base).normalize().clone();v.copy(n).multiplyScalar(r).add(base);A.setXYZ(i,v.x,v.y,v.z);D.setXYZ(i,n.x,n.y,n.z);
 }return a;
}
function box(g,x,y,z,w,h,d,c,m=0,r=0,k=3){r=Math.min(r,.499*Math.min(w,h,d));return mesh(g,geom('b'+[w,h,d,r,k],()=>r?rounded(w,h,d,r,k):new T.BoxGeometry(w,h,d)),x,y,z,c,m)}
function cyl(g,x,y,z,r,h,c,m=0,r0=r,count=36){return mesh(g,geom('c'+[r,h,r0,count],()=>new T.CylinderGeometry(r,r0,h,count)),x,y,z,c,m)}
function egg(g,x,y,z,rx,ry,rz,c,m=0,k=18){const a=mesh(g,geom('s'+k,()=>new T.SphereGeometry(1,k,Math.max(4,k/2))),x,y,z,c,m);a.scale.set(rx,ry,rz);return a}
function rod(g,a,b,r,c,m=0,r0=r,k=10){let d=V(...b).sub(V(...a)),o=cyl(g,...V(...a).addScaledVector(d,.5).toArray(),r,d.length(),c,m,r0,k);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
function line(g,points,r,c,m=0,k=16){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),k,r,8),0,0,0,c,m)}
function lathe(g,x,y,z,profile,c,m,sz=1){let o=mesh(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),64),x,y,z,c,m);o.scale.setScalar(sz);return o}
function bowl(g,x,y,z,c,m,sz=1){return lathe(g,x,y,z,[[0,0],[.083,0],[.105,.015],[.154,.039],[.191,.072],[.204,.096],[.201,.102],[.194,.101],[.178,.082],[.148,.057],[.112,.045],[.07,.041],[0,.04]],c,m,sz)}
// Soft upholstery with broad curved shoulders and piping
function soft(g,x,y,z,w,h,d,c,m=5,f=.48){
 const a=geom('soft'+[w,h,d,f],()=>{
  const a=new T.SphereGeometry(1,56,32),at=a.attributes.position,pow=(v,b)=>Math.sign(v)*Math.pow(Math.abs(v)<1e-6?0:Math.abs(v),b);
  for(let i=0;i<at.count;i++){
   let t=(1-at.getY(i)),u=Math.atan2(at.getZ(i),at.getX(i)),dy=at.getY(i),rr=pow(Math.sqrt(Math.max(0,1-dy*dy)),f);
   at.setXYZ(i,w*.5*rr*pow(Math.cos(u),f),h*.5*pow(dy,f),d*.5*rr*pow(Math.sin(u),f));
  }a.computeVertexNormals();return a;
 });
 return mesh(g,a,x,y,z,c,m)
}

// Handmade single-line plan, in centimetres on a small square grid.
function drawing(c){
 let n=28171,R=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296),jitter=s=>s*(R()-.5);
 c.strokeStyle='#12357d';c.lineJoin=c.lineCap='round';

 // Each stroke has its own tilt, speed, pressure and curved path.
 function pen(pts,w=.022,force=1){
    const tr=c.getTransform(), map=([x,y])=>[(tr.a*x+tr.c*y+tr.e-1024)/204.8,(tr.b*x+tr.d*y+tr.f-1024)/204.8];
    let A=pts.map(map),length=0;
    for(let i=1;i<A.length;i++)length+=Math.hypot(A[i][0]-A[i-1][0],A[i][1]-A[i-1][1]);
    let seed=R()*10,weight=.93+jitter(.33),len=0,write=0,phase=R()*PI*2,last;
    const thickness=w*Math.hypot(tr.a,tr.b)/204.8;
    c.save();c.setTransform(204.8,0,0,204.8,1024,1024);
    let bases=['#073785','#143680','#0c3286','#192c76','#102663'];c.strokeStyle=bases[Math.floor(R()*5)];
    function mark(x,y){
      // A few long, broad deviations shared by strokes on the same side of the sketch.
      let X=x+.023*y+.014*x*y*.49+.049*Math.sin(1.09*y+.53*x)+.021*Math.sin(2.784*y-.53*x+.31);
      let Y=y+.028*x-.007*x*y+.045*Math.sin(x*1.35+y*.69+1.3)+.016*Math.sin(x*3.59+y*.72);
      let f=len/(length||1);
      let pressure=clamp(.83+.19*Math.sin(phase+len*6.8)+.12*Math.cos(8*f+seed)+jitter(.17),.47,1.15);
      let width=(.77+.28*Math.min(1,f*9)+.09*Math.cos(phase+len*11))*(1-.38*Math.max(0,8*f-7));
      if(last){
        c.lineWidth=thickness*width*weight*pressure;
        c.globalAlpha=clamp(force*(.65+.28*pressure+jitter(.08)),.11,.98);
        c.beginPath();c.moveTo(...last);c.lineTo(X,Y);c.stroke()
      }
      last=[X,Y]
    }
    mark(...A[0]);
    for(let i=1;i<A.length;i++){
      const [x,y]=A[i-1], [xx,yy]=A[i],dx=xx-x,dy=yy-y,L=Math.hypot(dx,dy);if(!L)continue;
      let bend=jitter(Math.min(.132,.076*L)),reverse=jitter(Math.min(.06,.046*L)),steps=Math.ceil(L/.016);
      for(let j=1;j<=steps;j++){
       let u=j/steps;len+=L/steps;
       let deviation=Math.sin(Math.PI*u)*(bend+reverse*Math.cos(Math.PI*u)+.007*Math.sin(seed+len*11.8))+.0015*Math.sin(len*45.9+phase)+jitter(.0022);
       mark(x+u*dx-dy/L*deviation,y+u*dy+dx/L*deviation);
      }
    }c.restore()
 }
 function line(x,y,a,b,w=.023,num=1){
  let l=Math.hypot(a-x,b-y);if(l<.001)return;
  for(let i=0;i<num;i++){
   let m=Math.min(.16,l*.21),p=(i?R()*.38*l:jitter(m)-m*.16)/l, q=(i?1-R()*.23:1+(jitter(m*1.56)+m*.22)/l),r=Math.min(.089,.078*l);
   pen([[mix(x,a,p)+jitter(r),mix(y,b,p)+jitter(r)],[mix(x,a,q)+jitter(r),mix(y,b,q)+jitter(r)]],w*(i?.69:.99),i?.7:1)
  }}
 function circle(x,y,r,lo=0,hi=PI*2,w=.025){
    let full=hi-lo>6,pts=[],angle=full?R()*PI*2:0,len=hi-lo+(full?R()*.93-.26:0),k=R()*8,ry=1+jitter(.235),skew=jitter(.15);
    for(let i=0;i<=49;i++){
      let t=angle+lo+i*len/49,d=r*(1+.031*Math.sin(3*t+k)+.017*Math.cos(t*5+k*.37)+.006*Math.sin(t*7)+.095*(i/49-.5));
      pts.push([x+d*Math.cos(t)+skew*r*Math.sin(t),y+d*ry*Math.sin(t)])
    }
    pen(pts,w)
 }
 function rounded(x,y,w,h,r=.052,l=.024){
   let a=x+w,b=y+h;
   let d=Math.min(w,h)*.085;
   function off(){return jitter(d)}
   pen([[x+r+off(),y+off()],[a-r+off(),y+off()],[a+off(),y+.019],[a+off(),y+r],[a+off(),b-r],[a-.018,b+off()],[a-r,b+off()],[x+r,b+off()],[x+off(),b-.013],[x+off(),b-r],[x+off(),y+r],[x+.016,y+off()],[x+r+jitter(.124),y+off()]],l)
 }
 // Pen-stroked Cyrillic, plus dimension annotations
 const glyph={
 'г':[[[0,1],[.06,.08],[.64,0]]],
 'о':[[[.52,.07],[.28,.02],[.1,.2],[.02,.58],[.09,.9],[.3,.99],[.53,.88],[.67,.53],[.62,.16],[.48,.04]]],
 'с':[[[.65,.18],[.52,.04],[.28,.07],[.08,.29],[.02,.7],[.14,.93],[.41,.99],[.64,.81]]],
 'т':[[[0,.01],[.81,.02]],[[.43,.04],[.41,.97]]],
 'и':[[[.04,.02],[.03,.96],[.67,.04],[.69,1]]],
 'н':[[[.04,0],[.03,1]],[[.05,.51],[.69,.46]],[[.7,.01],[.69,1]]],
 'а':[[[0,.99],[.33,.02],[.41,.03],[.77,1]],[[.15,.62],[.64,.58]]],
 'я':[[[.68,1],[.65,.04],[.23,.06],[.06,.17],[.05,.36],[.21,.52],[.63,.53]],[[.39,.51],[.01,1]]],
 'к':[[[.02,.03],[.04,1]],[[.62,.01],[.07,.52],[.72,1]]],
 'у':[[[0,.01],[.34,.66]],[[.73,0],[.24,.93],[.06,1]]],
 'х':[[[0,.02],[.69,1]],[[.64,.01],[0,1]]],
 'п':[[[0,1],[.03,.03],[.67,.01],[.67,1]]],
 'л':[[[0,.99],[.23,.89],[.28,.04],[.73,.02],[.74,1]]],
 'ь':[[[.07,.02],[.05,1],[.44,.97],[.65,.86],[.67,.67],[.51,.51],[.08,.49]]],
 'м':[[[.02,.98],[.04,.04],[.46,.62],[.87,.01],[.91,1]]],
 '1':[[[.07,.25],[.38,.03],[.38,1]]],
 '2':[[[.03,.25],[.19,.06],[.43,.01],[.64,.13],[.61,.39],[.01,.99],[.72,.96]]],
 '3':[[[.04,.07],[.62,.04],[.27,.44],[.57,.47],[.67,.66],[.57,.87],[.31,1],[.02,.92]]],
 '4':[[[.44,.02],[.01,.68],[.76,.63]],[[.57,.32],[.55,1]]],
 '6':[[[.6,0],[.34,.14],[.12,.42],[.06,.7],[.16,.93],[.44,1],[.63,.85],[.67,.61],[.51,.47],[.34,.45],[.13,.53]]],
 '7':[[[.02,.07],[.68,.04],[.23,1]],[[.22,.55],[.61,.51]]],
 '8':[[[.44,.5],[.07,.29],[.07,.11],[.28,.01],[.55,.03],[.64,.16],[.49,.38],[.13,.66],[.06,.81],[.22,.98],[.51,.98],[.67,.82],[.64,.67],[.42,.48]]],
 ',':[[[.08,.9],[0,1.19]]],'/':[[[0,1.1],[.49,-.1]]],' ':[]};
 function label(x,y,t,k=.215,rot=-.032){
   c.save();c.translate(x,y);c.rotate(rot+jitter(.04));c.scale(k,k);
   let advances=Array.from(t,g=>g===','?.32:g===' '?.57:g==='1'?.65:g==='/'?.75:g==='м'?1.09:.94);
   let offset=-.5*advances.reduce((a,b)=>a+b,0);
   Array.from(t).forEach((g,i)=>{let baseline=jitter(.155),slant=.24+jitter(.23),h=.94+jitter(.24);
    for(let path of glyph[g])pen(path.map(([a,b])=>[offset+a+(1-b)*slant+jitter(.069),(b-1)*h+baseline+jitter(.061)]),.137);
    offset+=advances[i]+jitter(.107);
   });c.restore()
 }
 function note(x,y,k,tilt,paths){
    c.save();c.translate(x,y);c.rotate(tilt);c.scale(k,k);
    for(let path of paths){
      let pts=path.map(([x,y])=>[x-.26*y,y]);
      const curve=new T.CatmullRomCurve3(pts.map(([x,y])=>V(x,y,0)),false,'centripetal');
      pen(curve.getPoints(pts.length*5).map(p=>[p.x,p.y]),.121);
    }c.restore()
 }
 return {line,circle,pen,rounded,label,note}
}
function presentPlan(c){
 const strokes=tex(c.canvas);strokes.wrapS=strokes.wrapT=T.ClampToEdgeWrapping;
 let m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{blue:{value:strokes},progress:{value:0},amount:{value:1}},
 vertexShader:"varying vec2 coords;\n void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"uniform sampler2D blue;uniform float amount;uniform float progress;varying vec2 coords;\n float grain(vec2 q){\n  vec3 p=fract(vec3(q.xyx)*vec3(.1031,.1030,.0973));\n  p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);\n }\n void main(){\n  vec2 p=vec2(1.,-1.)*(coords-.5)*10.;\n  vec2 cell=floor(p*115.);\n  float fibre=grain(cell), nib=grain(floor(p*56.+.41));\n  vec2 d=(vec2(fibre,nib)-.5)*.006;\n  d.x+=.006*sin(p.y*6.7+p.x*1.24)+.003*cos(p.y*14.);\n  d.y+=.005*sin(p.x*8.15+p.y*1.7);\n  vec2 uv=coords+d*.1;\n  vec4 ink=texture2D(blue,uv);\n  float bleed=texture2D(blue,uv,1.58).a;\n  vec3 color=mix(vec3(.019,.046,.255),ink.rgb,.86);\n  float density=clamp(.16*bleed+.97*ink.a,0.,.99)*(.835+.12*fibre+.065*nib);\n  vec2 v=(p+d-vec2(.073,-1.709))/vec2(.747,1.685);\n  v.x-=.012*v.y;\n  float ph=atan(v.y,v.x),a=mod(ph+2.35,6.283185);\n  float b=length(v)-1.-.034*sin(ph*3.+.84)-.013*cos(ph*5.5)-.004*sin(ph*11.);\n  float r=.029+.007*cos(2.*ph-.64)+.005*sin(4.*ph)+.005*(fibre-.5);\n  float stroke=(1.-smoothstep(r-.007,r+.009,abs(b)))*smoothstep(0.,.071,a)*(1.-smoothstep(6.78*progress-.062,6.78*progress,a));\n  float over=(1.-smoothstep(.009,.025,abs(b-.038-.127*a)))*(1.-smoothstep(6.78*progress-6.351,6.78*progress-6.28,a))*smoothstep(0.,.063,a);\n  float red=max(stroke,over*.82)*(.81+.165*nib);\n  gl_FragColor=vec4(mix(color,vec3(.555,.007,.013),smoothstep(.012,.65,red)),max(density,red)*amount);\n  #include <colorspace_fragment>\n }"});
 ink=plane(scene,0,-.004,0,10,10,m);ink.renderOrder=-2;
}

const partitions=[[-3.72,-3.94,-3.72,3.94],[3.72,-3.94,3.72,3.94],
 [-3.72,-3.94,-3.37,-3.94],[.56,-3.94,1.28,-3.94],[3.12,-3.94,3.72,-3.94],
 [-3.72,3.94,-2.97,3.94],[-1.16,3.94,.39,3.94],[1.35,3.94,3.72,3.94],
 [-3.72,.66,-.83,.66],[.12,.66,.23,.66],[.23,.66,.23,3.94],
 [1.58,1.3,1.58,1.62],[1.58,2.42,1.58,3.94],[1.58,1.3,3.72,1.3]];
function makePlan(){
 // Metric centre lines drive the plan, walls and doors.
 let c=tile(2048,2048,()=>{}).getContext('2d');c.translate(1024,1024);c.scale(204.8,204.8);
 const {line:link,circle:circ,label,rounded,pen,note}=drawing(c);
 function rect(x,y,w,d,s=.023){link(x,y,x+w,y,s);link(x+w,y,x+w,y+d,s);link(x+w,y+d,x,y+d,s);link(x,y+d,x,y,s)}
 function sprig(x,y,k){
  for(let i=0;i<6;i++){let a=PI*i/3+.21*Math.sin(i*2.7),d=k*(1+.27*Math.sin(i*17));pen([[x,y],[x+d*Math.cos(a+.41)*.56,y+d*Math.sin(a+.41)*.56],[x+d*Math.cos(a),y+d*Math.sin(a)],[x+d*Math.cos(a-.37)*.68,y+d*Math.sin(a-.37)*.68],[x+.033,y-.018]],.019)}
 }
 for(let [a,b,x,z] of partitions){
   let o=a===x?.077:0,p=b===z?.079:0;
   link(a-o,b-p,x-o,z-p,.037,2);link(a+o,b+p,x+o,z+p,.029);
   let l=Math.hypot(a-x,b-z),k=0;
   for(let j=.047;j<l;j+=.105+.042*Math.sin(k*17)){
      let u=j/l,d=.047+.033*Math.cos(k++*9.4),xx=mix(a,x,u),yy=mix(b,z,u);
      if(k%13)pen([[xx-o-d,yy-p+d],[xx+o+d,yy+p-d]],.019+.005*Math.cos(k*11),.82)
   }
 }
 // Reconsidered corners and a few very light construction marks.
 pen([[-3.92,-3.84],[-3.4,-3.88],[-2.2,-3.86],[-1.95,-3.91]],.015,.53);
 pen([[-3.63,-3.78],[-3.61,-2.61],[-3.69,-1.26]],.019,.59);
 pen([[.26,.49],[.23,1.67],[.29,2.4],[.245,4.11]],.021,.76);
 pen([[3.47,1.41],[2.65,1.33],[1.41,1.33]],.018,.55);
 pen([[-3.85,4.12],[-2.76,4.04],[-2.51,4.02]],.018,.76);
 for(let [x,z,w] of [[-3.37,-3.94,3.93],[1.28,-3.94,1.84],[-2.97,3.94,1.81]]){link(x,z-.055,x+w,z-.055,.021);link(x,z+.057,x+w,z+.057,.019)}
 link(-.83,.66,-.83,1.57);circ(-.83,.66,.91,0,PI/2);link(.39,3.94,.39,3.04);circ(.39,3.94,.94,-PI/2,0);
 link(1.58,1.62,2.38,1.62);circ(1.58,1.62,.8,0,PI/2);
 // living room and kitchen
 rect(-3.55,-2.93,.36,2.26);link(-3.39,-2.57,-3.39,-1.03,.06);
 rounded(-.42,-3.12,1,2.77,.075,.031);rounded(.391,-3.05,.17,2.615);
 for(let i=0;i<3;i++)rounded(-.367,-2.91+i*.8,.71,.752,.071,.019);
 rounded(-.238,-2.9,.384,.38);rounded(-.234,-.952,.389,.395);
 circ(-1.36,-1.65,.498);circ(-1.36,-1.65,.452,1.56,5.87,.015);
 rect(-1.47,-1.634,.31,.23,.015);sprig(-1.55,-1.84,.105);
 circ(-2.51,-3.05,.454);circ(-2.51,-3.05,.328,.92,5.246);
 sprig(-2.908,-.601,.21);
 rect(3.045,-3.76,.564,4.46);for(let z=-3.27;z<.7;z+=.59)link(3.046,z,3.63,z,.013);
 rounded(3.12,-2.54,.397,.634);circ(3.36,-2.27,.048);
 for(let z of [-1.6,-1.32])for(let x of [3.18,3.44])circ(x,z,.087);
 circ(1.94,-1.7,.60);
 for(let i=0;i<4;i++){let t=i*PI/2;c.save();c.translate(1.948+Math.cos(t)*(i===2?.8:.83),-1.7+Math.sin(t)*.833);c.rotate(t+[.146,-.054,-.154,.115][i]);
 rounded(-.146,-.191,i===2?.302:.335,.377,.067,.02);link(.11,-.195,.11,.189,.019);c.restore()}
 // bedroom and bathroom
 rect(-3.58,1.41,2.12,1.78);for(let z of [1.51,2.36])rounded(-3.47,z,.392,.68,.08);link(-2.91,1.4,-2.87,3.21);link(-2.81,1.4,-2.72,3.2);
 for(let i=0;i<9;i++)link(-1.96+i*.044,1.46,-1.962+i*.044,3.125,.009);
 for(let z of [.86,3.27]){rect(-3.56,z,.46,.43);circ(-3.341,z+.208,.122)}
 rect(-.43,1.8,.52,1.93);link(-.42,1.8,.08,3.73,.014);link(-.42,3.73,.08,1.8,.014);
 rounded(1.785,2.958,1.77,.815,.117);rounded(1.874,3.052,1.578,.623,.181,.015);
 rect(3.09,1.48,.46,1.25);circ(3.32,2.19,.18);rounded(1.77,2.478,.57,.324,.108);
 sprig(1.19,1.132,.222);
 // A single width measurement and two short side notes.
 pen([[-3.84,-4.37],[-2.5,-4.35],[-1.53,-4.37],[-.7,-4.33]],.019,.86);
 pen([[.83,-4.36],[1.93,-4.38],[3.82,-4.33]],.021,.89);
 for(let x of [-3.72,3.72]){link(x,-4.54,x,-4.08,.021);link(x-.114,-4.25,x+.08,-4.45,.027)}
 label(.045,-4.241,'7,44 м',.265,.028);
 pen([[-4.18,-4.02],[-4.19,-3.35],[-4.16,-2.27]],.017,.9);
 pen([[-4.19,-.98],[-4.17,.73],[-4.19,1.71]],.021,.76);
 link(-4.18,2.96,-4.18,3.99,.018);
 for(let z of [-3.93,.66,3.95]){link(-4.32,z,-3.87,z,.02);link(-4.27,z+.104,-4.09,z-.092,.023)}
 c.save();c.rotate(-PI/2);label(1.63,-4.105,'4,6',.239,.04);label(-2.31,-4.045,'3,28',.223,-.025);c.restore();
 // Cursive words built as individual sweeps, with return strokes and joins.
 note(-2.721,.086,.306,-.052,[
 [[.11,.1],[.14,-.38],[.13,-1.21],[.23,-1.34],[.87,-1.41],[1.02,-1.37]],
 [[.83,-.614],[.55,-.51],[.37,-.135],[.51,.023],[.85,-.046],[1.02,-.419],[.93,-.62],[.76,-.55],[.97,-.41],[1.26,-.57]],
 [[1.68,-.58],[1.59,-.727],[1.267,-.54],[1.17,-.2],[1.31,-.043],[1.71,-.164],[1.96,-.62],[2,-.057],[2.31,-.62],[2.45,-.66],[2.5,-.106],[2.73,-.595],[2.91,-.6],[2.99,-.053],[3.2,-.18],[3.34,-.6],[3.32,-.13],[3.47,-.034],[3.91,-.69],[3.9,-.08],[4.18,-.21],[4.32,-.64],[4.29,-.01]],
 [[4.29,-.31],[4.82,-.367],[4.88,-.73],[4.85,-.063],[5.22,-.303],[5.58,-.635],[5.68,-.515],[5.59,-.651],[5.25,-.58],[5.11,-.23],[5.21,-.019],[5.53,-.157],[5.78,-.644],[5.78,-.061],[6.02,-.14]],
 [[6.05,-.067],[6.31,-.31],[6.72,-.336],[6.22,-.365],[6.16,-.58],[6.5,-.719],[6.73,-.678],[6.706,-.01],[7.07,-.116]]
 ]);
 note(1.013,.32,.334,-.112,[
 [[0,.13],[.041,-.42],[.024,-1.43]],
 [[.89,-1.38],[.659,-1.26],[.46,-.792],[.101,-.518],[.436,-.58],[.846,.03],[1.123,-.053]],
 [[1.108,-.7],[1.142,-.046],[1.403,-.141],[1.663,-.642],[1.727,-.16],[1.668,.357],[1.433,.755],[1.239,.648],[1.371,.393],[2.028,-.181],[2.294,-.621],[2.561,-.69]],
 [[1.973,-.664],[2.141,-.55],[2.315,-.176],[2.552,.01],[2.83,-.069],[2.91,-.73],[2.922,-.01]],
 [[2.93,-.318],[3.441,-.392],[3.464,-.691],[3.44,-.061],[3.689,-.166]],
 [[3.675,-.069],[4.01,-.33],[4.308,-.293],[3.889,-.38],[3.831,-.618],[4.059,-.701],[4.342,-.68],[4.316,.04],[4.688,-.12]]
 ]);
 note(-2.77,1.217,.25,.016,[
 [[.84,-.99],[.762,-1.21],[.412,-1.194],[.051,-.686],[.076,-.217],[.28,.031],[.65,-.041],[.895,-.332],[.939,-.674],[.91,-.002],[1.227,-.62],[1.436,-.619],[1.462,-.026],[1.718,-.22]],
 [[2.305,-.595],[2.006,-.658],[1.723,-.279],[1.737,-.013],[2.048,-.101],[2.289,-.653],[2.308,-.012],[2.561,-.109],[2.872,-.695],[3.11,-.016],[3.33,-.073],[3.482,-.678],[3.457,-.062],[3.79,-.063],[3.949,-.269],[3.793,-.385],[3.485,-.287]],
 [[3.953,-.052],[4.154,-.256],[4.208,-.641],[4.19,.01]],
 [[4.204,-.29],[4.725,-.375],[4.742,-.671],[4.75,.026],[5.012,-.092],[5.32,-.309],[5.553,-.331],[5.106,-.385],[5.12,-.659],[5.581,-.704],[5.605,-.046],[5.923,-.153]]
 ]);
 label(2.717,2.705,'с/у',.197,-.054);
 // Short hand-drawn arrow at the entry.
 pen([[.99,4.758],[.951,4.551],[.848,4.029],[.815,3.727]],.036);
 pen([[.64,4.012],[.818,3.731],[1.038,4.002]],.028);
 presentPlan(c);
}

let ivory=0xf5ebd9, honey=0xc16b3f,coal=0x30271f,gold=0xbb8744,olive=0x616644,linen=0xeed9b8,plaster=0xf8f2ea;
function plant(g,x,z,size=1,Y=0){
 let q=group(g,x,Y,z);q.scale.setScalar(size);
 cyl(q,0,.191,0,.215,.38,0xc7ab85,0,.156);cyl(q,0,.37,0,.21,.03,coal);
 for(let i=0;i<8;i++){
 let a=i*PI/4,tx=.3*Math.cos(a),tz=.3*Math.sin(a),ty=1.19+rnd()*.65;
 rod(q,[0,.36,0],[tx,ty,tz],.013,0x68411e,0,.021);
 for(let j=0;j<13;j++){
 let f=.51+j/26,b=rnd()*PI*2;let leaf=egg(q,tx*f+.101*Math.cos(b),ty*f+.14,tz*f+.101*Math.sin(b),.071,.175,.038,[0x5b692d,0x415427,0x7a843c,0x344725][j%4],0,9);
 leaf.rotation.set(.85,b,.45,'YXZ')
 }}
 ao(q,0,0,.52,.52);
}
function makeRooms(){
 slab=group(world);
 box(slab,0,-.091,0,7.63,.18,8.07,0xd1ae89,0,.028);
 plane(slab,0,.001,0,7.58,8,boards);plane(slab,2.65,.006,2.62,2.14,2.63,slate);
 shade=ao(scene,.06,.09,7.45,7.85,.56,-.006);shade.renderOrder=-3;
 for(let [x,z,u,v] of partitions){
   let g=group(world,(x+u)/2,0,(z+v)/2,x===u?PI/2:0),l=Math.hypot(u-x,v-z)+.148;
   box(g,0,1.416,0,l,2.83,.148,plaster,0,.009);
   box(g,0,.061,0,l,.122,.163,0xece1cf);
   if(x===-3.72&&z===.66&&v===.66){
    for(let i=0;i<2;i++){
     let f=group(g,i*.716-.28,1.58,.096);
     box(f,0,0,0,.626,.831,.051,wood);box(f,0,0,.03,.576,.78,.014,ivory);
     box(f,0,0,.039,.461,.654,.011,i?0xcaaa80:0xe9d3b1);
     cyl(f,i?.065:-.057,.115,.049,.12,.012,i?ivory:0xb5663c).rotation.x=PI/2;
     box(f,0,-.165,.049,.463,.218,.019,i?olive:0x98603f);box(f,0,-.282,.051,.462,.087,.027,i?0x4b503b:0x6f3a24)
    }
   }
   walls.push([g,1.24+.055*(g.position.z+4.0)+.035*(g.position.x+3.8)]);
 }
 for(let [x,z,w,n] of [[-3.37,-3.94,3.93,4],[1.28,-3.94,1.84,2],[-2.97,3.94,1.81,2]]){
  let g=group(world,x,0,z);walls.push([g,1.42+.055*(z+4)]);
  if(z<0)plane(g,w/2,1.412,-.001,w,2.788,glassView(),0);
  for(let i=0;i<=n;i++)box(g,i*w/n,1.415,0,.044,2.83,.082,coal);
  for(let y of [.04,2.79])box(g,w/2,y,0,w,.08,.105,coal);
  for(let i of [0,1]){
    let wide=w>3?.5:.23;
    for(let k=0;k<11;k++){let a=box(g,i?w-.04-k*wide/10:.04+k*wide/10,1.428,z<0?.125:-.133,wide*.16,2.78,.154+.074*Math.cos(k*2),[0xe9dfce,0xeee5d9,0xcfc3ab][k%3],0,.031);a.castShadow=false}
  }
 }
 roof=plane(world,0,2.848,0,7.6,8.03,flat(0xceb6a7),PI/2);roof.castShadow=false;
 // Lounge
 let g=pop(-1.48,-1.69,1.84);
 box(g,0,.022,0,3.03,.041,3.16,surface(fabric.map.image,12,12,0xe3cfb2),0,.02);
 for(let k of [-1,1])box(g,0,.045,1.48*k,2.93,.006,.016,0xb39772);
 // Caramel sofa with individual lounge cushions
 g=pop(.085,-1.725,2.075,-PI/2,0,.6);ao(g,0,0,3.01,1.08,.72,.054);
 box(g,0,.134,0,2.61,.164,.93,wood,0,.049);
 soft(g,0,.226,0,2.82,.255,1.014,honey,0,.25);
 soft(g,0,.57,-.418,2.84,.646,.27,0xad572b,0,.29);
 for(let i=-1;i<=1;i++){
   soft(g,i*.807,.408,.092,.818,.244,.837,honey,0,.335);
   soft(g,i*.807,.718,-.293,.81,.596,.295,0xc97547,0,.38).rotation.x=-.174;
 }
 for(let s of [-1,1]){
   soft(g,1.319*s,.484,.028,.264,.549,.965,0xb96236,0,.315);
   let a=soft(g,1.014*s,.75,.03,.485,.501,.23,s>0?olive:fabric);a.rotation.set(-.31,-s*.44,s*.23);
 }
 soft(g,-.724,.65,.195,.474,.304,.194,0xddb682).rotation.set(-.29,.21,-.1);
 // feature wall, oak screen and low sideboard
 g=pop(-3.59,-1.67,1.86,PI/2);
 box(g,0,1.37,0,3.47,2.74,.073,wood);
 for(let i=0;i<19;i++)box(g,-1.7+.047*i,1.38,.059,.025,2.73,.039,0x9a6a47);
 box(g,0,.305,.222,2.82,.337,.391,wood,0,.024);ao(g,0,.22,2.89,.59);
 for(let i=-1;i<=1;i++)box(g,.914*i,.3,.422,.895,.29,.02,0x89593d,0,.006);
 box(g,0,1.225,.101,1.871,1.078,.075,0x181818,0,.033);
 box(g,0,1.23,.143,1.828,1.028,.012,0x232326);
 for(let i=0;i<3;i++)box(g,.903,.498+i*.039,.228,.35,.038,.254,[ivory,olive,linen][i]);
 egg(g,-1.053,.609,.228,.14,.164,.14,ivory);
 // round tables
 g=pop(-1.369,-1.623,2.425,0,.045);
 ao(g,0,0,1.07,1.07,.72);cyl(g,0,.18,0,.276,.36,wood,0,.342,54);cyl(g,0,.377,0,.516,.083,marble,0,.516,72);
 for(let i=0;i<2;i++)box(g,.08,.44+.031*i,.126,.31,.03,.223,[coal,ivory][i],0,.008).rotation.y=-.23+i*.4;
 plant(g,-.187,-.132,.26,.417);bowl(g,.186,.421,-.136,0x946044,0,.484);
 // Curved lounge chair
 g=pop(-2.532,-3.02,2.25,.78,.045);
 ao(g,0,0,.96,1,.65);cyl(g,0,.114,0,.348,.179,wood);soft(g,0,.288,0,.911,.343,.882,fabric,0,.77);
 for(let i=-10;i<=10;i++){let b=i*.16;soft(g,.397*Math.sin(b),.519-Math.abs(i)*.008,-.36*Math.cos(b),.154,.634-Math.abs(i)*.014,.193,fabric,0,.55).rotation.y=-b}
 g=pop(.12,-3.512,2.325);
 cyl(g,0,.028,0,.194,.053,coal);line(g,[[0,0,0],[0,1.66,0],[-.12,1.89,.035],[-.406,1.96,.21],[-.709,1.846,.382]],.017,coal);
 cyl(g,-.71,1.757,.382,.122,.195,0xcb9b57,0,.21);egg(g,-.71,1.659,.382,.188,.033,.188,flat(0xffe6a3));
 g=pop(-2.89,-.339,2.565);plant(g,0,0,.87);
 // Kitchen, breakfast table
 g=pop(3.35,-1.588,1.916);
 box(g,0,.453,0,.598,.89,4.52,wood);
 box(g,-.023,.932,0,.682,.069,4.53,marble,0,.008);box(g,.263,1.25,0,.044,.648,4.49,marble);
 for(let i=0;i<7;i++){
    box(g,-.302,.492,i*.636-1.904,.063,.732,.623,0x69705a,0,.014);
    box(g,.088,2.081,i*.636-1.904,.463,1.034,.627,wood,0,.006);
    box(g,-.14,1.55,i*.636-1.904,.024,.016,.613,flat(0xffedb5));
 }
 box(g,-.034,.976,-.67,.417,.027,.69,0x383430,0,.013);
 line(g,[[.19,.96,-.67],[.19,1.27,-.67],[.09,1.31,-.67],[0,1.2,-.67]],.025,gold);
 box(g,-.046,.978,.19,.477,.026,.625,coal);
 for(let z of [.058,.329])for(let x of [-.166,.074])cyl(g,x,.997,z,.094,.012,0x625e56);
 plant(g,.015,1.78,.34,.97);ao(g,-.17,0,.8,4.3);
 g=pop(1.931,-1.67,2.441);
 cyl(g,0,.35,0,.17,.7,wood,0,.34);cyl(g,0,.753,0,.639,.097,marble,0,.64,60);
 ao(g,0,0,1.343,1.343);bowl(g,0,.808,0,wood,0,.94);
 for(let i=0;i<7;i++)egg(g,Math.sin(i)*.116,.907,Math.cos(i)*.1,.062,.059,.06,i%2?0xe8a132:0xe37c21);
 for(let i=0;i<4;i++){let b=i*PI/2,q=pop(1.931+.882*Math.sin(b),-1.67+.882*Math.cos(b),2.56+i*.054,b);
 for(let x of [-.158,.158])for(let z of [-.158,.158])rod(q,[x*1.21,.004,z*1.21],[x,.466,z],.024,wood);
 soft(q,0,.464,0,.49,.136,.493,linen);soft(q,0,.721,.223,.48,.437,.125,olive);
 ao(q,0,0,.59,.56)}
 // Bedroom
 g=pop(-2.33,2.316,2.157,PI/2);
 box(g,0,.021,0,2.841,.039,3.024,fabric);
 ao(g,0,-.134,2.08,2.21,.66,.05);
 box(g,0,.243,-.14,1.774,.315,2.144,wood,0,.046);
 soft(g,0,.596,-1.186,1.999,1.161,.175,0xaf805c,0,.22);
 soft(g,0,.499,-.125,1.846,.356,2.063,ivory,0,.254);
 soft(g,0,.574,.159,1.952,.28,1.57,0xece1cb,0,.208);
 soft(g,0,.61,.523,1.988,.271,.608,0x777e58,0,.245);
 for(let s of [-1,1]){
   soft(g,s*.44,.794,-.859,.821,.267,.58,plaster).rotation.x=.33;soft(g,s*.417,.787,-.594,.754,.243,.42,linen).rotation.x=.23;
   cyl(g,s*1.271,.279,-.943,.222,.532,wood);cyl(g,s*1.271,.597,-.943,.082,.141,gold);egg(g,s*1.271,.776,-.943,.154,.156,.154,flat(0xffeac4))
 }
 g=pop(-.151,2.82,2.358);
 box(g,0,1.174,0,.549,2.348,1.966,wood);for(let z of [-.657,0,.657])box(g,-.277,1.174,z,.024,2.335,.642,0xede2ce);
 // Entry and bathroom
 g=pop(.91,2.724,2.52);box(g,0,.021,0,.852,.034,1.742,fabric);plant(g,.278,-1.611,.72);
 g=pop(2.668,3.399,2.327);box(g,0,.295,0,1.846,.549,.862,plaster,0,.174);box(g,0,.555,0,1.58,.075,.682,0xbbd8d8,0,.032);
 box(g,-.139,.027,-.714,.83,.03,.377,fabric,0,.012);
 g=pop(3.31,2.092,2.535);box(g,0,.458,0,.55,.748,1.161,wood);box(g,0,.849,0,.635,.066,1.204,ivory);bowl(g,-.043,.886,0,plaster,0,.98);
 let a=cyl(g,.321,1.546,0,.397,.034,gold);a.rotation.z=PI/2;a=cyl(g,.301,1.546,0,.37,.036,0xb9c7bf);a.rotation.z=PI/2;
 soft(g,-1.193,.245,.463,.631,.472,.409,ivory);soft(g,-1.187,.468,.463,.623,.086,.416,plaster)
}

const align={value:0};function glassView(){
 let m=flat({map:cityImg});m.onBeforeCompile=s=>{
 s.uniforms.align=align;
 s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='varying vec3 wp; uniform float align;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  vec3 eye=mix(vec3(-1.424,1.389,.266),cameraPosition,align);
  vec3 p=eye+(wp-eye)*((-53.-eye.z)/(wp.z-eye.z));
  vec2 st=(p.xy-vec2(-4.,4.7))/vec2(90.,45.)+.5;
  st.x=1.-abs(mod(st.x,2.)-1.);
  diffuseColor.rgb*=texture2D(map,st).rgb;
 `)
 };m.customProgramCacheKey=()=> 'view';return m
}


const rad=PI/180,seat=V(.053,1.416,-1.23),centre=51*rad;
async function loadImage(url){let im=new Image();im.src=url;await im.decode();return im}
function initScene(){
 rend=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 rend.outputColorSpace=T.SRGBColorSpace;rend.shadowMap.enabled=true;rend.shadowMap.type=T.PCFShadowMap;
 scene=new T.Scene();cam=new T.PerspectiveCamera(54,1,.025,135);world=group(scene);world.position.y=.194;

 scene.add(new T.HemisphereLight(0xfffaf3,0xffe6d8,1.88));sun=new T.DirectionalLight(0xffe6c6,2.38);sun.position.set(-5.4,8,-8);sun.castShadow=true;
 let sc=sun.shadow.camera;Object.assign(sc,{top:7,bottom:-7,left:-7,right:7,near:.15,far:28});sc.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00016;sun.shadow.normalBias=.012;scene.add(sun);
 let fill=new T.DirectionalLight(0xe4eeff,.83);fill.position.set(6,4,4);scene.add(fill);
}
function apartment(city,atlas){
 textures(atlas);
 cityImg=tex(city);cityImg.wrapS=cityImg.wrapT=T.ClampToEdgeWrapping;makeRooms();revealBoards();
 ground=plane(scene,0,-.009,.35,115,201,new T.ShadowMaterial({opacity:.3,transparent:true,depthWrite:false}));ground.receiveShadow=true;ground.renderOrder=-5;
 shade.renderOrder=-3;roof.visible=true;scene.updateMatrixWorld(true);
}

// Single static seat. Project the photographed room back onto the real geometry
// during descent so the table, sofa and window keep their parallax.
const approachUniform={value:0};
function prepareProjection(){
 const seen=new Set();
 world.traverse(o=>{
   if(!o.isMesh||o.material.transparent||seen.has(o.material))return;
   const m=o.material; seen.add(m);
   const build=m.onBeforeCompile, key=m.customProgramCacheKey();
   m.onBeforeCompile=function(s,r){
      build.call(m,s,r);
      s.uniforms.seatView=seatView;
      s.uniforms.lensOrigin={value:seat};
      s.uniforms.fraction=approachUniform;
      s.uniforms.centerYaw={value:centre};
      s.vertexShader='varying vec3 modelPoint;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      modelPoint=(modelMatrix*vec4(transformed,1.)).xyz;`);
      s.fragmentShader=`varying vec3 modelPoint;
        uniform vec3 lensOrigin;uniform sampler2D seatView;
        uniform float fraction,centerYaw;
      `+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(fraction>.43){
           vec3 rayToWall=modelPoint-lensOrigin;
           float meters=length(rayToWall);
           vec3 dir=rayToWall/meters;
           vec2 st=vec2(fract(.5+(atan(dir.x,-dir.z)+centerYaw)/6.28318530718),.5+asin(clamp(dir.y,-1.,1.))/3.14159265);
           float farMask=smoothstep(1.2,2.7,meters);
           float into=smoothstep(.665-.069*farMask,.733-.05*farMask, fraction);
           // Hidden edges are not valid projectors until reaching the seat.
           vec3 incident=normalize(modelPoint-cameraPosition);
           float facing=smoothstep(.70,.963,dot(dir,incident));
           into*=mix(facing,1.,smoothstep(.658,.741,fraction));
           vec3 covered=texture2D(seatView,st).rgb;
           outgoingLight=mix(outgoingLight,covered,into);
        }
        #include <opaque_fragment>
      `);
   };
   m.customProgramCacheKey=()=>key+'_seat';
 });
}
// Local reconstruction of the foreground masonry bridge omitted by the
// relighting model. Coordinates are from the window in the sunset capture.
const bridgeGLSL=`
float band(float x,float lo,float hi,float d){return smoothstep(lo-d,lo+d,x)*(1.-smoothstep(hi-d,hi+d,x));}
vec3 keepBridge(vec2 uv,vec3 day,vec3 night){
 vec2 pt=(vec2(uv.x,1.-uv.y)*vec2(3840.,1920.)-vec2(1850.,900.))*2.;
 float x=pt.x,y=pt.y;
 if(x<272.||x>1140.||y<317.||y>550.)return night;
 float farBank=band(x,1018.,1136.,2.)*(1.-smoothstep(630.,643.,y+.57*(x-800.)));
 float open=band(x,278.,313.,1.2)+band(x,350.,611.,1.5)+band(x,647.,985.,1.4)+farBank;
 open*=1.-smoothstep(457.,466.,y)*smoothstep(892.,952.,x);
 float top=x<480.?365.+.029*(x-350.):369.+.061*(x-480.);
 float center=x<480.?366.:(x<708.?583.:(x<924.?811.:1024.));
 float crown=center<400.?385.:(center<700.?395.:(center<900.?411.:420.));
 float slope=center<400.?.0038:(center<700.?.00355:.00328);
 float arc=crown+(x-center)*(x-center)*slope;
 float pier=max(band(x,464.,496.,1.8),max(band(x,695.,721.,1.8),band(x,914.,934.,1.6)));
 float base=438.+(x-480.)*.048;
 float bottom=mix(arc,base,pier);
 if(x>1014.){top=416.+.414*(x-1018.);bottom=top+35.;}
 float area=band(y,top,bottom,1.9)*open;
 float lum=dot(day,vec3(.30,.58,.12));
 vec3 stone=vec3(.032,.023,.022)+day*vec3(.34,.212,.109);
 float rim=abs(y-arc+1.);
 float glow=exp(-rim*.102)*.53+exp(-rim*.53)*1.02;
 float side=max(0.,1.-abs(y-top-9.)*.085);
 float strip=.23*side+exp(-abs(y-top-5.)*.26)*.65;
 float bulb=exp(-length(vec2(mod(x-20.,76.)-38.,y-top-3.))*.3);
 stone+=vec3(1.,.51,.113)*(strip+glow*(1.-pier)+bulb*1.1)*(.49+.84*lum);
 float reflection=exp(-abs(y-base)*.062)*pier*.32*open;
 return mix(night*(1.-.44*reflection)+vec3(1.,.51,.16)*reflection,stone,area);
}`;
// Fold only the bare wood outside the central image. Keep the napkin and
// coffee in a single copy when orbiting in landscape formats.
function deskMaterial(deskTex){
 return new T.ShaderMaterial({uniforms:{wooden:{value:deskTex}},
 vertexShader:'varying vec2 coords; void main(){coords=(uv-.5)*7.+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 coords;uniform sampler2D wooden;
 void main(){
   vec2 p=coords;
   if(p.x>1.)p.x=1.-abs(mod(p.x-1.+.118,.236)-.118);
   if(p.x<0.)p.x=abs(mod(p.x+.108,.216)-.108);
   if(p.y<0.)p.y=abs(mod(p.y+.14,.28)-.14);
   if(p.y>1.)p.y=1.-abs(mod(p.y-1.+.16,.32)-.16);
   float outer=max(max(-coords.x,coords.x-1.),max(-coords.y,coords.y-1.));
   vec3 col=texture2D(wooden,p,3.*smoothstep(-.018,.12,outer)).rgb;
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`})
}

// The camera rig is shared by the floor plan, the dolly and the spherical viewer.
const planDefaults={az:-.265,el:1.027,zoom:1};
const roomDefaults={az:33*rad,el:9*rad,zoom:1};
const plan={...planDefaults},room={...roomDefaults};
const framing={width:0,height:0};
let photoScene,quadCam,pass,dayMap,darkMap,dolly=0,sundown=0;
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const sCurve=t=>t*t*t*(10+t*(-15+6*t));
function daylightTexture(image) {
 const m=tex(image);m.wrapT=T.ClampToEdgeWrapping;m.anisotropy=4;return m
}
function compactModel(){
 // Combine stationary details by material, keeping occlusion and real cast shadows.
 const buckets=new Map(),tmp=new T.Matrix4();
 const animated=new Set([world,slab,...walls.map(([g])=>g),...pops.map(({g})=>g)]);
 world.updateMatrixWorld(true);
 world.traverse(o=>{
   if(!o.isMesh||o.material.transparent||o===roof||o.parent===slab||!o.geometry.index)return;
   let pivot=o.parent;while(!animated.has(pivot))pivot=pivot.parent;
   const key=pivot.id+':'+o.material.uuid+o.castShadow;
   if(!buckets.has(key))buckets.set(key,{pivot,batch:[]});
   buckets.get(key).batch.push(o)
 });
 for(let {pivot,batch} of buckets.values()){
   const inv=pivot.matrixWorld.clone().invert();
   if(batch.length<3)continue;
   const n=batch.reduce((n,o)=>n+o.geometry.attributes.position.count,0),m=batch.reduce((n,o)=>n+o.geometry.index.count,0);
   const attrs={position:new Float32Array(n*3),normal:new Float32Array(n*3),uv:new Float32Array(n*2)},idx=n>=65535?new Uint32Array(m):new Uint16Array(m);
   let i=0,j=0;
   for(let o of batch){
     const g=o.geometry.clone().applyMatrix4(tmp.multiplyMatrices(inv,o.matrixWorld));
     for(const [a,buf] of Object.entries(attrs))buf.set(g.attributes[a].array,i*g.attributes[a].itemSize);
     for(const k of g.index.array)idx[j++]=k+i;
     i+=g.attributes.position.count;o.removeFromParent();g.dispose()
   }
   const g=new T.BufferGeometry();
   for(const [a,buf] of Object.entries(attrs))g.setAttribute(a,new T.BufferAttribute(buf,a==='uv'?2:3));
   g.setIndex(new T.BufferAttribute(idx,1));let a=new T.Mesh(g,batch[0].material);
   a.castShadow=batch[0].castShadow;a.receiveShadow=batch[0].receiveShadow;pivot.add(a)
 }
}
function createStudio(desk){
 const deskTex=tex(desk);deskTex.wrapT=deskTex.wrapS=T.MirroredRepeatWrapping;
 table=plane(scene,0,-.013,-2.208,17.24*7,17.24*7*16/9,deskMaterial(deskTex));
 deskTex.repeat.set(7,7);deskTex.offset.set(-3,-3);
 table.receiveShadow=false;table.renderOrder=-10;
 makePlan();
 rend.shadowMap.autoUpdate=false;
 rend.autoClear=false;
}
function prepareModel(){
 compactModel();prepareProjection();
 // Update shadows while building only. The camera can orbit a static apartment.
 roof.visible=false;
 for(let [w] of walls)if(w.position.z>3.9)w.scale.y=.39;
 rend.shadowMap.autoUpdate=false;rend.shadowMap.needsUpdate=true;
 photoScene=new T.Scene();quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 pass=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
   uniforms:{seconds:{value:0},sundown:{value:0},sunset:{value:dayMap},night:{value:darkMap},eye:{value:new T.Matrix3()},scale:{value:new T.Vector2()},level:{value:0},yaw:{value:centre}},
   vertexShader:`varying vec2 coord;
    void main(){coord=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`
    varying vec2 coord;
    uniform sampler2D sunset,night;
    uniform float level,sundown,yaw,seconds;
    uniform mat3 eye;uniform vec2 scale;
    const float PI=3.14159265359;
    ${bridgeGLSL}
    vec3 sphere(sampler2D env,vec2 p){
       vec2 gx=dFdx(p),gy=dFdy(p);
       gx.x-=floor(gx.x+.5);gy.x-=floor(gy.x+.5);
       vec3 c=textureGrad(env,p,gx,gy).rgb;
       float e=min(p.x,1.-p.x),a=smoothstep(.0,.012,e);
       if(e<.012){
         vec3 mirror=textureGrad(env,vec2(1.-p.x,p.y),gx,gy).rgb;
         c=mix((c+mirror)*.5,c,a);
       }
       return c;
    }
    void main(){
       vec3 r=normalize(eye*vec3(coord*scale,-1.));
       vec2 p=vec2(fract(.5+(atan(r.x,-r.z)+yaw)/(2.*PI)),.5+asin(clamp(r.y,-1.,1.))/PI);
       // Stage the switch by altitude and by bank of windows. Water only within the panes.
       vec2 grid=(vec2(p.x,1.-p.y)*vec2(3840.,1920.)-vec2(1850.,900.))*2.;
       float gx=grid.x,gy=grid.y;
       float panes=band(gx,351.,610.,2.)+band(gx,648.,983.,2.);
       float river=panes*band(gy,394.+(gx-350.)*.058,484.+(gx-350.)*.06,3.)*(1.-smoothstep(893.,955.,gx));
       vec2 waveUV=p;
       float phase=seconds*2.7;
       float waves=sin(.86*gy+.034*gx+phase)+.6*sin(.36*gy-.05*gx-phase*.63)+.32*sin(1.6*gy-.076*gx-phase*1.72);
       waveUV+=river*vec2(.00033*waves,.00040*sin(.51*gy-phase+.4*waves));
       vec3 a=sphere(sunset,waveUV);
       vec3 b=keepBridge(p,a,sphere(night,waveUV));
       b*=1.+river*.078*waves;
       a*=1.+river*.023*waves;

       float sky=smoothstep(.48,.60,p.y),d=sundown;
       float windowBand=smoothstep(.465,.508,p.x)*(1.-smoothstep(.765,.79,p.x))*smoothstep(.36,.44,p.y)*(1.-smoothstep(.62,.69,p.y));
       float k=clamp(d+.56*(sky-.27)*windowBand*(4.*d*(1.-d)),0.,1.);
       vec2 pane=floor(grid/vec2(28.,24.));
       float order=fract(sin(dot(pane,vec2(12.9898,78.233)))*43758.5453);
       float bright=smoothstep(.058,.38,max(b.b,b.r));
       float lights=panes*band(gy,-286.,350.,16.)*bright;
       float glow=panes*band(gy,349.,452.,7.)*bright;
       k=mix(k,smoothstep(.33+.47*order,.53+.47*order,d),.8*lights);
       float chain=.33+.35*smoothstep(346.,995.,gx);
       k=mix(k,smoothstep(chain,chain+.24,d),glow*.84);
       vec3 color=pow(mix(pow(a,vec3(.62)),pow(b,vec3(.62)),k),vec3(1./.62));

       gl_FragColor=vec4(color,level);
       #include <colorspace_fragment>
    }`});
 const q=new T.Mesh(new T.PlaneGeometry(2,2),pass);q.frustumCulled=false;photoScene.add(q);
 rend.autoClear=false;
}
function resizeView(){
 framing.width=innerWidth;framing.height=innerHeight;
 let w=framing.width,h=framing.height;
 rend.setPixelRatio(Math.min(window.devicePixelRatio||1,2.3,Math.sqrt(3.2e6/(w*h))));
 rend.setSize(w,h,false);cam.aspect=w/h;
}
function verticalFov(){
 const a=cam.aspect;
 return clamp(2*Math.atan(Math.tan(51*rad)/Math.pow(a,.76)),51*rad,85*rad)
}
const eyeVec=V(),seatAim=V(),focus=V();
function setPose(a){
 const ar=cam.aspect,isTall=ar<.85;
 const fov1=(isTall?51:38)*rad,baseHeight=Math.max(12.05,11.72/ar);
 const fit=clamp(1.02-.14*Math.abs(Math.sin(2*plan.az)),.87,1);
 const r=baseHeight/(2*Math.tan(fov1/2)*plan.zoom*fit);
 const fov2=2*Math.atan(Math.tan(verticalFov()/2)/room.zoom);
 const slide=a+.08*smooth(.44,.715,a);
 const A=sCurve(clamp(slide/.85)),B=sCurve(clamp((a-.09)/.80)),C=sCurve(clamp((a-.18)/.82));
 const destAngle=room.az+wrapAngle(64*rad-room.az)*(1-smooth(.61,1,a));
 const base=-.265+wrapAngle(plan.az+.265)*(1-smooth(0,.485,a));
 const heading=base+wrapAngle(destAngle-base)*B;
 const tilt=mix(mix(plan.el,planDefaults.el,smooth(0,.45,a)),room.el,C);
 const radius=1.48;
 seatAim.set(-Math.sin(heading)*Math.cos(tilt),-Math.sin(tilt),-Math.cos(heading)*Math.cos(tilt));
 const len=radius*Math.exp((1-A)*Math.log(mix(r,r*plan.zoom,smooth(0,.54,a))/radius));
 focus.set(0,.92,.16).lerp(eyeVec.copy(seat).addScaledVector(seatAim,radius),smooth(.05,.81,slide));
 cam.position.copy(focus).addScaledVector(seatAim,-len);
 const crest=Math.sin(PI*clamp((a-.238)/.37))**2;
 cam.position.y+=crest*.68;
 cam.position.z-=crest*.53;
 cam.position.x-=crest*.22;
 cam.rotation.set(-tilt-.099*crest,heading,-.017*Math.sin(B*PI),'YXZ');
 cam.fov=mix(fov1,fov2,smooth(.08,.81,a))/rad+3.7*Math.sin(PI*A);
 if(assembly<1)framePaper();
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
}
function renderView(){
 if(modelReady)buildFrame(assembly);
 setPose(dolly);const t=smooth(.721,.786,dolly);approachUniform.value=dolly;
 rend.clear();
 if(t<1){
   if(roof)roof.visible=cam.position.y<3.035;
   rend.render(scene,cam);
 }
 if(t>0){
   const u=pass.uniforms,v=Math.tan(cam.fov*.5*rad);
   u.seconds.value=reduced?0:performance.now()*.001;u.level.value=t;u.sundown.value=sundown;u.eye.value.setFromMatrix4(cam.matrixWorld);u.scale.value.set(v*cam.aspect,v);
   rend.render(photoScene,quadCam)
 }
}

// All dimensions use the V5 plan. The same groups are driven forward and in reverse.
const rollout={value:0},seatView={value:null};
let assembly=0,modelReady=false,lastBuild=-1;
function revealBoards(){
 slab.children.forEach(o=>{
 const m=o.material=o.material.clone();m.onBeforeCompile=s=>{
 s.uniforms.amt=rollout;
 s.vertexShader='varying vec3 plank;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nplank=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='uniform float amt;varying vec3 plank;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
 float ix=floor((plank.x+3.79)*40./7.58);
 float v=(plank.z+4.05)*.093+.125*(plank.x+3.82)/7.64+.115*fract(sin(ix*14.37)*138.63);
 if(v>amt)discard;
 `)
 };m.customProgramCacheKey=()=> 'boards';o.castShadow=false
 })
}

function buildFrame(p){
 if(p===lastBuild)return;
 lastBuild=p;
 const t=mix(.965,3.285,p);
 const up=smooth(.954,1.564,t);
 ink.visible=t<1.928;
 ink.material.uniforms.amount.value=1-smooth(1.656,1.927,t);
 rollout.value=smooth(.92,1.89,t)*1.02;
 world.visible=p>.001;world.position.y=.194*up;
 slab.scale.y=Math.max(.001,up);
 ground.visible=shade.visible=t>1.17;
 ground.material.opacity=.29*smooth(1.17,1.86,t);
 shade.material.opacity=smooth(1.32,1.85,t)*.56;
 for(const [g,a] of walls){
   const k=smooth(a,a+.825,t);g.visible=k>0;
   g.scale.y=Math.max(.001,k)*(g.position.z>3.9?1-.61*smooth(1.69,2.79,t):1)
 }
 for(const {g,t:a,dur} of pops){
   const k=prog(a,a+dur,t);g.visible=k>0;
   g.scale.setScalar(Math.max(.001,1-(1-k)**3*(1-2.27*k)))
 }
 rend.shadowMap.needsUpdate=p>.001;
}
const overhead=new T.Quaternion(),paperPos=V();
function framePaper(){
 const ar=cam.aspect,wide=ar>1.24;
 const short=innerHeight<651;
 const height=wide?Math.max(14.55,21.8/ar):Math.max(short?15.6:21.85+2.55*smooth(860,650,innerHeight),11.7/ar);
 const y=wide?0:height*(short?.015:mix(.075,.118,smooth(.46,.555,ar)));
 const x=wide?-.159*ar*height:0;
 const angle=wide?-.115:-.057;
 const retreat=1-sCurve(smooth(.01,.99,assembly)*.53+.47*assembly);
 const fov=42;
 overhead.setFromEuler(new T.Euler(-PI/2,angle,0,'YXZ'));
 paperPos.set(x,height/(2*Math.tan(.5*fov*rad)),y).applyAxisAngle(upAxis,angle);
 cam.position.lerp(paperPos,retreat);
 cam.quaternion.slerp(overhead,retreat);
 cam.fov=mix(cam.fov,fov,retreat);
}
const upAxis=V(0,1,0);

const el=id=>document.getElementById(id),root=document.body;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let seated=false,moving=false,goTime=0,targetNight=false,nightFrom=0,lightTime=0,changing=false;
let dest={...plan},raf=0,previous=0;
const pointers=new Map();
let press,dragged=false,span=0;
function pinLocation(){
 const v=V(.065,.82,-1.62).project(cam);
 const x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2;
 el('pin').style.transform='translate3d('+x+'px,'+y+'px,0)';
 const h=el('sit').offsetWidth*.5+12;
 el('sit').style.left=(clamp(x,h,innerWidth-h)-x)+'px';
 const roomAbove=innerHeight<=650?100:innerWidth/innerHeight<.8?innerHeight*.125+116:clamp(innerHeight*.08,49,105)+115;
 el('pin').classList.toggle('low',y<roomAbove);
}
function setCompass(){
 const a=-room.az-PI/2;
 const hf=Math.atan(Math.tan(cam.fov*.5*rad)*cam.aspect);
 function pt(th){return (46+Math.cos(th)*22).toFixed(2)+' '+(35+Math.sin(th)*22).toFixed(2)}
 el('cone').setAttribute('d','M46 35L'+pt(a-hf)+'A22 22 0 0 1 '+pt(a+hf)+'Z')
}
function wake(){if(!raf)raf=requestAnimationFrame(loop)}
function resetPose(){
 if(moving||assembly!==1)return;
 const cur=seated?room:plan;
 const d=seated?roomDefaults:planDefaults;
 dest={...d,az:cur.az+wrapAngle(d.az-cur.az)};wake();
}
function requestSeat(yes){
 if(moving||assembly!==1||wanted!==1||seated===yes||root.classList.contains('loading'))return;
 if(yes&&!dayMap){waitForSphere('sunset',()=>requestSeat(true));return}
 cancelLoad();
 if(!seated)dest={...plan};
 pointers.clear();press=null;moving=true;goTime=performance.now();
 root.classList.add('moving');
 if(!seated)Object.assign(room,roomDefaults);
 if(seated){plan.zoom=1;plan.az=wrapAngle(plan.az)}
 wake()
}
function switchTime(yes){
 if(!seated||moving)return;
 if(!yes)cancelLoad();
 if(targetNight===yes)return;
 if(yes&&!darkMap){waitForSphere('night',()=>switchTime(true));return}
 nightFrom=sundown;lightTime=performance.now();targetNight=yes;changing=true;
 root.dataset.time=yes?'night':'sunset';el('nightBtn').setAttribute('aria-pressed',String(yes));el('dusk').setAttribute('aria-pressed',String(!yes));wake()
}
function done(){
 seated=!seated;moving=false;dolly=Number(seated);dest={...(seated?room:plan)};
 phaseTo(seated?'room':'plan');
 if(seated&&!darkMap&&!navigator.connection?.saveData)loadSphere('night').catch(()=>{});root.classList.remove('moving');
 el('stage').setAttribute('aria-label',seated?'Гостиная с дивана, панорама 360°':'Интерактивная модель квартиры');
 el('eyebrow').textContent=seated?'Обзор 360°':'План квартиры';
 if(!seated){targetNight=false;sundown=0;changing=false;root.dataset.time='sunset';el('nightBtn').setAttribute('aria-pressed','false');el('dusk').setAttribute('aria-pressed','true')}
}
function loop(t){
 raf=0;const dt=Math.max(.001,Math.min(.045,(t-previous)/1000));previous=t;
 clearTimeout(waterTimer);
 let again=buildStep(t,dt);
 if(changing){
   const f=clamp((t-lightTime)/(reduced?120:1540));
   sundown=mix(nightFrom,Number(targetNight),sCurve(f));if(f===1)changing=false;else again=true
 }
 if(moving){
   const f=clamp((t-goTime)/(reduced?90:seated?1540:1840));
   dolly=seated?1-f:f;
   if(seated){
    const u=smooth(.0,.37,f);
    room.az=dest.az+wrapAngle(roomDefaults.az-dest.az)*u;
    room.el=mix(dest.el,roomDefaults.el,u);
    room.zoom=mix(dest.zoom,1,u);
    if(targetNight||sundown>0){sundown=nightFrom*(1-smooth(0,.35,f));changing=false}
   }
   if(f>=1)done();else again=true
 }else{
   const cur=seated?room:plan;
   for(const k of ['az','el','zoom']){
     let d=dest[k]-cur[k];if(Math.abs(d)<.00015){cur[k]=dest[k];continue}
     cur[k]+=d*(1-Math.exp(-dt*(pointers.size?26:12)));again=true
   }
 }
 renderView();if(!moving){if(seated)setCompass();else if(assembly===1)pinLocation()}
 if(again)wake();
 else if(seated&&!reduced&&!document.hidden&&Math.cos(room.az-.45)>.16)waterTimer=setTimeout(wake,66);
}
function goBack(){
 if(moving)return;
 cancelLoad();
 if(!seated){setTarget(0,true);return}
 nightFrom=sundown;changing=false;dest={...room};requestSeat(false)
}
function zoom(by){
 if(moving||assembly!==1)return;
 dest.zoom=clamp(dest.zoom*by,seated?.78:.76,seated?2.45:1.75);
 wake()
}
function turn(dx,dy){
 dest.az+=dx;dest.el=clamp(dest.el+dy,seated?-1.32:.61,seated?1.245:1.481);
 if(!seated)el('hint').classList.add('gone');wake()
}
function distance(){
 const [a,b]=Array.from(pointers.values());return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
}
function pointerEvents(canvas){
 canvas.addEventListener('pointerdown',e=>{
   if(moving||e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);
   const p={x:e.clientX,y:e.clientY};pointers.set(e.pointerId,p);
   if(pointers.size===1){
    press=p;dragged=false;assemblyDrag=assembly<1&&!seated
   }
   else{dragged=true;span=distance()}
 });
 canvas.addEventListener('pointermove',e=>{
   const cur=pointers.get(e.pointerId);
   if(!cur||moving)return;
   const p={x:e.clientX,y:e.clientY};pointers.set(e.pointerId,p);
   if(assemblyDrag){
     if(pointers.size===1&&cur.y!==p.y){
       dragged=true;setTarget((autoplay?assembly:wanted)+(cur.y-p.y)/clamp(innerHeight*.44,175,450))
     }
     return
   }
   if(pointers.size>1){let l=distance();zoom(l/span);span=l;return}
   if(press&&Math.hypot(press.x-p.x,press.y-p.y)>4)dragged=true;
   const sensitivity=seated?2*Math.tan(cam.fov*rad/2)/innerHeight:3.85/Math.min(innerHeight,innerWidth);
   turn((p.x-cur.x)*sensitivity,(cur.y-p.y)*sensitivity*(seated?1:-.42))
 });
 const release=e=>{
   if(!pointers.has(e.pointerId))return;
   pointers.delete(e.pointerId);
   if(assemblyDrag){
     if(!pointers.size){
       assemblyDrag=false;
       if(!dragged&&autoplay&&assembly>0)setTarget(assembly);
       else if(dragged)settle();
       else if(!assembly&&!wanted&&e.type==='pointerup'){
         const hit=new T.Raycaster();hit.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);
         if(hit.intersectObject(ink,false).length)setTarget(1,true)
       }
     }
     return
   }
   if(!pointers.size&&!seated&&!dragged&&!moving&&e.type==='pointerup'){
     const ray=new T.Raycaster();
     ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);
     if(ray.ray.intersectsBox(new T.Box3(V(-.53,.194,-3.22),V(.7,1.35,-.24))))requestSeat(true)
   }
 };
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,release);
 canvas.addEventListener('dblclick',e=>{if(seated&&!moving)zoom(dest.zoom>1.3?1/dest.zoom:1.55/dest.zoom)})
}
function wire(){
 for(const id of ['sit','hotspot'])el(id).onclick=()=>requestSeat(true);
 el('back').onclick=el('map').onclick=goBack;
 el('dusk').onclick=()=>switchTime(false);el('nightBtn').onclick=()=>switchTime(true);
 el('more').onclick=()=>zoom(1.17);el('less').onclick=()=>zoom(1/1.17);el('resetBtn').onclick=resetPose;
 if(!document.fullscreenEnabled)el('fullscreenBtn').hidden=true;
 el('fullscreenBtn').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()};
 document.addEventListener('fullscreenchange',()=>{
   const active=!!document.fullscreenElement,b=el('fullscreenBtn');
   b.querySelector('use').setAttribute('href',active?'#reduce':'#expand');
   b.title=active?'Выйти из полноэкранного режима':'На весь экран';b.setAttribute('aria-label',b.title)
 });
 addEventListener('resize',()=>{resizeView();wake()});
 addEventListener('keydown',e=>{
   if(moving||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.target.id==='seek'&&e.key.startsWith('Arrow'))return;
   if(e.target.closest('button')&&(e.key===' '||e.key==='Enter'))return;
   if(!seated&&assembly!==1){
     const sketch={ArrowDown:()=>setTarget(wanted+.2),ArrowUp:()=>setTarget(wanted-.2),
       Enter:()=>setTarget(1,true),' ':()=>setTarget(1,true),Escape:goBack,Home:goBack,End:()=>setTarget(1,true)};
     if(Object.hasOwn(sketch,e.key)){e.preventDefault();sketch[e.key]()}
     return
   }
   const commands={ArrowLeft:()=>turn(.18,0),ArrowRight:()=>turn(-.18,0),ArrowUp:()=>turn(0,-.13),ArrowDown:()=>turn(0,.13),
   Home:resetPose,Escape:goBack,'+':()=>zoom(1.17),'-':()=>zoom(1/1.17),'=':()=>zoom(1.17),Enter:()=>requestSeat(true),' ':()=>seated?switchTime(!targetNight):requestSeat(true)};
   if(Object.hasOwn(commands,e.key)){e.preventDefault();commands[e.key]()}
 });
 pointerEvents(rend.domElement)
}

// A single playhead for direct manipulation, mouse wheel and button playback.
let wanted=0,autoplay=null,traceStart=0,trace=0,assemblyDrag=false;
let noticeTimer,settleTimer,dayPending,darkPending,waitingFor=null,waterTimer;
function notify(msg,timeout=0){
 clearTimeout(noticeTimer);
 el('notice').hidden=!msg;
 el('notice').textContent=msg||'';
 if(timeout)noticeTimer=setTimeout(()=>notify(''),timeout)
}
function phaseTo(stage){
 if(root.dataset.view===stage)return;
 root.dataset.view=stage;
 el('stage').setAttribute('aria-label',({paper:'План от руки на салфетке',building:'Сборка квартиры',plan:'Интерактивная модель квартиры',room:'Гостиная с дивана, панорама 360°'})[stage]);
 if(stage==='plan'){
   el('hint').classList.remove('gone');
   if(!dayMap)requestAnimationFrame(()=>requestAnimationFrame(()=>{
     if(assembly===1&&!dayMap)loadSphere('sunset').catch(()=>{})
   }))
 }
}
function setTarget(value,play=false){
 if(moving||seated||root.classList.contains('loading'))return;
 clearTimeout(settleTimer);
 cancelLoad();
 wanted=clamp(value);
 autoplay=play?{from:assembly,start:0,elapsed:0,ms:Math.max(280,Math.abs(wanted-assembly)*(wanted?1840:1510))}:null;
 root.classList.toggle("playing",!!autoplay);
 if(!modelReady&&wanted>0)notify('Готовим модель…');
 wake()
}
function settle(){
 clearTimeout(settleTimer);
 settleTimer=setTimeout(()=>{
   if(wanted<.095||wanted>.86)setTarget(Math.round(wanted),true)
 },230)
}
function roll(e){
 if(e.ctrlKey||e.metaKey)return;
 e.preventDefault();
 if(moving||root.classList.contains('loading'))return;
 if(seated){zoom(Math.exp(-clamp(e.deltaY,-130,130)*.00145));return}
 const y=e.deltaY*(e.deltaMode===1?30:e.deltaMode===2?innerHeight:1);
 if(!y||assembly===1&&y>0||assembly===0&&y<0&&!wanted)return;
 const from=autoplay?assembly:wanted;
 setTarget(from+y/clamp(innerHeight*.73,450,760));settle()
}
function buildStep(t,dt){
 let again=false;
 if(trace<1){
   if(!traceStart)traceStart=t;
   trace=reduced?1:Math.max(smooth(75,840,t-traceStart),smooth(0,.15,assembly));
   ink.material.uniforms.progress.value=trace;again=trace<1
 }
 if(!modelReady)return again;
 if(assembly===wanted){autoplay=null;root.classList.remove('playing');return again}
 if(!assembly){Object.assign(plan,planDefaults);dest={...plan}}
 if(reduced)assembly=wanted;
 else if(autoplay){
   if(autoplay.start)autoplay.elapsed+=dt*1000;
   else autoplay.start=t;
   const f=clamp(autoplay.elapsed/autoplay.ms);
   assembly=mix(autoplay.from,wanted,f*.59+.41*f*f*(3-2*f))
 }else assembly+=(wanted-assembly)*(1-Math.exp(-dt*(assemblyDrag?29:10.8)));
 if(Math.abs(wanted-assembly)<.0006){assembly=wanted;autoplay=null;root.classList.remove('playing')}
 phaseTo(assembly===1?'plan':assembly===0?'paper':'building');
 if(!assembly)Object.assign(dest,planDefaults);
 el('seek').style.setProperty('--fill',assembly*100+'%');
 el('seek').value=Math.round(assembly*1000);
 el('seek').setAttribute('aria-valuetext',Math.round(assembly*100)+'%');
 if(assembly>.24&&!decodedDay&&!dayPending&&!dayMap){
   decodedDay=sphereImage(assets.sunset).catch(()=>null)
 }
 return again||assembly!==wanted
}
function preflight(){
 // Use the onscreen colour space and MSAA path. A separate render target
 // compiles different GPU programs and stalls on the first scroll.
 buildFrame(1);
 rend.clear();
 try{
   rend.render(scene,cam);
   pass.uniforms.sunset.value=pass.uniforms.night.value=cityImg;
   rend.render(photoScene,quadCam)
 }finally{

   buildFrame(assembly);renderView()
 }
}
let decodedDay;
// Decode the 4K equirectangular image off the animation path.
async function sphereImage(url){
 if(typeof createImageBitmap==='function'){
   try{
     const res=await fetch(url);
     if(!res.ok)throw Error('Missing panorama');
     return await createImageBitmap(await res.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none'})
   }catch(e){if(!url.startsWith('data:')&&location.protocol==='file:')throw e}
 }
 return loadImage(url)
}
function loadSphere(key){
 const day=key==='sunset',pending=day?dayPending:darkPending;
 if(pending)return pending;
 const source=day&&decodedDay?decodedDay.then(im=>im||sphereImage(assets[key])):sphereImage(assets[key]);
 const job=source.then(im=>{
   if(day)decodedDay=null;
   const map=daylightTexture(im);
   if(typeof ImageBitmap!=='undefined'&&im instanceof ImageBitmap)map.flipY=false;
   rend.initTexture(map);
   if(day){
     dayMap=map;seatView.value=map;
     pass.uniforms.sunset.value=map;
     pass.uniforms.night.value=darkMap||map;

   }else{darkMap=map;pass.uniforms.night.value=map}
   wake();return map
 }).catch(e=>{
   if(day)dayPending=null;else darkPending=null;
   throw e
 });
 if(day)dayPending=job;else darkPending=job;
 return job
}
function cancelLoad(){
 if(!waitingFor)return;
 waitingFor=null;notify('')
}
async function waitForSphere(key,action){
 if(waitingFor===key)return;
 waitingFor=key;notify(key==='night'?'Загружаем ночной вид…':'Открываем гостиную…');
 try{
   await loadSphere(key);
   if(waitingFor!==key)return;
   cancelLoad();action()
 }catch{
   if(waitingFor===key){waitingFor=null;notify('Нет связи. Нажмите ещё раз',3500)}
 }
}
function hookJourney(){
 el('build').onclick=el('finish').onclick=()=>setTarget(1,true);
 el('undo').onclick=el('restart').onclick=()=>setTarget(0,true);
 // A tap immediately after a swipe can lose Chrome's synthetic click. Handle
 // the end of a stationary touch once, preserving native keyboard activation.
 for(const id of ['build','finish','restart','undo','sit','hotspot','back','map','dusk','nightBtn','resetBtn','more','less']){
   const button=el(id);
   let origin;
   button.addEventListener('touchstart',e=>{origin=e.touches.length===1?e.touches[0]:null},{passive:true});
   button.addEventListener('touchend',e=>{
     if(!origin||e.touches.length)return;
     const end=e.changedTouches[0];
     if(e.cancelable&&Math.hypot(end.clientX-origin.clientX,end.clientY-origin.clientY)<12){
       e.preventDefault();button.click()
     }
     origin=null
   },{passive:false})
 }
 el('seek').oninput=e=>setTarget(+e.target.value/1000);
 el('seek').onchange=settle;
 window.addEventListener('wheel',roll,{passive:false});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
 rend.domElement.addEventListener('webglcontextrestored',()=>{
   rend.shadowMap.needsUpdate=true;wake()
 })
}
async function start(){
 const desk=await loadImage(assets.desk);
 initScene();createStudio(desk);resizeView();
 el('stage').append(rend.domElement);
 renderView();wire();hookJourney();root.classList.remove('loading');wake();
 performance.mark('paper-visible');
 const [city,atlas]=await Promise.all(['city','materials'].map(k=>loadImage(assets[k])));
 apartment(city,atlas);
 seatView.value=cityImg;
 prepareModel();
 world.visible=shade.visible=ground.visible=false;
 await Promise.all([rend.compileAsync(scene,cam),rend.compileAsync(photoScene,quadCam)]);
 preflight();
 modelReady=true;notify('');wake();
 performance.mark('model-ready')
}
start().catch(e=>{
 console.error(e);root.classList.add('loading');
 el('status').textContent='Не удалось открыть квартиру. Проверьте сеть и поддержку WebGL 2.';
 const retry=document.createElement('button');retry.textContent='Попробовать снова';
 retry.onclick=()=>location.reload();el('splash').append(retry)
});
