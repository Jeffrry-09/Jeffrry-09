// Admin UI interactions (frontend-only prototype)
const ADMIN_PRODUCTS_KEY = 'admin_products_v1';
const ADMIN_ORDERS_KEY = 'admin_orders_v1';

let adminState = {
  products: JSON.parse(localStorage.getItem(ADMIN_PRODUCTS_KEY)) || [] ,
  orders: JSON.parse(localStorage.getItem(ADMIN_ORDERS_KEY)) || []
};

// If no saved products, seed from app public products via window opener
if(adminState.products.length===0){
  // try to load from PRODUCTS if available
  if(window.opener && window.opener.PRODUCTS) adminState.products = window.opener.PRODUCTS;
  else {
    // minimal seed
    adminState.products = [{id:1,name:'Cadena Lazo',category:'Cadena',price:1200000,stock:5},
      {id:1,name:'Cadena Cartier',category:'Cadena',price:2500000,stock:5},
    {id:1,name:'Manilla Tejito Zig zac',category:'Pulseras',price:2500000,stock:5}];
  }
}

function $(s){return document.querySelector(s)}

document.addEventListener('DOMContentLoaded', () => {
  console.log('Admin panel initializing...');
  
  // Referencias a elementos principales
  const dashboardMain = $('#admin-dashboard-main');
  const dashboard = $('#admin-dashboard');
  const adminLogin = $('#admin-login');
  const loginForm = $('#login-form');
  
  // Verificar que todos los elementos necesarios existen
  if (!dashboardMain || !dashboard || !adminLogin || !loginForm) {
    console.error('Error: Elementos necesarios no encontrados');
    return;
  }
  
  // Estado inicial: ocultar dashboard, mostrar login
  dashboardMain.classList.add('hidden');
  dashboard.classList.add('hidden');
  adminLogin.classList.remove('hidden');
  
  // Configurar el formulario de login
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    console.log('Login attempt...');
    
    const user = loginForm.user.value.trim();
    const pass = loginForm.pass.value.trim();
    
    if (user === 'admin' && pass === 'admin123') {
      console.log('Login successful');
      const userData = { username: user };
      saveSession(userData);
      showAdminPanel(userData);
      loginForm.reset();
    } else {
      console.log('Login failed');
      showLoginError('Credenciales incorrectas');
    }
  });
  
  // Verificar sesión existente
  const session = JSON.parse(localStorage.getItem('adminSession') || 'null');
  if (session && session.user && (Date.now() - session.timestamp) < 24 * 60 * 60 * 1000) {
    console.log('Valid session found');
    showAdminPanel(session.user);
  }
});

// Session management
function saveSession(userData) {
  localStorage.setItem('adminSession', JSON.stringify({
    user: userData,
    timestamp: Date.now()
  }));
}

function checkSession() {
  const session = JSON.parse(localStorage.getItem('adminSession') || 'null');
  if (session && (Date.now() - session.timestamp) < 24 * 60 * 60 * 1000) { // 24h session
    showAdminPanel(session.user);
    return true;
  }
  return false;
}

function onLogin(e) {
  e.preventDefault();
  const form = e.target;
  const user = form.user.value.trim();
  const pass = form.pass.value.trim();
  
  // Simple validation
  if (!user || !pass) {
    showLoginError('Por favor completa todos los campos');
    return;
  }
  
  // Demo credentials (replace with real auth in production)
  if (user === 'admin' && pass === 'admin123') {
    const userData = { username: user };
    saveSession(userData);
    showAdminPanel(userData);
    form.reset();
  } else {
    showLoginError('Credenciales incorrectas');
  }
}

function showLoginError(message) {
  const errorDiv = document.createElement('div');
  errorDiv.className = 'login-error';
  errorDiv.textContent = message;
  
  // Remove any existing error
  const existing = $('.login-error');
  if (existing) existing.remove();
  
  // Show new error
  const form = $('#login-form');
  form.insertBefore(errorDiv, form.firstChild);
  
  // Auto dismiss after 3s
  setTimeout(() => errorDiv.remove(), 3000);
}

function showAdminPanel(userData) {
  // Ocultar login y mostrar dashboard
  $('#admin-login').classList.add('hidden');
  $('#admin-dashboard-main').classList.remove('hidden');
  $('#admin-dashboard').classList.remove('hidden');
  
  // Update UI with user info
  const adminHeader = $('.site-header.admin .logo');
  if (adminHeader) {
    adminHeader.innerHTML = `Panel — <span>López & Co</span> <small>(${userData.username})</small>`;
  }
  
  // Inicializar listeners del dashboard
  initializeDashboardListeners();
  
  // Ensure tables are rendered
  renderProductsTable();
  renderOrdersTable();
}

function initializeDashboardListeners() {
  // Dashboard controls
  const btnNewProduct = $('#btn-new-product');
  const productForm = $('#product-form');
  const modalCancel = $('#modal-cancel');
  const adminLogout = $('#admin-logout');
  
  if (btnNewProduct) {
    btnNewProduct.addEventListener('click', openNewProductModal);
  }
  
  if (productForm) {
    productForm.addEventListener('submit', saveProduct);
  }
  
  if (modalCancel) {
    modalCancel.addEventListener('click', () => {
      const modal = document.getElementById('product-modal');
      if (modal) modal.close();
    });
  }
  
  if (adminLogout) {
    adminLogout.addEventListener('click', onLogout);
  }
  
  // Asegurarse de que las tablas estén actualizadas
  renderProductsTable();
  renderOrdersTable();
}

function onLogout() {
  localStorage.removeItem('adminSession');
  location.reload();
}

function renderProductsTable(){
  const tbody = $('#products-table tbody');
  tbody.innerHTML = adminState.products.map((p,i)=>`<tr data-id="${p.id}"><td>${i+1}</td><td>${p.name}</td><td>${p.category||''}</td><td>$${(p.price||0).toFixed(2)}</td><td>${p.stock||0}</td><td><button class="edit">Editar</button> <button class="del">Eliminar</button></td></tr>`).join('');
  tbody.querySelectorAll('tr').forEach(tr=>{
    tr.querySelector('.edit').addEventListener('click',()=>openEditProduct(Number(tr.dataset.id)));
    tr.querySelector('.del').addEventListener('click',()=>deleteProduct(Number(tr.dataset.id)));
  });
}

function renderOrdersTable(){
  const tbody = $('#orders-table tbody');
  if(adminState.orders.length===0){
    tbody.innerHTML = '<tr><td colspan="5">No hay pedidos registrados.</td></tr>';
    return;
  }
  tbody.innerHTML = adminState.orders.map(o=>`<tr><td>${o.id}</td><td>${o.customer}</td><td>${o.date}</td><td>${o.status||'Pendiente'}</td><td><button class="view">Ver</button></td></tr>`).join('');
  tbody.querySelectorAll('.view').forEach((btn,i)=>btn.addEventListener('click',()=>openOrderDetail(adminState.orders[i])));
}

function openNewProductModal(){
  const dialog = document.getElementById('product-modal');
  dialog.showModal();
  $('#modal-title').textContent = 'Nuevo Producto';
  $('#product-form').dataset.editId = '';
  $('#product-form').reset();
}

function openEditProduct(id){
  const p = adminState.products.find(x=>x.id===id);
  if(!p) return;
  const dialog = document.getElementById('product-modal');
  $('#modal-title').textContent = 'Editar Producto';
  $('#product-form').dataset.editId = id;
  $('#product-form').name.value = p.name || '';
  $('#product-form').desc.value = p.description || '';
  $('#product-form').price.value = p.price || '';
  $('#product-form').stock.value = p.stock || '';
  $('#product-form').category.value = p.category || '';
  $('#product-form').images.value = (p.images||[]).join(',');
  dialog.showModal();
}

function saveProduct(e){
  e.preventDefault();
  const form = e.target;
  const id = form.dataset.editId? Number(form.dataset.editId): Date.now();
  const prod = {
    id,
    name: form.name.value,
    description: form.desc.value,
    price: Number(form.price.value)||0,
    stock: Number(form.stock.value)||0,
    category: form.category.value,
    images: form.images.value ? form.images.value.split(',').map(s=>s.trim()) : []
  };
  const idx = adminState.products.findIndex(p=>p.id===id);
  if(idx>=0) adminState.products[idx]=prod; else adminState.products.push(prod);
  localStorage.setItem(ADMIN_PRODUCTS_KEY, JSON.stringify(adminState.products));
  document.getElementById('product-modal').close();
  renderProductsTable();
}

function deleteProduct(id){
  if(!confirm('Eliminar producto?')) return;
  adminState.products = adminState.products.filter(p=>p.id!==id);
  localStorage.setItem(ADMIN_PRODUCTS_KEY, JSON.stringify(adminState.products));
  renderProductsTable();
}

function openOrderDetail(order){
  const dlg = document.getElementById('order-modal');
  const el = $('#order-detail');
  el.innerHTML = `
    <h3>Pedido ${order.id}</h3>
    <p><strong>Cliente:</strong> ${order.customer}</p>
    <p><strong>Teléfono:</strong> ${order.phone}</p>
    <p><strong>Dirección:</strong> ${order.address}, ${order.city}</p>
    <p><strong>Fecha:</strong> ${order.date}</p>
    <h4>Items</h4>
    <ul>${order.items.map(it=>`<li>${it.qty}× ${it.name} — $${(it.price*it.qty).toFixed(2)}</li>`).join('')}</ul>
    <p><strong>Total:</strong> $${order.total.toFixed(2)}</p>
    <label>Estado:
      <select id="order-status">
        <option>Pendiente</option>
        <option>Gestionado</option>
        <option>Enviado</option>
      </select>
    </label>
  `;
  dlg.showModal();
  $('#close-order').onclick = ()=>dlg.close();
}

// Simple helper: allow admin to import orders from localStorage if present
(function loadOrdersFromPublic(){
  try{
    const saved = localStorage.getItem('cart');
    if(saved){
      // no-op: keep admin orders separate in this prototype
    }
  }catch(e){console.warn(e)}
})();