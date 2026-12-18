import {MarchingCubes} from './MarchingCubes.js'
const D=256
export function frame(source){
 const c=document.createElement('canvas');c.width=c.height=D
 let w=source.videoWidth||source.width,h=source.videoHeight||source.height,s=Math.min(w,h),ctx=c.getContext('2d')
 ctx.drawImage(source,(w-s)/2,(h-s)/2,s,s,0,0,D,D)
 return segment(ctx.getImageData(0,0,D,D).data)
}
export function segment(p){
 const mask=new Uint8Array(D*D),lum=new Uint8Array(mask.length)
 for(let y=0;y<D;y++){
 let a=y*D*4,b=a+4*(D-6)
 let bg=[0,1,2].map(k=>{let t=0;for(let j=0;j<6;j++)t+=p[a+k+4*j]+p[b+k+4*j];return t/12})
 for(let x=0;x<D;x++){
 let i=y*D+x,j=i*4
 lum[i]=.299*p[j]+.587*p[j+1]+.114*p[j+2]
 mask[i]=Math.hypot(p[j]-bg[0],p[j+1]-bg[1],p[j+2]-bg[2])>63?1:0
 }}
 // Keep the dominant connected silhouette and fill small gaps.
 let q=new Int32Array(mask.length),best=[]
 for(let i=0;i<mask.length;i++)if(mask[i]===1){
 let len=1;q[0]=i;mask[i]=2
 for(let a=0;a<len;a++)for(let j of [q[a]-1,q[a]+1,q[a]-D,q[a]+D])if(mask[j]===1){q[len++]=j;mask[j]=2}
 if(len>best.length)best=q.slice(0,len)
 }
 mask.fill(0);for(let j of best)mask[j]=1
 for(let i=D;i<mask.length-D;i++)if(!mask[i]&&((mask[i-1]&&mask[i+1])||(mask[i-D]&&mask[i+D])))mask[i]=1
 return {mask,lum,area:best.length}
}
export function build(frames){
 const N=96,H=N/2,m=new MarchingCubes(N,undefined,false,false,180000)
 m.isolation=.5
 let views=frames.map((f,i)=>{let a=i*2*Math.PI/frames.length;return {...f,u:Math.cos(a),v:Math.sin(a)}}).filter(f=>f.area>700&&f.area<56000)
 if(views.length<frames.length*.8)throw Error('No clear outline. Use a plain contrasting backdrop and leave a margin around the subject.')
 let allowed=Math.floor(views.length*.09),total=0
 for(let z=3;z<N-3;z++)for(let x=3;x<N-3;x++){
 let cols=views.map(f=>Math.round(128+((x-H)*f.u-(z-H)*f.v)*128/H))
 for(let y=3;y<N-3;y++){
 let row=Math.round(128-(y-H)*128/H)*D,miss=0
 for(let k=0;k<views.length;k++){let j=cols[k];if(j<0||j>=D||!views[k].mask[row+j])if(++miss>allowed)break}
 if(miss<=allowed){m.field[x+N*(y+N*z)]=1;total++}
 }}
 if(total<500)throw Error('Views did not align. Keep the rotation axis centered and use evenly spaced turns.')
 for(let pass=0;pass<3;pass++){
 let a=m.field.slice(),b=m.field
 for(let i=N*N;i<a.length-N*N;i++)b[i]=(2*a[i]+a[i-1]+a[i+1]+a[i-N]+a[i+N]+a[i-N*N]+a[i+N*N])/8
 }
 m.update()
 if(!m.count||m.count>=540000)throw Error('Try a simpler background and stronger contrast.')
 let p=m.geometry.attributes.position.array.slice(0,m.count*3),n=m.geometry.attributes.normal.array.slice(0,p.length),c=new Float32Array(p.length)
 for(let i=0;i<p.length;i+=3){
 let l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l
 let sum=0,w=0
 for(let f of views){
 let weight=Math.max(0,n[i]*f.v+n[i+2]*f.u)**8
 if(weight<.005)continue
 let j=Math.round(128*(1-p[i+1]))*D+Math.round(128*(1+p[i]*f.u-p[i+2]*f.v))
 if(f.mask[j]){sum+=weight*f.lum[j];w+=weight}
 }
 c.fill(w?.33+sum/w/200:.86,i,i+3)
 }
 m.geometry.dispose()
 return {p,n,c,name:'Scan '+new Date().toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'}),id:Date.now()}
}
