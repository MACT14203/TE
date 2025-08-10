// PWA versión compatible (sin optional chaining).

function $(sel, ctx){ return (ctx||document).querySelector(sel); }
function $$(sel, ctx){ return Array.prototype.slice.call((ctx||document).querySelectorAll(sel)); }

var LS_KEYS = {
  EXTRA_CONTACTS: 'contactsExtra',
  NOTES: 'notesByEmail',
  DELETED: 'contactsDeleted'
};

var state = {
  view: 'home',
  bloque: null,
  query: ''
};

function getExtras(){ try{ return JSON.parse(localStorage.getItem(LS_KEYS.EXTRA_CONTACTS)||'[]'); }catch(e){ return []; } }
function setExtras(arr){ localStorage.setItem(LS_KEYS.EXTRA_CONTACTS, JSON.stringify(arr||[])); }

function getNotes(){ try{ return JSON.parse(localStorage.getItem(LS_KEYS.NOTES)||'{}'); }catch(e){ return {}; } }
function setNotes(map){ localStorage.setItem(LS_KEYS.NOTES, JSON.stringify(map||{})); }

function getDeletedSet(){
  var arr; try{ arr = JSON.parse(localStorage.getItem(LS_KEYS.DELETED)||'[]'); }catch(e){ arr=[]; }
  return new Set(arr);
}
function setDeletedSet(set){ localStorage.setItem(LS_KEYS.DELETED, JSON.stringify(Array.from(set||[]))); }

function cleanBloque(c){
  var b = (c.bloque||'').toLowerCase();
  return Object.assign({}, c, {
    bloque: (!b || b.indexOf('task')===0) ? 'TASK' :
            (b.indexOf('educ')!==-1) ? 'Educación Especial' : c.bloque
  });
}

function norm(s){
  return (s||'').toString().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
}

function loadContacts(){
  var base = (window.__CONTACTS__||[]).map(cleanBloque);
  var extras = getExtras().map(cleanBloque);
  var deleted = getDeletedSet();
  var byEmail = new Map();
  for(var i=0;i<base.length;i++){ var c=base[i]; if(c.email) byEmail.set(c.email.toLowerCase(), Object.assign({},c)); }
  for(var j=0;j<extras.length;j++){ var e=extras[j]; if(e.email) byEmail.set(e.email.toLowerCase(), Object.assign({},e)); }
  var list = [];
  byEmail.forEach(function(val, email){
    if(!deleted.has(email)) list.push(Object.assign({}, val));
  });
  return list;
}

var contacts = loadContacts();

function onPointerGlow(e){
  var btn = e.currentTarget;
  var rect = btn.getBoundingClientRect();
  var x = e.clientX - rect.left;
  var y = e.clientY - rect.top;
  btn.style.setProperty('--x', x+'px');
  btn.style.setProperty('--y', y+'px');
}

function render(){
  var app = $('#app');
  app.innerHTML = '';

  var container = document.createElement('div');
  container.className = 'container';

  var header = document.createElement('div');
  header.className = 'header';
  header.innerHTML = '\
    <div class="brand">\
      <div class="logo"></div>\
      <div>\
        <div class="title">Contactos • EE & TASK</div>\
        <div class="sub">Directorio interno — Mayagüez Academy</div>\
      </div>\
    </div>\
    <div style="display:flex; gap:8px; align-items:center;">\
      <button class="icon-btn" id="pdfBtn" title="Descargar PDF">📄 PDF</button>\
    </div>';
  container.appendChild(header);

  if(state.view === 'home'){
    var hero = document.createElement('div');
    hero.className = 'hero';

    var card1 = document.createElement('div');
    card1.className = 'card';
    card1.innerHTML = '\
      <h2>Buscar por bloque</h2>\
      <p class="sub" style="margin:4px 0 12px;">Elige un bloque para ver el directorio.</p>\
      <div style="display:grid; grid-template-columns:1fr; gap:12px;">\
        <button class="glow-btn pulse" id="btnTask"><span class="label">👨🏽‍🏭 Bloque TASK</span></button>\
        <button class="glow-btn pulse" id="btnEE"><span class="label">🧩 Educación Especial</span></button>\
      </div>';
    hero.appendChild(card1);

    var card2 = document.createElement('div');
    card2.className = 'card';
    card2.innerHTML = '\
      <h2>Tips</h2>\
      <ul style="margin:8px 0 0 18px; color:#cbd5e1; line-height:1.7;">\
        <li>Busca por <b>nombre, salón, estudiantes o email</b>.</li>\
        <li>Todo se guarda <b>en este dispositivo</b> (contactos, notas, eliminados).</li>\
        <li>Usa <b>PDF</b> para descargar un reporte actualizado.</li>\
      </ul>';
    hero.appendChild(card2);

    container.appendChild(hero);

    setTimeout(function(){
      var b1 = $('#btnTask'); if(b1){ b1.addEventListener('pointermove', onPointerGlow); b1.addEventListener('click', function(){ state.view='list'; state.bloque='TASK'; render(); }); }
      var b2 = $('#btnEE');   if(b2){ b2.addEventListener('pointermove', onPointerGlow); b2.addEventListener('click', function(){ state.view='list'; state.bloque='Educación Especial'; render(); }); }
    },0);

  } else if (state.view === 'list'){
    var tabs = document.createElement('div');
    tabs.className = 'tabs';
    tabs.innerHTML = '\
      <div class="tab '+(state.bloque==='TASK'?'active':'')+'" data-b="TASK">TASK</div>\
      <div class="tab '+(state.bloque==='Educación Especial'?'active':'')+'" data-b="Educación Especial">Educación Especial</div>\
      <div class="tab" id="backHome">← Inicio</div>';
    container.appendChild(tabs);

    tabs.addEventListener('click', function(e){
      var el = e.target.closest ? e.target.closest('.tab') : e.target;
      while(el && !(el.className||'').match(/\\btab\\b/)) { el = el.parentNode; if(!el) break; }
      if(!el) return;
      if(el.id==='backHome'){ state.view='home'; render(); return; }
      var b = el.getAttribute('data-b');
      if(b){ state.bloque = b; $$('.tab', tabs).forEach(function(x){ x.className = x.className.replace(' active',''); }); el.className += ' active'; renderList(); }
    });

    var actionsRow = document.createElement('div');
    actionsRow.className = 'actions-row';
    actionsRow.innerHTML = '\
      <div class="search">\
        🔎 <input id="q" placeholder="Buscar por nombre, salón, estudiantes o email..." value="'+(state.query||'').replace(/"/g,'&quot;')+'">\
        <button class="icon-btn" id="clear">✖</button>\
      </div>\
      <button class="add-btn" id="addContact">+ Agregar contacto</button>';
    container.appendChild(actionsRow);

    var q = $('#q', actionsRow);
    var clear = $('#clear', actionsRow);
    if(q){ q.addEventListener('input', function(e){ state.query = e.target.value; renderList(); }); }
    if(clear){ clear.addEventListener('click', function(){ state.query=''; if(q) q.value=''; renderList(); }); }
    var addBtn = $('#addContact', actionsRow);
    if(addBtn){ addBtn.addEventListener('click', openAddModal); }

    var listWrap = document.createElement('div');
    listWrap.className='card';
    listWrap.innerHTML = '<div class="list" id="list"></div>';
    container.appendChild(listWrap);
  }

  var footer = document.createElement('div');
  footer.className = 'footer-note';
  footer.id = 'appCredit';
  footer.textContent = 'App desarrollado por Miguel A. Cruz Torres. Para contización en la creación de apps: tcam14203@icloud.com';
  container.appendChild(footer);

  app.appendChild(container);

  var pdfBtn = document.getElementById('pdfBtn');
  if(pdfBtn){ pdfBtn.addEventListener('click', generatePdf); }

  if(state.view === 'list') renderList();

  ensureToast();
}

function sortByNameEs(a,b){
  var A = (a.nombre||'').toString();
  var B = (b.nombre||'').toString();
  return A.localeCompare(B, 'es', { sensitivity:'base' });
}

function renderList(){
  var list = $('#list');
  if(!list) return;

  contacts = loadContacts();
  var items = contacts.filter(function(c){ return c.bloque === state.bloque; });

  var q = norm(state.query || '');
  if(q){
    items = items.filter(function(c){
      var haystack = [c.nombre, c.salon, c.estudiantes, c.email].map(norm).join(' | ');
      return haystack.indexOf(q) !== -1;
    });
  }

  items.sort(sortByNameEs);

  list.innerHTML = '';
  items.forEach(function(c){
    var item = document.createElement('div');
    item.className = 'item';
    item.innerHTML = '\
      <div>\
        <div class="name">'+(c.nombre || '(Sin nombre)')+'</div>\
        <div class="muted">'+(c.salon || '')+'</div>\
      </div>\
      <div class="badge">'+(c.bloque||'')+'</div>';
    item.addEventListener('click', function(){ openContactModal(c); });
    list.appendChild(item);
  });

  if(!items.length){
    var empty = document.createElement('div');
    empty.className = 'sub';
    empty.style.padding = '8px';
    empty.textContent = 'Sin resultados.';
    list.appendChild(empty);
  }
}

var modalBackdrop;
function ensureModal(){
  if(!modalBackdrop){
    modalBackdrop = document.createElement('div');
    modalBackdrop.className = 'modal-backdrop';
    modalBackdrop.innerHTML = '<div class="modal" id="modal"></div>';
    document.body.appendChild(modalBackdrop);
    modalBackdrop.addEventListener('click', function(e){ if(e.target===modalBackdrop) closeModal(); });
  }
  return $('#modal', modalBackdrop);
}
function showModal(){ if(modalBackdrop) modalBackdrop.style.display='flex'; }
function closeModal(){ if(modalBackdrop) modalBackdrop.style.display='none'; }

function copyToClipboard(text){
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(function(){ alert('Copiado.'); }, function(){ alert('No se pudo copiar.'); });
    }else{
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta);
      ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
      alert('Copiado.');
    }
  }catch(e){ alert('No se pudo copiar.'); }
}

function formatTs(ts){
  try{
    return new Date(ts).toLocaleString('es-PR', { year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' });
  }catch(e){ return ''; }
}

function getNotesFor(email){
  var notes = getNotes();
  var key = email ? email.toLowerCase() : '';
  var arr = notes[key] || [];
  return arr.slice().sort(function(a,b){ return b.ts - a.ts; });
}

function setNotesFor(email, arr){
  var lower = email ? email.toLowerCase() : '';
  if(!lower) return;
  var notes = getNotes();
  notes[lower] = arr;
  setNotes(notes);
}

function addNote(email, text){
  if(!text || !text.trim()) return;
  var arr = getNotesFor(email);
  arr.push({ text: text.trim(), ts: Date.now() });
  var asc = arr.slice().sort(function(a,b){ return a.ts - b.ts; });
  setNotesFor(email, asc);
}

function deleteNoteAt(email, idxNewestFirst){
  var arr = getNotesFor(email);
  var asc = arr.slice().sort(function(a,b){ return a.ts - b.ts; });
  var realIndex = asc.length - 1 - idxNewestFirst;
  asc.splice(realIndex, 1);
  setNotesFor(email, asc);
}

function openContactModal(c){
  var modal = ensureModal();
  modal.innerHTML = '\
    <h3 style="margin:0 0 10px;">'+(c.nombre || '(Sin nombre)')+'</h3>\
    <div class="row"><div>Bloque</div><div>'+(c.bloque || '')+'</div></div>\
    <div class="row"><div>Salón/Oficina</div><div>'+(c.salon || '')+'</div></div>\
    <div class="row"><div>Email</div>\
      <div style="display:flex; gap:8px; align-items:center;">\
        <span>'+(c.email || '')+'</span>\
        <button class="btn" id="copyMail">Copiar</button>\
      </div>\
    </div>\
    <div class="row"><div>Estudiantes</div><div>'+(c.estudiantes || '')+'</div></div>\
    <div class="row"><div>Agregar nota</div>\
      <div>\
        <textarea id="new_note" rows="3" placeholder="Escribe una anotación (se guardará con fecha y hora)."></textarea>\
        <div class="actions" style="margin-top:8px;">\
          <button class="btn primary" id="addNoteBtn">Guardar nota</button>\
        </div>\
      </div>\
    </div>\
    <div class="row" style="display:block;">\
      <div style="font-weight:600; margin-bottom:8px;">Historial de notas</div>\
      <div id="notesList" class="timeline"></div>\
    </div>\
    <div class="actions">\
      <button class="btn" id="edit">Editar</button>\
      <button class="btn danger" id="del">Eliminar</button>\
      <button class="btn" id="close">Cerrar</button>\
    </div>\
    <div class="notice">Las notas y cambios se guardan en este dispositivo (localStorage).</div>';

  var copyBtn = $('#copyMail', modal);
  if(copyBtn){ copyBtn.addEventListener('click', function(){ copyToClipboard(c.email || ''); }); }
  var addBtn = $('#addNoteBtn', modal);
  if(addBtn){
    addBtn.addEventListener('click', function(){
      var text = ($('#new_note', modal) || { value:'' }).value || '';
      if(!text.trim()){ alert('Escribe una nota.'); return; }
      addNote(c.email, text);
      var ta = $('#new_note', modal); if(ta) ta.value = '';
      renderNotesList(c.email, $('#notesList', modal));
    });
  }
  var edit = $('#edit', modal);
  if(edit){ edit.addEventListener('click', function(){ closeModal(); openEditModal(c); }); }
  var del = $('#del', modal);
  if(del){ del.addEventListener('click', function(){ deleteContact(c); }); }
  var close = $('#close', modal);
  if(close){ close.addEventListener('click', closeModal); }

  renderNotesList(c.email, $('#notesList', modal));
  showModal();
}

function renderNotesList(email, container){
  var notes = getNotesFor(email);
  container.innerHTML = '';
  if(!notes.length){
    var empty = document.createElement('div');
    empty.className = 'sub';
    empty.textContent = 'No hay notas aún.';
    container.appendChild(empty);
    return;
  }
  notes.forEach(function(n, i){
    var div = document.createElement('div');
    div.className = 'note';
    div.innerHTML = '\
      <div class="meta">\
        <span>'+formatTs(n.ts)+'</span>\
        <span style="display:flex; gap:8px;">\
          <button class="btn" data-act="copy">Copiar</button>\
          <button class="btn danger" data-act="del">Borrar</button>\
        </span>\
      </div>\
      <div class="text">'+escapeHtml(n.text)+'</div>';
    div.querySelector('[data-act="copy"]').addEventListener('click', function(){ copyToClipboard(n.text); });
    div.querySelector('[data-act="del"]').addEventListener('click', function(){
      if(!confirm('¿Borrar esta nota?')) return;
      deleteNoteAt(email, i);
      renderNotesList(email, container);
    });
    container.appendChild(div);
  });
}

function escapeHtml(s){ return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function escapeAttr(s){ return escapeHtml(s).replace(/"/g,'&quot;'); }

function openAddModal(){
  var modal = ensureModal();
  modal.innerHTML = getEditorHtml({
    title: 'Agregar contacto',
    bloque: state.bloque || 'TASK',
    nombre: '',
    salon: '',
    email: '',
    estudiantes: '',
    isEdit: false
  });
  bindEditorHandlers({ isEdit:false });
  showModal();
}

function openEditModal(c){
  var modal = ensureModal();
  modal.innerHTML = getEditorHtml({
    title: 'Editar contacto',
    bloque: c.bloque || 'TASK',
    nombre: c.nombre || '',
    salon: c.salon || '',
    email: c.email || '',
    estudiantes: c.estudiantes || '',
    originalEmail: c.email || '',
    isEdit: true
  });
  bindEditorHandlers({ isEdit:true, originalEmail: c.email || '' });
  showModal();
}

function getEditorHtml(o){
  return '\
    <h3 style="margin:0 0 10px;">'+o.title+'</h3>\
    <div class="row">\
      <div>Bloque</div>\
      <div>\
        <select id="edit_bloque">\
          <option value="TASK" '+(o.bloque==='TASK'?'selected':'')+'>TASK</option>\
          <option value="Educación Especial" '+(o.bloque==='Educación Especial'?'selected':'')+'>Educación Especial</option>\
        </select>\
      </div>\
    </div>\
    <div class="row"><div>Nombre</div><div><input id="edit_nombre" value="'+escapeAttr(o.nombre||'')+'" placeholder="Nombre y apellidos"></div></div>\
    <div class="row"><div>Salón/Oficina</div><div><input id="edit_salon" value="'+escapeAttr(o.salon||'')+'" placeholder="Ej. M-3, Oficina TASK"></div></div>\
    <div class="row"><div>Email</div><div><input id="edit_email" value="'+escapeAttr(o.email||'')+'" placeholder="nombre@mayaguezacademy.com"></div></div>\
    <div class="row"><div>Estudiantes</div><div><input id="edit_estudiantes" value="'+escapeAttr(o.estudiantes||'')+'" placeholder="Notas sobre estudiantes"></div></div>\
    <div class="actions">\
      <button class="btn primary" id="saveEdit">'+(o.isEdit?'Guardar cambios':'Guardar')+'</button>\
      <button class="btn" id="cancel">Cancelar</button>\
    </div>';
}

function bindEditorHandlers(args){
  var save = $('#saveEdit');
  if(save){ save.addEventListener('click', function(){ saveEditor(args.isEdit, args.originalEmail); }); }
  var cancel = $('#cancel');
  if(cancel){ cancel.addEventListener('click', closeModal); }
}

function saveEditor(isEdit, originalEmail){
  var b = $('#edit_bloque').value.trim();
  var n = $('#edit_nombre').value.trim();
  var s = $('#edit_salon').value.trim();
  var e = $('#edit_email').value.trim();
  var st= $('#edit_estudiantes').value.trim();

  if(!n){ alert('Escribe el nombre.'); return; }
  if(!e || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(e)){ alert('Escribe un email válido.'); return; }

  var now = new Date();
  var fecha = (now.getMonth()+1) + '/' + now.getDate() + '/' + now.getFullYear();
  var nuevo = { fecha: fecha, bloque: b, nombre: n, salon: s, email: e, estudiantes: st };

  var extras = getExtras();
  var deleted = getDeletedSet();

  if(isEdit){
    var idxOld = extras.findIndex(function(x){ return (x.email||'').toLowerCase() === (originalEmail||'').toLowerCase(); });
    if(idxOld >= 0) extras.splice(idxOld,1);
    if(originalEmail && originalEmail.toLowerCase() !== e.toLowerCase()){
      if(deleted.has(originalEmail.toLowerCase())) deleted.delete(originalEmail.toLowerCase());
    }
  } else {
    if(deleted.has(e.toLowerCase())) deleted.delete(e.toLowerCase());
  }

  var idx = extras.findIndex(function(x){ return (x.email||'').toLowerCase() === e.toLowerCase(); });
  if(idx >= 0) extras[idx] = nuevo; else extras.push(nuevo);

  setExtras(extras);
  setDeletedSet(deleted);

  closeModal();
  renderList();
  alert(isEdit ? 'Cambios guardados.' : 'Contacto guardado.');
}

var toastEl, undoTimer = null, lastUndo = null;
function ensureToast(){
  if(!toastEl){
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.innerHTML = '\
      <span id="toastMsg">Eliminado.</span>\
      <button class="undo-btn" id="undoBtn">Deshacer</button>';
    document.body.appendChild(toastEl);
    var u = $('#undoBtn', toastEl);
    if(u){ u.addEventListener('click', doUndo); }
  }
}
function showToast(msg){
  $('#toastMsg', toastEl).textContent = msg || 'Hecho.';
  toastEl.classList.add('show');
  clearTimeout(undoTimer);
  undoTimer = setTimeout(function(){ hideToast(); }, 5000);
}
function hideToast(){ if(toastEl){ toastEl.classList.remove('show'); } clearTimeout(undoTimer); undoTimer = null; }

function deleteContact(c){
  if(!confirm('¿Eliminar a '+(c.nombre || c.email)+'?')) return;
  var email = (c.email||'').toLowerCase();
  var extras = getExtras();
  var idx = extras.findIndex(function(x){ return (x.email||'').toLowerCase() === email; });
  var removedOverride = null;
  if(idx >= 0){ removedOverride = extras[idx]; extras.splice(idx,1); }
  var deleted = getDeletedSet();
  deleted.add(email);
  setExtras(extras);
  setDeletedSet(deleted);
  lastUndo = { type:'delete', email:email, removedOverride:removedOverride };
  renderList();
  closeModal();
  showToast('Contacto eliminado. (5s para deshacer)');
}

function doUndo(){
  if(!lastUndo) return;
  if(lastUndo.type === 'delete'){
    var email = lastUndo.email;
    var deleted = getDeletedSet();
    if(deleted.has(email)) deleted.delete(email);
    setDeletedSet(deleted);
    var extras = getExtras();
    if(lastUndo.removedOverride){
      var idx = extras.findIndex(function(x){ return (x.email||'').toLowerCase() === email; });
      if(idx >= 0) extras[idx] = lastUndo.removedOverride; else extras.push(lastUndo.removedOverride);
      setExtras(extras);
    }
    renderList();
    showToast('Eliminación deshecha.');
    setTimeout(function(){ hideToast(); }, 1500);
  }
  lastUndo = null;
}

function loadScript(src){
  return new Promise(function(resolve, reject){
    var s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = function(){ reject(new Error('No se pudo cargar: ' + src)); };
    document.head.appendChild(s);
  });
}

var jsPdfReady = false;
async function ensureJsPdf(){
  if(jsPdfReady) return;
  await loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js');
  await loadScript('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js');
  jsPdfReady = true;
}

function filenameWithTimestamp(prefix, ext){
  var t = new Date();
  function pad(n){ return String(n).padStart(2,'0'); }
  return prefix+'-'+t.getFullYear()+pad(t.getMonth()+1)+pad(t.getDate())+'-'+pad(t.getHours())+pad(t.getMinutes())+pad(t.getSeconds())+'.'+ext;
}

async function generatePdf(){
  try{
    await ensureJsPdf();
    var jsPDF = (window.jspdf||{}).jsPDF;
    if(!jsPDF){ alert('No se pudo inicializar PDF.'); return; }
    var doc = new jsPDF({ unit:'pt', format:'letter', compress:true });
    var margin = 40;
    var y = margin;
    doc.setFontSize(14);
    doc.text('Directorio — Educación Especial & TASK', margin, y);
    y += 16;
    doc.setFontSize(10);
    doc.text('Actualizado: '+new Date().toLocaleString('es-PR'), margin, y);
    y += 8;
    var all = loadContacts().sort(function(a,b){
      var order = (a.bloque||'').localeCompare(b.bloque||'', 'es', {sensitivity:'base'});
      return order !== 0 ? order : sortByNameEs(a,b);
    });
    var notesMap = getNotes();
    var rows = all.map(function(c){
      var key = (c.email||'').toLowerCase();
      var ns = (notesMap[key] || []).slice().sort(function(a,b){ return a.ts - b.ts; });
      var notesText = ns.length ? ns.map(function(n){ return '• ['+formatTs(n.ts)+'] '+n.text; }).join('\\n') : '';
      return [ c.bloque||'', c.nombre||'', c.salon||'', c.email||'', c.estudiantes||'', notesText ];
    });
    var options = {
      head: [['Bloque','Nombre','Salón/Oficina','Email','Estudiantes','Notas']],
      body: rows,
      startY: y + 8,
      margin: { left: margin, right: margin },
      styles: { fontSize: 9, cellPadding: 4, valign:'top' },
      headStyles: { fillColor: [17,24,39], textColor: 255 },
      bodyStyles: { lineColor: [220,220,220] },
      didDrawPage: function(){
        var el = document.getElementById('appCredit');
        var footerText = el ? el.textContent : 'App desarrollado por Miguel A. Cruz Torres';
        doc.setFontSize(9);
        doc.setTextColor(120);
        doc.text(footerText, margin, doc.internal.pageSize.getHeight() - 20);
      }
    };
    if(typeof doc.autoTable === 'function'){ doc.autoTable(options); }
    else if (window.autoTable){ window.autoTable(doc, options); }
    else { alert('No se pudo cargar el módulo de tablas para PDF.'); return; }
    doc.save(filenameWithTimestamp('directorio-ee-task', 'pdf'));
  }catch(e){
    alert('No se pudo generar el PDF: ' + (e && e.message ? e.message : e));
  }
}

render();
