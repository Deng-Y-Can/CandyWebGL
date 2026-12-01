// Ideal kinematics, not tooth contact stress or gear dynamic solver.
export function gearRatio(a,b,internal=false){return (internal?1:-1)*a/b;}
export function planetarySpeed(s,r,ws,wr){return (s*ws+r*wr)/(s+r);}
export function rackSpeed(teeth,module,omega){return teeth*module*.5*omega;}
