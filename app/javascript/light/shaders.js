// One wall, one fragment shader.
//   R     size of the canvas, in its own pixels      T, B, Z  the lettering's distance field, where it sits, and its scale
//   L     from a point on the wall back to the sun   SC       colour and strength of direct sun
//   SK    open shade: strength, and how far its soft shadow falls
//   P, C  eight lamps: x, y, strength, reach, and their colours. Seven doors, then the visitor's own
//   CONE  1 when the doors stand on the floor and throw their light upwards, 0 when they are beside the wall
export const VERTEX = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

export const FRAGMENT = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 R; uniform sampler2D T; uniform vec4 B; uniform vec2 L; uniform vec3 SC; uniform vec4 P[8]; uniform vec3 C[8]; uniform int N; uniform float K; uniform vec2 SK; uniform float Z; uniform float CONE;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float plaster(vec2 p){return vn(p*.006)*2.2+vn(p*.03)*.5+vn(p*.17)*.10+vn(p*.62)*.055;}
// signed distance to the lettering, in px (negative inside)
float sd(vec2 p){vec2 u=(p-B.xy)/B.zw,c=clamp(u,.002,.998);return texture(T,c).r*Z+length((u-c)*B.zw);}
// sphere-traced soft shadow towards a point light (Quilez): the closest near-miss sets the penumbra
float shade(vec2 p,vec2 l,float k){vec2 d=l-p;float D=length(d);d/=D;float s=1.,t=2.+3.*h21(p),ph=1e9;
  for(int i=0;i<40;i++){float h=sd(p+d*t);if(h<.3)return 0.;float y=h*h/(2.*ph),q=sqrt(max(h*h-y*y,0.));s=min(s,k*q/max(.5,t-y));ph=h;t+=clamp(h*.85,1.5,70.);if(t>D)break;}
  return s*s*(3.-2.*s);}
// the sun is directional: the shadow is the lettering slid along L; the penumbra widens with distance
float sunShade(vec2 p){float D=length(L);if(D<1.)return 1.;vec2 d=L/D;float s=1.,t=1.+2.*h21(p);
  for(int i=0;i<30;i++){float h=sd(p+d*t);s=min(s,.5+.5*h/(1.+t*.055));if(s<=0.)return 0.;t+=max(abs(h)*.8,2.);if(t>D)break;}
  return s*s*(3.-2.*s);}
// skylight: tall panes, projected on the wall along the sun vector
float panes(vec2 p){vec2 q=(p+L*1.15-vec2(R.x*.5,R.y*.1))/R.y;float w=.34,m=0.;
  for(int i=-1;i<=1;i++){vec2 a=abs(q-vec2(float(i)*.43,.0))-vec2(w*.5,.62);float e=length(max(a,0.))+min(max(a.x,a.y),0.);m=max(m,1.-smoothstep(-.012,.03,e));}
  return m;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y); float d=sd(p);
  float e=1.5; float a=plaster(p); vec2 g=vec2(plaster(p+vec2(e,0))-a,plaster(p+vec2(0,e))-a)/e; vec3 n=normalize(vec3(-g*6.,1.));
  vec2 w=vec2(sd(p+vec2(2,0))-d,sd(p+vec2(0,2))-d)*.5; float ins=1.-smoothstep(-.9,.9,d), bev=smoothstep(-3.2,0.,d);
  vec3 nl=normalize(vec3(w*bev*1.25,1.)), nn=normalize(mix(n,nl,ins));
  vec3 c=vec3(.0014)*(.75+a*.35);
  float up=length(SC); if(up>.001){float pn=panes(p); vec3 sl=normalize(vec3(L/R.y*3.,.9)); float m=max(dot(nn,sl),0.); float sh=mix(sunShade(p),1.,ins);
    c+=SC*m*sh*(pn*.036+.0035)*(1.+ins*9.); c+=SC*ins*.035;}
  // open shade: the sun is up but behind the wall, so only the sky lights it. Cool, even, brighter near the top, with a wide soft shadow straight down
  if(SK.x>.002){float dp=SK.y; float ao=mix(.16,1.,smoothstep(-.35,1.15,sd(p-vec2(0.,dp*.62))/dp)); float fall=mix(1.,.42,smoothstep(0.,1.,p.y/R.y));
    float m=max(dot(nn,normalize(vec3(0.,-.55,.83))),0.); c+=vec3(.052,.063,.082)*SK.x*fall*m*mix(ao,1.,ins)*(1.+ins*3.4);}
  for(int i=0;i<N;i++){ if(P[i].z<.002)continue; vec2 v=P[i].xy-p; float D2=dot(v,v),r=P[i].w; float at=1./(1.+D2/(r*r)); at*=at; if(at*P[i].z<.0012)continue;
    vec3 ld=normalize(vec3(v,r*.42)); float m=max(dot(nn,ld),0.); float over=smoothstep(6.,-10.,sd(P[i].xy)); float sh=ins>.99?1.:mix(shade(p,P[i].xy,i<7?13.:11.),1.,max(ins,over)); if(i<7){float a2=abs(v.x)/max(v.y*-1.+r*.22,1.); if(v.y>0.)a2=abs(v.x)/(v.y+r*.30); sh*=1.-CONE*smoothstep(.55,2.1,a2);}
    c+=C[i]*P[i].z*at*m*sh*(1.+ins*2.2);}
  c+=vec3(.27,.268,.262)*ins*K;                     // the name never drops below a readable level
  c=1.-exp(-c*1.9); c=pow(c,vec3(1./2.2)); c+=(h21(p+.5)-.5)/255.*1.6; o=vec4(c,1.);
}`;
