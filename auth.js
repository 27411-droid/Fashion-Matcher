// ===== Auth & Session =====
const LS_USERS = 'fm_users';      // { email: {password: '...', createdAt: ...}, ... }
const LS_SESSION = 'fm_session';  // { email }

function getUsers(){
  return JSON.parse(localStorage.getItem(LS_USERS) || '{}');
}
function saveUsers(users){
  localStorage.setItem(LS_USERS, JSON.stringify(users));
}
function setSession(email){
  localStorage.setItem(LS_SESSION, JSON.stringify({email}));
}
function getSession(){
  try { return JSON.parse(localStorage.getItem(LS_SESSION) || 'null'); }
  catch { return null; }
}
function clearSession(){ localStorage.removeItem(LS_SESSION); }

// Demo seed account
(function ensureDemoUser(){
  const users = getUsers();
  if(!users['you@example.com']){
    users['you@example.com'] = { password: '123456', createdAt: Date.now() };
    saveUsers(users);
  }
})();

// Redirect guards (run on both pages)
document.addEventListener('DOMContentLoaded', ()=>{
  const isLoginPage = location.pathname.endsWith('index.html') || location.pathname.endsWith('/');
  const sess = getSession();

  // Tab switch for login/signup
  const tabs = document.querySelectorAll('.tab');
  if(tabs.length){
    tabs.forEach(btn=>{
      btn.addEventListener('click', ()=>{
        document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
        document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
        btn.classList.add('active');
        const target = document.getElementById(btn.dataset.target);
        target?.classList.add('active');
      });
    });
  }

  if(isLoginPage){
    if(sess?.email){ location.href = 'app.html'; return; }

    const loginForm = document.getElementById('panel-login');
    const signupForm = document.getElementById('panel-signup');
    const msg = document.getElementById('authMsg');

    loginForm?.addEventListener('submit', (e)=>{
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim().toLowerCase();
      const password = document.getElementById('loginPassword').value;
      const users = getUsers();
      if(users[email]?.password === password){
        setSession(email);
        msg.textContent = 'เข้าสู่ระบบสำเร็จ กำลังเข้าแอป…';
        setTimeout(()=> location.href='app.html', 400);
      }else{
        msg.textContent = 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
      }
    });

    signupForm?.addEventListener('submit', (e)=>{
      e.preventDefault();
      const email = document.getElementById('signupEmail').value.trim().toLowerCase();
      const password = document.getElementById('signupPassword').value;
      if(password.length < 6){ return (msg.textContent='รหัสผ่านต้องยาวอย่างน้อย 6 ตัว'); }
      const users = getUsers();
      if(users[email]){ msg.textContent='อีเมลนี้มีบัญชีอยู่แล้ว'; return; }
      users[email] = { password, createdAt: Date.now() };
      saveUsers(users);
      setSession(email);
      msg.textContent = 'สมัครสำเร็จ! กำลังเข้าแอป…';
      setTimeout(()=> location.href='app.html', 400);
    });

  }else{
    // app.html
    if(!sess?.email){ location.href = 'index.html'; return; }
    const userEl = document.getElementById('userEmail');
    userEl && (userEl.textContent = sess.email);
    document.getElementById('logoutBtn')?.addEventListener('click', ()=>{
      clearSession();
      location.href = 'index.html';
    });
  }
});
