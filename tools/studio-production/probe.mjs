// Playwright only. Track CPU submission costs without synchronising the GPU.
export function installProbe(){
 const proto=WebGL2RenderingContext.prototype;
 const stats=window.studioProbe={frames:[],stalls:[],textures:0,rgba8Bytes:0};
 const sizes=new WeakMap();
 stats.timeline={};
 stats.uploadMs=0;
 stats.uploads=0;
 stats.bitmaps=[];
 const record = name => { stats.timeline[name] ??= performance.now(); };
 document.addEventListener("click",event=>{
   if(event.target.closest?.("button")?.textContent.includes("Enter the Studio"))record("enter");
 },true);
 new MutationObserver(()=>{
   const stage=document.querySelector("[data-mode]");
   const canvas=document.querySelector(".ab-spatial-canvas");
   if(stage)record(stage.dataset.mode);
   if(canvas)record(canvas.dataset.warmup);
 }).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:["data-warmup","data-mode"]});
 const bitmap=window.createImageBitmap;
 window.createImageBitmap=async function(...args) {
   const start=performance.now();
   const decoded=await bitmap.apply(this,args);
   stats.bitmaps.push({start,ms:performance.now()-start,width:decoded.width,height:decoded.height});
   return decoded;
 };
 for(const op of ["texImage2D","texSubImage2D","bufferData","bufferSubData"]){
   hook(op,(_gl,_args,ms)=>{stats.uploadMs+=ms;stats.uploads++;});
 }
 let calls=0,triangles=0;
 function hook(name,observe){
   const native=proto[name];
   proto[name]=function(...args){
     const start=performance.now();
     const result=native.apply(this,args);
     if(this.canvas.closest?.(".ab-spatial-canvas"))observe(this,args,performance.now()-start,start);
     return result;
   };
 }
 for(const name of ["compileShader","linkProgram","getProgramParameter","getShaderParameter"]){
   hook(name,(_,args,ms,start)=>{if(ms>8)stats.stalls.push({name,ms,start})});
 }
 for(const name of ["drawArrays","drawElements","drawArraysInstanced","drawElementsInstanced"]){
   hook(name,(gl,args)=>{
     if (!stats.timeline.firstDraw) record("firstDraw");
     calls++;
     if(args[0]===gl.TRIANGLES)triangles+=args[name.startsWith("drawArrays")?2:1]/3*(name.endsWith("Instanced")?args.at(-1):1);
   });
 }
 hook("createTexture",()=>stats.textures++);
 hook("deleteTexture",(_,args)=>{
   if(args[0]){stats.textures--;stats.rgba8Bytes-=sizes.get(args[0])||0;sizes.delete(args[0]);}
 });
 hook("texStorage2D",(gl,[target,levels,,width,height])=>{
   if(target!==gl.TEXTURE_2D)return;
   const texture=gl.getParameter(gl.TEXTURE_BINDING_2D);
   if(!texture)return;
   const size=width*height*4*(levels>1?4/3:1);
   stats.rgba8Bytes+=size-(sizes.get(texture)||0);
   sizes.set(texture,size);
 });
 function tick(t){
   if(calls)stats.frames.push({t,calls,triangles});
   calls=triangles=0;
   requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
}
