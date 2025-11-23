const API = (localStorage.getItem('API_URL') || 'http://localhost:4000') + '/api';

const el = (tag, attrs={}, ...children) => {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k,v]) => { if(k.startsWith('on') && typeof v === 'function') e.addEventListener(k.substring(2).toLowerCase(), v); else e.setAttribute(k,v); });
  children.flat().forEach(c => {
    if (typeof c === 'string') e.appendChild(document.createTextNode(c));
    else if (c) e.appendChild(c);
  });
  return e;
};

// Simple routing
function navTo(page, state) {
  window.history.pushState(state||{}, '', '#'+page);
  render();
}

function apiFetch(path, opts={}) {
  const token = localStorage.getItem('token');
  opts.headers = opts.headers || {};
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  if (!opts.headers['Content-Type'] && !(opts.body instanceof FormData)) {
    opts.headers['Content-Type'] = 'application/json';
  }
  return fetch(API + path, opts).then(r => r.json());
}

function Landing() {
  return el('div', {},
    el('h1', {}, 'wearyou — comunidade e moda inclusiva'),
    el('p', {class:'lead'}, 'Plataforma para quem vive disforia corporal — moda que acolhe e empodera.'),
    el('div', {style:'margin-top:16px'}, 
      el('button', {class:'btn', onClick:()=>navTo('register')}, 'Começar — criar conta'),
      ' ',
      el('button', {class:'btn', onClick:()=>navTo('login')}, 'Já tenho conta')
    )
  );
}

function Register() {
  const form = el('form', {}, 
    el('div', {}, el('label', {}, 'Nome'), el('input',{class:'input', name:'name'})),
    el('div', {}, el('label', {}, 'Email'), el('input',{class:'input', name:'email'})),
    el('div', {}, el('label', {}, 'Senha'), el('input',{class:'input', type:'password', name:'password'})),
    el('div', {}, el('label', {}, 'Tamanho (ex: M, L, XL)'), el('input',{class:'input', name:'size'})),
    el('div', {}, el('label', {}, 'Estilos (comma separados, ex: casual,street)'), el('input',{class:'input', name:'styles'})),
    el('div', {style:'margin-top:12px'}, el('button', {class:'btn'}, 'Criar conta'))
  );
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = { name: fd.get('name'), email: fd.get('email'), password: fd.get('password'), size: fd.get('size'), styles: fd.get('styles').split(',').map(s=>s.trim()).filter(Boolean) };
    const res = await fetch(API + '/register', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)});
    const data = await res.json();
    if (data.token) {
      localStorage.setItem('token', data.token);
      navTo('profile');
    } else {
      alert(data.error || 'Erro');
    }
  });
  return el('div', {}, el('h2', {}, 'Criar conta'), form);
}

function Login() {
  const form = el('form', {}, 
    el('div', {}, el('label', {}, 'Email'), el('input',{class:'input', name:'email'})),
    el('div', {}, el('label', {}, 'Senha'), el('input',{class:'input', type:'password', name:'password'})),
    el('div', {style:'margin-top:12px'}, el('button', {class:'btn'}, 'Entrar'))
  );
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = { email: fd.get('email'), password: fd.get('password') };
    const res = await fetch(API + '/login', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)});
    const data = await res.json();
    if (data.token) {
      localStorage.setItem('token', data.token);
      navTo('catalog');
    } else {
      alert(data.error || 'Credenciais inválidas');
    }
  });
  return el('div', {}, el('h2', {}, 'Entrar'), form);
}

async function Profile() {
  const box = el('div', {}, el('h2', {}, 'Seu perfil'));
  try {
    const res = await apiFetch('/profile');
    if (res.user) {
      const u = res.user;
      box.appendChild(el('p', {}, 'Nome: ' + (u.name || '—')));
      box.appendChild(el('p', {}, 'Email: ' + (u.email || '—')));
      box.appendChild(el('p', {}, 'Tamanho: ' + (u.size || '—')));
      box.appendChild(el('p', {}, 'Estilos: ' + (u.styles || []).join(', ')));
    } else {
      box.appendChild(el('p', {}, 'Não foi possível carregar o perfil.'));
    }
  } catch (e) {
    box.appendChild(el('p', {}, 'Erro ao buscar perfil.'));
  }
  return box;
}

async function Catalog() {
  const container = el('div', {}, el('h2', {}, 'Catálogo'));
  // Try to fetch profile to auto-filter
  let q = '';
  try {
    const p = await apiFetch('/profile');
    if (p.user) {
      q = '?size=' + encodeURIComponent(p.user.size || '');
      if ((p.user.styles||[]).length) {
        q += '&styles=' + encodeURIComponent((p.user.styles||[]).join(','));
      }
    }
  } catch (e) {}
  const res = await fetch(API + '/catalog' + q);
  const data = await res.json();
  const grid = el('div', {class:'catalog'});
  (data.items||[]).forEach(it => {
    const card = el('div', {class:'item'}, 
      el('h3', {}, it.title),
      el('p', {class:'muted'}, it.description || ''),
      el('p', {}, 'Tamanhos: ' + (JSON.parse(it.sizes||'[]').join(', '))),
      el('p', {}, 'Estilos: ' + (JSON.parse(it.styles||'[]').join(', ')))
    );
    grid.appendChild(card);
  });
  if (!(data.items||[]).length) grid.appendChild(el('p', {}, 'Nenhuma peça encontrada — tente ajustar seu perfil ou estilos.'));
  container.appendChild(grid);
  return container;
}

function Contact() {
  const form = el('form', {}, 
    el('div', {}, el('label', {}, 'Nome'), el('input',{class:'input', name:'name'})),
    el('div', {}, el('label', {}, 'Email'), el('input',{class:'input', name:'email'})),
    el('div', {}, el('label', {}, 'Mensagem'), el('textarea',{class:'input', name:'message'})),
    el('div', {style:'margin-top:12px'}, el('button', {class:'btn'}, 'Enviar'))
  );
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = { name: fd.get('name'), email: fd.get('email'), message: fd.get('message') };
    const res = await fetch(API + '/messages', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)});
    const data = await res.json();
    if (data.ok) alert('Mensagem enviada — obrigadx!');
    else alert(data.error || 'Erro');
  });
  return el('div', {}, el('h2', {}, 'Contato'), form);
}

async function Help() {
  const box = el('div', {}, el('h2', {}, 'Ajuda Psicológica e Recursos'));
  const res = await fetch(API + '/help');
  const data = await res.json();
  (data.resources||[]).forEach(r => {
    box.appendChild(el('div', {class:'item', style:'margin-top:10px'}, el('h3', {}, r.title), el('p', {class:'muted'}, r.description), el('a', {href:r.link, target:'_blank'}, 'Abrir recurso')));
  });
  return box;
}

async function Chat() {
  const box = el('div', {}, el('h2', {}, 'Chat'));
  const form = el('form', {}, el('input',{class:'input', name:'text', placeholder:'Escreve algo acolhedor...'}), el('div', {style:'margin-top:8px'}, el('button',{class:'btn'}, 'Enviar')));
  box.appendChild(form);
  const list = el('div', {style:'margin-top:12px'});
  box.appendChild(list);
  async function load() {
    const res = await apiFetch('/chat');
    list.innerHTML = '';
    (res.chat||[]).forEach(c => {
      list.appendChild(el('div', {class:'item', style:'margin-bottom:8px'}, el('div', {}, c.name || 'Usuário'), el('div', {class:'muted'}, c.text), el('div', {class:'muted'}, c.created_at)));
    });
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const text = fd.get('text');
    await apiFetch('/chat', {method:'POST', body: JSON.stringify({text})});
    form.reset();
    load();
  });
  load();
  return box;
}

async function App() {
  const route = location.hash.replace('#','') || 'landing';
  if (route === 'landing') return Landing();
  if (route === 'register') return Register();
  if (route === 'login') return Login();
  if (route === 'profile') return await Profile();
  if (route === 'catalog') return await Catalog();
  if (route === 'contact') return Contact();
  if (route === 'help') return await Help();
  if (route === 'chat') return await Chat();
  return Landing();
}

async function render() {
  const app = document.getElementById('app');
  app.innerHTML = '';
  const card = el('div', {class:'card'});
  const sidebar = el('div', {class:'sidebar'}, el('h1', {}, 'WearYou'), el('p', {class:'lead'}, 'Moda que acolhe'), el('div', {class:'nav'},
    el('a', {href:'#catalog', onClick:(e)=>{e.preventDefault(); navTo('catalog')}}, 'Catálogo'),
    el('a', {href:'#profile', onClick:(e)=>{e.preventDefault(); navTo('profile')}}, 'Perfil'),
    el('a', {href:'#chat', onClick:(e)=>{e.preventDefault(); navTo('chat')}}, 'Chat'),
    el('a', {href:'#help', onClick:(e)=>{e.preventDefault(); navTo('help')}}, 'Ajuda psicológica'),
    el('a', {href:'#contact', onClick:(e)=>{e.preventDefault(); navTo('contact')}}, 'Contato'),
    el('a', {href:'#', onClick:(e)=>{e.preventDefault(); localStorage.removeItem('token'); navTo('landing')}}, 'Sair')
  ), el('div', {style:'margin-top:18px'}, el('button',{class:'btn', onClick:()=>{document.body.classList.toggle('light');}}, 'Toggle tema')));
  const content = el('div', {class:'content'}, await App());
  card.appendChild(sidebar);
  card.appendChild(content);
  app.appendChild(card);
}

window.addEventListener('popstate', render);
render();
