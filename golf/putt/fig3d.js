/* golf/putt/fig3d.js: THE PEOPLE OF THE WALK FROM BEHIND HIM (?walk=b), in pixels, lit by the world they stand in.

   The golfer, the locals and the greeters are the 3D golfer's own pictures (golfer3d.js, the same model, colours, hats and clubs), drawn
   at twice the pixels and from twenty four sides, so a camera that goes round him sees him turn. A picture is kept as what is IN each
   pixel and not as a finished colour: which five step colour ramp, which way the surface faces, how deep it lies. The card then lights it
   with the walk's own sun (kit3d.js SUN) and picks one of the painter's five tones, so the light stays put in the world while he turns.
   The outline, the seams and the shade where one part meets another are the painter's rules (PXHD paint in index.html).

     get(look, pose, a)   the picture nearest to angle a (radians round from facing away), or null while the first is being made
     folk(key, fn, w, d, h, a)   the same for one of the folk, who are built from a colour function and not from the golfer
     want(look, pose, n)  make this one, side n of 24, soon
     work(ms)             make what has been asked for, a few rows at a time
     draw(g, V, L, env)   put them on the card: [{ f, fs, x, y, z, lit, cast }], each with its shadow

   A shadow is his own outline as the sun sees him: the same pictures again, since the sun stands as high as the camera looks down. */
(function(){
'use strict';
var API = 1, N = 24, K = 2, EL = 42 * Math.PI / 180, CE = Math.cos(EL), SE = Math.sin(EL), TALL = 2.5 * 0.97;
var clamp = function(v, a, b){ return v < a ? a : v > b ? b : v; }, wrap = function(a){ return Math.atan2(Math.sin(a), Math.cos(a)); };
/* a person's pictures: { id, f:{ 'pose|n':frame }, pal, ix, n colours, used } */
var SETS = new Map(), Q = [], LIVE = 0, MAXSETS = 10;
function keyOf(look){ return typeof look === 'string' ? look : JSON.stringify(look || {}); }
function setOf(look, id){ id = id || keyOf(look); var s = SETS.get(id); if (!s){ s = { id:id, look:look, f:{}, ix:new Map(), n:1, pal:new Uint8Array(256 * 5 * 4), v:1, ready:0 }; SETS.set(id, s); if (SETS.size > MAXSETS){ var old = null; SETS.forEach(function(q){ if (q !== s && (!old || q.used < old.used)) old = q; }); if (old){ old.gone = true; SETS.delete(old.id); BIN.push(old); } } } s.used = ++LIVE; return s; }
var BIN = [];   // sets let go of, their textures given back at the next draw
function rgb(h){ var n = parseInt(h.slice(1), 16); return h.length < 7 ? rgb('#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]) : [n >> 16, n >> 8 & 255, n & 255]; }
// a ramp's place in a person's palette: five colours, deep to bright. A single colour is the same five times
function inkOf(s, r, one){ if (!r) return 0; var k = Array.isArray(r) ? one != null ? r[one] : r.join() : r, i = s.ix.get(k); if (i) return i; if (s.n > 255) return 255; i = s.n++; s.ix.set(k, i); for (var t = 0; t < 5; t++){ var c = rgb(Array.isArray(r) ? r[one != null ? one : t] : r); s.pal.set([c[0], c[1], c[2], 255], (i * 5 + t) * 4); } s.v++; return i; }
/* the picture out of its cells. at(x, y): null or { ink, nx, ny, nz, z, off, gloss, bias, m }. How one part shades and outlines the next is
   decided here, once, as the painter does it; how light it is, on the card. byDepth: only a step in depth is a seam (the folk) */
function pack(s, W, H, at, ax, ay, unit, byDepth){ var x0 = W, x1 = -1, y0 = H, y1 = -1, G = [], x, y, c; for (y = 0; y < H; y++) for (x = 0; x < W; x++){ c = G[y * W + x] = at(x, y); if (c){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } if (x1 < 0) return null;
  var w = x1 - x0 + 1, h = y1 - y0 + 1, d = new Uint8Array(w * h * 8), up = [[0, -1], [1, 0], [-1, 0]], dn = [[0, 1], [1, 0], [-1, 0]], g = function(i, j){ return i < 0 || j < 0 || i >= W || j >= H ? null : G[j * W + i]; }, step = byDepth ? 2.2 : 0;
  for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++){ c = G[y * W + x]; if (!c) continue; var off = clamp(c.off || 0, -2, 3), cap = 0, i, o;
    if (!c.fix){ for (i = 0; i < 3; i++){ o = g(x + up[i][0], y + up[i][1]); if (o && !o.noCast && (byDepth ? o.z > c.z + step : o.m !== c.m && o.z > c.z)){ off--; break; } } for (i = 0; i < 3; i++){ o = g(x + dn[i][0], y + dn[i][1]); if (o && !o.noOut && (byDepth ? o.z < c.z - step : o.m !== c.m && o.z < c.z)){ cap = 1; break; } } }
    var e = function(i, j){ var q = g(x + i, y + j); return !q || q.noOut; }; if (!c.noOut && !c.fix) if (e(0, 1) || e(1, 0) || e(0, -1) || e(-1, 0)) cap = 2;
    var p = ((y - y0) * w * 2 + x - x0) * 4, r = p + w * 4; d[p] = c.ink; d[p + 1] = clamp(Math.round(c.nx * 127) + 128, 0, 255); d[p + 2] = clamp(Math.round(c.ny * 127) + 128, 0, 255); d[p + 3] = (off + 3) | cap << 3 | Math.min(2, c.gloss || 0) << 5; d[r] = clamp(Math.round((c.z / unit + 32) * 4), 0, 255); d[r + 1] = clamp(Math.round((c.bias || 0) * 100) + 128, 0, 255); d[r + 3] = 255; }
  return { set:s, w:w, h:h, ax:ax - x0, ay:ay - y0, k:unit, d:d, tex:null, gl:null }; }
/* one picture of the golfer, some rows at a time */
function* golfer(s, pose, n){ var R = window.RTT_G3D; if (!R || !R.fine) return null; var rows = [], q, H = 1e9, y = 0, st = 22; for (; y < H; y += st){ q = R.fine(s.look, n * 360 / N, pose, K, y, y + st); H = q.H; for (var j = y; j < Math.min(H, y + st); j++) rows[j] = q.s.g[j]; yield; }
  var ink = new Map(), at = function(x, y){ var c = rows[y][x]; if (!c) return null; if (c.nx != null) return c; var v = c.n ? c.n(x + 0.5, y + 0.5) : [0, 0, 1], l = Math.hypot(v[0], v[1], v[2]) || 1, r = q.colourOf(c, x, y), fix = c.t != null || !Array.isArray(r); c.ink = inkOf(s, r, Array.isArray(r) && c.t != null ? clamp(c.t, 0, 4) : null); c.nx = v[0] / l; c.ny = v[1] / l; c.off = c.dt || 0; c.fix = fix; return c; };
  var f = pack(s, q.W, q.H, at, q.ball[0], q.ball[1], K); if (f) f.tall = q.fig / K; return f; }
/* one of the folk: the colour function that builds him, read finely, its skin turned and drawn a pixel at a time like the rest */
var FU = 1 / 24;
function* folkSkin(s, o){ var KT = window.RTT_PUTT_KIT, g = KT.own(o.fn, o.w, o.d, o.h, FU), A = g.a, nx = g.nx, ny = g.ny, nz = g.nz, L = [], full = function(i, j, k){ return i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz && A[(k * ny + j) * nx + i] ? 1 : 0; }; yield;
  for (var k = 0; k < nz; k++){ for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++){ var c = A[(k * ny + j) * nx + i]; if (!c || (full(i - 1, j, k) && full(i + 1, j, k) && full(i, j - 1, k) && full(i, j + 1, k) && full(i, j, k - 1) && full(i, j, k + 1))) continue; var a = 0, b = 0, d = 0; for (var p = -2; p < 3; p++) for (var q = -2; q < 3; q++) for (var r = -2; r < 3; r++) if (!full(i + p, j + q, k + r)){ a += p; b += q; d += r; } var l = Math.hypot(a, b, d) || 1; L.push([(i + 0.5 - g.ox), (j + 0.5 - g.oy), (k + 0.5 - g.oz), a / l, b / l, d / l, KT.hue(c)]); } if ((k & 7) === 7) yield; }
  s.skin = L; s.up = nz - g.oz; return null; }
function* folkPic(s, n){ if (!s.skin) yield* folkSkin(s, s.o); var a = n * 2 * Math.PI / N, C = Math.cos(a), S = Math.sin(a), m = Math.ceil(s.up * 1.5) + 40, W = m, H = m, ox = W / 2, oy = H - 34, Z = new Float32Array(W * H).fill(-1e9), I = new Int32Array(W * H), L = s.skin, i;
  // he is built looking along his own +y; a: turned that far round from facing away
  var turn = function(x, y){ return [-(x * C - y * S), -(x * S + y * C)]; };
  for (i = 0; i < L.length; i++){ var p = L[i], t = turn(p[0], p[1]), v = turn(p[3], p[4]), nzv = p[5] * SE + v[1] * CE; if (nzv < -0.25) continue; var X = t[0] + ox, Y = -p[2] * CE + t[1] * SE + oy, D = p[2] * SE + t[1] * CE; for (var q = 0; q < 4; q++){ var x = Math.floor(X - 0.5 + (q & 1)), y = Math.floor(Y - 0.5 + (q >> 1)), w = Math.abs(x + 0.5 - X) + Math.abs(y + 0.5 - Y); if (x < 0 || y < 0 || x >= W || y >= H || w > 1.02) continue; var dd = D - w * 0.6; if (dd > Z[y * W + x]){ Z[y * W + x] = dd; I[y * W + x] = i + 1; } } if ((i & 4095) === 4095) yield; }
  var PQ = window.PXHD, at = function(x, y){ var i = I[y * W + x]; if (!i) return null; var p = L[i - 1], v = turn(p[3], p[4]); return { ink:inkOf(s, PQ.ramp(p[6])), nx:v[0], ny:-p[5] * CE + v[1] * SE, z:Z[y * W + x], off:0, gloss:0, bias:0, m:p[6] }; };
  yield; var u = 1 / FU / 15.7, f = pack(s, W, H, at, ox, oy, u, true); if (f){ f.ft = FU; } return f; }
/* ------------------------------------------------------------------------------------------------- asking for them */
function ask(s, pose, n, first){ var key = pose + '|' + n; if (s.f[key] !== undefined) return s.f[key]; var i = Q.findIndex(function(q){ return q.s === s && q.key === key; }); if (i >= 0){ if (first && i > 1){ var q = Q.splice(i, 1)[0]; Q.splice(1, 0, q); } return null; } Q.splice(first ? Math.min(1, Q.length) : Q.length, 0, { s:s, key:key, pose:pose, n:n }); return null; }
function side(a){ return ((Math.round(a / (2 * Math.PI) * N) % N) + N) % N; }
// the nearest there is: this step from the next side along, or this side in another step, before nothing at all
function best(s, pose, n){ var f = s.f[pose + '|' + n], d, k; if (f) return f; for (d = 1; d <= 3; d++) for (k = -1; k < 2; k += 2) if ((f = s.f[pose + '|' + ((n + k * d + N) % N)])) return f; if ((f = s.f['ws|' + n])) return f; for (d = 1; d <= N / 2; d++) for (k = -1; k < 2; k += 2) if ((f = s.f['ws|' + ((n + k * d + N) % N)]) || (f = s.f[pose + '|' + ((n + k * d + N) % N)])) return f; for (k in s.f) if (s.f[k]) return s.f[k]; return null; }
function get(look, pose, a){ var s = setOf(look), n = side(a); ask(s, pose, n, true); return best(s, pose, n); }
function want(look, pose, n){ ask(setOf(look), pose, ((n % N) + N) % N); }
function folk(key, o, a){ var s = setOf(null, 'folk|' + key); s.o = s.o || o; var n = side(a); ask(s, 'ws', n, true); return best(s, 'ws', n); }
function work(ms){ var t0 = performance.now(); while (Q.length){ var q = Q[0]; if (q.s.gone){ Q.shift(); continue; } if (!q.g) q.g = q.s.o ? folkPic(q.s, q.n) : golfer(q.s, q.pose, q.n); var r; try{ r = q.g.next(); }catch(e){ r = { done:true, value:null }; try{ console.warn('putt fig', q.key, e); }catch(_){} } if (r.done){ q.s.f[q.key] = r.value || null; if (r.value) q.s.ready++; Q.shift(); } if (performance.now() - t0 >= ms) break; } return Q.length; }
/* ------------------------------------------------------------------------------------------------- on the card */
var HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
var VS = HEAD + 'layout(location=0) in vec2 p;uniform vec4 uR;uniform vec2 uZ;out vec2 q;void main(){q=p;vec2 s=mix(uR.xy,uR.zw,p);gl_Position=vec4(s*uZ.y,uZ.x,uZ.y);}';
var FS = HEAD + 'in vec2 q;uniform sampler2D uT;uniform sampler2D uP;uniform ivec2 uS;uniform vec3 uSun;uniform float uLit;uniform vec3 uAmb;uniform vec4 uD;uniform float uA;uniform vec3 uHaze;uniform float uH;out vec4 o;\n' +
  // one pixel of him: its tone by the walk's sun, with a little of the painter's own light from over the shoulder so a face in shade is still a face
  'vec4 cell(ivec2 c,out float z){z=0.;if(c.x<0||c.y<0||c.x>=uS.x||c.y>=uS.y)return vec4(0.);ivec4 a=ivec4(texelFetch(uT,c,0)*255.+.5);if(a.x==0)return vec4(0.);vec4 b=texelFetch(uT,c+ivec2(uS.x,0),0)*255.;z=b.x/4.-32.;vec3 n=vec3(vec2(a.yz)-128.,0.)/127.;n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));\n' +
  'float s=dot(n,uSun),f=dot(n,vec3(-.475,-.622,.622)),d=mix(f*.62+.06,s*.66+f*.34+.1,uLit)+(b.y-128.)/100.;int k=a.w>>5,m=(a.w>>3)&3,t=d>.92?(k>0?4:3):d>.74?3:d>.36?2:d>.04?1:0;if(k>1&&d>.88)t=4;t=clamp(t+(a.w&7)-3,0,4);\n' +
  // the seam where a part passes over another, and the soft outline: dark on the shade side, a rim of light on the side the sun is on
  'if(m==1)t=min(t,1);else if(m==2){float e=dot(n.xy,normalize(uSun.xy+1e-4));t=uLit>.5&&e>.45?max(t,3):clamp(t-1,0,e>0.?2:1);}\n' +
  'return vec4(texelFetch(uP,ivec2(t,a.x),0).rgb,1.);}\n' +
  // each of his pixels is a clean square at any size: only the hair's breadth between two of them is blended
  'void main(){vec2 tc=q*vec2(uS),f=max(fwidth(tc),vec2(1e-4)),t=tc-.5,i=floor(t),w=clamp((t-i-.5)/f+.5,0.,1.);ivec2 c=ivec2(i);float z0,z1,z2,z3;vec4 a=cell(c,z0),b=cell(c+ivec2(1,0),z1),d=cell(c+ivec2(0,1),z2),e=cell(c+ivec2(1,1),z3);vec4 m=vec4((1.-w.x)*(1.-w.y),w.x*(1.-w.y),(1.-w.x)*w.y,w.x*w.y);m*=vec4(a.a,b.a,d.a,e.a);float s=m.x+m.y+m.z+m.w;if(s<.05)discard;\n' +
  'vec3 v=(a.rgb*m.x+b.rgb*m.y+d.rgb*m.z+e.rgb*m.w)/s*uAmb;float z=uD.x-(z0*m.x+z1*m.y+z2*m.z+z3*m.w)/s*uD.y;gl_FragDepth=clamp((uD.z+uD.w/z)*.5+.5,0.,1.);o=vec4(mix(v,uHaze,uH),s*uA);}';
var VG = HEAD + 'layout(location=0) in vec3 p;layout(location=1) in vec2 t;uniform mat4 uM;out vec2 q;void main(){q=t;gl_Position=uM*vec4(p,1.);}';
var FG = HEAD + 'in vec2 q;uniform sampler2D uT;uniform ivec2 uS;uniform float uA;uniform float uF;uniform vec2 uK;out vec4 o;float in1(ivec2 c){return c.x<0||c.y<0||c.x>=uS.x||c.y>=uS.y?0.:step(.002,texelFetch(uT,c,0).r);}float at(vec2 p){vec2 t=p-.5,i=floor(t),f=t-i;ivec2 c=ivec2(i);return mix(mix(in1(c),in1(c+ivec2(1,0)),f.x),mix(in1(c+ivec2(0,1)),in1(c+ivec2(1,1)),f.x),f.y);}\n' +
  // sharp at his feet, a little softer the further it falls
  'void main(){float h=max(0.,uF-q.y),r=1.+h*uK.x,s=at(q)*2.;for(int i=0;i<6;i++){float a=float(i)*1.0472;s+=at(q+vec2(cos(a),sin(a))*r);s+=at(q+vec2(cos(a+.52),sin(a+.52))*r*2.)*.6;}s/=11.6;s*=mix(1.,.45,smoothstep(.15,1.,h/uK.y));if(s<.01)discard;o=vec4(.10,.15,.28,s*uA);}';
/* HIS SHADOW (the owner, 2026-12-28: softer). It falls away from the sun as every other does, but a person's is short, light and soft, and
   goes to nothing toward the head, so it seats him on the ground and never competes with him. Three numbers. */
var SHORT = 0.74, DARK = 0.5, SOFT = 0.032;
function setup(g){ var C = window.RTT_PUTT_CAM, gl = g.gl; g.fig = { F:C.prog(gl, VS, FS), S:C.prog(gl, VG, FG), vb:gl.createBuffer(), va:gl.createVertexArray() }; gl.bindVertexArray(g.fig.va); gl.bindBuffer(gl.ARRAY_BUFFER, g.fig.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindVertexArray(null); }
function near(gl){ [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function(k){ gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); }); }
function pic(gl, f){ if (f.gl !== gl){ f.gl = gl; f.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, f.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, f.w * 2, f.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, f.d); near(gl); } else gl.bindTexture(gl.TEXTURE_2D, f.tex); }
function inks(gl, s){ if (s.gl !== gl || !s.tex){ s.gl = gl; s.tex = gl.createTexture(); s.tv = 0; } gl.bindTexture(gl.TEXTURE_2D, s.tex); if (s.tv !== s.v){ s.tv = s.v; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 5, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, s.pal); near(gl); } }
function ftOf(f){ return f.ft || TALL / (f.tall * f.k); }   // a picture's pixel in the trail's feet
/* L: who is out, [{ f his picture, fs his picture as the sun sees him, x, y, z, lit 0 to 1, flat }]. env: { m the camera's matrix, qn, qw its depth,
   sun, haze, fog:[from, over], night } */
function draw(g, V, L, env){ var gl = g.gl, p = V.pc; if (!g.fig) setup(g); while (BIN.length){ var old = BIN.pop(); if (old.gl === gl){ gl.deleteTexture(old.tex); for (var k in old.f) if (old.f[k] && old.f[k].gl === gl) gl.deleteTexture(old.f[k].tex); } }
  var G = g.fig, S = env.sun, sh = Math.hypot(S[0], S[1]) || 1, sx = S[0] / sh, sy = S[1] / sh, C = Math.cos(p.yaw), D = Math.sin(p.yaw), r = -S[0] * D + S[1] * C, b = -S[0] * C - S[1] * D, sun = [r, -S[2] * CE + b * SE, S[2] * SE + b * CE], tan = Math.min(2.2, sh / S[2]) * SE / CE * SHORT;
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  // the shadows, on the ground as it lies: his outline as the sun has it, laid away from the sun
  gl.useProgram(G.S.p); gl.uniformMatrix4fv(G.S.u.uM, false, env.m); gl.uniform1i(G.S.u.uT, 0); gl.activeTexture(gl.TEXTURE0); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-3, -3); gl.bindVertexArray(G.va); gl.bindBuffer(gl.ARRAY_BUFFER, G.vb);
  L.forEach(function(a){ var f = a.fs; var k = a.lit * (a.cast == null ? 1 : a.cast); if (!f || k < 0.04 || env.night) return; var u = ftOf(f), NX = 4, NY = 8, A = [], at = function(i, j){ var x = (f.w + 16) * i / NX - 8, y = (f.h + 12) * j / NY - 8, R = (x - f.ax) * u, B = (y - f.ay) * u / SE * tan, X, Y; X = a.x + sy * R + sx * B; Y = a.y - sx * R + sy * B; return [X, Y, (a.flat ? a.z0 : V.groundAt(X, Y)) + 0.03, x, y]; }; for (var i = 0; i < NX; i++) for (var j = 0; j < NY; j++){ var q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; A.push.apply(A, q[0].concat(q[1], q[2], q[0], q[2], q[3])); }
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(A), gl.DYNAMIC_DRAW); pic(gl, f); gl.uniform2i(G.S.u.uS, f.w, f.h); gl.uniform1f(G.S.u.uA, DARK * k * (a.lift ? Math.max(0.4, 1 - a.lift * 0.4) : 1)); gl.uniform1f(G.S.u.uF, f.ay); gl.uniform2f(G.S.u.uK, SOFT, f.ay); gl.drawArrays(gl.TRIANGLES, 0, A.length / 5); });
  gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true);
  // the people, far to near. One right against the lens fades, as a tree there does
  gl.useProgram(G.F.p); gl.uniform1i(G.F.u.uT, 0); gl.uniform1i(G.F.u.uP, 1); gl.uniform3fv(G.F.u.uSun, sun); gl.uniform3fv(G.F.u.uHaze, env.haze); gl.bindVertexArray(g.aq);
  L.map(function(a){ return [V.dep(a.x, a.y, a.z), a]; }).sort(function(a, b){ return b[0] - a[0]; }).forEach(function(q){ var a = q[1], d = q[0], f = a.f; if (d < 2.05) return; var u = ftOf(f), s = p.f * u / d, c = V.pr(a.x, a.y, a.z), x = c[0] - f.ax * s, y = c[1] - f.ay * s, w = f.w * s, h = f.h * s, l = env.night ? 0 : a.lit, sdw = 1 - l; if (x > p.W || y > p.H || x + w < 0 || y + h < 0) return;
    gl.activeTexture(gl.TEXTURE1); inks(gl, f.set); gl.activeTexture(gl.TEXTURE0); pic(gl, f); gl.uniform4f(G.F.u.uR, x / p.W * 2 - 1, 1 - y / p.H * 2, (x + w) / p.W * 2 - 1, 1 - (y + h) / p.H * 2); gl.uniform2f(G.F.u.uZ, d * env.qn + env.qw, d); gl.uniform2i(G.F.u.uS, f.w, f.h); gl.uniform1f(G.F.u.uLit, env.night ? 0.35 : l);
    if (env.night) gl.uniform3f(G.F.u.uAmb, 0.80, 0.82, 0.98); else gl.uniform3f(G.F.u.uAmb, 1.01 - 0.21 * sdw, 1 - 0.18 * sdw, 1 - 0.12 * sdw); gl.uniform4f(G.F.u.uD, d - 0.05, u * f.k, env.qn, env.qw); gl.uniform1f(G.F.u.uA, clamp((d - 2) / 2.6, 0, 1)); var hz = Math.max(0, d - env.fog[0]) / env.fog[1]; gl.uniform1f(G.F.u.uH, clamp(hz * hz, 0, 0.8)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
  gl.bindVertexArray(null); }
window.RTT_PUTT_FIG = { API_VERSION:API, N:N, get:get, folk:folk, want:want, work:work, draw:draw, side:side, sets:function(){ var o = []; SETS.forEach(function(s){ var b = 0, n = 0; for (var k in s.f) if (s.f[k]){ n++; b += s.f[k].d.length; } o.push({ id:s.id.slice(0, 40), n:n, kb:b >> 10, inks:s.n }); }); return o; }, waiting:function(){ return Q.length; } };
})();
