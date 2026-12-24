// The standalone fitter keeps the car and the open parts panel in place.
(() => {
  const open = document.getElementById('standOpen');
  const modal = document.getElementById('engineStand');
  let frame;
  open.addEventListener('click', async () => {
    if (!frame) {
      frame = document.createElement('iframe');
      frame.src = 's54-engine/';
      frame.title = 'S54 engine explorer';
      modal.append(frame);
    } else {
      const peer = frame.contentWindow.M3Lighting?.active;
      if (peer) await peer.sync(window.M3Lighting.active.value);
    }
    modal.showModal();
    frame.focus();
  });
  window.addEventListener('message', e => {
    if (e.source !== frame?.contentWindow || e.origin !== location.origin) return;
    if (e.data === 's54-close') modal.close();
  });
  modal.addEventListener('close', () => {
    frame?.contentWindow.stand?.play(false);
    open.focus();
  });
})();
