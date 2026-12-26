// s is the length of the walk (about 8 for every camera height walked). x: this place gives way to the next one;
// open: its door opens while we walk up to it, and x[1] is the moment we pass through its plane (the next place is seen
// through the opening from open[0] on). Without a door a near wall passes by (wipe) and the next place is behind it.
// pass:true = only a connection, no stop there. hall and door are one walk (fx:'rig', see path.js).
export const LAST=345;
// the part of each photo the frame may use (photo units). Left out = the whole photo.
// Upright photos on wide screens: the frame may run past the photo's side where a plain wall carries on (gymd, sgd, long, hall).
// sc: the wall sockets and cables at its right edge stay out. qc: the toy beside the spine model stays out.
export const VIEW={long:[-600,0,2600,2000],hall:[-400,0,2400,1333],door:[0,9,2000,1281],sc:[0,0,1885,1333],qc:[0,0,1795,1333],gymd:[-150,0,1833,2000],sgd:[0,0,1833,2000]};
// metres for one unit of each place (its camera height). Left out = 1.5
export const UNIT={bld:1.6};
// the step: length of one step, how far up and down and side to side the eye goes (metres, each way), the nod of the head
// (rad), and full: metres per s from which the step has its full size (softer where the walk is slower)
export const STEP={len:.7,up:.016,side:.009,nod:.0012,full:.06};
// looking left and right: max = the most (rad) either way, l / r = less to one side
// (gymd, sgd: further right there is only the plain wall carried on; the door should stay in the picture)
// rec, sc, qc, room: as ROOMS C2 found clean (further out a cut-out shows as one flat piece)
// bld: at the street start the building's right end is not complete to the right of the tower: rs = [s, most to the right] ...
export const LOOK={gymd:{r:.3},sgd:{r:.3},rec:{l:.21},sc:{l:.26},qc:{l:.26,r:.35},room:{l:.21,r:.21},bld:{rs:[[0,.1],[2,.1],[6.5,.42]]}};
// doors of ROOMS' places: max = how far each leaf really swings (rad), where the walk needs more than the place says.
// gymd: at 86 deg the leaf's end would stand in our way; at 115 deg it lies along the way, close on the left
export const DOORS={gymd:{max:[-2.07]},sgd:{max:[-2.1]},long:{max:[-2.1]}};
export const SEQ=[
 {n:'bld',open:[33.5,37],x:[33.5,40]},{n:'hall',fx:'rig',x:[54,69]},{n:'door',open:[73.5,79.5],x:[73.5,83.2],tail:3},
 {n:'rec',open:[96,96.1],x:[96,105]},{n:'cor',open:[113.5,118.5],x:[113.5,127]},
 {n:'sc',open:[136,136.1],x:[136,145]},{n:'qc',open:[154,154.1],x:[154,163]},
 {n:'gymd',open:[168,173.5],x:[168,179],tail:6.5},{n:'gym',open:[190,190.1],x:[190,199]},{n:'gx',open:[205.2,208.6],x:[205.2,216]},{n:'sgd',open:[221,226],x:[221,231],tail:6.5},
 {n:'sg',open:[240,240.1],x:[240,249]},{n:'long',open:[281,289.5],x:[281,297],tail:6.5},{n:'room',x:[999,1000]}];
// camera: [s, position in the place, frame on the photo: centre x, centre y, height (, widest it may get) (, turn of the head)]
// Position [0,0,0] = where the photo was taken: there the picture is the photo itself. 'D' = the middle of the place's door,
// 'D+.3' = .3 past it. Before its first key a camera comes from behind on the line of its first two keys (see path.js).
const O=[0,0,0];
// walk where you look: the point d units from p towards what stands at column cx of the photo (f = its focal length, w = its width, px)
const to=(p,cx,d,f=1333.3,w=2000)=>{const a=Math.atan((cx-w/2)/f);return[p[0]+d*Math.sin(a),p[1],p[2]+d*Math.cos(a)];};
export const KEYS={
// only used while there is no out.json: the old still photo
bld:[[0,O,[1180,520,1560]],[40,O,[1230,800,980]]],
hall:[[40,O,[1150,666,1333]],[54,[.3,-.03,1.9],[1150,666,1333]],[69,[.74029,-.12227,4.39236],[1150,666,1333]]],
// the glass door (ROOMS C1: true place with its own inside). Before 69 only its frame counts (the camera comes along the corridor).
// Calm walk to 'L', straight through the glass ('D' at 83.2) and .62 on inside; then a wall of the reception passes and rec is there
door:[[54,null,[945,674,1347]],[69,O,[945,674,1347]],[78,'L',[1020,678,1347]],[83.2,'D',[1030,680,1347]],[86.6,'D+.62',[1040,682,1347],.06]],
// rec (ROOMS C2): calm walk O -> [-.05,.75] looking where we go (not past .8: the desk's corner), then the head turns right and the silver wall passes
rec:[[73,null,[760,701,1371,2106]],[83.2,[.02,0,-.42],[800,701,1371,2106]],[95,null,[900,701,1371,2106]],[96.5,'L',null],[101.5,null,[1053,701,1371,2106],.8],[105,'D',[1053,701,1371,2106],.87],[110,'D+.6',[1053,701,1371,2106],.87]],
cor:[[97,null,[700,758,1371,2000]],[102,null,[660,758,1371,2000]],[105,O,[610,758,1371,2000]],[109,null,[571,758,1371,2000]],[112,null,[571,758,1371,2000]],[118.5,'L',null],[120.5,null,[1190,772,1371,2000],.26],[127,'D',[1231,775,1371,2000],.26],[129,'D+.18',[1231,775,1371,2000],.26]],
// sc, qc (ROOMS C2: true rooms with cut-out furniture). sc is first seen through cor's door (its camera comes from behind), walks
// O -> [.12,.85] (further on is the chair); qc O -> [.08,1.0] (it holds only .3 behind its spot). Both end with the head turning right
sc:[[127,O,[1053,717,1371,2106]],[135,null,[1053,717,1371,2106]],[136.5,'L',null],[141.5,null,[1053,717,1371,2106],.78],[145,'D',[1053,717,1371,2106],.84],[150,'D+.6',[1053,717,1371,2106],.84]],
qc:[[141,null,[1000,685,1371,2106],-.08],[145,O,[1053,685,1371,2106]],[153,null,[1053,685,1371,2106]],[154.5,'L',null],[159.5,null,[1053,685,1371,2106],.78],[163,'D',[1053,685,1371,2106],.84],[168,'D+.6',[1053,685,1371,2106],.84]],
// gymd (ROOMS C1): calm walk O -> 'L' with the whole photo's width in the frame, then the head turns to the open left leaf (25 deg) and we go through on its line
gymd:[[159,null,[673,1170,1911],-.04],[163,O,[673,1170,1911]],[169,null,[673,1170,1911]],[171.8,'L',null],[175,null,[673,1170,1911],.42],[179,'D',[673,1170,1911],.44],[185.5,'D+.82',[673,1170,1911],.44]],
// gym, sg: their first geometry (floor, walls, ceiling as planes) holds a real walk of 2 units, checked in stills
gym:[[179,O,[1060,666,1333,2000]],[189,null,[1060,666,1333,2000]],[190.5,'L',null],[195.5,null,[1000,666,1333,2000],-.72],[199,'D',[1000,666,1333,2000],-.8],[204,'D+.6',[1000,666,1333,2000],-.8]],
// gx (ROOMS C1): we come in 3.3 before the door, on the door's own axis, the head turned to it (22.7 deg left of the photo), both leaves swing towards us
gx:[[195,null,[1053.1,685.4,1371],-.3],[199,[-.362,0,.624],[1053.1,685.4,1371],-.396],[209.3,'L',null],[216,'D',[1053.1,685.4,1371],-.396],[220,'D+.55',[1053.1,685.4,1371],-.396]],
// sgd (ROOMS C1): as gymd. Calm walk O -> 'L', the head turns 32 deg to the open left leaf, through on its line
sgd:[[216,O,[673.6,1000,1911]],[222,null,[673.6,1000,1911]],[223.75,'L',null],[227.5,null,[673.6,1000,1911],.53],[231,'D',[673.6,1000,1911],.55],[237,'D+.85',[673.6,1000,1911],.55]],
sg:[[231,O,[960,666,1333,2000]],[239,null,[1000,666,1333,2000]],[240.5,'L',null],[245.5,null,[1000,666,1333,2000],.76],[249,'D',[1000,666,1333,2000],.84],[254,'D+.6',[1000,666,1333,2000],.84]],
// long (ROOMS C1: true planes, the last door on the right is real). Straight down the corridor to 'L' (6.1 units), the head
// turning right to the door from z 4.3 on while its leaf opens; then along the door's line (53 deg right) through it
long:[[249,O,[651,977,1847,3200]],[276.5,null,[651,977,1847,3200]],[281.7,null,[651,977,1847,3200],.33],[289.9,'L',[651,977,1847,3200],.65],[297,'D',[651,977,1847,3200],.93],[303.5,'D+.9',[651,977,1847,3200],.93]],
// room (ROOMS C2), the END: seen through long's last door (its camera comes from behind, at most as far as the place holds),
// in on the walker's pace, .8 on (1.2 m) coming to rest, then nearly still for the neon
room:[[297,O,[1083,752,1371,2106]],[307,[.05,0,.8],[1088,752,1371,2106]],[345,[.056,0,.88],[1093,752,1371,2106]]]
};
