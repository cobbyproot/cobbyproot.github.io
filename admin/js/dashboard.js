import {
    checkAuthSession,
    signInWithEmail,
    signOutAuth,
    fetchArtworks,
    insertArtwork,
    insertArtworksBatch,
    updateArtwork,
    deleteArtwork,
    fetchTags,
    upsertTag,
    deleteTag,
    renameTagAcrossArtworks,
    fetchTravelEvents,
    upsertTravelEvent,
    deleteTravelEvent,
    seedTravelEvents,
} from '../../gallery/js/supabase.js?v=20261206';

const CLOUD_NAME = 'ffppnh9h';
const UPLOAD_PRESET = 'jghd3evl';
const MAX_DIM = 2000;
const QUALITY = 0.84;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_VARIANTS = 8;

const SQL_SETUP = `-- 1. Allow authenticated admin to delete artworks in Gallery
drop policy if exists "admin delete" on artworks;
create policy "admin delete" on artworks
  for delete using (auth.role() = 'authenticated');

-- 2. Create travel_events table for the Travel tab
create table if not exists travel_events (
  id text primary key,
  name text not null,
  start_date text not null,
  end_date text not null,
  date_en text not null,
  date_vi text not null,
  city_en text not null,
  city_vi text not null,
  poster_url text,
  poster_crop jsonb default '{"fit":"natural","x":50,"y":50,"zoom":1}',
  photos jsonb default '[]',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table travel_events enable row level security;
drop policy if exists "public read" on travel_events;
create policy "public read" on travel_events for select using (true);
drop policy if exists "admin insert" on travel_events;
create policy "admin insert" on travel_events for insert with check (auth.role() = 'authenticated');
drop policy if exists "admin update" on travel_events;
create policy "admin update" on travel_events for update using (auth.role() = 'authenticated');
drop policy if exists "admin delete" on travel_events;
create policy "admin delete" on travel_events for delete using (auth.role() = 'authenticated');`;

const DEFAULT_TRAVEL_EVENTS = [
    {
        id: 'fuve-2023', name: 'FUVE 2023',
        start_date: '2023-10-15', end_date: '2023-10-15',
        date_en: '15 Oct 2023', date_vi: '15 thg 10, 2023',
        city_en: 'Ho Chi Minh City, Vietnam', city_vi: 'TP. Hồ Chí Minh, Việt Nam',
        poster_url: './assets/posters/fuve-2023.jpg',
        poster_crop: { fit: 'natural', x: 50, y: 50, zoom: 1 },
        photos: [],
    },
    {
        id: 'fuve-2024', name: 'FUVE 2024',
        start_date: '2024-08-18', end_date: '2024-08-18',
        date_en: '18 Aug 2024', date_vi: '18 thg 8, 2024',
        city_en: 'Ho Chi Minh City, Vietnam', city_vi: 'TP. Hồ Chí Minh, Việt Nam',
        poster_url: './assets/posters/fuve-2024.jpg',
        poster_crop: { fit: 'natural', x: 50, y: 50, zoom: 1 },
        photos: [{ src: 'https://i.postimg.cc/0MmcfP6w/132.jpg', thumbnail: 'https://i.postimg.cc/0MmcfP6w/132.jpg' }],
    },
    {
        id: 'thaitails-2025', name: 'Thaitails 2025',
        start_date: '2025-03-22', end_date: '2025-03-23',
        date_en: '22–23 Mar 2025', date_vi: '22–23 thg 3, 2025',
        city_en: 'Nonthaburi, Thailand', city_vi: 'Nonthaburi, Thái Lan',
        poster_url: './assets/posters/thaitails-2025.jpg',
        poster_crop: { fit: 'natural', x: 50, y: 50, zoom: 1 },
        photos: [{ src: 'https://i.postimg.cc/YGgb3M44/FB-IMG-1743880859480.jpg', thumbnail: 'https://i.postimg.cc/YGgb3M44/FB-IMG-1743880859480.jpg' }],
    },
    {
        id: 'fuve-2025', name: 'FUVE 2025',
        start_date: '2025-08-02', end_date: '2025-08-02',
        date_en: '2 Aug 2025', date_vi: '2 thg 8, 2025',
        city_en: 'Ho Chi Minh City, Vietnam', city_vi: 'TP. Hồ Chí Minh, Việt Nam',
        poster_url: './assets/posters/fuve-2025.jpg',
        poster_crop: { fit: 'natural', x: 50, y: 50, zoom: 1 },
        photos: [{ src: 'https://i.postimg.cc/V60pL867/FB-IMG-1754213814117.jpg', thumbnail: 'https://i.postimg.cc/V60pL867/FB-IMG-1754213814117.jpg' }],
    },
    {
        id: 'furgiv-2025', name: 'FurGIV 2025',
        start_date: '2025-09-20', end_date: '2025-09-20',
        date_en: '20 Sep 2025', date_vi: '20 thg 9, 2025',
        city_en: 'Hanoi, Vietnam', city_vi: 'Hà Nội, Việt Nam',
        poster_url: './assets/posters/furgiv-2025.jpg',
        poster_crop: { fit: 'natural', x: 50, y: 50, zoom: 1 },
        photos: [{ src: 'https://i.postimg.cc/jwNZXtWL/MAY3730.jpg', thumbnail: 'https://i.postimg.cc/jwNZXtWL/MAY3730.jpg' }],
    },
    {
        id: 'siampaws-2026', name: 'SiamPaws 2026',
        start_date: '2026-06-06', end_date: '2026-06-07',
        date_en: '6–7 Jun 2026', date_vi: '6–7 thg 6, 2026',
        city_en: 'Bangkok, Thailand', city_vi: 'Bangkok, Thái Lan',
        poster_url: './assets/posters/siampaws-2026.webp',
        poster_crop: { fit: 'natural', x: 50, y: 50, zoom: 1 },
        photos: [{ src: 'https://i.postimg.cc/dkd4Bw7k/photo-2026-06-21-12-47-49.jpg', thumbnail: 'https://i.postimg.cc/dkd4Bw7k/photo-2026-06-21-12-47-49.jpg' }],
    },
    {
        id: 'fuve-2026', name: 'FUVE 2026',
        start_date: '2026-08-15', end_date: '2026-08-15',
        date_en: '15 Aug 2026', date_vi: '15 thg 8, 2026',
        city_en: 'Ho Chi Minh City, Vietnam', city_vi: 'TP. Hồ Chí Minh, Việt Nam',
        poster_url: './assets/posters/fuve-2026.jpg',
        poster_crop: { fit: 'natural', x: 50, y: 50, zoom: 1 },
        photos: [],
    },
    {
        id: 'furgiv-2026', name: 'FurGIV 2026',
        start_date: '2026-09-19', end_date: '2026-09-19',
        date_en: '19 Sep 2026', date_vi: '19 thg 9, 2026',
        city_en: 'Hanoi, Vietnam', city_vi: 'Hà Nội, Việt Nam',
        poster_url: './assets/posters/furgiv-2026.jpg',
        poster_crop: { fit: 'natural', x: 50, y: 50, zoom: 1 },
        photos: [],
    },
    {
        id: 'furum-2026', name: 'FURUM 2026',
        start_date: '2026-12-11', end_date: '2026-12-13',
        date_en: '11–13 Dec 2026', date_vi: '11–13 thg 12, 2026',
        city_en: 'Petaling Jaya, Malaysia', city_vi: 'Petaling Jaya, Malaysia',
        poster_url: './assets/posters/furum-2026.jpg',
        poster_crop: { fit: 'natural', x: 50, y: 50, zoom: 1 },
        photos: [],
    },
];

// --- State ---
const state = {
    artworks: [],
    tags: [],
    travelEvents: [],
    travelMissingTable: false,
    travelEmptyCloud: false,
    selectMode: false,
    selectedIds: new Set(),
    editingArtwork: null,
    artVariants: [],
    editingEvent: null,
    eventPosterFile: null,
    eventPhotos: [],
    editingTag: null,
};

const $ = (id) => document.getElementById(id);

function resolvePreviewUrl(url) {
    if (!url) return '';
    if (url.startsWith('./')) return `..${url.slice(1)}`;
    return url;
}

function toast(message, type = '') {
    const container = $('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3400);
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str ?? '';
    return div.innerHTML;
}

async function compressImage(file) {
    if (file.type === 'image/gif') return file;
    if (file.size < 300 * 1024 && file.size <= MAX_UPLOAD_BYTES) return file;

    let bitmap;
    try {
        bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
        if (file.size > MAX_UPLOAD_BYTES) {
            throw new Error(`"${file.name}" is too large to auto-compress.`);
        }
        return file;
    }

    const hasAlpha = file.type === 'image/png' || file.type === 'image/webp';
    const mime = hasAlpha ? 'image/webp' : 'image/jpeg';

    let blob = null;
    try {
        for (const q of [QUALITY, 0.65, 0.45]) {
            const scale = Math.min(1, MAX_DIM / Math.max(bitmap.width, bitmap.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(bitmap.width * scale));
            canvas.height = Math.max(1, Math.round(bitmap.height * scale));
            canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            blob = await new Promise((res) => canvas.toBlob(res, mime, q));
            if (blob && blob.size <= MAX_UPLOAD_BYTES) break;
        }
    } finally {
        bitmap.close?.();
    }

    if (!blob || blob.size >= file.size) return file;
    const ext = mime === 'image/webp' ? '.webp' : '.jpg';
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + ext, { type: mime });
}

async function readImageDims(url) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = () => resolve({ width: null, height: null });
        img.src = url;
    });
}

async function uploadToCloudinary(file, folder = 'gallery') {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);
    formData.append('folder', folder);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
        method: 'POST',
        body: formData,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || 'Cloudinary upload failed');
    }
    const data = await res.json();
    const id = data.public_id;
    return {
        url: `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/f_auto,q_auto,c_limit,w_1920/${id}`,
        thumbnailUrl: `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/c_limit,w_400,f_auto,q_auto:good/${id}`,
        width: data.width || null,
        height: data.height || null,
    };
}

// --- Auth & Boot ---
async function init() {
    $('sql-snippet').textContent = SQL_SETUP;
    bindTabs();
    bindAuth();
    bindGalleryControls();
    bindArtworkModal();
    bindTravelControls();
    bindTravelModal();
    bindPickerModal();
    bindTagControls();
    bindSetupControls();

    const session = await checkAuthSession();
    if (session) {
        showDashboard();
        await loadAllData();
    } else {
        showLogin();
    }
}

function showLogin() {
    $('login-view').classList.remove('hidden');
    $('dashboard-view').classList.add('hidden');
}

function showDashboard() {
    $('login-view').classList.add('hidden');
    $('dashboard-view').classList.remove('hidden');
}

function bindAuth() {
    $('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = $('login-email').value.trim();
        const password = $('login-password').value;
        const btn = $('login-submit');
        const errEl = $('login-error');
        btn.disabled = true;
        errEl.classList.add('hidden');

        try {
            await signInWithEmail(email, password);
            showDashboard();
            await loadAllData();
        } catch (err) {
            errEl.textContent = err.message || 'Sign in failed.';
            errEl.classList.remove('hidden');
        } finally {
            btn.disabled = false;
        }
    });

    $('signout-btn').addEventListener('click', async () => {
        await signOutAuth();
        showLogin();
        toast('Signed out.');
    });
}

async function loadAllData() {
    await Promise.all([loadGalleryData(), loadTravelData(), loadTagsData()]);
    updateStats();
}

function updateStats() {
    $('stat-gallery').textContent = `${state.artworks.length} artworks`;
    $('stat-travel').textContent = `${state.travelEvents.length} events`;
    $('stat-tags').textContent = `${state.tags.length} tags`;
}

// --- Tabs ---
function bindTabs() {
    document.querySelectorAll('.dash-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.tab;
            document.querySelectorAll('.dash-tab').forEach((b) => b.classList.toggle('active', b === btn));
            document.querySelectorAll('.dash-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${target}`));
        });
    });
}

// ============================================================================
// GALLERY MANAGER
// ============================================================================
async function loadGalleryData() {
    state.artworks = await fetchArtworks();
    rebuildFursonaOptions();
    renderGallery();
}

function rebuildFursonaOptions() {
    const names = [...new Set(state.artworks.map((a) => a.fursona).filter(Boolean))].sort();
    const select = $('gal-fursona');
    const prev = select.value;
    select.innerHTML = '<option value="all">All Fursonas</option>';
    names.forEach((n) => {
        const opt = document.createElement('option');
        opt.value = n;
        opt.textContent = n;
        select.appendChild(opt);
    });
    if (names.includes(prev)) select.value = prev;

    const dl = $('fursona-datalist');
    dl.innerHTML = '';
    names.forEach((n) => {
        const opt = document.createElement('option');
        opt.value = n;
        dl.appendChild(opt);
    });
}

function getFilteredArtworks() {
    const q = $('gal-search').value.trim().toLowerCase();
    const fursona = $('gal-fursona').value;
    const type = $('gal-type').value;
    const nsfw = $('gal-nsfw').value;
    const sort = $('gal-sort').value;

    const list = state.artworks.filter((art) => {
        if (fursona !== 'all' && art.fursona !== fursona) return false;
        if (type !== 'all' && (art.type || 'art') !== type) return false;
        if (nsfw === 'sfw' && art.is_nsfw) return false;
        if (nsfw === 'nsfw' && !art.is_nsfw) return false;
        if (q) {
            const hay = [
                art.title, art.artist_name, art.fursona,
                ...(art.tags || []),
            ].join(' ').toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    list.sort((a, b) => {
        if (sort === 'date-asc') {
            return (a.date || a.created_at || '').localeCompare(b.date || b.created_at || '') ||
                (a.created_at || '').localeCompare(b.created_at || '');
        }
        if (sort === 'title') return (a.title || '').localeCompare(b.title || '');
        if (sort === 'artist') return (a.artist_name || '').localeCompare(b.artist_name || '');
        return (b.date || b.created_at || '').localeCompare(a.date || a.created_at || '') ||
            (b.created_at || '').localeCompare(a.created_at || '');
    });

    return list;
}

function renderGallery() {
    const items = getFilteredArtworks();
    const grid = $('gal-grid');
    grid.innerHTML = '';

    $('gal-empty').classList.toggle('hidden', items.length > 0);
    updateBulkBar();

    const frag = document.createDocumentFragment();
    items.forEach((art) => {
        const card = document.createElement('article');
        card.className = 'art-admin-card';
        const isSel = state.selectedIds.has(art.id);
        if (isSel) card.classList.add('is-selected');

        const variantCount = 1 + (art.extra_images?.length || 0);
        const typeLabel = (art.type || 'art') === 'fursuit' ? 'Fursuit' : 'Art';
        const typeCls = (art.type || 'art') === 'fursuit' ? 'badge-fursuit' : 'badge-art';
        const tagsHtml = (art.tags || []).slice(0, 5).map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`).join('');

        card.innerHTML = `
            <div class="art-thumb-wrap">
                <img src="${escapeHtml(art.thumbnail_url || art.image_url)}" alt="${escapeHtml(art.title)}" loading="lazy">
                <div class="art-badges">
                    <div class="badge-group">
                        <span class="badge ${typeCls}">${typeLabel}</span>
                        ${art.is_nsfw ? '<span class="badge badge-nsfw">NSFW</span>' : ''}
                    </div>
                    ${variantCount > 1 ? `<span class="badge">&times;${variantCount}</span>` : ''}
                </div>
                ${state.selectMode ? `<div class="art-select-check">${isSel ? '<i class="fas fa-check"></i>' : ''}</div>` : ''}
            </div>
            <div class="art-card-body">
                <div class="art-card-title">${escapeHtml(art.title)}</div>
                <div class="art-card-meta">${escapeHtml(art.fursona)} &middot; ${escapeHtml(art.artist_name)}${art.date ? ` &middot; ${escapeHtml(art.date)}` : ''}</div>
                ${tagsHtml ? `<div class="art-card-tags">${tagsHtml}</div>` : ''}
                <div class="art-card-actions">
                    <button class="btn btn-ghost btn-sm js-edit" type="button"><i class="fas fa-pen"></i> Edit</button>
                    <button class="btn btn-danger btn-sm js-del" type="button"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        `;

        card.querySelector('.art-thumb-wrap').addEventListener('click', () => {
            if (state.selectMode) toggleSelectArtwork(art.id);
            else openArtworkModal(art);
        });
        card.querySelector('.js-edit').addEventListener('click', () => openArtworkModal(art));
        card.querySelector('.js-del').addEventListener('click', () => handleDeleteArtwork(art));
        frag.appendChild(card);
    });

    grid.appendChild(frag);
}

function toggleSelectArtwork(id) {
    if (state.selectedIds.has(id)) state.selectedIds.delete(id);
    else state.selectedIds.add(id);
    renderGallery();
}

function updateBulkBar() {
    $('gal-bulk-bar').classList.toggle('hidden', !state.selectMode);
    $('gal-select-toggle').classList.toggle('is-active', state.selectMode);
    $('gal-bulk-count').textContent = `${state.selectedIds.size} selected`;
}

function bindGalleryControls() {
    ['gal-search', 'gal-fursona', 'gal-type', 'gal-nsfw', 'gal-sort'].forEach((id) => {
        $(id).addEventListener('input', renderGallery);
        $(id).addEventListener('change', renderGallery);
    });

    $('gal-add-btn').addEventListener('click', () => openArtworkModal(null));

    const importInput = $('gal-import-input');
    $('gal-import-btn')?.addEventListener('click', () => importInput.click());
    importInput?.addEventListener('change', async () => {
        const file = importInput.files?.[0];
        importInput.value = '';
        if (!file) return;
        try {
            const parsed = JSON.parse(await file.text());
            const rows = Array.isArray(parsed) ? parsed : (parsed.artworks || []);
            if (!rows.length) {
                toast('No artworks found in JSON file.', 'error');
                return;
            }
            const existingUrls = new Set(state.artworks.map((a) => a.image_url));
            const toInsert = rows.filter((r) => r.image_url && !existingUrls.has(r.image_url));
            if (!toInsert.length) {
                toast('All artworks in this batch are already in the gallery.', 'success');
                return;
            }
            if (!confirm(`Import ${toInsert.length} new artwork(s) into Supabase? (${rows.length - toInsert.length} duplicates skipped)`)) return;

            const CHUNK = 40;
            let imported = 0;
            for (let i = 0; i < toInsert.length; i += CHUNK) {
                const slice = toInsert.slice(i, i + CHUNK);
                const saved = await insertArtworksBatch(slice);
                state.artworks.unshift(...saved);
                imported += saved.length;
                toast(`Imported ${imported}/${toInsert.length}...`);
            }
            rebuildFursonaOptions();
            renderGallery();
            updateStats();
            toast(`Successfully imported ${imported} artwork(s)!`, 'success');
        } catch (err) {
            toast(`Import failed: ${err.message}`, 'error');
        }
    });

    $('gal-select-toggle').addEventListener('click', () => {
        state.selectMode = !state.selectMode;
        if (!state.selectMode) state.selectedIds.clear();
        renderGallery();
    });

    $('bulk-select-all').addEventListener('click', () => {
        getFilteredArtworks().forEach((a) => state.selectedIds.add(a.id));
        renderGallery();
    });

    $('bulk-clear').addEventListener('click', () => {
        state.selectedIds.clear();
        renderGallery();
    });

    $('bulk-add-tag').addEventListener('click', async () => {
        if (!state.selectedIds.size) return;
        const tag = prompt('Tag name to add to selected artworks:')?.trim();
        if (!tag) return;
        try {
            await upsertTag(tag, '');
            for (const id of state.selectedIds) {
                const art = state.artworks.find((a) => a.id === id);
                if (!art) continue;
                const tags = [...new Set([...(art.tags || []), tag])];
                const updated = await updateArtwork(id, { tags });
                Object.assign(art, updated);
            }
            await loadTagsData();
            renderGallery();
            toast(`Added "${tag}" to ${state.selectedIds.size} artwork(s).`, 'success');
        } catch (err) {
            toast(err.message, 'error');
        }
    });

    const bulkSetType = async (nextType) => {
        if (!state.selectedIds.size) return;
        try {
            for (const id of state.selectedIds) {
                const art = state.artworks.find((a) => a.id === id);
                if (!art) continue;
                const updated = await updateArtwork(id, { type: nextType });
                Object.assign(art, updated);
            }
            renderGallery();
            toast(`Updated ${state.selectedIds.size} artwork(s) to ${nextType}.`, 'success');
        } catch (err) {
            toast(err.message, 'error');
        }
    };

    $('bulk-set-fursuit').addEventListener('click', () => bulkSetType('fursuit'));
    $('bulk-set-art').addEventListener('click', () => bulkSetType('art'));

    $('bulk-delete').addEventListener('click', async () => {
        if (!state.selectedIds.size) return;
        if (!confirm(`Delete ${state.selectedIds.size} selected artwork(s)? This cannot be undone.`)) return;
        try {
            const ids = [...state.selectedIds];
            for (const id of ids) {
                await deleteArtwork(id);
                state.artworks = state.artworks.filter((a) => a.id !== id);
                state.selectedIds.delete(id);
            }
            updateStats();
            renderGallery();
            toast('Selected artworks deleted.', 'success');
        } catch (err) {
            toast(`Delete failed: ${err.message}. Check Setup & Backup SQL for delete RLS policy.`, 'error');
        }
    });
}

async function handleDeleteArtwork(art) {
    if (!confirm(`Delete "${art.title}"? This cannot be undone.`)) return;
    try {
        await deleteArtwork(art.id);
        state.artworks = state.artworks.filter((a) => a.id !== art.id);
        state.selectedIds.delete(art.id);
        updateStats();
        renderGallery();
        toast(`Deleted "${art.title}".`, 'success');
    } catch (err) {
        toast(`Delete failed: ${err.message}. Run the delete policy in Setup & Backup.`, 'error');
    }
}

// --- Artwork Add / Edit Modal ---
function openArtworkModal(artwork) {
    state.editingArtwork = artwork;
    state.artVariants = [];

    if (artwork) {
        $('art-modal-title').innerHTML = '<i class="fas fa-pen"></i> Edit Artwork';
        $('art-title').value = artwork.title || '';
        $('art-fursona').value = artwork.fursona || '';
        $('art-artist').value = artwork.artist_name || '';
        $('art-artist-url').value = artwork.artist_url || '';
        $('art-type').value = artwork.type || 'art';
        $('art-date').value = artwork.date || '';
        $('art-tags').value = (artwork.tags || []).join(', ');
        $('art-nsfw').checked = !!artwork.is_nsfw;
        $('art-delete-btn').classList.remove('hidden');

        state.artVariants.push({
            url: artwork.image_url,
            thumbnail_url: artwork.thumbnail_url || artwork.image_url,
            width: artwork.image_width,
            height: artwork.image_height,
            file: null,
        });
        (artwork.extra_images || []).forEach((v) => {
            state.artVariants.push({
                url: v.url,
                thumbnail_url: v.thumbnail_url || v.url,
                width: v.width,
                height: v.height,
                file: null,
            });
        });
    } else {
        $('art-modal-title').innerHTML = '<i class="fas fa-plus"></i> Upload Artwork';
        $('art-form').reset();
        const now = new Date();
        $('art-date').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        $('art-fursona').value = 'Cobby';
        $('art-delete-btn').classList.add('hidden');
    }

    $('art-progress').classList.add('hidden');
    $('art-submit-btn').disabled = false;
    renderArtVariants();
    renderTagSuggestions();
    $('artwork-modal').classList.remove('hidden');
}

function closeArtworkModal() {
    $('artwork-modal').classList.add('hidden');
    state.editingArtwork = null;
    state.artVariants = [];
    $('art-file-input').value = '';
}

function renderTagSuggestions() {
    const container = $('art-tag-suggestions');
    container.innerHTML = '';
    const active = new Set($('art-tags').value.split(',').map((t) => t.trim()).filter(Boolean));
    state.tags.forEach((tag) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `tag-chip-pick${active.has(tag.name) ? ' active' : ''}`;
        chip.textContent = tag.name;
        chip.addEventListener('click', () => {
            const current = $('art-tags').value.split(',').map((t) => t.trim()).filter(Boolean);
            const idx = current.indexOf(tag.name);
            if (idx >= 0) current.splice(idx, 1);
            else current.push(tag.name);
            $('art-tags').value = current.join(', ');
            renderTagSuggestions();
        });
        container.appendChild(chip);
    });
}

function renderArtVariants() {
    const list = $('art-variants-list');
    list.innerHTML = '';
    state.artVariants.forEach((entry, idx) => {
        const tile = document.createElement('div');
        tile.className = 'variant-tile';
        tile.innerHTML = `
            <img src="${escapeHtml(entry.thumbnail_url || entry.url)}" alt="Variant ${idx + 1}">
            <div class="variant-tile-bar">
                <span>${idx === 0 ? 'Cover' : `#${idx + 1}`}</span>
                <div class="variant-tile-btns">
                    ${idx > 0 ? '<button type="button" class="left" title="Move left"><i class="fas fa-chevron-left"></i></button>' : ''}
                    ${idx < state.artVariants.length - 1 ? '<button type="button" class="right" title="Move right"><i class="fas fa-chevron-right"></i></button>' : ''}
                    <button type="button" class="del" title="Remove"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        `;
        tile.querySelector('.left')?.addEventListener('click', () => {
            [state.artVariants[idx - 1], state.artVariants[idx]] = [state.artVariants[idx], state.artVariants[idx - 1]];
            renderArtVariants();
        });
        tile.querySelector('.right')?.addEventListener('click', () => {
            [state.artVariants[idx + 1], state.artVariants[idx]] = [state.artVariants[idx], state.artVariants[idx + 1]];
            renderArtVariants();
        });
        tile.querySelector('.del').addEventListener('click', () => {
            state.artVariants.splice(idx, 1);
            renderArtVariants();
        });
        list.appendChild(tile);
    });
}

async function handleArtFiles(files) {
    const remaining = MAX_VARIANTS - state.artVariants.length;
    if (remaining <= 0) {
        toast(`Maximum ${MAX_VARIANTS} images per artwork.`, 'error');
        return;
    }
    for (const file of files.slice(0, remaining)) {
        try {
            const processed = await compressImage(file);
            const previewUrl = URL.createObjectURL(processed);
            const dims = await readImageDims(previewUrl);
            state.artVariants.push({
                url: null,
                thumbnail_url: previewUrl,
                width: dims.width,
                height: dims.height,
                file: processed,
            });
        } catch (err) {
            toast(err.message, 'error');
        }
    }
    renderArtVariants();
}

function bindArtworkModal() {
    $('art-modal-close').addEventListener('click', closeArtworkModal);
    $('art-cancel-btn').addEventListener('click', closeArtworkModal);
    $('artwork-modal').addEventListener('click', (e) => {
        if (e.target.id === 'artwork-modal') closeArtworkModal();
    });
    $('art-tags').addEventListener('input', renderTagSuggestions);

    const drop = $('art-drop');
    const fileInput = $('art-file-input');
    drop.addEventListener('click', () => fileInput.click());
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragover'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
    drop.addEventListener('drop', (e) => {
        e.preventDefault();
        drop.classList.remove('dragover');
        if (e.dataTransfer.files.length) handleArtFiles(Array.from(e.dataTransfer.files));
    });
    fileInput.addEventListener('change', () => {
        if (fileInput.files.length) handleArtFiles(Array.from(fileInput.files));
    });

    $('art-delete-btn').addEventListener('click', async () => {
        if (!state.editingArtwork) return;
        const target = state.editingArtwork;
        await handleDeleteArtwork(target);
        if (!state.artworks.some((a) => a.id === target.id)) closeArtworkModal();
    });

    $('art-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!state.artVariants.length) {
            toast('Select at least one image.', 'error');
            return;
        }
        const submitBtn = $('art-submit-btn');
        const progress = $('art-progress');
        const fill = $('art-progress-fill');
        const ptext = $('art-progress-text');

        submitBtn.disabled = true;
        progress.classList.remove('hidden');
        fill.style.width = '5%';

        try {
            const pending = state.artVariants.filter((v) => v.file);
            for (let i = 0; i < pending.length; i++) {
                ptext.textContent = `Uploading image ${i + 1}/${pending.length}...`;
                fill.style.width = `${10 + (i / pending.length) * 65}%`;
                const up = await uploadToCloudinary(pending[i].file, 'gallery');
                pending[i].url = up.url;
                pending[i].thumbnail_url = up.thumbnailUrl;
                pending[i].width = pending[i].width || up.width;
                pending[i].height = pending[i].height || up.height;
                pending[i].file = null;
            }

            ptext.textContent = 'Saving to Supabase...';
            fill.style.width = '85%';

            const tags = $('art-tags').value.split(',').map((t) => t.trim()).filter(Boolean);
            const cover = state.artVariants[0];
            const extras = state.artVariants.slice(1).map((v) => ({
                url: v.url,
                thumbnail_url: v.thumbnail_url,
                width: v.width,
                height: v.height,
            }));

            const payload = {
                title: $('art-title').value.trim(),
                fursona: $('art-fursona').value.trim(),
                artist_name: $('art-artist').value.trim(),
                artist_url: $('art-artist-url').value.trim() || null,
                type: $('art-type').value,
                date: $('art-date').value || null,
                is_nsfw: $('art-nsfw').checked,
                tags,
                image_url: cover.url,
                thumbnail_url: cover.thumbnail_url,
                image_width: cover.width,
                image_height: cover.height,
                extra_images: extras,
            };

            if (state.editingArtwork) {
                const updated = await updateArtwork(state.editingArtwork.id, payload);
                const idx = state.artworks.findIndex((a) => a.id === updated.id);
                if (idx >= 0) state.artworks[idx] = updated;
                toast('Artwork updated!', 'success');
            } else {
                const inserted = await insertArtwork(payload);
                state.artworks.unshift(inserted);
                toast('Artwork uploaded!', 'success');
            }

            for (const t of tags) {
                if (!state.tags.some((existing) => existing.name === t)) {
                    try { await upsertTag(t, ''); } catch { /* ignore */ }
                }
            }
            await loadTagsData();
            rebuildFursonaOptions();
            renderGallery();
            updateStats();
            fill.style.width = '100%';
            closeArtworkModal();
        } catch (err) {
            toast(`Save failed: ${err.message}`, 'error');
            progress.classList.add('hidden');
            submitBtn.disabled = false;
        }
    });
}

// ============================================================================
// TRAVEL MANAGER
// ============================================================================
async function loadTravelData() {
    try {
        const res = await fetchTravelEvents();
        state.travelMissingTable = res.missingTable;
        state.travelEmptyCloud = !res.missingTable && res.events.length === 0;
        if (res.events.length > 0) {
            state.travelEvents = res.events;
        } else {
            state.travelEvents = DEFAULT_TRAVEL_EVENTS.map((e) => ({ ...e, photos: [...e.photos] }));
        }
    } catch (err) {
        state.travelMissingTable = true;
        state.travelEmptyCloud = false;
        state.travelEvents = DEFAULT_TRAVEL_EVENTS.map((e) => ({ ...e, photos: [...e.photos] }));
        toast(`Travel fetch error: ${err.message}`, 'error');
    }
    updateTravelBanner();
    rebuildTravelYears();
    renderTravelList();
}

function updateTravelBanner() {
    const banner = $('travel-setup-banner');
    if (state.travelMissingTable) {
        banner.classList.remove('hidden');
        $('travel-banner-title').textContent = 'Travel cloud table (travel_events) not created yet';
        $('travel-banner-desc').textContent = 'Showing the 9 built-in conventions. Copy the SQL into Supabase SQL Editor, click Check Again, then Import 9 Default Events.';
        $('travel-seed-btn').disabled = true;
    } else if (state.travelEmptyCloud) {
        banner.classList.remove('hidden');
        $('travel-banner-title').textContent = 'travel_events table is ready and empty';
        $('travel-banner-desc').textContent = 'Click "Import 9 Default Events" to load your existing conventions into Supabase so you can edit posters & photos live.';
        $('travel-seed-btn').disabled = false;
    } else {
        banner.classList.add('hidden');
    }
}

function rebuildTravelYears() {
    const years = [...new Set(state.travelEvents.map((e) => (e.start_date || '').slice(0, 4)).filter(Boolean))].sort((a, b) => b.localeCompare(a));
    const sel = $('trv-year');
    const prev = sel.value;
    sel.innerHTML = '<option value="all">All Years</option>';
    years.forEach((y) => {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        sel.appendChild(opt);
    });
    if (years.includes(prev)) sel.value = prev;
}

function renderTravelList() {
    const q = $('trv-search').value.trim().toLowerCase();
    const year = $('trv-year').value;
    const list = state.travelEvents
        .filter((ev) => {
            if (year !== 'all' && !(ev.start_date || '').startsWith(year)) return false;
            if (q) {
                const hay = [ev.name, ev.city_en, ev.city_vi, ev.date_en, ev.id].join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        })
        .sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));

    const container = $('trv-list');
    container.innerHTML = '';
    $('trv-empty').classList.toggle('hidden', list.length > 0);

    list.forEach((ev) => {
        const card = document.createElement('article');
        card.className = 'travel-admin-card';
        const isCropped = ev.poster_crop?.fit === 'crop';
        const posterSrc = resolvePreviewUrl(ev.poster_url);
        const photos = Array.isArray(ev.photos) ? ev.photos : [];
        const thumbsHtml = photos.map((p) => `<img src="${escapeHtml(p.thumbnail || p.src)}" alt="">`).join('');

        card.innerHTML = `
            <div class="travel-admin-poster${isCropped ? ' is-cropped' : ''}">
                ${posterSrc
                    ? `<img src="${escapeHtml(posterSrc)}" alt="${escapeHtml(ev.name)}">`
                    : '<div class="travel-poster-missing"><i class="fas fa-image"></i><p>No poster</p></div>'}
            </div>
            <div class="travel-admin-info">
                <div class="travel-admin-head">
                    <h3>${escapeHtml(ev.name)}</h3>
                    <span class="badge">${isCropped ? '3:4 Crop' : 'Uncropped'}</span>
                </div>
                <div class="travel-admin-sub">
                    <span><i class="fas fa-calendar"></i> ${escapeHtml(ev.date_en)} / ${escapeHtml(ev.date_vi)}</span>
                    <span><i class="fas fa-location-dot"></i> ${escapeHtml(ev.city_en)}</span>
                    <span><i class="fas fa-camera"></i> ${photos.length} photo${photos.length !== 1 ? 's' : ''}</span>
                </div>
                ${thumbsHtml ? `<div class="travel-admin-thumbs">${thumbsHtml}</div>` : ''}
                <div class="travel-admin-actions">
                    <button class="btn btn-ghost btn-sm js-trv-edit" type="button"><i class="fas fa-pen"></i> Edit Poster &amp; Photos</button>
                    <button class="btn btn-danger btn-sm js-trv-del" type="button"><i class="fas fa-trash"></i> Delete</button>
                </div>
            </div>
        `;
        card.querySelector('.js-trv-edit').addEventListener('click', () => openTravelModal(ev));
        card.querySelector('.js-trv-del').addEventListener('click', () => handleDeleteTravelEvent(ev));
        container.appendChild(card);
    });
}

function bindTravelControls() {
    $('trv-search').addEventListener('input', renderTravelList);
    $('trv-year').addEventListener('change', renderTravelList);
    $('trv-add-btn').addEventListener('click', () => openTravelModal(null));
    $('travel-refresh-btn').addEventListener('click', loadTravelData);

    $('travel-copy-sql-btn').addEventListener('click', async () => {
        await navigator.clipboard.writeText(SQL_SETUP);
        toast('SQL copied! Paste into Supabase SQL Editor.', 'success');
    });

    $('travel-seed-btn').addEventListener('click', async () => {
        try {
            const saved = await seedTravelEvents(DEFAULT_TRAVEL_EVENTS);
            state.travelEvents = saved;
            state.travelEmptyCloud = false;
            updateTravelBanner();
            rebuildTravelYears();
            renderTravelList();
            updateStats();
            toast(`Imported ${saved.length} events to Supabase!`, 'success');
        } catch (err) {
            toast(`Import failed: ${err.message}`, 'error');
        }
    });

    $('trv-export-btn').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(state.travelEvents, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'travel-events.json';
        a.click();
    });
}

async function handleDeleteTravelEvent(ev) {
    if (state.travelMissingTable) {
        toast('Create the travel_events table in Supabase first (see Setup & Backup).', 'error');
        return;
    }
    if (!confirm(`Delete "${ev.name}"?`)) return;
    try {
        await deleteTravelEvent(ev.id);
        state.travelEvents = state.travelEvents.filter((e) => e.id !== ev.id);
        rebuildTravelYears();
        renderTravelList();
        updateStats();
        toast(`Deleted "${ev.name}".`, 'success');
    } catch (err) {
        toast(`Delete failed: ${err.message}`, 'error');
    }
}

// --- Travel Event Modal ---
function openTravelModal(ev) {
    state.editingEvent = ev;
    state.eventPosterFile = null;
    state.eventPhotos = ev ? (ev.photos || []).map((p) => ({
        src: p.src || p.url,
        thumbnail: p.thumbnail || p.thumbnail_url || p.src || p.url,
        file: null,
    })) : [];

    if (ev) {
        $('trv-modal-title').innerHTML = `<i class="fas fa-pen"></i> Edit ${escapeHtml(ev.name)}`;
        $('trv-id').value = ev.id;
        $('trv-id').readOnly = true;
        $('trv-name').value = ev.name || '';
        $('trv-start').value = ev.start_date || '';
        $('trv-end').value = ev.end_date || '';
        $('trv-date-en').value = ev.date_en || '';
        $('trv-date-vi').value = ev.date_vi || '';
        $('trv-city-en').value = ev.city_en || '';
        $('trv-city-vi').value = ev.city_vi || '';
        $('trv-poster-url').value = ev.poster_url || '';
        const fit = ev.poster_crop?.fit || 'natural';
        $('trv-poster-fit').value = fit;
        $('trv-crop-x').value = ev.poster_crop?.x ?? 50;
        $('trv-crop-y').value = ev.poster_crop?.y ?? 50;
        $('trv-crop-z').value = ev.poster_crop?.zoom ?? 1;
        $('trv-delete-btn').classList.remove('hidden');
    } else {
        $('trv-modal-title').innerHTML = '<i class="fas fa-plus"></i> Add Convention';
        $('trv-form').reset();
        $('trv-id').readOnly = false;
        $('trv-poster-fit').value = 'natural';
        $('trv-crop-x').value = 50;
        $('trv-crop-y').value = 50;
        $('trv-crop-z').value = 1;
        $('trv-delete-btn').classList.add('hidden');
    }

    $('trv-progress').classList.add('hidden');
    $('trv-submit-btn').disabled = false;
    updatePosterPreview();
    renderTravelPhotos();
    $('travel-modal').classList.remove('hidden');
}

function closeTravelModal() {
    $('travel-modal').classList.add('hidden');
    state.editingEvent = null;
    state.eventPosterFile = null;
    state.eventPhotos = [];
    $('trv-poster-file').value = '';
    $('trv-photos-file').value = '';
}

function updatePosterPreview() {
    const rawUrl = state.eventPosterFile
        ? URL.createObjectURL(state.eventPosterFile)
        : resolvePreviewUrl($('trv-poster-url').value.trim());
    const box = $('trv-poster-preview-box');
    const img = $('trv-poster-preview');
    const empty = box.querySelector('.poster-empty');
    const fit = $('trv-poster-fit').value;

    $('trv-crop-controls').classList.toggle('hidden', fit !== 'crop');
    box.classList.toggle('is-cropped', fit === 'crop');

    const x = $('trv-crop-x').value;
    const y = $('trv-crop-y').value;
    const z = $('trv-crop-z').value;
    $('trv-crop-x-val').textContent = `${x}%`;
    $('trv-crop-y-val').textContent = `${y}%`;
    $('trv-crop-z-val').textContent = `${Number(z).toFixed(2)}x`;
    img.style.setProperty('--cx', `${x}%`);
    img.style.setProperty('--cy', `${y}%`);
    img.style.setProperty('--cz', z);

    if (rawUrl) {
        img.src = rawUrl;
        img.classList.remove('hidden');
        empty.classList.add('hidden');
    } else {
        img.src = '';
        img.classList.add('hidden');
        empty.classList.remove('hidden');
    }
}

function renderTravelPhotos() {
    const list = $('trv-photos-list');
    list.innerHTML = '';
    state.eventPhotos.forEach((photo, idx) => {
        const tile = document.createElement('div');
        tile.className = 'variant-tile';
        tile.innerHTML = `
            <img src="${escapeHtml(photo.thumbnail || photo.src)}" alt="Photo ${idx + 1}">
            <div class="variant-tile-bar">
                <span>#${idx + 1}</span>
                <div class="variant-tile-btns">
                    ${idx > 0 ? '<button type="button" class="left" title="Move left"><i class="fas fa-chevron-left"></i></button>' : ''}
                    ${idx < state.eventPhotos.length - 1 ? '<button type="button" class="right" title="Move right"><i class="fas fa-chevron-right"></i></button>' : ''}
                    <button type="button" class="del" title="Remove"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        `;
        tile.querySelector('.left')?.addEventListener('click', () => {
            [state.eventPhotos[idx - 1], state.eventPhotos[idx]] = [state.eventPhotos[idx], state.eventPhotos[idx - 1]];
            renderTravelPhotos();
        });
        tile.querySelector('.right')?.addEventListener('click', () => {
            [state.eventPhotos[idx + 1], state.eventPhotos[idx]] = [state.eventPhotos[idx], state.eventPhotos[idx + 1]];
            renderTravelPhotos();
        });
        tile.querySelector('.del').addEventListener('click', () => {
            state.eventPhotos.splice(idx, 1);
            renderTravelPhotos();
        });
        list.appendChild(tile);
    });
}

function bindTravelModal() {
    $('trv-modal-close').addEventListener('click', closeTravelModal);
    $('trv-cancel-btn').addEventListener('click', closeTravelModal);
    $('travel-modal').addEventListener('click', (e) => {
        if (e.target.id === 'travel-modal') closeTravelModal();
    });

    $('trv-name').addEventListener('input', () => {
        if (!state.editingEvent) {
            $('trv-id').value = $('trv-name').value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        }
    });

    ['trv-poster-url', 'trv-poster-fit', 'trv-crop-x', 'trv-crop-y', 'trv-crop-z'].forEach((id) => {
        $(id).addEventListener('input', updatePosterPreview);
        $(id).addEventListener('change', updatePosterPreview);
    });

    $('trv-poster-clear').addEventListener('click', () => {
        state.eventPosterFile = null;
        $('trv-poster-url').value = '';
        updatePosterPreview();
    });

    const pDrop = $('trv-poster-drop');
    const pFile = $('trv-poster-file');
    pDrop.addEventListener('click', () => pFile.click());
    pDrop.addEventListener('dragover', (e) => { e.preventDefault(); pDrop.classList.add('dragover'); });
    pDrop.addEventListener('dragleave', () => pDrop.classList.remove('dragover'));
    pDrop.addEventListener('drop', async (e) => {
        e.preventDefault();
        pDrop.classList.remove('dragover');
        const f = e.dataTransfer.files[0];
        if (f) {
            state.eventPosterFile = await compressImage(f);
            updatePosterPreview();
        }
    });
    pFile.addEventListener('change', async () => {
        const f = pFile.files[0];
        if (f) {
            state.eventPosterFile = await compressImage(f);
            updatePosterPreview();
        }
    });

    const phDrop = $('trv-photos-drop');
    const phFile = $('trv-photos-file');
    const addPhotoFiles = async (files) => {
        for (const f of files) {
            try {
                const compressed = await compressImage(f);
                const objUrl = URL.createObjectURL(compressed);
                state.eventPhotos.push({ src: objUrl, thumbnail: objUrl, file: compressed });
            } catch (err) {
                toast(err.message, 'error');
            }
        }
        renderTravelPhotos();
    };
    phDrop.addEventListener('click', () => phFile.click());
    phDrop.addEventListener('dragover', (e) => { e.preventDefault(); phDrop.classList.add('dragover'); });
    phDrop.addEventListener('dragleave', () => phDrop.classList.remove('dragover'));
    phDrop.addEventListener('drop', (e) => {
        e.preventDefault();
        phDrop.classList.remove('dragover');
        if (e.dataTransfer.files.length) addPhotoFiles(Array.from(e.dataTransfer.files));
    });
    phFile.addEventListener('change', () => {
        if (phFile.files.length) addPhotoFiles(Array.from(phFile.files));
    });

    $('trv-add-photo-url-btn').addEventListener('click', () => {
        const url = prompt('Paste image URL:')?.trim();
        if (!url) return;
        state.eventPhotos.push({ src: url, thumbnail: url, file: null });
        renderTravelPhotos();
    });

    $('trv-pick-gallery-btn').addEventListener('click', openPickerModal);

    $('trv-delete-btn').addEventListener('click', async () => {
        if (!state.editingEvent) return;
        const ev = state.editingEvent;
        await handleDeleteTravelEvent(ev);
        if (!state.travelEvents.some((e) => e.id === ev.id)) closeTravelModal();
    });

    $('trv-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (state.travelMissingTable) {
            toast('Run the SQL in Setup & Backup first so Supabase can store Travel events.', 'error');
            return;
        }
        const btn = $('trv-submit-btn');
        const progress = $('trv-progress');
        const fill = $('trv-progress-fill');
        const ptext = $('trv-progress-text');

        btn.disabled = true;
        progress.classList.remove('hidden');
        fill.style.width = '10%';

        try {
            let posterUrl = $('trv-poster-url').value.trim() || null;
            if (state.eventPosterFile) {
                ptext.textContent = 'Uploading poster...';
                const up = await uploadToCloudinary(state.eventPosterFile, 'travel');
                posterUrl = up.url;
                state.eventPosterFile = null;
            }

            const pendingPhotos = state.eventPhotos.filter((p) => p.file);
            for (let i = 0; i < pendingPhotos.length; i++) {
                ptext.textContent = `Uploading event photo ${i + 1}/${pendingPhotos.length}...`;
                fill.style.width = `${25 + (i / pendingPhotos.length) * 55}%`;
                const up = await uploadToCloudinary(pendingPhotos[i].file, 'travel');
                pendingPhotos[i].src = up.url;
                pendingPhotos[i].thumbnail = up.thumbnailUrl;
                pendingPhotos[i].file = null;
            }

            ptext.textContent = 'Saving convention...';
            fill.style.width = '88%';

            const row = {
                id: $('trv-id').value.trim(),
                name: $('trv-name').value.trim(),
                start_date: $('trv-start').value,
                end_date: $('trv-end').value || $('trv-start').value,
                date_en: $('trv-date-en').value.trim(),
                date_vi: $('trv-date-vi').value.trim(),
                city_en: $('trv-city-en').value.trim(),
                city_vi: $('trv-city-vi').value.trim(),
                poster_url: posterUrl,
                poster_crop: {
                    fit: $('trv-poster-fit').value,
                    x: Number($('trv-crop-x').value),
                    y: Number($('trv-crop-y').value),
                    zoom: Number($('trv-crop-z').value),
                },
                photos: state.eventPhotos.map((p) => ({ src: p.src, thumbnail: p.thumbnail || p.src })),
                updated_at: new Date().toISOString(),
            };

            const saved = await upsertTravelEvent(row);
            const idx = state.travelEvents.findIndex((ev) => ev.id === saved.id);
            if (idx >= 0) state.travelEvents[idx] = saved;
            else state.travelEvents.unshift(saved);

            state.travelEmptyCloud = false;
            updateTravelBanner();
            rebuildTravelYears();
            renderTravelList();
            updateStats();
            fill.style.width = '100%';
            toast(`Saved "${saved.name}"!`, 'success');
            closeTravelModal();
        } catch (err) {
            toast(`Save failed: ${err.message}`, 'error');
            progress.classList.add('hidden');
            btn.disabled = false;
        }
    });
}

// --- Gallery Photo Picker Modal ---
function openPickerModal() {
    renderPickerGrid();
    $('picker-modal').classList.remove('hidden');
}

function renderPickerGrid() {
    const q = $('picker-search').value.trim().toLowerCase();
    const type = $('picker-type').value;
    const grid = $('picker-grid');
    grid.innerHTML = '';

    const candidates = [];
    state.artworks.forEach((art) => {
        if (type !== 'all' && (art.type || 'art') !== type) return;
        if (q) {
            const hay = [art.title, art.artist_name, art.fursona, ...(art.tags || [])].join(' ').toLowerCase();
            if (!hay.includes(q)) return;
        }
        candidates.push({ title: art.title, src: art.image_url, thumbnail: art.thumbnail_url || art.image_url });
        (art.extra_images || []).forEach((v, i) => {
            candidates.push({ title: `${art.title} (#${i + 2})`, src: v.url, thumbnail: v.thumbnail_url || v.url });
        });
    });

    candidates.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'picker-item';
        btn.innerHTML = `<img src="${escapeHtml(item.thumbnail)}" alt="" loading="lazy"><span>${escapeHtml(item.title)}</span>`;
        btn.addEventListener('click', () => {
            if (state.eventPhotos.some((p) => p.src === item.src)) {
                toast('Already added to this event.');
                return;
            }
            state.eventPhotos.push({ src: item.src, thumbnail: item.thumbnail, file: null });
            renderTravelPhotos();
            toast(`Added "${item.title}" to album.`, 'success');
        });
        grid.appendChild(btn);
    });
}

function bindPickerModal() {
    $('picker-close').addEventListener('click', () => $('picker-modal').classList.add('hidden'));
    $('picker-modal').addEventListener('click', (e) => {
        if (e.target.id === 'picker-modal') $('picker-modal').classList.add('hidden');
    });
    $('picker-search').addEventListener('input', renderPickerGrid);
    $('picker-type').addEventListener('change', renderPickerGrid);
}

// ============================================================================
// TAGS MANAGER
// ============================================================================
async function loadTagsData() {
    state.tags = await fetchTags();
    renderTagsList();
}

function renderTagsList() {
    const q = $('tag-search').value.trim().toLowerCase();
    const counts = new Map();
    state.artworks.forEach((a) => (a.tags || []).forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));

    const list = state.tags.filter((t) => !q || t.name.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q));
    const container = $('tag-admin-list');
    container.innerHTML = '';

    list.forEach((tag) => {
        const card = document.createElement('div');
        card.className = 'tag-admin-card';
        const used = counts.get(tag.name) || 0;
        card.innerHTML = `
            <div class="tag-admin-meta">
                <div class="tag-admin-name">#${escapeHtml(tag.name)} <span class="badge">${used}</span></div>
                <div class="tag-admin-desc">${escapeHtml(tag.description || 'No description')}</div>
            </div>
            <button class="btn btn-ghost btn-sm" type="button"><i class="fas fa-pen"></i></button>
        `;
        card.querySelector('button').addEventListener('click', () => openTagModal(tag));
        container.appendChild(card);
    });
}

function openTagModal(tag) {
    state.editingTag = tag;
    $('tag-modal-title').innerHTML = tag ? '<i class="fas fa-tag"></i> Edit Tag' : '<i class="fas fa-plus"></i> New Tag';
    $('tag-name-input').value = tag?.name || '';
    $('tag-desc-input').value = tag?.description || '';
    $('tag-delete-btn').classList.toggle('hidden', !tag?.id);
    $('tag-modal').classList.remove('hidden');
}

function closeTagModal() {
    $('tag-modal').classList.add('hidden');
    state.editingTag = null;
}

function bindTagControls() {
    $('tag-search').addEventListener('input', renderTagsList);
    $('tag-add-btn').addEventListener('click', () => openTagModal(null));
    $('tag-modal-close').addEventListener('click', closeTagModal);
    $('tag-cancel-btn').addEventListener('click', closeTagModal);
    $('tag-modal').addEventListener('click', (e) => {
        if (e.target.id === 'tag-modal') closeTagModal();
    });

    $('tag-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const newName = $('tag-name-input').value.trim();
        const newDesc = $('tag-desc-input').value.trim();
        if (!newName) return;

        try {
            if (state.editingTag?.name && newName !== state.editingTag.name) {
                await renameTagAcrossArtworks(state.editingTag.name, newName);
                await loadGalleryData();
            }
            await upsertTag(newName, newDesc);
            await loadTagsData();
            updateStats();
            closeTagModal();
            toast('Tag saved!', 'success');
        } catch (err) {
            toast(err.message, 'error');
        }
    });

    $('tag-delete-btn').addEventListener('click', async () => {
        if (!state.editingTag?.id) return;
        if (!confirm(`Delete tag "${state.editingTag.name}"?`)) return;
        try {
            await deleteTag(state.editingTag.id);
            await loadTagsData();
            updateStats();
            closeTagModal();
            toast('Tag deleted.', 'success');
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

// ============================================================================
// SETUP & BACKUP
// ============================================================================
function bindSetupControls() {
    $('copy-full-sql').addEventListener('click', async () => {
        await navigator.clipboard.writeText(SQL_SETUP);
        toast('SQL copied to clipboard!', 'success');
    });

    $('backup-json-btn').addEventListener('click', () => {
        const backup = {
            exportedAt: new Date().toISOString(),
            artworks: state.artworks,
            tags: state.tags,
            travel_events: state.travelEvents,
        };
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `cobby-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
    });

    $('copy-travel-js-btn').addEventListener('click', async () => {
        const mapped = state.travelEvents.map((ev) => ({
            id: ev.id,
            name: ev.name,
            start: ev.start_date,
            end: ev.end_date,
            dateEn: ev.date_en,
            dateVi: ev.date_vi,
            cityEn: ev.city_en,
            cityVi: ev.city_vi,
            poster: ev.poster_url,
            posterCrop: ev.poster_crop || { fit: 'natural', x: 50, y: 50, zoom: 1 },
            photos: ev.photos || [],
        }));
        await navigator.clipboard.writeText(JSON.stringify(mapped, null, 4));
        toast('Travel events JS/JSON copied!', 'success');
    });
}

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('picker-modal').classList.contains('hidden')) $('picker-modal').classList.add('hidden');
    else if (!$('tag-modal').classList.contains('hidden')) closeTagModal();
    else if (!$('travel-modal').classList.contains('hidden')) closeTravelModal();
    else if (!$('artwork-modal').classList.contains('hidden')) closeArtworkModal();
});

init();
