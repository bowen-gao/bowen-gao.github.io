(() => {
  const dialog = document.querySelector('.molecule-dialog');
  if (!dialog?.showModal) return;
  const open = document.querySelector('.protein-open');
  const scene = document.querySelector('.protein-scene');
  const stage = dialog.querySelector('.molecule-stage');
  const status = dialog.querySelector('.molecule-status');
  const spin = dialog.querySelector('[data-action="spin"]');
  let viewer, home, loading = false, start;

  // Only load the renderer and the local RCSB 1A6M coordinate subset on demand.
  async function init() {
    const base = dialog.dataset.assets;
    const library = window.$3Dmol || new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = base + '3Dmol-min.js';
      script.onload = () => resolve(window.$3Dmol);
      script.onerror = reject;
      document.head.append(script);
    });
    const [mol, pdb] = await Promise.all([library, fetch(base + '1a6m.pdb').then(r => {
      if (!r.ok) throw new Error('Missing protein coordinates');
      return r.text();
    })]);
    if (!dialog.open) return;
    const model = mol.createViewer(stage, {backgroundAlpha: 0, antialias: true});
    model.addModel(pdb, 'pdb');
    const colors = [0x65eaff, 0x709dff, 0xac88ff, 0x25c5ec, 0x56e6ce, 0x9885ff, 0x5db8ff, 0x8e81ff];
    model.setStyle({hetflag: false}, {cartoon: {
      colorfunc: atom => colors[Math.floor((atom.resi - 1) / 20)], thickness: .52
    }});
    model.setStyle({resn: ['HEM', 'OXY']}, {
      stick: {radius: .18, colorscheme: 'whiteCarbon'},
      sphere: {scale: .28, colorscheme: 'whiteCarbon'}
    });
    model.setStyle({elem: 'Fe'}, {sphere: {radius: 1, color: 0xffac52}});
    model.zoomTo();
    model.rotate(35, 'y');
    model.render();
    home = model.getView();
    viewer = model;
  }

  function setSpin(on) {
    viewer?.spin(on ? 'y' : false, .55);
    spin.setAttribute('aria-pressed', String(on));
  }

  async function show() {
    if (dialog.open) return;
    dialog.showModal();
    scene.closest('.research-banner').dispatchEvent(new Event('vieweropen'));
    if (viewer) {
      viewer.resize();
      stage.focus();
      return;
    }
    if (loading) return;
    loading = true;
    status.textContent = 'Loading 3D structure…';
    try {
      await init();
      status.textContent = '';
      if (dialog.open) stage.focus();
    } catch (error) {
      stage.replaceChildren();
      status.textContent = '3D view unavailable. Open 1A6M above to view the structure on RCSB PDB.';
      console.warn(error);
    } finally {
      loading = false;
    }
  }

  function control(action) {
    if (action === 'close') return dialog.close();
    if (!viewer) return;
    if (action === 'spin') return setSpin(spin.getAttribute('aria-pressed') !== 'true');
    setSpin(false);
    if (action === 'reset') viewer.setView(home.slice());
    if (action === 'in') viewer.zoom(1.2);
    if (action === 'out') viewer.zoom(1 / 1.2);
  }

  open.hidden = false;
  open.addEventListener('click', show);
  // A tap opens the model. Dragging the artwork retains the banner's parallax.
  scene.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button === 0) start = [e.clientX, e.clientY];
  });
  scene.addEventListener('pointermove', e => {
    if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5) start = null;
  });
  scene.addEventListener('pointercancel', () => { start = null; });
  scene.addEventListener('click', () => {
    if (start) show();
    start = null;
  });
  dialog.addEventListener('click', e => {
    if (e.target.dataset.action) control(e.target.dataset.action);
  });
  dialog.addEventListener('close', () => {
    setSpin(false);
    open.focus({preventScroll: true});
  });
  stage.addEventListener('pointerdown', () => setSpin(false));
  stage.addEventListener('keydown', e => {
    const directions = {ArrowLeft: [-12, 'y'], ArrowRight: [12, 'y'], ArrowUp: [-12, 'x'], ArrowDown: [12, 'x']};
    if (directions[e.key] && viewer) {
      e.preventDefault();
      setSpin(false);
      viewer.rotate(...directions[e.key]);
    } else if (e.key === '+' || e.key === '=') control('in');
    else if (e.key === '-') control('out');
  });
  new ResizeObserver(() => {
    if (dialog.open) viewer?.resize();
  }).observe(stage);
})();
