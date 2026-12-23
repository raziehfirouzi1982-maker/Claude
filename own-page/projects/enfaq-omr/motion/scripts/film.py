# «انفاق عمر» shared timing / easing / camera helpers (used by Blender and the compositor)
import math, numpy as np
FPS=30; W,H=1080,1920; DUR=59.6
WORDS=[l.split('|') for l in '''هر|0.08|0.24
پولی|0.40|0.64
که|0.72|0.80
به|0.88|0.96
فقیر|1.08|1.28
می‌دی...|1.36|1.92
انفاق|2.08|2.56
نیست!|2.64|3.24
انفاق|3.52|4.08
یعنی|4.12|4.32
خرجی|4.40|4.80
که|4.84|4.92
یه|4.96|5.12
خلأ|5.20|5.44
رو|5.52|5.68
پُر|5.72|5.92
کنه؛|6.00|6.52
یه|6.56|6.72
نیازِ|6.80|7.20
واقعی|7.28|7.72
رو.|7.76|8.28
وگرنه|8.32|8.64
فقط|8.72|9.04
پول|9.08|9.28
خرج|9.40|9.52
کردی...|9.60|10.29
و|10.35|10.40
دلِ|10.48|10.64
خودت|10.72|10.96
رو|11.04|11.12
آروم.|11.20|11.76
حالا...|12.19|12.68
باارزش‌تر|12.72|13.36
از|13.44|13.60
پول|13.64|13.84
چی|13.92|14.04
داری؟|14.08|14.84
عُمرت!|15.36|16.32
وَالْعَصْرِ|16.72|17.80
إِنَّ|18.08|18.32
الْإِنسَانَ|18.40|19.12
لَفِي|19.20|19.52
خُسْرٍ|19.60|20.36
آی|20.80|20.96
جوونِ|21.04|21.44
بسیجی!|21.52|22.35
محله‌ت|22.37|22.72
ناامنه|22.80|23.20
و|23.28|23.36
شب|23.44|23.60
تا|23.68|23.76
صبح|23.84|23.92
بیداری؟|23.96|24.84
دَمِت|24.88|25.24
گرم،|25.28|25.88
خلأ|25.92|26.16
پُر|26.24|26.40
کردی.|26.48|27.22
ولی|27.34|27.40
اگه|27.44|27.68
اَمنه|27.76|28.08
و|28.16|28.24
نیازی|28.28|28.60
به|28.64|28.72
تو|28.80|28.88
نیست؟|28.96|29.73
داری|29.79|29.92
خُسران|30.00|30.40
می‌کنی.|30.48|31.24
محله|31.36|31.68
هیئت|31.76|32.00
نداره|32.08|32.36
و|32.40|32.48
تو|32.56|32.64
راهش|32.76|32.96
انداختی؟|33.04|34.03
ایول!|34.13|34.89
ولی|34.96|35.08
اگه|35.12|35.36
شهر|35.56|35.76
پُرِ|35.80|36.00
هیئته|36.08|36.48
و|36.56|36.64
تو|36.72|36.80
یکی|36.88|37.09
دیگه|37.12|37.36
اضافه|37.44|37.68
کردی؟|37.76|38.51
بازم|38.53|38.88
خُسران.|38.96|39.80
نیتت|39.91|40.24
خالصه؟|40.32|41.49
قبول!|41.79|42.09
ولی|42.16|42.36
حواست|42.40|42.80
هست|42.88|43.04
عزیزترین|43.12|43.68
سرمایه‌ت|43.80|44.24
کجا|44.32|44.48
داره|44.56|44.76
می‌ره؟|44.80|45.48
پس|45.65|45.72
قبل|45.76|45.92
از|46.00|46.16
هر|46.24|46.40
کاری،|46.48|47.00
کلاهت|47.04|47.49
رو|47.55|47.60
قاضی|47.64|47.92
کن:|48.00|48.53
داری|48.59|48.80
عُمرت|48.88|49.23
رو|49.25|49.28
انفاق|49.36|49.68
می‌کنی...|49.72|50.49
یا|50.56|50.64
فقط|50.72|50.96
خرجش|51.04|51.48
می‌کنی؟|51.52|53.45
برگرفته|53.52|54.08
از|54.16|54.24
طرحِ|54.32|54.64
کلیِ|54.72|55.28
اندیشه‌ی|55.36|55.84
اسلامی.|55.92|56.72'''.split('\n')]
WORDS=[((w[:-1] if w.endswith(".") and not w.endswith("...") else w.replace("...","…")),float(a),float(b)) for w,a,b in WORDS]
AMBER=(1.0,0.50,0.13); GREEN=(0.22,1.0,0.30); RED=(1.0,0.10,0.07)
clamp=lambda x,a=0.,b=1.: np.minimum(np.maximum(x,a),b)
def lin(t,a,b): return clamp((t-a)/(b-a))
def smooth(x): return x*x*(3-2*x)
def smoother(x): return x*x*x*(x*(6*x-15)+10)
def outExpo(x): return np.where(x>=1,1.,1-2.0**(-10*x))
def outCubic(x): return 1-(1-x)**3
def inCubic(x): return x**3
def outBack(x,s=1.7): x=x-1; return 1+x*x*((s+1)*x+s)
def spring(t,f=2.2,d=5.0):  # 0->1 with overshoot + follow-through
    t=np.maximum(t,0); return 1-np.exp(-d*t)*np.cos(2*math.pi*f*t)
def keys(t,ks,ease=smoother):
    """ks: [(time,value-array)], eased segment by segment"""
    if t<=ks[0][0]: return np.array(ks[0][1],float)
    for (a,va),(b,vb) in zip(ks,ks[1:]):
        if t<=b: return np.array(va,float)+(np.array(vb,float)-np.array(va,float))*float(ease((t-a)/(b-a)))
    return np.array(ks[-1][1],float)
def spline(t,ks):
    """Catmull-Rom through keys: continuous camera velocity (one-take)"""
    T=[k[0] for k in ks]; V=[np.array(k[1],float) for k in ks]
    if t<=T[0]: return V[0]
    if t>=T[-1]: return V[-1]
    i=max(j for j in range(len(T)) if T[j]<=t); i=min(i,len(T)-2)
    def m(j):
        if j==0 or j==len(T)-1: return V[0]*0
        a=(V[j]-V[j-1])/(T[j]-T[j-1]); b=(V[j+1]-V[j])/(T[j+1]-T[j])
        return np.where(a*b>0, 2*a*b/(a+b+1e-12), 0)   # monotone: no overshoot
    h=T[i+1]-T[i]; s=(t-T[i])/h
    return (2*s**3-3*s**2+1)*V[i]+(s**3-2*s**2+s)*h*m(i)+(-2*s**3+3*s**2)*V[i+1]+(s**3-s**2)*h*m(i+1)
def look(pos,tgt,roll=0.):
    """camera-to-world rotation (Blender convention: looks along -Z, +Y up)"""
    pos=np.array(pos,float); f=np.array(tgt,float)-pos; f/=np.linalg.norm(f)
    r=np.cross(f,(0,0,1)); 
    r=r/np.linalg.norm(r) if np.linalg.norm(r)>1e-6 else np.array([1.,0,0])
    u=np.cross(r,f); c,s=math.cos(roll),math.sin(roll)
    r,u=r*c+u*s,u*c-r*s
    return np.stack([r,u,-f],1)
def project(P,cam):
    """world Nx3 -> px x,y, depth. cam=(pos,R,fovy_rad)"""
    pos,R,fov=cam; q=(P-pos)@R; z=-q[:,2]; f=(H/2)/math.tan(fov/2); zz=np.where(z>1e-3,z,1e-3)
    return W/2+f*q[:,0]/zz, H/2-f*q[:,1]/zz, z
def shake(t,t0,amp,f=17,d=9):
    dt=t-t0
    if dt<0 or dt>0.8: return np.zeros(3)
    e=amp*math.exp(-d*dt); return np.array([e*math.sin(f*dt*2.1),e*math.cos(f*dt*1.7+1),e*math.sin(f*dt*2.7+2)])
