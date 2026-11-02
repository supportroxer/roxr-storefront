(() => {
  const cfg=window.ROXR_SUPABASE_CONFIG||{};
  const login=document.querySelector('#admin-login'),workspace=document.querySelector('#admin-workspace'),form=document.querySelector('#admin-login-form'),message=document.querySelector('#auth-message'),preview=document.querySelector('#local-preview'),logout=document.querySelector('#admin-logout');
  const local=location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname);
  const allowed=(cfg.adminEmails||[]).map(e=>String(e).trim().toLowerCase()).filter(Boolean);
  let client=null;
  function setMessage(text,error=false){message.textContent=text;message.classList.toggle('error',error)}
  function showWorkspace(isLocal=false){login.hidden=true;workspace.hidden=false;document.querySelector('.preview-pill').textContent=isLocal?'LOCAL PREVIEW · NO LOGIN':'SIGNED IN · ADMIN';document.body.classList.toggle('local-preview',isLocal)}
  function showLogin(){workspace.hidden=true;login.hidden=false;document.body.classList.remove('local-preview')}
  if(local){preview.hidden=false;preview.addEventListener('click',()=>showWorkspace(true));setMessage('Local preview mode. Changes stay in this browser and are not protected by an account.')}
  const configured=Boolean(cfg.url&&cfg.anonKey&&allowed.length);
  if(!configured){form.querySelectorAll('input,button').forEach(el=>el.disabled=true);setMessage('To enable secure login, configure a new ROXR Supabase project URL, publishable key, and admin email allowlist. See the setup notes in the project.')}
  async function authClient(){if(client)return client;const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2');client=createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});return client}
  form.addEventListener('submit',async e=>{e.preventDefault();if(!cfg.url||!cfg.anonKey||!allowed.length){setMessage('ROXR admin authentication is not configured yet.',true);return}const button=form.querySelector('button');button.disabled=true;button.textContent='SIGNING IN…';try{const supabase=await authClient(),data=new FormData(form),email=String(data.get('email')).trim().toLowerCase();if(!allowed.includes(email)){setMessage('This email is not on the ROXR admin allowlist.',true);button.disabled=false;button.textContent='SIGN IN ↗';return}const {error}=await supabase.auth.signInWithPassword({email,password:data.get('password')});if(error)throw error;setMessage('Signed in.');showWorkspace(false)}catch(err){setMessage(err.message||'Sign-in failed. Try again.',true)}finally{button.disabled=false;button.textContent='SIGN IN ↗'}});
  logout.addEventListener('click',async()=>{if(client)await client.auth.signOut();showLogin();form.reset();setMessage('You have been signed out.')});
  if(configured){authClient().then(async supabase=>{const {data}=await supabase.auth.getSession();const email=data.session?.user?.email?.toLowerCase();if(email&&allowed.includes(email))showWorkspace(false);else if(data.session)await supabase.auth.signOut();supabase.auth.onAuthStateChange((_event,session)=>{const current=session?.user?.email?.toLowerCase();if(current&&allowed.includes(current))showWorkspace(false);else showLogin()})}).catch(()=>setMessage('Could not connect to the ROXR authentication service.',true))}
})();
