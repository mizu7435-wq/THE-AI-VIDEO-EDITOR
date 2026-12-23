// Living-paint renderer. A scene is drawn as a flat colour guide; the picture you see is thousands of
// oil brush strokes that sample that guide, follow a flow field, drift, and are continually repainted.
(() => {
const W = 1080, H = 1920, GW = 540, GH = 960;
const NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
const QUAD = HEAD + 'out vec2 uv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);uv=p;gl_Position=vec4(p*2.-1.,0,1);}';

// edge direction of the guide, stored as a doubled angle so it can be blurred
const TENSOR = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D G;
float L(vec2 d){return dot(textureLod(G,uv+d/vec2(${GW}.,${GH}.),1.).rgb,vec3(.35,.5,.25));}
void main(){float a=L(vec2(-2,-2)),b=L(vec2(0,-2)),c=L(vec2(2,-2)),d=L(vec2(-2,0)),e=L(vec2(2,0)),f=L(vec2(-2,2)),g=L(vec2(0,2)),h=L(vec2(2,2));
vec2 q=vec2(c+2.*e+h-a-2.*d-f,f+2.*g+h-a-2.*b-c)*.25;o=vec4(q.x*q.x-q.y*q.y,2.*q.x*q.y,length(q),1.);}`;

const STROKE_V = HEAD + NOISE + `
uniform sampler2D G,P,T;uniform vec2 grid,size;uniform float time,seed,detail,rate,trans,calm;
uniform vec4 flow;           // direction, turbulence, noise scale, drift px
uniform vec4 swirl[6];       // x, y, strength, radius
out vec2 q;out vec3 col;out float sd;
vec2 field(vec2 p){float a=flow.x+flow.y*(vn(p*flow.z+time*.07)-.5)*6.28;vec2 v=vec2(cos(a),sin(a));
 for(int i=0;i<6;i++){vec2 d=p-swirl[i].xy;float r=length(d)+1.;v+=vec2(-d.y,d.x)/r*swirl[i].z*exp(-r*r/(swirl[i].w*swirl[i].w+1.));}
 return normalize(v+1e-4);}
vec2 dir(vec2 p,out float e){vec2 f=field(p);vec4 t=textureLod(T,p/vec2(${W}.,${H}.),2.);vec4 t0=textureLod(T,p/vec2(${W}.,${H}.),1.);e=t0.z;
 vec2 d2=vec2(f.x*f.x-f.y*f.y,2.*f.x*f.y)*.0016-t.xy;float a=.5*atan(d2.y,d2.x);vec2 v=vec2(cos(a),sin(a));return dot(v,f)<0.?-v:v;}
void main(){
 float id=float(gl_InstanceID),n=grid.x*grid.y;
 id=mod(id*7919.+13.,n);                              // paint in scattered order
 vec2 cell=vec2(mod(id,grid.x),floor(id/grid.x));
 float h=h21(cell+seed),c=time*rate+h*17.,k=floor(c),ph=c-k;sd=h21(cell*1.7+k*3.1+seed);
 vec2 j=vec2(h21(cell+k*1.3+seed+5.),h21(cell-k*2.1+seed+9.));
 vec2 p=(cell+j*1.4-.2)/grid*vec2(${W}.,${H}.);
 if(detail>0.&&smoothstep(detail*.6,detail*1.4,textureLod(T,p/vec2(${W}.,${H}.),1.).z)<h11(sd*77.)*.9+.05){gl_Position=vec4(-9,-9,0,1);return;}
 float e;vec2 v=dir(p,e);p+=v*(ph-.5)*flow.w;
 vec2 u0=clamp(p/vec2(${W}.,${H}.),.002,.998);
 float far=distance(p,vec2(540.,900.))/1200.;
 bool nw=trans>=1.||trans*1.5>far*.6+sd*.75;
 float lod=log2(size.y/3.);
 col=nw?textureLod(G,u0,lod).rgb:textureLod(P,u0,lod).rgb;
 float busy=trans<1.?1.+(.5-.35*calm)*sin(trans*3.1416):1.;
 float grow=smoothstep(0.,.18,ph)*smoothstep(1.,.8,ph);
 float len=size.x*(.65+.7*h11(sd*91.))*(.35+.65*grow)*busy*mix(1.,.6,smoothstep(.02,.2,e)),wid=size.y*(.7+.6*h11(sd*37.))*grow*busy;
 float lum=dot(col,vec3(.3,.55,.15));
 float r1=h11(sd*311.)-.5,r2=h11(sd*173.)-.5,r3=h11(sd*57.);
 float nz=1.-.5*calm;col*=1.+r1*.42*nz;col+=vec3(r2*.10,-r2*.02,-r2*.11)*(.25+lum)*nz;
 if(calm<.5&&r3>.93&&detail==0.)col=mix(col,col.brg*1.3+.03,.35);  // stray complementary fleck
 int s=gl_VertexID>>1;float u=float(s)/4.*2.-1.,w=float(gl_VertexID&1)*2.-1.;
 float e2;vec2 v2=dir(p+v*len*.5,e2),v1=dir(p-v*len*.5,e2);vec2 bend=(v2-v1)*.22*len;
 vec2 ctr=p+v*u*len*.5+bend*(u*u-.33)*.5;vec2 tan_=normalize(v*len*.5+bend*u);
 vec2 pos=ctr+vec2(-tan_.y,tan_.x)*w*wid*.5;q=vec2(u,w);
 if(wid<.5)pos=vec2(-9999.);
 gl_Position=vec4(pos.x/${W}.*2.-1.,1.-pos.y/${H}.*2.,0,1);}`;
const STROKE_F = HEAD + `uniform sampler2D B;in vec2 q;in vec3 col;in float sd;layout(location=0)out vec4 o;layout(location=1)out vec4 hh;
void main(){vec4 n=textureLod(B,vec2(q.y*7.+sd*90.,q.x*1.8+sd*40.)/64.,0.);float b=n.r,b2=textureLod(B,vec2(q.y*15.+sd*50.,q.x*2.5+sd*9.)/64.,0.).g;
 float br=b*.65+b2*.35;float edge=1.-abs(q.y);float end=1.-abs(q.x);
 float a=smoothstep(0.,.35,edge+(br-.5)*.35)*smoothstep(0.,.3,end+(br-.5)*.55);
 a=clamp(a*1.15,0.,1.)*.95;
 o=vec4(col*(.84+.32*br),a);hh=vec4(br*.75+.25*edge,0,0,a);}`;

const FINAL = HEAD + NOISE + `in vec2 uv;out vec4 o;uniform sampler2D C,D,G,I,J;uniform float time,glow,trans,flash,vig,calm;
vec4 ink(sampler2D s,vec2 u){float k=floor(time*mix(9.,4.,calm));vec2 w=vec2(vn(u*vec2(26,46)+k*7.3),vn(u*vec2(26,46)+31.+k*3.7))-.5;return texture(s,u+w*vec2(.0052,.0029));}
void main(){vec2 t=vec2(uv.x,uv.y),px=1./vec2(${W}.,${H}.);vec2 g=vec2(uv.x,1.-uv.y);
 vec3 c=texture(C,t).rgb;float h0=texture(D,t).r;
 vec2 n=vec2(texture(D,t+vec2(px.x,0)).r-texture(D,t-vec2(px.x,0)).r,texture(D,t+vec2(0,px.y)).r-texture(D,t-vec2(0,px.y)).r);
 float li=dot(n,vec2(-.75,.8));c*=1.+li*.75;c+=max(li,0.)*max(li,0.)*.5;
 vec4 a=ink(I,g),b=ink(J,g);vec4 k=mix(b,a,smoothstep(.2,.7,trans));
 float dry=smoothstep(.12,.5,h0+k.a*.35);c=mix(c,k.rgb/max(k.a,.001),k.a*dry*.93);
 vec3 bl=textureLod(G,g,4.).rgb*.5+textureLod(G,g,5.5).rgb*.5;c+=max(bl-.42,0.)*glow*vec3(1.,.82,.55);
 float weave=sin(gl_FragCoord.x*1.57)*sin(gl_FragCoord.y*1.57);c*=1.+weave*.018;
 vec2 d=uv-.5;c*=max(.12,1.-vig*dot(d,d)*1.4);c+=flash*vec3(1.,.86,.6);c=pow(max(c,0.),vec3(.86));
 float mx=max(c.r,max(c.g,c.b));c*=(mx>.75?.75+.25*(1.-exp(-(mx-.75)*2.2)):mx)/max(mx,.001);c=c*c*(3.-2.*c)*.4+c*.66;o=vec4(c,1);}`;

const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false });
gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
function prog(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const c = {}; return { p, u: (n) => (n in c ? c[n] : (c[n] = gl.getUniformLocation(p, n))) }; }
function tex(w, h, fmt, mip) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? 8 : 1, fmt, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
function fbo(...ts) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; }
const pT = prog(QUAD, TENSOR), pS = prog(STROKE_V, STROKE_F), pF = prog(QUAD, FINAL);
const tG = tex(GW, GH, gl.RGBA8, 1), tP = tex(GW, GH, gl.RGBA8, 1), tI = tex(W, H, gl.RGBA8), tJ = tex(W, H, gl.RGBA8), tT = tex(270, 480, gl.RGBA16F, 1), tC = tex(W, H, gl.RGBA8), tD = tex(W, H, gl.RGBA8);
// bristle noise, looked up instead of computed for every pixel of every stroke
const tB = tex(64, 64, gl.RGBA8); { const d = new Uint8Array(64 * 64 * 4); let q = 7; for (let i = 0; i < d.length; i++) { q = (Math.imul(q, 1103515245) + 12345) >>> 0; d[i] = q >>> 23; } gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); }
const fT = fbo(tT), fC = fbo(tC, tD), fCol = fbo(tC), fG = fbo(tG), fP = fbo(tP);
gl.bindVertexArray(gl.createVertexArray());
const bind = (p, m) => Object.entries(m).forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(n), i); });
const up = (t, c, mip) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); if (mip) gl.generateMipmap(gl.TEXTURE_2D); };
gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

// cols, rows, length, width, edge threshold (0 = everywhere), repaint rate
const LAYERS = [[26, 46, 190, 62, 0, 0.5], [54, 96, 104, 27, 0, 0.8], [84, 150, 58, 14, 0.035, 1.1], [130, 232, 30, 7.5, 0.075, 1.4]];

// guide/inks are canvases; opt = {flow:{dir,turb,scale,drift,swirls}, glow, trans, flash, vig}
window.paint = (guide, ink, prevGuide, prevInk, time, opt) => {
  up(tG, guide, 1); up(tI, ink);
  const trans = prevGuide ? opt.trans : 1;
  if (prevGuide) { up(tP, prevGuide, 1); up(tJ, prevInk); }
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fT); gl.viewport(0, 0, 270, 480); gl.useProgram(pT.p); bind(pT, { G: tG }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindTexture(gl.TEXTURE_2D, tT); gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fC); gl.viewport(0, 0, W, H); gl.clearColor(0.03, 0.04, 0.1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  // underpainting: the flat guide itself, so no bare canvas shows between strokes
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, trans < 0.5 ? fP : fG); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fCol); gl.blitFramebuffer(0, 0, GW, GH, 0, H, W, 0, gl.COLOR_BUFFER_BIT, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, fC);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(pS.p); bind(pS, { G: tG, P: tP, T: tT, B: tB });
  const f = { dir: 0, turb: 0.5, scale: 0.002, drift: 60, swirls: [], ...opt.flow };
  gl.uniform4f(pS.u('flow'), f.dir, f.turb, f.scale, f.drift); gl.uniform1f(pS.u('time'), time); gl.uniform1f(pS.u('trans'), trans); gl.uniform1f(pS.u('calm'), opt.calm || 0);
  const sw = new Float32Array(24); f.swirls.slice(0, 6).forEach((s, i) => sw.set(s, i * 4)); gl.uniform4fv(pS.u('swirl[0]'), sw);
  LAYERS.forEach(([c, r, l, w, d, rt], i) => { gl.uniform2f(pS.u('grid'), c, r); gl.uniform2f(pS.u('size'), l, w); gl.uniform1f(pS.u('detail'), d); gl.uniform1f(pS.u('rate'), rt * (1 - 0.55 * (opt.calm || 0))); gl.uniform1f(pS.u('seed'), i * 31.7); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 10, c * r); });
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(pF.p); bind(pF, { C: tC, D: tD, G: tG, I: tI, J: prevGuide ? tJ : tI });
  for (const [k, v] of Object.entries({ time, glow: opt.glow ?? 0.7, trans, flash: opt.flash || 0, vig: opt.vig ?? 0.7, calm: opt.calm || 0 })) gl.uniform1f(pF.u(k), v);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return cv;
};
})();
