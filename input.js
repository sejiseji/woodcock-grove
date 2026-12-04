(() => {
  let active = null, events = [];
  window.shibaDrain = () => { const out = events; events = []; return out; };
  function add(kind, e) {
    const c = document.querySelector('#canvas');
    if (!c) return;
    const box = c.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const [x, y] = [(e.clientX-box.left)*192/box.width, (e.clientY-box.top)*256/box.height];
    if (events.length >= 256 && kind === 'move') {
      if (events.at(-1)?.[0] === 'move') events[events.length-1] = [kind,x,y];
      return;
    }
    events.push([kind,x,y]);
  }
  const cancel = () => {
    if (active === null) return;
    active = null;
    events = [['cancel',0,0]];
  };
  const opts = { capture: true, passive: false };
  document.addEventListener('pointerdown', e => {
    if (active !== null || e.button !== 0 || e.target.id !== 'canvas' || document.querySelector('#pyxel-prompt')) return;
    active = e.pointerId;
    e.target.setPointerCapture?.(active);
    add('down', e);
    e.preventDefault();
  }, opts);
  document.addEventListener('pointermove', e => {
    if (active !== e.pointerId) return;
    add('move',e);
    e.preventDefault();
  }, opts);
  document.addEventListener('pointerup', e => {
    if (active !== e.pointerId) return;
    add('up',e);
    active=null;
    e.preventDefault();
  }, opts);
  document.addEventListener('pointercancel', e => { if (active===e.pointerId) cancel(); }, opts);
  document.addEventListener('lostpointercapture', e => { if (active===e.pointerId) cancel(); },opts);
  window.addEventListener('blur', cancel);
})();

(() => {
  let colors, ctx, image, rgba, previous=0, age=0;
  window.shibaPaint = proxy => {
    const buf=proxy.getBuffer('u8');
    const a=buf.data;
    for (let i=0;i<a.length;i++) rgba[i]=colors[a[i]];
    buf.release();
    ctx.putImageData(image,0,0);
  };
  window.shibaStart = (frame,palette) => {
    const canvas=document.querySelector('#canvas');
    canvas.width=192; canvas.height=256;
    ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    image=ctx.createImageData(192,256);
    rgba=new Uint32Array(image.data.buffer);
    colors=palette.split(',').map(v=>{
      const n=Number(v);
      return 0xff000000 | (n&255)<<16 | (n&65280) | n>>16;
    });
    const tick=stamp=>{
      age+=Math.min(40,stamp-previous);
      previous=stamp;
      if (age>=1000/30) {
        age%=1000/30;
        try { frame(); }
        catch (error) { console.error(error); document.querySelector('#boot-error').hidden=false;return; }
      }
      requestAnimationFrame(tick);
    };
    frame();
    requestAnimationFrame(tick);
  };
})();
