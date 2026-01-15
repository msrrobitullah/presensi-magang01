// auth.js - Firebase Authentication Functions
let currentUser = null;

// Check if already logged in
window.addEventListener('DOMContentLoaded', async function() {
    // Check Firebase auth state
    firebaseAuth.onAuthStateChanged((user) => {
        if (user) {
            currentUser = {
                email: user.email,
                uid: user.uid,
                displayName: user.displayName || user.email
            };
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            window.location.href = 'dashboard.html';
        }
    });
});

// Show Login Form
function showLoginForm() {
    document.getElementById('loginTab').classList.add('active');
    document.getElementById('registerTab').classList.remove('active');
    document.getElementById('loginForm').classList.remove('d-none');
    document.getElementById('registerForm').classList.add('d-none');
}

// Show Register Form
function showRegisterForm() {
    document.getElementById('loginTab').classList.remove('active');
    document.getElementById('registerTab').classList.add('active');
    document.getElementById('loginForm').classList.add('d-none');
    document.getElementById('registerForm').classList.remove('d-none');
}

// Handle Login with Firebase
async function handleLogin() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        showAuthAlert('Email dan password harus diisi!', 'danger');
        return;
    }

    try {
        showAuthAlert('Sedang memproses login...', 'info');
        
        const userCredential = await firebaseAuth.signInWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        currentUser = {
            email: user.email,
            uid: user.uid,
            displayName: user.displayName || user.email
        };
        
        // Simpan ke localStorage untuk akses cepat
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        showAuthAlert('Login berhasil! Redirecting...', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);
        
    } catch (error) {
        console.error('Login error:', error);
        
        let errorMessage = 'Terjadi kesalahan saat login';
        switch (error.code) {
            case 'auth/user-not-found':
                errorMessage = 'Email tidak terdaftar';
                break;
            case 'auth/wrong-password':
                errorMessage = 'Password salah';
                break;
            case 'auth/invalid-email':
                errorMessage = 'Format email tidak valid';
                break;
            case 'auth/user-disabled':
                errorMessage = 'Akun ini dinonaktifkan';
                break;
            case 'auth/too-many-requests':
                errorMessage = 'Terlalu banyak percobaan gagal. Coba lagi nanti';
                break;
        }
        
        showAuthAlert(errorMessage, 'danger');
    }
}

// Handle Register with Firebase
async function handleRegister() {
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirm = document.getElementById('registerConfirm').value;

    if (!email || !password || !confirm) {
        showAuthAlert('Semua field harus diisi!', 'danger');
        return;
    }

    if (password.length < 6) {
        showAuthAlert('Password minimal 6 karakter!', 'danger');
        return;
    }

    if (password !== confirm) {
        showAuthAlert('Password tidak cocok!', 'danger');
        return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showAuthAlert('Format email tidak valid!', 'danger');
        return;
    }

    try {
        showAuthAlert('Mendaftarkan akun...', 'info');
        
        const userCredential = await firebaseAuth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        // Create user document in Firestore
        await firebaseDb.collection('users').doc(user.uid).set({
            email: user.email,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            role: 'user'
        });
        
        currentUser = {
            email: user.email,
            uid: user.uid,
            displayName: user.email
        };
        
        // Simpan ke localStorage
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        showAuthAlert('Registrasi berhasil! Redirecting...', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);
        
    } catch (error) {
        console.error('Register error:', error);
        
        let errorMessage = 'Terjadi kesalahan saat registrasi';
        switch (error.code) {
            case 'auth/email-already-in-use':
                errorMessage = 'Email sudah terdaftar!';
                break;
            case 'auth/invalid-email':
                errorMessage = 'Format email tidak valid';
                break;
            case 'auth/operation-not-allowed':
                errorMessage = 'Operasi tidak diizinkan';
                break;
            case 'auth/weak-password':
                errorMessage = 'Password terlalu lemah';
                break;
        }
        
        showAuthAlert(errorMessage, 'danger');
    }
}

// Show Alert
function showAuthAlert(message, type) {
    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            <i class="bi bi-${type === 'success' ? 'check-circle-fill' : 'exclamation-triangle-fill'} me-2"></i>
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    document.getElementById('authAlert').innerHTML = alertHtml;
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        const alertElement = document.getElementById('authAlert');
        if (alertElement) {
            alertElement.innerHTML = '';
        }
    }, 5000);
}