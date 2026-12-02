const PANELS = {
  map: ['Harita','M','.minimap-wrap'], chat: ['Sohbet','T','#chat-box'],
  quest: ['Görev','J','.loc-box'], party: ['Parti','P','#party-status'], bar: ['Alt çubuk','B','.action-bar'],
};
const KEY='kule_hud_04';
const STATES=['open','small','closed'];
export function hudPreferences(raw={}) {
  return {scale: Math.max(60,Math.min(110,Number(raw?.scale) || 75)), hidden:raw?.hidden === true,
    panels:Object.fromEntries(Object.keys(PANELS).map(k=>[k,STATES.includes(raw?.panels?.[k]) ? raw.panels[k] : 'open']))};
}

export class HudLayout {
  constructor(root) {
    this.root=root;
    let saved;
    try { saved=JSON.parse(localStorage.getItem(KEY)); } catch {}
    this.state=hudPreferences(saved); this.unread=0;
    this.menu=document.getElementById('hud-settings-panel');
    this.button=document.getElementById('hud-settings');
    this.badge=document.getElementById('chat-badge');
    this.scale=document.getElementById('hud-scale');
    const options=document.getElementById('hud-panel-options');
    for (const [id,[label,key,selector]] of Object.entries(PANELS)) {
      root.querySelector(selector).dataset.hudPanel=id;
      const row=document.createElement('label');
      row.textContent=`${label} [${key}]`;
      const select=document.createElement('select');
      select.dataset.panel=id; select.setAttribute('aria-label',label);
      for (const [i,value] of STATES.entries()) select.add(new Option(['Açık','Küçük','Kapalı'][i],value));
      select.onchange=()=>{ this.state.panels[id]=select.value; this.apply(); };
      row.append(select);options.append(row);
    }
    this.button.onclick=()=>this.menuOpen(this.menu.classList.contains('hidden'));
    document.getElementById('hud-settings-close').onclick=()=>this.menuOpen(false);
    document.getElementById('hud-toggle-all').onclick=()=>this.shortcut('h');
    this.scale.oninput=()=>{this.state.scale=Number(this.scale.value);this.apply();};
    this.apply(false);
  }
  menuOpen(open) {
    this.menu.classList.toggle('hidden',!open);
    this.button.setAttribute('aria-expanded',String(open));
  }
  visible(id) { return !this.state.hidden && this.state.panels[id] !== 'closed'; }
  reveal(id) {
    this.state.hidden=false;this.state.panels[id]='open';this.apply();
  }
  shortcut(key) {
    if(key==='h') this.state.hidden=!this.state.hidden;
    else {
      const id=Object.keys(PANELS).find(k=>PANELS[k][1].toLowerCase()===key);
      if(!id)return false;
      this.state.panels[id]=this.state.panels[id]==='closed' || this.state.hidden ? 'open' : 'closed';
      this.state.hidden=false;
    }
    this.apply();return true;
  }
  message() {
    if (!this.visible('chat') || this.state.panels.chat==='small') {
      this.unread++; this.badge.hidden=false;this.badge.textContent=String(this.unread);
      this.badge.title=`${this.unread} okunmamış mesaj`;
    }
  }
  apply(persist=true) {
    this.root.style.setProperty('--hud-scale',this.state.scale/100);
    this.scale.value=this.state.scale;
    document.getElementById('hud-scale-value').textContent=`%${this.state.scale}`;
    this.root.classList.toggle('hud-concealed',this.state.hidden);
    for(const [id, [, ,selector]] of Object.entries(PANELS)) {
      const node=this.root.querySelector(selector), state=this.state.panels[id];
      node.dataset.panelState=state;
      this.menu.querySelector(`select[data-panel="${id}"]`).value=state;
    }
    document.getElementById('adventure-event').dataset.panelState=this.state.panels.quest;
    document.getElementById('hud-toggle-all').textContent=this.state.hidden ? 'Tümünü göster [H]' : 'Tümünü gizle [H]';
    if(this.visible('chat') && this.state.panels.chat==='open') {this.unread=0;this.badge.hidden=true;}
    if(persist)try {localStorage.setItem(KEY,JSON.stringify(this.state));}catch{}
  }
}
