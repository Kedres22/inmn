// Default Users for initialization
const defaultUsers = [
    { id: 1, username: 'admin', password: 'password', role: 'admin', name: 'Super Admin', email: 'admin@institute.edu' },
    { id: 2, username: 'staff1', password: 'password', role: 'staff', name: 'John Doe', email: 'john@institute.edu' }
];

// Initialize local storage
if (!localStorage.getItem('users')) {
    localStorage.setItem('users', JSON.stringify(defaultUsers));
}

document.addEventListener('DOMContentLoaded', () => {
    // Theme Switcher Initialization
    const toggleSwitch = document.querySelector('#checkbox');
    const currentTheme = localStorage.getItem('theme');

    if (currentTheme) {
        document.documentElement.setAttribute('data-theme', currentTheme);
        if (currentTheme === 'dark') {
            toggleSwitch.checked = true;
        }
    }

    function switchTheme(e) {
        if (e.target.checked) {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.setAttribute('data-theme', 'light');
            localStorage.setItem('theme', 'light');
        }    
    }

    if(toggleSwitch) {
        toggleSwitch.addEventListener('change', switchTheme, false);
    }

    // Login Form Handling
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        // If already logged in, redirect
        if (sessionStorage.getItem('currentUser')) {
            window.location.href = 'dashboard.html';
        }

        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const usernameInput = document.getElementById('username').value;
            const passwordInput = document.getElementById('password').value;
            const messageEl = document.getElementById('loginMessage');

            const users = JSON.parse(localStorage.getItem('users')) || [];
            
            const user = users.find(u => 
                (u.username === usernameInput || u.email === usernameInput) && 
                u.password === passwordInput
            );

            if (user) {
                // Remove password before saving to session
                const { password, ...userWithoutPassword } = user;
                sessionStorage.setItem('currentUser', JSON.stringify(userWithoutPassword));
                
                messageEl.textContent = 'Login successful! Redirecting...';
                messageEl.className = 'message success';
                
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 1000);
            } else {
                messageEl.textContent = 'Invalid username or password';
                messageEl.className = 'message error';
            }
        });
    }

    // Forgot Password Modal Handling
    const forgotPasswordLink = document.getElementById('forgotPassword');
    const modal = document.getElementById('forgotPasswordModal');
    
    if (forgotPasswordLink && modal) {
        const closeModal = document.querySelector('.close-modal');
        const sendLinkBtn = document.getElementById('sendResetLink');
        const resetMessage = document.getElementById('resetMessage');

        forgotPasswordLink.addEventListener('click', (e) => {
            e.preventDefault();
            modal.style.display = 'block';
            resetMessage.className = 'message';
            resetMessage.textContent = '';
        });

        closeModal.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });

        sendLinkBtn.addEventListener('click', () => {
            const email = document.getElementById('resetEmail').value;
            if (email) {
                // Mock sending reset link
                resetMessage.textContent = 'Password reset link sent to ' + email;
                resetMessage.className = 'message success';
                setTimeout(() => {
                    modal.style.display = 'none';
                }, 2000);
            } else {
                resetMessage.textContent = 'Please enter a valid email';
                resetMessage.className = 'message error';
            }
        });
    }

    // Logout Handling
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            sessionStorage.removeItem('currentUser');
            window.location.href = 'index.html';
        });
    }
});
