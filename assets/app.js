// ==========================
// Datos de ejemplo
// ==========================
// ==========================
// Datos de ejemplo (SÓLO PARA LA PRIMERA CARGA)
// ==========================
const DEFAULT_PRODUCTS = [
  // Asegúrate de que estos datos coincidan con los campos del admin
  {
    id: 1, 
    name: 'Cadena Lazo', 
    price: 1200000, 
    category: 'Cadena', 
    labels: ['Nuevo'], 
    stock: 5, 
    images: ['assets/products/cadena-oro-1.jpeg'], 
    desc: 'Cadena en oro amarillo de 18 quilates con diseño de lazo elegante.',
    sku: 'CAD-001' // Añadí SKU para que coincida con el admin
  },
  {
    id: 2, 
    name: 'Cadena Cartier', 
    price: 1200000, 
    category: 'Cadena', 
    labels: ['Oferta'], 
    stock: 12, 
    images: ['assets/products/cadena-oro-2.jpeg'], 
    desc: 'Cadena en oro amarillo de 18 quilates con diseño clásico.',
    sku: 'CAD-002'
  },
  {
    id: 3, 
    name: 'Manilla Tejido Zig zag', 
    price: 2500000, 
    category: 'Pulseras', 
    labels: ['Pocas Unidades'], 
    stock: 2, 
    images: ['assets/products/pulsera-negra-oro.jpeg'], 
    desc: 'Pulsera ajustable en oro.',
    sku: 'PUL-001'
  },
  {
    id: 4, 
    name: 'Anillo Tres Carriles', 
    price: 500000, 
    category: 'Anillos', 
    labels: ['Agotado'], 
    stock: 0, 
    images: ['assets/products/pulsera-negra-oro-2.jpeg'], 
    desc: 'Anillo de oro con diseño de tres carriles entrelazados.',
    sku: 'ANI-001'
  },
];

// ==========================
// NUEVA LÓGICA DE INICIALIZACIÓN
// ==========================
function initializeProducts() {
  // 1. Revisa si ya hay productos en localStorage
  const productsInStorage = localStorage.getItem('products');
  
  if (!productsInStorage || JSON.parse(productsInStorage).length === 0) {
    // 2. Si no hay, guarda los productos por defecto
    localStorage.setItem('products', JSON.stringify(DEFAULT_PRODUCTS));
  }
  
  // 3. Carga los productos (ya sea los por defecto o los existentes)
  return JSON.parse(localStorage.getItem('products'));
}

// ==========================
// Estado global (ACTUALIZADO)
// ==========================
let state = {
  products: initializeProducts(), // <-- ESTE ES EL CAMBIO CLAVE
  cart: JSON.parse(localStorage.getItem('cart') || '[]'),
  currentProduct: null
};

// ==========================
// Utilidades
// ==========================
const $ = sel=>document.querySelector(sel);
const $$ = sel=>Array.from(document.querySelectorAll(sel));

function sanitizeCart(){
  try{
    const raw = Array.isArray(state.cart) ? state.cart : [];
    const map = new Map();
    raw.forEach(item=>{
      if(!item || typeof item!=='object') return;
      const id = Number(item.id);
      let qty = Number(item.qty) || 0;
      if(!Number.isFinite(id) || id<=0) return;
      const prod = state.products.find(p=>p.id===id);
      if(!prod) return;
      qty = Math.max(1, Math.floor(qty));
      qty = Math.min(qty, prod.stock || qty);
      if(map.has(id)) map.set(id, map.get(id)+qty);
      else map.set(id, qty);
    });
    state.cart = Array.from(map.entries()).map(([id,qty])=>({id,qty}));
    localStorage.setItem('cart', JSON.stringify(state.cart));
  }catch(e){
    console.warn('Failed to sanitize cart', e);
    state.cart = [];
    localStorage.removeItem('cart');
  }
}

// ==========================
// Mostrar notificación
// ==========================
function showToast(msg){
  const toast = $('#toast');
  if(!toast) return;
  toast.textContent = msg;
  toast.classList.remove("hidden");
  toast.classList.add("show");
  clearTimeout(toast.timeoutId);
  toast.timeoutId = setTimeout(()=>{
    toast.classList.remove("show");
    toast.classList.add("hidden");
  }, 2500);
}

// ==========================
// Renderizado catálogo
// ==========================
function renderProducts(){
  const grid = $('#products-grid');
  grid.innerHTML = "";
  const q = $('#search-input').value.toLowerCase();
  const cat = $('#category-filter').value;
  const label = $('#label-filter').value;

  const filtered = state.products.filter(p=>{
    if(q && !(`${p.name} ${p.desc}`.toLowerCase().includes(q))) return false;
    if(cat !== 'all' && p.category !== cat) return false;
    if(label !== 'all' && !(p.labels||[]).includes(label)) return false;
    return true;
  });

  if(filtered.length===0){
    grid.innerHTML = `<div class="no-results"><p>No se encontraron productos.</p></div>`;
    return;
  }

  filtered.forEach(p=>{
    const card = document.createElement("div");
    card.className = "product-card";
    card.innerHTML = `
      <img src="${p.images[0]}" alt="${p.name}">
      <h3>${p.name}</h3>
      <p>$${p.price.toLocaleString()}</p>
      <a class="link" onclick="showProductDetail(${p.id})">Ver detalles</a>
    `;
    grid.appendChild(card);
  });
}

// ==========================
// Filtro de categorías
// ==========================
function populateCategoryFilter(){
  const cats = ['all', ...new Set(state.products.map(p=>p.category))];
  $('#category-filter').innerHTML = cats.map(c=>`<option value="${c}">${c==='all'?'Todas las categorías':c}</option>`).join('');
}

// ==========================
// Mostrar detalle producto
// ==========================
function showProductDetail(id){
  const product = state.products.find(p=>p.id===id);
  if(!product) return;
  state.currentProduct = product;

  // Mostrar sección de detalle y ocultar catálogo
  $('#product-detail-section').classList.remove("hidden");
  $('#catalog-section').classList.add("hidden");

  // 🔹 Aquí actualizamos el hero
  updateHeroVisibility();

  $('#detail-name').textContent = product.name;
  $('#detail-price').textContent = `$${product.price.toLocaleString()}`;
  $('#detail-desc').textContent = product.desc || "Sin descripción";
  $('#detail-qty').value = 1;

  $('#detail-gallery').innerHTML = product.images.map(img=>`<img src="${img}" alt="${product.name}" style="max-width:100%">`).join('');

  const btn = $('#add-to-cart-btn');
  btn.disabled = product.stock<=0;
  btn.onclick = ()=>{
    const qty = Number($('#detail-qty').value)||1;
    addToCart(product.id, qty);
  };
}


// ==========================
// Agregar al carrito
// ==========================
function addToCart(id, qty){
  const prod = state.products.find(p=>p.id===id);
  if(!prod || prod.stock<=0){ showToast("⚠️ Producto agotado"); return; }

  const existing = state.cart.find(i=>i.id===id);
  if(existing) existing.qty = Math.min(existing.qty+qty, prod.stock);
  else state.cart.push({id, qty});

  localStorage.setItem('cart', JSON.stringify(state.cart));
  updateCart();
  showToast("🛒 Producto agregado al carrito");
}

// ==========================
// Actualizar carrito
// ==========================
function updateCart(){
  renderCart();
  renderCartFloat();
  updateCartBadge();
}

// Carrito flotante
function renderCartFloat(){
  const list = $('#cart-float-list');
  list.innerHTML = "";
  let subtotal = 0;
  state.cart.forEach(item=>{
    const p = state.products.find(prod=>prod.id===item.id);
    const div = document.createElement("div");
    div.className = "cart-item";
    div.innerHTML = `
      <span>${p.name} - $${p.price.toLocaleString()}</span>
      <div class="cart-qty-container">
        <button onclick="changeQty(${p.id}, -1)">-</button>
        <input type="number" value="${item.qty}" readonly>
        <button onclick="changeQty(${p.id}, 1)">+</button>
      </div>
    `;
    list.appendChild(div);
    subtotal += p.price*item.qty;
  });
  $('#cart-float-subtotal').textContent = `$${subtotal.toLocaleString()}`;
  $('#checkout-float-btn').disabled = state.cart.length===0;
}

// Carrito sección
function renderCart(){
  const list = $('#cart-list');
  if(state.cart.length===0){
    list.innerHTML = '<p>Tu carrito está vacío.</p>';
    $('#checkout-btn').disabled = true;
    $('#cart-subtotal').textContent = '$0';
    $('#cart-total').textContent = '$0';
    return;
  }

  list.innerHTML = state.cart.map(item=>{
    const p = state.products.find(prod=>prod.id===item.id);
    return `
      <div class="cart-item" data-id="${p.id}">
        <div class="cart-thumb"><img src="${p.images[0]}" alt="${p.name}"></div>
        <div class="cart-info"><strong>${p.name}</strong><div class="muted">$${p.price.toFixed(2)} c/u</div></div>
        <div class="cart-qty-container">
          <button onclick="changeQty(${p.id}, -1)">-</button>
          <input type="number" value="${item.qty}" readonly>
          <button onclick="changeQty(${p.id}, 1)">+</button>
        </div>
        <div class="cart-line-total">$${(p.price*item.qty).toFixed(2)}</div>
        <div><button onclick="removeFromCart(${p.id})">Eliminar</button></div>
      </div>
    `;
  }).join('');

  const subtotal = state.cart.reduce((s,i)=> s + state.products.find(p=>p.id===i.id).price * i.qty, 0);
  $('#cart-subtotal').textContent = `$${subtotal.toFixed(2)}`;
  $('#cart-total').textContent = `$${subtotal.toFixed(2)}`;
  $('#checkout-btn').disabled = state.cart.length===0;
}

// ==========================
// Cantidades y eliminación
// ==========================
function changeQty(id, delta){
  const item = state.cart.find(i=>i.id===id);
  if(!item) return;
  const p = state.products.find(prod=>prod.id===id);
  item.qty = Math.min(Math.max(1, item.qty+delta), p.stock);
  localStorage.setItem('cart', JSON.stringify(state.cart));
  updateCart();
}

function removeFromCart(id){
  state.cart = state.cart.filter(i=>i.id!==id);
  localStorage.setItem('cart', JSON.stringify(state.cart));
  updateCart();
  showToast("❌ Producto eliminado del carrito");
}

// ==========================
// Badge carrito
// ==========================
function updateCartBadge(){
  const badge = $('#cart-count');
  const totalItems = state.cart.reduce((sum,i)=> sum+i.qty,0);
  badge.textContent = totalItems;
  badge.classList.add("pulse");
  setTimeout(()=>badge.classList.remove("pulse"), 300);
}

// ==========================
// Secciones
// ==========================
function showSection(name){
  const sections = ['catalog','product-detail','cart','checkout','confirmation'];
  sections.forEach(s=>{
    const el = $(`#${s}-section`);
    if(el) el.classList.toggle('hidden', s!==name);
  });
}

// ==========================
// Inicialización
// ==========================
document.addEventListener('DOMContentLoaded',()=>{
  $('#year').textContent = new Date().getFullYear();
  sanitizeCart();
  populateCategoryFilter();
  renderProducts();
  updateCart();
  attachEvents();
});
// ===========================================
// MANEJAR ENVÍO DE CHECKOUT Y CREAR FACTURA
// ===========================================
function handleCheckoutSubmit(event) {
  event.preventDefault(); // ¡Muy importante! Evita que la página se recargue
if (!validateCheckoutForm()) {
    // Si la validación falla...
    showToast("⚠️ Por favor, corrige los errores en el formulario.");
    return; // Detiene la ejecución aquí mismo
  }
  const checkoutForm = $('#checkout-form');
  const formData = new FormData(checkoutForm);

  // 1. Recolectar datos del cliente
  const clientData = {
    name: formData.get('name'),
    phone: formData.get('phone'),
    address: formData.get('address'),
    city: formData.get('city'),
    payment: formData.get('payment')
  };

  // 2. Generar el resumen del pedido (la "factura")
  let subtotal = 0;
  const itemsHTML = state.cart.map(item => {
    const product = state.products.find(p => p.id === item.id);
    const itemTotal = product.price * item.qty;
    subtotal += itemTotal;
    // Usamos 'textContent' para evitar problemas si un nombre tiene caracteres raros
    const tdName = document.createElement('td');
    tdName.textContent = `${product.name} (x${item.qty})`;
    const tdTotal = document.createElement('td');
    tdTotal.textContent = `$${itemTotal.toLocaleString()}`;
    
    const tr = document.createElement('tr');
    tr.appendChild(tdName);
    tr.appendChild(tdTotal);
    return tr.outerHTML;
  }).join('');

  const summaryHTML = `
    <h3>Datos del Cliente:</h3>
    <p><strong>Nombre:</strong> ${clientData.name}</p>
    <p><strong>Teléfono:</strong> ${clientData.phone}</p>
    <p><strong>Dirección:</strong> ${clientData.address}, ${clientData.city}</p>
    <hr>
    <h3>Resumen de Compra:</h3>
    <table class="invoice-table">
      ${itemsHTML}
      <tr class="total">
        <td><strong>Total:</strong></td>
        <td><strong>$${subtotal.toLocaleString()}</strong></td>
      </tr>
    </table>
  `;
  $('#order-summary').innerHTML = summaryHTML;

  // 3. Generar instrucciones de pago
  let instructionsHTML = '';
  if (clientData.payment === 'Bancolombia') {
    instructionsHTML = `
      <h4>Instrucciones para ${clientData.payment}:</h4>
      <p>Por favor, transfiere <strong>$${subtotal.toLocaleString()}</strong> a la cuenta de ahorros Bancolombia:</p>
      <p><strong>Número:</strong> 123-456789-00</p>
      <p><strong>A nombre de:</strong> Joyería López & Co</p>
      <p>Envía el comprobante a nuestro WhatsApp para confirmar.</p>
    `;
  } else if (clientData.payment === 'Nequi') {
    instructionsHTML = `
      <h4>Instrucciones para ${clientData.payment}:</h4>
      <p>Por favor, envía <strong>$${subtotal.toLocaleString()}</strong> al Nequi:</p>
      <p><strong>Número:</strong> 300-123-4567</p>
      <p>Envía el comprobante a nuestro WhatsApp para confirmar.</p>
    `;
  } else { // Contra-entrega
    instructionsHTML = `
      <h4>Instrucciones para ${clientData.payment}:</h4>
      <p>Prepara <strong>$${subtotal.toLocaleString()}</strong> en efectivo.</p>
      <p>Nuestro mensajero se comunicará contigo al <strong>${clientData.phone}</strong> para coordinar la entrega.</p>
    `;
  }
  $('#payment-instructions').innerHTML = instructionsHTML;
// ... (dentro de handleCheckoutSubmit, después de recolectar datos) ...
// ... (justo antes de 'showSection('confirmation')') ...

// 4. ¡NUEVO! Guardar el pedido completo en localStorage
try {
  // Cargar pedidos existentes
  let orders = JSON.parse(localStorage.getItem('orders') || '[]');
  
  // Crear el nuevo objeto de pedido
  const newOrder = {
    id: `PED${Date.now()}`, // ID de pedido único
    customer: clientData.name,
    phone: clientData.phone,
    address: clientData.address,
    city: clientData.city,
    date: new Date().toLocaleString('es-CO'), // Fecha actual
    paymentMethod: clientData.payment,
    items: state.cart, // <-- ¡ESTO ES LO QUE FALTABA!
    total: subtotal,
    status: 'Pendiente' // Estado inicial
  };

  // Añadir el nuevo pedido al principio de la lista
  orders.unshift(newOrder);
  
  // Guardar de nuevo en localStorage
  localStorage.setItem('orders', JSON.stringify(orders));

} catch (error) {
  console.error("Error al guardar el pedido:", error);
}

// 5. Mostrar la sección de confirmación
showSection('confirmation');
// ... (el resto de la función continúa) ...
  // 4. Mostrar la sección de confirmación
  showSection('confirmation');
  window.scrollTo({ top: 0, behavior: "smooth" }); // Subir al inicio

  // 5. Limpiar el carrito y el formulario
  checkoutForm.reset();
  state.cart = [];
  localStorage.removeItem('cart');
  updateCart(); // Actualiza el badge y los carritos
}
// ===========================================
// FUNCIONES DE VALIDACIÓN DE FORMULARIO
// ===========================================

/**
 * Helper para MOSTRAR un error en un campo específico
 */
function showFieldError(inputElement, message) {
  // El input está dentro de un <label>, así que buscamos el label
  const label = inputElement.closest('label');
  if (!label) return; // Si no encuentra el label, no hace nada

  inputElement.classList.add('error'); // Añade clase de error al input
  
  // Evita duplicar mensajes de error
  let errorSpan = label.querySelector('.error-message');
  if (!errorSpan) {
    errorSpan = document.createElement('span');
    errorSpan.className = 'error-message';
    label.appendChild(errorSpan); // Añade el span de error DENTRO del label
  }
  errorSpan.textContent = message;
}

/**
 * Helper para LIMPIAR todos los errores del formulario
 */
function clearAllErrors() {
  // Quita la clase .error de todos los inputs
  const errorInputs = $$('#checkout-form input.error');
  errorInputs.forEach(input => input.classList.remove('error'));
  
  // Elimina todos los mensajes de error
  const errorMessages = $$('#checkout-form .error-message');
  errorMessages.forEach(msg => msg.remove());
}

/**
 * Función principal que VALIDA el formulario de checkout
 * Devuelve 'true' si todo está bien, o 'false' si hay errores.
 */
function validateCheckoutForm() {
  clearAllErrors(); // Siempre limpia los errores anteriores
  let isValid = true; // Empezamos optimistas

  // Obtenemos los campos
  const name = $('#checkout-form input[name="name"]');
  const phone = $('#checkout-form input[name="phone"]');
  const address = $('#checkout-form input[name="address"]');
  const city = $('#checkout-form input[name="city"]');

  // 1. Validar Nombre
  if (name.value.trim().length < 3) {
    showFieldError(name, 'Tu nombre es muy corto.');
    isValid = false;
  }

  // 2. Validar Teléfono
  const phoneValue = phone.value.trim();
  if (phoneValue.length < 7) {
    showFieldError(phone, 'El teléfono debe tener al menos 7 dígitos.');
    isValid = false;
  } else if (!/^\d+$/.test(phoneValue)) { // Revisa si SOLO contiene números
    showFieldError(phone, 'El teléfono solo debe contener números (sin espacios ni letras).');
    isValid = false;
  }

  // 3. Validar Dirección
  if (address.value.trim().length < 5) {
    showFieldError(address, 'La dirección parece muy corta.');
    isValid = false;
  }

  // 4. Validar Ciudad
  if (city.value.trim().length < 3) {
    showFieldError(city, 'El nombre de la ciudad es muy corto.');
    isValid = false;
  }

  return isValid; // Devuelve 'true' o 'false'
}
// ==========================
// Eventos
// ==========================
function attachEvents(){
  $('#search-input').addEventListener('input', renderProducts);
  $('#category-filter').addEventListener('change', renderProducts);
  $('#label-filter').addEventListener('change', renderProducts);

  $('#nav-catalog').addEventListener('click',()=> showSection('catalog'));
  $('#nav-cart').addEventListener('click',()=> showSection('cart'));

  $('#back-to-catalog').addEventListener('click',()=> showSection('catalog'));

  const cartBtn = $('.cart-button');
  const cartFloat = $('#cart-float');
  const closeCartBtn = cartFloat.querySelector('.close-cart');

  cartBtn.addEventListener('click', ()=> cartFloat.classList.add("show"));
  closeCartBtn.addEventListener('click', ()=> cartFloat.classList.remove("show"));

  // --- AÑADE ESTAS DOS LÍNEAS AQUÍ ---
  $('#checkout-form').addEventListener('submit', handleCheckoutSubmit);
  $('#back-to-home').addEventListener('click', () => showSection('catalog'));
  // --- FIN DE LAS LÍNEAS NUEVAS ---
}
document.addEventListener("DOMContentLoaded", () => {
  const checkoutBtn = document.getElementById("checkout-btn");
  const checkoutFloatBtn = document.getElementById("checkout-float-btn");

  // Función para activar/desactivar los botones según el carrito
  function updateCheckoutButtons(cart) {
    const hasItems = cart.length > 0;
    checkoutBtn.disabled = !hasItems;
    checkoutFloatBtn.disabled = !hasItems;
  }

  // Función para ir al checkout
  function goToCheckout() {
    document.getElementById("cart-section").classList.add("hidden");
    document.getElementById("cart-float").classList.remove("show");
    document.getElementById("checkout-section").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Eventos de click
  checkoutBtn.addEventListener("click", goToCheckout);
  checkoutFloatBtn.addEventListener("click", goToCheckout);

  // Ejemplo de actualización del carrito
  // Suponiendo que tengas un array global 'cart'
  updateCheckoutButtons(cart); // inicializa al cargar
});
// Función para actualizar la visibilidad del hero
function updateHeroVisibility() {
  const hero = $('#hero');
  if (!hero) return;
  // Solo mostrar hero cuando la sección activa sea catálogo
  const catalogSection = $('#catalog-section');
  hero.style.display = catalogSection && !catalogSection.classList.contains('hidden') ? 'block' : 'none';
}
function showSection(name){
  const sections = ['catalog','product-detail','cart','checkout','confirmation'];
  sections.forEach(s=>{
    const el = $(`#${s}-section`);
    if(el) el.classList.toggle('hidden', s!==name);
  });
  updateHeroVisibility(); // <--- aquí actualizamos hero
}

