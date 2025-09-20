/* 
   Simulador de likes
   - Guarda posts en localStorage (incluyendo imágenes como dataURL)
   - Renderiza feed con las publicaciones más recientes primero
   - Permite dar/quitar like
*/

(() => {
  // ---- Selectores ----
  const postForm = document.getElementById('postForm');
  const titleInput = document.getElementById('title');
  const descInput = document.getElementById('description');
  const imageInput = document.getElementById('image');
  const preview = document.getElementById('preview');
  const feedEl = document.getElementById('feed');
  const postCountEl = document.getElementById('postCount');

  const STORAGE_KEY = 'miniSocial_posts_v1';

  let posts = loadPosts();

  renderAll();
  attachEvents();

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2,7);
  }

  function savePosts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    } catch (e) {
      console.warn('No se pudo guardar en localStorage', e);
    }
    updateCounter();
  }

  function loadPosts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch (e) {
      console.warn('Error parseando posts de localStorage', e);
      return [];
    }
  }

  function updateCounter(){
    const n = posts.length;
    postCountEl.textContent = `${n} publicación${n === 1 ? '' : 'es'}`;
  }

  function renderAll(){
    // Orden: nuevas arriba
    posts.sort((a,b) => b.createdAt - a.createdAt);
    feedEl.innerHTML = '';
    if (posts.length === 0) {
      feedEl.innerHTML = `<div class="empty card">Aún no hay publicaciones. ¡Sé el primero!</div>`;
      updateCounter();
      return;
    }

    for (const p of posts) {
      const card = createPostCard(p);
      feedEl.appendChild(card);
      requestAnimationFrame(() => {
        card.classList.add('animate-in');
      });
    }
    updateCounter();
  }

    function createPostCard(post){
    const container = document.createElement('article');
    container.className = 'card post-card';
    container.dataset.id = post.id;

    // media
    const img = document.createElement('img');
    img.className = 'post-media';
    img.src = post.imageData;
    img.alt = post.title || 'Imagen de publicación';

    // body
    const body = document.createElement('div');
    body.className = 'post-body';

    const h = document.createElement('h3');
    h.className = 'post-title';
    h.textContent = post.title;

    const p = document.createElement('p');
    p.className = 'post-desc';
    p.textContent = post.description;

    // actions
    const actions = document.createElement('div');
    actions.className = 'post-actions';

    // botón like
    const likeBtn = document.createElement('button');
    likeBtn.className = 'like-btn';
    likeBtn.setAttribute('aria-pressed', !!post.liked);
    likeBtn.innerHTML = `
        <span class="heart" aria-hidden="true">${ post.liked ? '❤️' : '🤍' }</span>
        <span class="like-count">${post.likes}</span>
    `;
    if (post.liked) likeBtn.classList.add('liked');
    likeBtn.addEventListener('click', () => toggleLike(post.id, likeBtn));

    // botón eliminar
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = '🗑️';
    deleteBtn.title = "Eliminar publicación";
    deleteBtn.addEventListener('click', () => deletePost(post.id));

    actions.appendChild(likeBtn);
    actions.appendChild(deleteBtn);

    body.appendChild(h);
    body.appendChild(p);
    body.appendChild(actions);

    container.appendChild(img);
    container.appendChild(body);

    return container;
}

function deletePost(postId){
  const confirmDelete = confirm("¿Seguro que deseas eliminar esta publicación?");
  if (!confirmDelete) return;

  posts = posts.filter(p => p.id !== postId);
  savePosts();
  renderAll();
}



  // ---- Interacciones ----
  function attachEvents(){
    postForm.addEventListener('submit', onPublish);
    imageInput.addEventListener('change', onImageChange);
  }

  function onImageChange(e){
    const file = e.target.files && e.target.files[0];
    if (!file) {
      preview.innerHTML = '';
      return;
    }
// mostrar preview usando ObjectURL
    const url = URL.createObjectURL(file);
    preview.innerHTML = `<img src="${url}" alt="preview" />`;
    // liberar memoria cuando se cargue
    const img = preview.querySelector('img');
    img.onload = () => URL.revokeObjectURL(url);
  }

  function onPublish(e){
    e.preventDefault();

    const title = titleInput.value.trim();
    const description = descInput.value.trim();
    const file = imageInput.files && imageInput.files[0];

    // Validación 
    if (!title || description.length < 5 || !file) {
      alert('Por favor completa: título, descripción (mín. 5 caracteres) y selecciona una imagen.');
      return;
    }

    // imagen como DataURL
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataURL = ev.target.result;
      const newPost = {
        id: uid(),
        title,
        description,
        imageData: dataURL,
        likes: 0,
        liked: false,
        createdAt: Date.now()
      };

      posts.unshift(newPost);
      savePosts();
      const card = createPostCard(newPost);
      feedEl.prepend(card);
      // clear form
      postForm.reset();
      preview.innerHTML = '';
      requestAnimationFrame(() => card.classList.add('animate-in'));
    };
    reader.onerror = () => {
      alert('No se pudo leer la imagen. Intenta otra vez.');
    };
    reader.readAsDataURL(file);
  }

  function toggleLike(postId, btnEl){
    const idx = posts.findIndex(p => p.id === postId);
    if (idx === -1) return;
    const p = posts[idx];

    p.liked = !p.liked;
    p.likes += p.liked ? 1 : -1;
    if (p.likes < 0) p.likes = 0; 

// actualizar UI
    const heart = btnEl.querySelector('.heart');
    const count = btnEl.querySelector('.like-count');
    heart.textContent = p.liked ? '❤️' : '🤍';
    count.textContent = p.likes;
    btnEl.setAttribute('aria-pressed', p.liked);
    btnEl.classList.toggle('liked', p.liked);

    savePosts();
  }

  // Para debugging
  window.miniSocial = {
    loadPosts,
    savePosts,
    posts
  };
})();
