import * as T from "three";

// 以实际楼层划分窗格。同一办公室的相邻窗共享灯色和亮灯状态。
export function facade(mode, time) {
  return new T.ShaderMaterial({
    uniforms: { mode, time },
    vertexShader: `
 varying vec3 p,n,size,world;
 varying float id;
 void main(){
 p=position;n=normal;
 size=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
 world=(instanceMatrix*vec4(position,1.)).xyz;
 id=instanceMatrix[3].x*37.+instanceMatrix[3].z*13.;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
    fragmentShader: `
 varying vec3 p,n,size,world;
 varying float id;
 uniform float mode,time;
 float hash(vec2 v){
 vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
 }
 void main(){
 float side=abs(n.x);
 vec2 q=vec2(side>.5?p.z:p.x,p.y)+.5;
 vec2 dim=vec2(side>.5?size.z:size.x,size.y);
 float type=fract(id*.347+.42);
 float tall=step(3.,size.y);
 float dist=distance(cameraPosition,world);
 vec2 uv=q*max(vec2(2.),floor(dim*vec2(10.+type*5.,9.)));
 vec2 cell=fract(uv);
 float room=hash(floor(uv/vec2(3.,1.))+id);
 float floorLight=hash(vec2(id,floor(uv.y)));
 float lamp=hash(floor(uv)+id);
 float edge=min(q.x,1.-q.x)*dim.x;
 vec3 neon=mix(vec3(.22,.62,1.),vec3(.32,1.,.97),type);
 if(mode==2.)neon=mix(vec3(.13,.93,.74),vec3(1.,.52,.14),step(.77,type));
 vec3 ray=reflect(normalize(world-cameraPosition),n);
 float sky=.45+.4*sin(8.*ray.x+4.*ray.z);
 vec3 c=vec3(.027,.074,.146)+vec3(.06,.20,.32)*q.y*(sky+.27);
 c+=vec3(.04,.11,.15)*lamp;
 float mask=step(.13,cell.x)*step(.25+.22*step(type,.32),cell.y)*step(cell.y,.95);
 float lit=smoothstep(.63,.72,room*.66+floorLight*.37+lamp*.14);
 vec3 warm=mix(vec3(1.,.61,.27),vec3(1.,.91,.69),lamp);
 vec3 cool=mix(vec3(.23,.65,1.),vec3(.85,.97,1.),room);
 vec3 tint=mix(cool,warm,step(.61,hash(vec2(floor(uv.y),id+floor(uv.x*.25)))));
 c=c*(.5+.5*mask)+tint*lit*mask*(.34+.64*lamp);
 c+=vec3(.08,.13,.18)*step(cell.y,.085);
 c*=1.-side*.29;
 float fin=step(.87,fract(uv.x*.25))*step(.37,type);
 c=mix(c,neon*(.31+.38*q.y),fin*tall*.67);
 float strip=1.-smoothstep(.005,.026,edge);
 float rim=step(dim.y-.035,q.y*dim.y);
 float pulse=pow(max(0.,cos(world.y*.65-time*1.3)),10.);
 c+=neon*(.16+.61*tall+.23*pulse)*max(strip,rim);
 c+=tall*neon*.52*step(.975,fract(uv.y/14.));
 c*=.56+.44*smoothstep(0.,1.9,world.y);
 if(abs(n.y)>.5){
 float e=min((.5-abs(p.x))*size.x,(.5-abs(p.z))*size.z);
 c=vec3(.086,.155,.236)+neon*(.13+.6*tall)*(1.-smoothstep(.004,.029,e));
 }
 if(mode==1.)c*=.6;
 gl_FragColor=vec4(mix(c,vec3(.043,.149,.29),smoothstep(31.,74.,dist)),1.);
 }`,
  });
}

// 每条弧线在相机空间展开为带状面，亮点、尾迹和光晕共用一次绘制。
export function links(scene, time, mode, paths) {
  const vertices = [],
    tangents = [],
    params = [],
    indices = [];
  paths.forEach(([a, b, h], i) => {
    const start = vertices.length / 3;
    for (let k = 0; k <= 96; k++) {
      const t = k / 96;
      for (const sign of [-1, 1]) {
        vertices.push(
          a.x + (b.x - a.x) * t,
          a.y + (b.y - a.y) * t + 4 * h * t * (1 - t),
          a.z + (b.z - a.z) * t,
        );
        tangents.push(b.x - a.x, b.y - a.y + 4 * h * (1 - 2 * t), b.z - a.z);
        params.push(t, sign, i);
      }
      const j = start + 2 * k;
      if (k) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  });
  const g = new T.BufferGeometry();
  for (const [key, values] of Object.entries({
    position: vertices,
    direction: tangents,
    info: params,
  }))
    g.setAttribute(key, new T.Float32BufferAttribute(values, 3));
  g.setIndex(indices);
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { time, mode },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `
 attribute vec3 direction,info;
 varying vec3 data;
 void main(){
 data=info;
 vec4 v=modelViewMatrix*vec4(position,1.);
 vec2 d=(modelViewMatrix*vec4(direction,0.)).xy;
 v.xy+=normalize(vec2(-d.y,d.x))*info.y*.006*(-v.z);
 gl_Position=projectionMatrix*v;
 }`,
      fragmentShader: `
 uniform float time,mode;
 varying vec3 data;
 void main(){
 float t=data.x,x=abs(data.y),i=floor(data.z+.5);
 float dt=fract(time*(.21+.033*mod(i,4.))+i*.381+.45)-t;
 float head=exp(-abs(dt)*185.);
 float tail=step(0.,dt)*exp(-dt*12.);
 vec3 color=mod(i,3.)==2.?vec3(1.,.51,.12):vec3(.055,.83,1.);
 if(mode==2.)color=vec3(.12,1.,.65);
 if(mode==1.)color=vec3(1.,.58,.16);
 float core=exp(-x*16.);
 float halo=exp(-x*3.5);
 vec3 c=color*((core+.21*halo)*.77+tail*(core+halo)*1.6)+vec3(1.)*head*halo*2.7;
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  );
  mesh.material.forceSinglePass = true;
  scene.add(mesh);
  return mesh;
}

export function water(scene, time, river) {
  const points = [],
    index = [];
  for (let i = 0; i <= 640; i++) {
    const x = (i - 320) * 0.22,
      z = river(x),
      j = i * 2;
    points.push(x, 0.026, z - 2.32, x, 0.026, z + 2.32);
    if (i) index.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setIndex(index);
  scene.add(
    new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: { time },
        side: T.DoubleSide,
        vertexShader: `varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `
 varying vec2 p;
 uniform float time;
 void main(){
 float z=p.y+.06*sin(p.x*3.+sin(p.y*4.+time));
 float wave=sin(28.*z+time*1.3+sin(p.x*5.))+sin(39.*z-time*1.6+p.x*4.);
 wave*=1.-smoothstep(.04,.16,fwidth(p.y));
 float x=p.x+.16*wave;
 float bank=abs(p.y-8.-2.3*sin(.22*p.x));
 float warm=exp(-abs(abs(x)-5.4)*3.);
 float cool=pow(.5+.5*cos(x*3.5+wave+p.y*.62),5.);
 vec3 c=vec3(.017,.085,.17)+vec3(.01,.07,.115)*(1.+wave*.38);
 c+=(vec3(.12,.65,.98)*(.22*cool+.38*pow(bank/2.32,5.))+vec3(.94,.5,.12)*warm)*(.52+.26*wave);
 gl_FragColor=vec4(c,1.);
 }`,
      }),
    ),
  );
}
