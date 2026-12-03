/* Dark matter del rettangolo di Traccia sulla home (quando è completato al 100%).
   Un solo fragment shader WebGL2 scritto a mano, senza librerie: vene di plasma magenta, azzurre e lilla che si
   piegano nel fumo viola, indaco, prugna e blu. Il rumore è 4D (due dimensioni sono un cerchio nel tempo), quindi
   il ciclo di PERIODO ms si richiude esattamente: niente salti. Movimento volutamente lento («a passo d'uomo»).
   Uso: self.DARKMATTER.avvia(canvas) → { stop() }. Se WebGL2 manca, il canvas resta col suo fondo CSS (vedi index.html).
   Si ferma da solo quando la pagina è nascosta o il rettangolo non si vede, e con «movimento ridotto» disegna un solo fotogramma. */
(function () {
  const PERIODO = 6000;      // ms per un giro completo del movimento
  const RAGGIO = .3;         // quanto si muove il rumore in un ciclo (più alto = più movimento)
  const FPS = 24;            // il movimento è lento: non serve di più (e risparmia batteria)
  const FASE_FERMA = .15;    // fotogramma mostrato con «movimento ridotto»

  const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uT;
out vec4 o;
#define TAU 6.2831853
float h41(vec4 p){ p=fract(p*vec4(.1031,.1030,.0973,.1099)); p+=dot(p,p.wzxy+33.33); return fract((p.x+p.y)*(p.z+p.w)); }
float vn(vec4 p){
  vec4 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  float r=0.;
  for(int k=0;k<16;k++){
    vec4 q=vec4(float(k&1),float((k>>1)&1),float((k>>2)&1),float((k>>3)&1));
    vec4 w=mix(1.-f,f,q);
    r+=h41(i+q)*w.x*w.y*w.z*w.w;
  }
  return r;
}
const mat2 M=mat2(.8,.6,-.6,.8);
float fbm(vec2 p, vec2 c, int n){
  float s=0., a=.5;
  for(int i=0;i<6;i++){ if(i>=n) break; s+=a*vn(vec4(p,c)); p=M*p*2.03+vec2(1.7,9.2); c=M*c*1.12; a*=.5; }
  return s/(1.-pow(.5,float(n)));
}
float ridged(vec2 p, vec2 c, int n){
  float s=0., a=.5, w=1.;
  for(int i=0;i<6;i++){ if(i>=n) break; float v=1.-abs(2.*vn(vec4(p,c))-1.); v*=v; s+=a*v*w; w=clamp(v*2.,0.,1.); p=M*p*2.1+vec2(3.1,7.7); c=M*c*1.3; a*=.5; }
  return s;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  float a=TAU*uT;
  vec2 cc=vec2(cos(a),sin(a));
  const vec3 INDACO=vec3(.025,.0,.11), VIOLA=vec3(.24,.05,.55), PRUGNA=vec3(.30,.02,.34), BLU=vec3(.04,.12,.62), MAG=vec3(.92,.12,.82), LILLA=vec3(.72,.55,1.), ROSA=vec3(1.,.30,.62), CIANO=vec3(.30,.55,1.);
  vec2 p=uv*3.4;
  vec2 c=cc*${RAGGIO.toFixed(3)};
  vec2 w=vec2(fbm(p,c,4),fbm(p+6.1,c.yx*vec2(1,-1),4));
  vec2 pp=p+2.2*w;
  float v1=ridged(pp,c*1.1,4);
  float v2=ridged(pp*1.7+vec2(5.,2.),vec2(-c.y,c.x)*1.4,4);
  float sm=fbm(pp*.7,c*.8,4);
  float s1=fbm(pp*.45+8.,c,3), s2=fbm(pp*.4+20.,c.yx,3), s3=fbm(pp*.6+31.,c*.7,3);
  vec3 bg=mix(INDACO,VIOLA,smoothstep(.25,.75,sm));
  bg=mix(bg,PRUGNA,smoothstep(.45,.8,s1)*.8);
  bg=mix(bg,BLU,smoothstep(.5,.85,s2)*.75);
  bg=mix(bg,vec3(.5,.06,.55),smoothstep(.62,.9,s3)*.5);
  float vein=pow(clamp(v1*1.22,0.,1.),5.)*.85+pow(clamp(v2*1.15,0.,1.),6.)*.55;
  float pul=.5+.5*vn(vec4(pp*1.4,cc*.5*${(RAGGIO / .2).toFixed(3)}));
  vec3 vc=mix(mix(MAG,CIANO,smoothstep(.35,.65,s2)),mix(LILLA,ROSA,smoothstep(.4,.7,s3)),smoothstep(.45,.7,s1));
  vec3 col=bg+vc*vein*(.5+.9*pul);
  col+=vec3(.8,.8,1.)*pow(vein,4.)*.22;
  o=vec4(pow(clamp(col,0.,1.),vec3(.92)),1.);
}`;

  function avvia(cv) {
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return { stop() {} };
    const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    let pr;
    try {
      pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    } catch (e) { return { stop() {} }; }
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(pr, 'uRes'), uT = gl.getUniformLocation(pr, 'uT');

    const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let scala = Math.min(devicePixelRatio || 1, 2) * .6;      // risoluzione di disegno: il rumore è morbido, il telefono la allarga
    let w = 0, h = 0, raf = 0, ferma = false, visibile = true, ultimo = 0, lenti = 0, conta = 0, tempoMedio = 0;
    const misura = () => {
      const nw = Math.max(2, Math.round(cv.clientWidth * scala)), nh = Math.max(2, Math.round(cv.clientHeight * scala));
      if (nw !== w || nh !== h) { w = cv.width = nw; h = cv.height = nh; gl.viewport(0, 0, w, h); gl.uniform2f(uRes, w, h); }
    };
    const disegna = fase => { misura(); gl.uniform1f(uT, fase); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const ciclo = t => {
      raf = 0;
      if (ferma || !visibile || document.hidden) return;
      raf = requestAnimationFrame(ciclo);
      if (t - ultimo < 1000 / FPS - 2) return;
      const t0 = performance.now();
      ultimo = t;
      disegna((t % PERIODO) / PERIODO);
      // se il telefono fa fatica si abbassa la risoluzione (il movimento è lento, non se ne accorge)
      tempoMedio += performance.now() - t0; conta++;
      if (conta === 30) { if (tempoMedio / conta > 22 && scala > .3) { scala *= .75; lenti++; } conta = 0; tempoMedio = 0; }
    };
    const riparti = () => { if (!ridotto && !raf && !ferma && visibile && !document.hidden) raf = requestAnimationFrame(ciclo); };
    const fermaRaf = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const onVis = () => { if (document.hidden) fermaRaf(); else riparti(); };
    document.addEventListener('visibilitychange', onVis);
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { visibile = es[es.length - 1].isIntersecting; if (visibile) { if (ridotto) disegna(FASE_FERMA); riparti(); } else fermaRaf(); }) : null;
    if (io) io.observe(cv);
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { if (ridotto || !raf) disegna(ridotto ? FASE_FERMA : ((performance.now() % PERIODO) / PERIODO)); }) : null;
    if (ro) ro.observe(cv);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); fermaRaf(); });
    if (ridotto) disegna(FASE_FERMA); else riparti();
    return {
      stop() {
        ferma = true; fermaRaf(); document.removeEventListener('visibilitychange', onVis);
        if (io) io.disconnect(); if (ro) ro.disconnect();
        const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext();
      },
    };
  }
  self.DARKMATTER = { avvia };
})();
