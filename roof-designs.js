export const roomRoofOptions = {
  hip: {code:'R01', name:'Classic hip', description:'Four sloped faces and a central ridge.'},
  'low-hip': {code:'R02', name:'Low hip', rise:.72, description:'Four sloped faces with a lower ridge.'},
  pyramid: {code:'R03', name:'Pyramid hip', rise:1.06, description:'Four faces meet at one point.'},
  'wide-hip': {code:'R04', name:'Wide-eave hip', eaves:.16, description:'A hip roof with a little more shade at the room walls.'},
  'compact-gable': {code:'R05', name:'Compact gable', rise:.88, description:'Two long slopes, a centered full-length ridge and two gable ends.'},
  'offset-gable': {code:'R06', name:'Offset gable', rise:.88, description:'An off-center ridge makes one slope wider.'},
  dutch: {code:'R07', name:'Dutch gable', description:'Small upright gables above the lower hips.'},
  'half-hip': {code:'R08', name:'Half hip', description:'Small hips clip the top of each gable.'},
  'cross-hip': {code:'R09', name:'Cross hip', description:'A short intersecting hip stays within the room outline.'},
  'broken-hip': {code:'R10', name:'Broken-slope hip', description:'A shallow outer skirt transitions to a steeper hip.'},
  saltbox: {code:'R11', name:'Saltbox', rise:.92, description:'A long slope reaches a lower eave opposite a shorter slope.'},
  shed: {code:'R12', name:'Single pitch', rise:.76, description:'One uninterrupted roof plane slopes to the side.'}
};

export const frontRoofOptions = {
  reference: {code:'F02', name:'Reference beak + low wings', trim:'step', braces:true,
    description:'A narrower centered gable has a raised, longer beak. Low wings cover the rest of the frontage.'},
  stepped: {code:'F01', name:'Front-fall veranda', trim:'step', braces:true,
    description:'A single roof plane falls toward the street.'},
  prow: {code:'F03', name:'Enlarged front gable + beak', trim:'step', braces:true,
    description:'A taller, wider front-facing gable with a projecting beak, set into the veranda roof.'},
  'side-fall': {code:'F04', name:'Side-fall canopy', trim:'box',
    description:'One plane falls across the frontage from left to right.'},
  'low-profile': {code:'F05', name:'Low-profile canopy', trim:'layer', depth:.24, surface:'metal',
    description:'A near-flat roof with muted terracotta-colored metal and a level fascia.'},
  hip: {code:'F06', name:'Four-sided hip', trim:'step',
    description:'Four slopes rise from a level eave to a ridge parallel to the street.'},
  butterfly: {code:'F07', name:'Butterfly canopy', trim:'box', surface:'metal',
    description:'Two planes slope inward to a central valley.'},
  saltbox: {code:'F08', name:'Saltbox canopy', trim:'step',
    description:'An offset ridge pairs a long left slope with a shorter, higher right eave.'},
  'rear-fall': {code:'F09', name:'Rear-fall canopy', trim:'box',
    description:'The street edge is high and one plane falls back toward the house.'},
  'twin-gable': {code:'F10', name:'Twin gables', trim:'step', braces:true,
    description:'A smaller left gable meets a wider right gable over the terrace.'},
  'broken-pitch': {code:'F11', name:'Broken-pitch veranda', trim:'layer', depth:.21,
    description:'A steeper upper slope meets a shallower eave along the front.'},
  'ridge-parallel': {code:'F12', name:'Parallel-ridge gable', trim:'box',
    description:'A ridge parallel to the street sends one slope forward and the other back.'},
  'timber-gable': {code:'F13', name:'Full-width timber gable + beak', trim:'step', braces:true,
    description:'A single two-slope roof spans both bays with open timber framing and a projecting beak.'},
  gable: {code:'F14', name:'Full-width gable, straight edge', trim:'box',
    description:'Two slopes meet at a centered ridge. The front rake stays on the terrace boundary.'}
};

function interpolateHeight(knots,x) {
  for (let i=1;i<knots.length;i++) {
    const [end,height]=knots[i];
    if (x<=end || i===knots.length-1) {
      const [start,previous]=knots[i-1];
      return previous+(height-previous)*(x-start)/(end-start);
    }
  }
}

// Profiles share the same base plan. Selected gables
// project forward at the peak of their front rake.
export function makeCanopyRoof(profile,{left,right,back,front,wingStart}) {
  const width=right-left, depth=front-back;
  const center=(left+right)/2, middle=(back+front)/2;
  const wingRidge=(wingStart+right)/2;
  const smallRidge=(left+wingStart)/2;
  const saltboxRidge=left+width*.67;
  const hipInset=depth*.52;
  const lowValley=-2.12;
  const frontBreak=back+depth*.60;
  const corners=[[left,back],[right,back],[right,front],[left,front]];
  const alongDepth=(a,b)=>({height:(_x,z)=>interpolateHeight([[back,a],[front,b]],z)});
  const alongWidth=(knots,{ridges=[],valleys=[],rearDrop=0}={})=>({
    height:(x,z)=>interpolateHeight(knots,x)-rearDrop*(front-z)/depth,
    xCuts:knots.slice(1,-1).map(([x])=>x),
    seams:[...ridges.map(x=>({path:[[x,back],[x,front]]})),
      ...valleys.map(x=>({path:[[x,back],[x,front]],valley:true}))]
  });
  let roof;
  switch(profile) {
    case 'reference': {
      const half=width*.175;
      roof=alongWidth([
        [left,3.07],[center-half,3.19],[center,3.99],[center+half,3.19],[right,3.07]
      ],{ridges:[center],valleys:[center-half,center+half],rearDrop:-.08});
      roof.beak={left:center-half,ridge:center,right:center+half,projection:1.08,lift:.28};
      break;
    }
    case 'gable':
    case 'timber-gable':
      roof=alongWidth([[left,2.98],[center,profile==='gable'?4.00:4.07],[right,2.98]],{ridges:[center]});
      if(profile==='timber-gable')roof.beak={left,ridge:center,right,projection:.69};
      break;
    case 'prow': {
      const backHeight=3.59, frontHeight=2.91, rearPeak=3.48, peak=4.07;
      const half=width*.207;
      const pitch=(peak-frontHeight)/half;
      const first=center-half, last=center+half;
      const start=back+depth*(backHeight-rearPeak)/(peak-rearPeak+backHeight-frontHeight);
      const height=(x,z)=>{
        const t=(z-back)/depth;
        const veranda=backHeight+(frontHeight-backHeight)*t;
        const gable=rearPeak+(peak-rearPeak)*t-pitch*Math.abs(x-center);
        return Math.max(veranda,gable);
      };
      roof={
        height,
        beak:{left:first,ridge:center,right:last,projection:.92,lift:.14,opening:start},
        xCuts:[first,center,last],zCuts:[start],
        facets:[
          [corners[0],[first,back],[first,front],corners[3]],
          [[first,back],[center,back],[center,start],[first,front]],
          [[first,front],[center,start],[center,front]],
          [[center,back],[last,back],[last,front],[center,start]],
          [[center,start],[last,front],[center,front]],
          [[last,back],corners[1],corners[2],[last,front]]
        ],
        seams:[{path:[[center,start],[center,front]]},
          {path:[[center,start],[first,front]],valley:true},
          {path:[[center,start],[last,front]],valley:true}]
      };
      break;
    }
    case 'side-fall':
      roof=alongWidth([[left,3.53],[right,2.84]]);
      break;
    case 'low-profile':
      roof=alongDepth(3.18,3.09);
      roof.levelFascia=3.21;
      break;
    case 'hip': {
      const eave=2.96, rise=.66;
      const a=left+hipInset,b=right-hipInset;
      roof={
        height:(x,z)=>eave+rise*Math.min((x-left)/hipInset,(right-x)/hipInset,
          2*(z-back)/depth,2*(front-z)/depth),
        xCuts:[a,b],zCuts:[middle],
        facets:[
          [corners[0],corners[1],[b,middle],[a,middle]],
          [corners[1],corners[2],[b,middle]],
          [corners[2],corners[3],[a,middle],[b,middle]],
          [corners[3],corners[0],[a,middle]]
        ],
        seams:[
          {path:[[left,back],[a,middle]]},{path:[[left,front],[a,middle]]},
          {path:[[a,middle],[b,middle]]},
          {path:[[right,back],[b,middle]]},{path:[[right,front],[b,middle]]}
        ]
      };
      break;
    }
    case 'butterfly':
      roof=alongWidth([[left,3.61],[lowValley,3.04],[right,3.61]],{valleys:[lowValley]});
      break;
    case 'saltbox':
      roof=alongWidth([[left,2.91],[saltboxRidge,4.02],[right,3.35]],{ridges:[saltboxRidge]});
      break;
    case 'rear-fall':
      roof=alongDepth(2.98,3.51);
      break;
    case 'twin-gable':
      roof=alongWidth([[left,2.98],[smallRidge,3.55],[wingStart,3.01],[wingRidge,4.00],[right,2.98]],
        {ridges:[smallRidge,wingRidge],valleys:[wingStart]});
      break;
    case 'broken-pitch':
      roof={height:(_x,z)=>interpolateHeight([[back,3.77],[frontBreak,3.05],[front,2.87]],z),
        zCuts:[frontBreak],seams:[{path:[[left,frontBreak],[right,frontBreak]]}]};
      break;
    case 'ridge-parallel':
      roof={height:(_x,z)=>interpolateHeight([[back,3.12],[middle,3.82],[front,2.93]],z),
        zCuts:[middle],seams:[{path:[[left,middle],[right,middle]]}]};
      break;
    default:
      roof=alongDepth(3.51,2.85);
  }
  const beakStart=front-depth*.53;
  const beakSpan=z=>{
    const {left,ridge,right,opening}=roof.beak;
    const width=opening===undefined?1:Math.max(0,(z-opening)/(front-opening));
    return [ridge-(ridge-left)*width,ridge,ridge+(right-ridge)*width];
  };
  const beakAmount=(x,z)=>{
    if(!roof.beak||z<=beakStart)return 0;
    const [left,ridge,right]=beakSpan(z);
    const span=x<=ridge?ridge-left:right-ridge;
    if(span<=0)return 0;
    const tip=Math.max(0,1-Math.abs(x-ridge)/span);
    return tip*Math.min(1,(z-beakStart)/(front-beakStart));
  };
  const projectZ=(x,z)=>z+(roof.beak?.projection??0)*beakAmount(x,z);
  const beakLift=(x,z)=>(roof.beak?.lift??0)*beakAmount(x,z);
  return {xCuts:[],zCuts:[],seams:[],...roof,beakStart,beakSpan,beakLift,projectZ};
}

// Vertices use model x, elevation y, and z with the street at positive z.
export function makeRoomRoof(profile, {left,right,back,front,eave,rise}) {
  const roof = [], gables = [];
  const point = (x,z,y=0) => [x,eave+rise*y,z];
  const center = (left+right)/2;
  const middle = (back+front)/2;
  const corners = (a,b,c,d,y=0) => [point(a,c,y),point(b,c,y),point(b,d,y),point(a,d,y)];
  const [A,B,C,D] = corners(left,right,back,front);
  const hip = ([a,b,c,d], rear, fore) => {
    roof.push([a,b,rear],[b,c,fore,rear],[c,d,fore],[d,a,rear,fore]);
  };
  const rearRidge = point(center,back+(front-back)*.31,1);
  const frontRidge = point(center,front-(front-back)*.31,1);

  switch (profile) {
    case 'pyramid': {
      const peak = point(center,middle,1);
      roof.push([A,B,peak],[B,C,peak],[C,D,peak],[D,A,peak]);
      break;
    }
    case 'compact-gable':
    case 'offset-gable':
    case 'saltbox': {
      const offset = profile === 'compact-gable' ? 0 : (right-left)*.14;
      const rear = point(center+offset,back,1);
      const fore = point(center+offset,front,1);
      const lift = profile === 'saltbox' ? .28 : 0;
      roof.push([A,rear,fore,D],[rear,point(right,back,lift),point(right,front,lift),fore]);
      break;
    }
    case 'dutch': {
      const run = (front-back)*.16;
      const lip = (right-left)*.20;
      const [a,b,c,d] = corners(left+lip,right-lip,back+run,front-run,.46);
      roof.push([A,B,b,a],[B,C,c,b],[C,D,d,c],[D,A,a,d]);
      const rear = point(center,back+run,1), fore = point(center,front-run,1);
      roof.push([a,rear,fore,d],[rear,b,c,fore]);
      gables.push([a,b,rear],[c,d,fore]);
      break;
    }
    case 'half-hip': {
      const lip = (right-left)*.25;
      const [a,b,c,d] = corners(left+lip,right-lip,back,front,.50);
      const rear = point(center,back+(front-back)*.15,1);
      const fore = point(center,front-(front-back)*.15,1);
      roof.push([A,a,rear,fore,d,D],[B,C,c,fore,rear,b],[a,b,rear],[c,d,fore]);
      break;
    }
    case 'cross-hip': {
      const junction = point(center+(right-left)*.14,middle,.72);
      const endRidge = point(right-(right-left)*.13,middle,.72);
      const shoulderBack = point(right,middle-(front-back)*.17);
      const shoulderFront = point(right,middle+(front-back)*.17);
      roof.push([A,B,rearRidge],[C,D,frontRidge],[D,A,rearRidge,frontRidge],
        [B,shoulderBack,junction,rearRidge],[shoulderFront,C,frontRidge,junction],
        [rearRidge,junction,frontRidge],[junction,shoulderBack,endRidge],
        [shoulderBack,shoulderFront,endRidge],[shoulderFront,junction,endRidge]);
      break;
    }
    case 'broken-hip': {
      const [a,b,c,d] = corners(left+.53,right-.53,back+.53,front-.53,.19);
      roof.push([A,B,b,a],[B,C,c,b],[C,D,d,c],[D,A,a,d]);
      hip([a,b,c,d],rearRidge,frontRidge);
      break;
    }
    case 'shed':
      roof.push([point(left,back,1),B,C,point(left,front,1)]);
      break;
    default:
      hip([A,B,C,D],rearRidge,frontRidge);
  }

  const triangles = roof.flatMap(face => face.slice(1,-1).map((p,i) => [face[0],p,face[i+2]]));
  return {
    roof, gables,
    height(x,z) {
      let top = -Infinity;
      for (const [a,b,c] of triangles) {
        const ax=b[0]-a[0], az=b[2]-a[2], bx=c[0]-a[0], bz=c[2]-a[2];
        const det=ax*bz-az*bx;
        if (Math.abs(det)<1e-9) continue;
        const u=((x-a[0])*bz-(z-a[2])*bx)/det;
        const v=(ax*(z-a[2])-az*(x-a[0]))/det;
        if (u>=-1e-8 && v>=-1e-8 && u+v<=1+1e-8) {
          top=Math.max(top,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
        }
      }
      return Number.isFinite(top) ? top : eave;
    }
  };
}
