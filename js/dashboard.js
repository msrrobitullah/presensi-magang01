// dashboard.js - Firebase Dashboard Functions
let currentUser = null;
let presensiData = [];
let editingId = null;
let myModal = null;

// Initialize
window.addEventListener('DOMContentLoaded', async function() {
    // Check if user is logged in
    const user = localStorage.getItem('currentUser');
    if (!user) {
        window.location.href = 'index.html';
        return;
    }

    currentUser = JSON.parse(user);
    document.getElementById('userEmail').textContent = currentUser.email;

    // Initialize Bootstrap Modal
    myModal = new bootstrap.Modal(document.getElementById('presensiModal'));

    // Load data
    loadQuote();
    await loadPresensiData();
});

// Load Quote from API
async function loadQuote() {
    try {
        const response = await fetch('https://api.quotable.io/random');
        const data = await response.json();
        document.getElementById('quoteText').textContent = `"${data.content}"`;
        document.getElementById('quoteAuthor').textContent = `— ${data.author}`;
    } catch (error) {
        console.error('Error loading quote:', error);
        document.getElementById('quoteText').textContent = '"Kesuksesan adalah hasil dari persiapan, kerja keras, dan belajar dari kegagalan."';
        document.getElementById('quoteAuthor').textContent = '— Colin Powell';
    }
}

// Open Add Modal
function openAddModal() {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Tambah Presensi';
    document.getElementById('inputNama').value = '';
    document.getElementById('inputPerusahaan').value = '';
    document.getElementById('inputPosisi').value = '';
    document.getElementById('inputTanggal').value = new Date().toISOString().split('T')[0];
    document.getElementById('inputJam').value = new Date().toTimeString().slice(0, 5);
    document.getElementById('inputCatatan').value = '';
    myModal.show();
}

// Save Presensi to Firestore
async function savePresensi() {
    const nama = document.getElementById('inputNama').value.trim();
    const perusahaan = document.getElementById('inputPerusahaan').value.trim();
    const posisi = document.getElementById('inputPosisi').value.trim();
    const tanggal = document.getElementById('inputTanggal').value;
    const jam = document.getElementById('inputJam').value;
    const catatan = document.getElementById('inputCatatan').value.trim();

    // Validation
    if (!nama || !perusahaan || !posisi || !tanggal || !jam) {
        showAlert('Semua field wajib diisi kecuali catatan!', 'warning');
        return;
    }

    try {
        showAlert('Menyimpan data...', 'info');
        
        const presensi = {
            nama: nama,
            perusahaan: perusahaan,
            posisi: posisi,
            tanggal: tanggal,
            jam: jam,
            catatan: catatan,
            userId: currentUser.uid,
            userEmail: currentUser.email,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        if (editingId) {
            // Update existing document
            await firebaseDb.collection('presensi').doc(editingId).update({
                ...presensi,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            showAlert('Data berhasil diupdate!', 'success');
        } else {
            // Add new document
            const docRef = await firebaseDb.collection('presensi').add(presensi);
            editingId = docRef.id;
            showAlert('Data berhasil disimpan!', 'success');
        }

        // Close modal and reload data
        myModal.hide();
        await loadPresensiData();
        
    } catch (error) {
        console.error('Error saving presensi:', error);
        showAlert('Gagal menyimpan data: ' + error.message, 'danger');
    }
}

// Load Presensi Data from Firestore
async function loadPresensiData() {
    try {
        const container = document.getElementById('presensiList');
        
        // Show loading state
        container.innerHTML = `
            <div class="empty-state">
                <i class="bi bi-hourglass-split" style="font-size: 80px; color: #667eea;"></i>
                <h4 class="mt-3">Memuat data...</h4>
                <p class="text-muted">Mohon tunggu sebentar</p>
            </div>
        `;

        // Query data from Firestore
        const querySnapshot = await firebaseDb.collection('presensi')
            .where('userId', '==', currentUser.uid)
            .orderBy('createdAt', 'desc')
            .get();

        presensiData = [];
        querySnapshot.forEach((doc) => {
            presensiData.push({
                id: doc.id,
                ...doc.data()
            });
        });

        if (presensiData.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="bi bi-clipboard-data" style="font-size: 80px; color: #667eea;"></i>
                    <h4 class="mt-3">Belum Ada Data Presensi</h4>
                    <p class="text-muted">Klik tombol "Tambah Presensi Baru" untuk mulai mencatat kehadiran</p>
                </div>
            `;
            return;
        }

        let html = '<div class="row">';
        presensiData.forEach(p => {
            // Format tanggal jika berupa timestamp
            const tanggal = p.tanggal instanceof firebase.firestore.Timestamp 
                ? p.tanggal.toDate().toISOString().split('T')[0]
                : p.tanggal;
            
            html += `
                <div class="col-md-6 col-lg-4">
                    <div class="presensi-card">
                        <div class="d-flex justify-content-between align-items-start mb-3">
                            <h5 class="fw-bold mb-0">${escapeHtml(p.nama)}</h5>
                            <div class="btn-group btn-group-sm">
                                <button class="btn btn-outline-primary" onclick="editPresensi('${p.id}')" title="Edit">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button class="btn btn-outline-danger" onclick="deletePresensi('${p.id}')" title="Hapus">
                                    <i class="bi bi-trash"></i>
                                </button>
                            </div>
                        </div>
                        <p class="mb-2">
                            <i class="bi bi-building me-2 text-primary"></i>
                            <strong>Perusahaan:</strong> ${escapeHtml(p.perusahaan)}
                        </p>
                        <p class="mb-2">
                            <i class="bi bi-briefcase me-2 text-primary"></i>
                            <strong>Posisi:</strong> ${escapeHtml(p.posisi)}
                        </p>
                        <div class="d-flex gap-2 mb-2 flex-wrap">
                            <span class="badge-custom bg-primary">
                                <i class="bi bi-calendar3 me-1"></i>${escapeHtml(tanggal)}
                            </span>
                            <span class="badge-custom bg-success">
                                <i class="bi bi-clock me-1"></i>${escapeHtml(p.jam)}
                            </span>
                        </div>
                        ${p.catatan ? `<p class="text-muted small fst-italic mt-3 mb-0">"${escapeHtml(p.catatan)}"</p>` : ''}
                    </div>
                </div>
            `;
        });
        html += '</div>';
        container.innerHTML = html;
        
    } catch (error) {
        console.error('Error loading presensi:', error);
        document.getElementById('presensiList').innerHTML = `
            <div class="alert alert-danger">
                <i class="bi bi-exclamation-triangle-fill me-2"></i>
                Gagal memuat data: ${error.message}
            </div>
        `;
    }
}

// Edit Presensi
function editPresensi(id) {
    const presensi = presensiData.find(p => p.id === id);
    if (!presensi) return;

    editingId = id;
    document.getElementById('modalTitle').textContent = 'Edit Presensi';
    document.getElementById('inputNama').value = presensi.nama;
    document.getElementById('inputPerusahaan').value = presensi.perusahaan;
    document.getElementById('inputPosisi').value = presensi.posisi;
    
    // Format tanggal jika berupa timestamp
    const tanggal = presensi.tanggal instanceof firebase.firestore.Timestamp 
        ? presensi.tanggal.toDate().toISOString().split('T')[0]
        : presensi.tanggal;
    
    document.getElementById('inputTanggal').value = tanggal;
    document.getElementById('inputJam').value = presensi.jam;
    document.getElementById('inputCatatan').value = presensi.catatan || '';
    myModal.show();
}

// Delete Presensi from Firestore
async function deletePresensi(id) {
    if (!confirm('Yakin ingin menghapus data presensi ini?')) {
        return;
    }

    try {
        await firebaseDb.collection('presensi').doc(id).delete();
        showAlert('Data berhasil dihapus!', 'success');
        await loadPresensiData();
    } catch (error) {
        console.error('Error deleting presensi:', error);
        showAlert('Gagal menghapus data: ' + error.message, 'danger');
    }
}

// Handle Logout
function handleLogout() {
    if (confirm('Yakin ingin logout?')) {
        firebaseAuth.signOut().then(() => {
            localStorage.removeItem('currentUser');
            window.location.href = 'index.html';
        }).catch((error) => {
            console.error('Logout error:', error);
            showAlert('Gagal logout: ' + error.message, 'danger');
        });
    }
}

// Show Alert
function showAlert(message, type) {
    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            <i class="bi bi-${type === 'success' ? 'check-circle-fill' : 'exclamation-triangle-fill'} me-2"></i>
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    document.getElementById('alertBox').innerHTML = alertHtml;
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        const alertElement = document.getElementById('alertBox');
        if (alertElement) {
            alertElement.innerHTML = '';
        }
    }, 5000);
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return String(text).replace(/[&<>"']/g, m => map[m]);
}