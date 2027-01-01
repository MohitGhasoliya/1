// Header hide/show keeps a separate, keyboard-accessible restore control visible.
(() => {
  for (const [workspaceId, headSelector, actionsSelector, prefix] of [
    ['sharedBoard', '.board-head', '.board-head-actions', 'board'],
    ['labWorkspace', '.lab-head', '.lab-head-actions', 'lab']
  ]) {
    const workspace = document.getElementById(workspaceId), head = workspace.querySelector(headSelector);
    const actions = head.querySelector(actionsSelector);
    head.id = prefix + 'TopBar';
    const hide = document.createElement('button');
    hide.type = 'button'; hide.className = 'secondary workspace-hide-bar'; hide.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>';
    hide.title = 'Hide top bar'; hide.setAttribute('aria-label', 'Hide top bar'); hide.setAttribute('aria-controls', head.id);
    const show = document.createElement('button');
    show.type = 'button'; show.className = 'workspace-show-bar'; show.id = prefix + 'ShowTopBar'; show.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 10 6 6 6-6"/></svg>';
    show.title = 'Show top bar'; show.setAttribute('aria-label', 'Show top bar'); show.setAttribute('aria-controls', head.id); show.hidden = true;
    actions.append(hide); workspace.append(show);
    function setHidden(hidden) {
      workspace.classList.toggle('top-bar-hidden', hidden);
      head.hidden = hidden; show.hidden = !hidden;
      hide.setAttribute('aria-expanded', String(!hidden)); show.setAttribute('aria-expanded', String(!hidden));
      (hidden ? show : hide).focus({preventScroll: true});
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }
    hide.setAttribute('aria-expanded', 'true');
    hide.addEventListener('click', () => setHidden(true));
    show.addEventListener('click', () => setHidden(false));
  }
})();
