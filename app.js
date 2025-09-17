// ====== Data & Helpers ======
const LS_ITEMS_PREFIX = 'fm_items_';   // + email
const LS_OUTFITS_PREFIX = 'fm_outfits_';

const byId = (id)=> document.getElementById(id);
const tpl = (id)=> document.getElementById(id);
const session = JSON.parse(localStorage.getItem('fm_session')||'null');
const userKey = session ? session.email : null;

function getItems(){
  return JSON.parse(localStorage.getItem(LS_ITEMS_PREFIX+userKey) || '[]');
}
function setItems(list){
  localStorage.setItem(LS_ITEMS_PREFIX+userKey, JSON.stringify(list));
}
function getOutfits(){
  return JSON.parse(localStorage.getItem(LS_OUTFITS_PREFIX+userKey) || '[]');
}
function setOutfits(list){
  localStorage.setItem(LS_OUTFITS_PREFIX+userKey, JSON.stringify(list));
}

const CATEGORY_LABEL = {
  top: 'Top', bottom: 'Bottom', dress: 'Dress', shoes: 'Shoes', outer:'Outer', accessory:'Accessory'
};

// ====== UI State ======
const picked = { top:null, bottom:null, dress:null, shoes:null, outer:null, accessory:null };
let filterTag = 'all';
let searchTerm = '';

// ====== Init on app.html ======
document.addEventListener('DOMContentLoaded', ()=>{
  if(!userKey) return;

  // ---- เติมตัวอย่างอัตโนมัติครั้งแรกถ้าตู้ยังว่าง ----
  if(getItems().length === 0){
    seedDemo();
  }

  // Seed button (กดเพื่อเติมตัวอย่างเพิ่มได้)
  byId('seedBtn')?.addEventListener('click', seedDemo);

  // Add form
  const addForm = byId('addForm');
  addForm?.addEventListener('submit', (e)=>{
    e.preventDefault();
    const name = byId('itemName').value.trim();
    const category = byId('itemCategory').value;
    const color = byId('itemColor').value.trim();
    const emoji = byId('itemEmoji').value.trim() || guessEmoji(category);
    if(!name) return;

    const items = getItems();
    items.push({ id: crypto.randomUUID(), name, category, color, emoji, createdAt: Date.now() });
    setItems(items);
    addForm.reset();
    renderWardrobe();
  });

  // Emoji quick picks
  document.querySelectorAll('.emoji-picks .emo').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      byId('itemEmoji').value = btn.textContent;
    });
  });

  // Filters
  document.querySelectorAll('#filters .chip').forEach(ch=>{
    ch.addEventListener('click', ()=>{
      document.querySelectorAll('#filters .chip').forEach(x=>x.classList.remove('active'));
      ch.classList.add('active');
      filterTag = ch.dataset.tag;
      renderWardrobe();
    });
  });

  // Search
  byId('searchInput')?.addEventListener('input', (e)=>{
    searchTerm = e.target.value.toLowerCase();
    renderWardrobe();
    renderOutfits();
  });

  // Random / Clear / Save
  byId('randomBtn')?.addEventListener('click', randomizeOutfit);
  byId('clearPickBtn')?.addEventListener('click', ()=>{
    Object.keys(picked).forEach(k=> picked[k]=null);
    renderPicked();
  });
  byId('saveOutfitBtn')?.addEventListener('click', saveOutfit);

  renderWardrobe();
  renderOutfits();
  renderPicked();
});

function guessEmoji(cat){
  return {top:'👕', bottom:'👖', dress:'👗', shoes:'👟', outer:'🧥', accessory:'👜'}[cat] || '🧦';
}

// ====== Render Wardrobe ======
function renderWardrobe(){
  const wrap = byId('wardrobe');
  wrap.innerHTML = '';
  let items = getItems();

  // Filter tag
  if(filterTag !== 'all'){
    items = items.filter(x=> x.category === filterTag);
  }
  // Search
  if(searchTerm){
    items = items.filter(x=>
      x.name.toLowerCase().includes(searchTerm) ||
      x.category.toLowerCase().includes(searchTerm) ||
      (x.color||'').toLowerCase().includes(searchTerm) ||
      (x.emoji||'').includes(searchTerm)
    );
  }

  if(!items.length){
    wrap.innerHTML = `<div class="muted">ยังไม่มีไอเท็ม ลองเพิ่มด้านซ้าย หรือกด “ใส่ตัวอย่าง 🌈”</div>`;
    return;
  }

  items.forEach(it=>{
    const node = tpl('itemCardTpl').content.firstElementChild.cloneNode(true);
    node.querySelector('.emo').textContent = it.emoji || '🧦';
    node.querySelector('.name').innerHTML = `<span class="emo">${it.emoji||''}</span> <strong>${it.name}</strong>`;
    node.querySelector('.tags').textContent = `${CATEGORY_LABEL[it.category]||it.category}${it.color ? ' • '+it.color : ''}`;

    node.querySelector('.select').addEventListener('click', ()=>{
      selectForOutfit(it);
    });
    node.querySelector('.del').addEventListener('click', ()=>{
      const items = getItems().filter(x=> x.id !== it.id);
      setItems(items);
      // หากลบตัวที่เลือกอยู่ ให้เคลียร์ด้วย
      Object.keys(picked).forEach(k=> { if(picked[k]?.id===it.id) picked[k]=null; });
      renderWardrobe(); renderPicked();
    });

    wrap.appendChild(node);
  });
}

// ====== Picked outfit render ======
function renderPicked(){
  const box = byId('picked');
  box.innerHTML = '';
  const order = ['top','bottom','dress','outer','shoes','accessory'];
  order.forEach(cat=>{
    const it = picked[cat];
    if(it){
      const pill = document.createElement('div');
      pill.className = 'pill';
      pill.innerHTML = `${it.emoji||'🧦'} <strong>${it.name}</strong> <span class="muted">(${CATEGORY_LABEL[it.category]})</span>`;
      const rm = document.createElement('button');
      rm.className = 'btn xs ghost';
      rm.textContent = 'เอาออก';
      rm.addEventListener('click', ()=>{ picked[cat]=null; renderPicked(); });
      pill.appendChild(rm);
      box.appendChild(pill);
    }
  });
}

// ====== Select / Random ======
function selectForOutfit(it){
  if(it.category==='dress'){
    picked.top=null; picked.bottom=null; // เดรสใช้เดี่ยว
    picked.dress = it;
  }else{
    if(it.category==='top') picked.top = it;
    if(it.category==='bottom') picked.bottom = it;
    if(it.category==='outer') picked.outer = it;
    if(it.category==='shoes') picked.shoes = it;
    if(it.category==='accessory') picked.accessory = it;
    if(picked.dress) picked.dress = null; // มี top/bottom แล้วไม่ใช้เดรส
  }
  renderPicked();
}

function randomFrom(list){ return list[Math.floor(Math.random()*list.length)] || null; }

function randomizeOutfit(){
  const items = getItems();
  const tops = items.filter(x=>x.category==='top');
  const bottoms = items.filter(x=>x.category==='bottom');
  const dresses = items.filter(x=>x.category==='dress');
  const outers = items.filter(x=>x.category==='outer');
  const shoes = items.filter(x=>x.category==='shoes');
  const accs = items.filter(x=>x.category==='accessory');

  // 50% โอกาสใช้เดรส ไม่งั้นใช้ top+bottom
  const useDress = dresses.length && Math.random()<0.5;

  picked.outer = randomFrom(outers);
  picked.shoes = randomFrom(shoes);
  picked.accessory = randomFrom(accs);

  if(useDress){
    picked.dress = randomFrom(dresses);
    picked.top = null; picked.bottom=null;
  }else{
    picked.dress = null;
    picked.top = randomFrom(tops);
    picked.bottom = randomFrom(bottoms);
  }
  renderPicked();
}

// ====== Save / Render outfits ======
function saveOutfit(){
  const parts = Object.values(picked).filter(Boolean);
  if(!parts.length){ alert('ยังไม่ได้เลือกไอเท็มในชุด'); return; }
  const outfits = getOutfits();
  outfits.push({
    id: crypto.randomUUID(),
    itemIds: parts.map(p=>p.id),
    createdAt: Date.now()
  });
  setOutfits(outfits);
  renderOutfits();
}

function renderOutfits(){
  const box = byId('savedOutfits');
  box.innerHTML = '';
  let outfits = getOutfits();

  // Search filter affects outfit too (matches any item text)
  if(searchTerm){
    const items = getItems();
    outfits = outfits.filter(of=>{
      const its = of.itemIds.map(id=> items.find(x=>x.id===id)).filter(Boolean);
      const text = its.map(i=> `${i.name} ${i.category} ${i.color} ${i.emoji}`).join(' ').toLowerCase();
      return text.includes(searchTerm);
    });
  }

  if(!outfits.length){ box.innerHTML = `<div class="muted">ยังไม่มีชุดที่บันทึก</div>`; return; }

  outfits.slice().reverse().forEach(of=>{
    const wrap = document.createElement('div');
    wrap.className = 'item-card';
    const left = document.createElement('div'); left.className='emo'; left.textContent='⭐';
    const meta = document.createElement('div'); meta.className='meta';
    const name = document.createElement('div'); name.className='name'; name.textContent='ชุดที่บันทึก';
    const tags = document.createElement('div'); tags.className='tags';

    const items = getItems();
    const its = of.itemIds.map(id=> items.find(x=>x.id===id)).filter(Boolean);
    tags.textContent = its.map(i=> `${i.emoji||''} ${i.name}`).join(' • ');

    const actions = document.createElement('div'); actions.className='actions';
    const useBtn = document.createElement('button'); useBtn.className='btn xs'; useBtn.textContent='ใช้ชุดนี้';
    useBtn.addEventListener('click', ()=>{
      Object.keys(picked).forEach(k=> picked[k]=null);
      its.forEach(selectForOutfit);
      renderPicked();
    });
    const delBtn = document.createElement('button'); delBtn.className='btn xs warn'; delBtn.textContent='ลบ';
    delBtn.addEventListener('click', ()=>{
      setOutfits(getOutfits().filter(x=> x.id!==of.id));
      renderOutfits();
    });
    actions.append(useBtn, delBtn);

    meta.append(name,tags);
    wrap.append(left, meta, actions);
    box.appendChild(wrap);
  });
}

// ====== Demo Seed (items + outfits) ======
function seedDemo(){
  const SEED_ITEMS = [
    // — TOPS —
    {name:'White Tee Oversized', category:'top', color:'ขาว', emoji:'👕'},
    {name:'Striped Tee', category:'top', color:'กรม/ขาว', emoji:'👕'},
    {name:'Pastel Hoodie', category:'top', color:'พาสเทลฟ้า', emoji:'🧥'},
    {name:'Black Crop Top', category:'top', color:'ดำ', emoji:'👕'},
    {name:'Oxford Shirt', category:'top', color:'ฟ้า', emoji:'👕'},

    // — BOTTOMS —
    {name:'Blue Denim', category:'bottom', color:'ยีนส์ฟ้า', emoji:'👖'},
    {name:'Black Trousers', category:'bottom', color:'ดำ', emoji:'👖'},
    {name:'Beige Chino', category:'bottom', color:'เบจ', emoji:'👖'},
    {name:'Tennis Skirt', category:'bottom', color:'ขาว', emoji:'🖤'},

    // — DRESSES —
    {name:'Floral Dress', category:'dress', color:'พาสเทล', emoji:'👗'},
    {name:'Little Black Dress', category:'dress', color:'ดำ', emoji:'👗'},

    // — OUTERS —
    {name:'Denim Jacket', category:'outer', color:'ยีนส์', emoji:'🧥'},
    {name:'Bomber Jacket', category:'outer', color:'เขียวเข้ม', emoji:'🧥'},

    // — SHOES —
    {name:'White Sneakers', category:'shoes', color:'ขาว', emoji:'👟'},
    {name:'Black Loafers', category:'shoes', color:'ดำ', emoji:'👞'},
    {name:'Chunky Sandals', category:'shoes', color:'ครีม', emoji:'🩴'},

    // — ACCESSORIES —
    {name:'Tote Bag', category:'accessory', color:'ครีม', emoji:'👜'},
    {name:'Sunglasses', category:'accessory', color:'ดำ', emoji:'🕶️'},
    {name:'Cap', category:'accessory', color:'กรม', emoji:'🧢'},
    {name:'Silver Necklace', category:'accessory', color:'เงิน', emoji:'💎'}
  ];

  // ใส่ไอเท็ม (ไม่ซ้ำ)
  const items = getItems();
  const existed = new Set(items.map(i=>i.name+'|'+i.category));
  SEED_ITEMS.forEach(d=>{
    const key = d.name+'|'+d.category;
    if(!existed.has(key)){
      items.push({ id: crypto.randomUUID(), ...d, createdAt: Date.now() });
    }
  });
  setItems(items);

  // บันทึก “ชุดตัวอย่าง” ให้ด้วย
  const byName = (n, c)=> (getItems().find(x=>x.name===n && x.category===c) || null);
  const outfitSeeds = [
    // ลำลองสะอาดตา
    ['White Tee Oversized','top','Blue Denim','bottom','Denim Jacket','outer','White Sneakers','shoes','Cap','accessory','Tote Bag','accessory'],
    // Smart casual
    ['Oxford Shirt','top','Black Trousers','bottom','Black Loafers','shoes','Silver Necklace','accessory','Sunglasses','accessory'],
    // เดรสหวาน
    ['Floral Dress','dress','Chunky Sandals','shoes','Tote Bag','accessory'],
    // โทนดำเท่ๆ
    ['Black Crop Top','top','Black Trousers','bottom','Bomber Jacket','outer','Black Loafers','shoes','Sunglasses','accessory'],
    // Tennis vibe
    ['Striped Tee','top','Tennis Skirt','bottom','White Sneakers','shoes','Cap','accessory','Tote Bag','accessory'],
    // LBD minimal
    ['Little Black Dress','dress','Black Loafers','shoes','Silver Necklace','accessory','Sunglasses','accessory']
  ];

  const outfits = getOutfits();
  // กันซ้ำแบบง่าย: ถ้ามีชุดแล้วเกิน 0 จะยังเติมเพิ่มได้ แต่ไม่สร้างซ้ำรายการเดียวกันในครั้งเดียว
  outfitSeeds.forEach(names=>{
    const ids = [];
    for(let i=0;i<names.length;i+=2){
      const item = byName(names[i], names[i+1]);
      if(item) ids.push(item.id);
    }
    if(ids.length){
      outfits.push({ id: crypto.randomUUID(), itemIds: ids, createdAt: Date.now() });
    }
  });
  setOutfits(outfits);

  renderWardrobe();
  renderOutfits();
}
