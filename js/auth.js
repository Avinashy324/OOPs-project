// Authentication Module

const Auth = {
    currentUser: null,

    // Initialize auth state
    init() {
        const savedUser = localStorage.getItem('forumUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            this.updateUI();
        }
    },

    // Check if user is logged in
    isLoggedIn() {
        return this.currentUser !== null;
    },

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    },

    // Login
    async login(username, password) {
        try {
            // Get all users and find matching username/email
            const usersResponse = await API.getAllUsers();
            const users = usersResponse.data || [];
            
            const user = users.find(u => 
                (u.username === username || u.email === username) &&
                u.password === Utils.simpleHash(password)
            );
            
            if (!user) {
                throw new Error('Invalid username or password');
            }
            
            // Store user in localStorage
            this.currentUser = user;
            localStorage.setItem('forumUser', JSON.stringify(user));
            this.updateUI();
            
            Utils.showToast(`Welcome back, ${user.display_name}!`, 'success');
            return user;
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    },

    // Signup
    async signup(username, email, displayName, password) {
        try {
            // Check if username already exists
            const usersResponse = await API.getAllUsers();
            const users = usersResponse.data || [];
            
            if (users.some(u => u.username === username)) {
                throw new Error('Username already exists');
            }
            
            if (users.some(u => u.email === email)) {
                throw new Error('Email already exists');
            }
            
            // Create new user
            const userData = {
                id: Utils.generateId(),
                username: username,
                email: email,
                display_name: displayName,
                password: Utils.simpleHash(password),
                bio: '',
                avatar_url: Utils.getAvatarUrl(displayName),
                reputation: 0,
                joined_date: Date.now()
            };
            
            const newUser = await API.createUser(userData);
            
            // Auto-login
            this.currentUser = newUser;
            localStorage.setItem('forumUser', JSON.stringify(newUser));
            this.updateUI();
            
            Utils.showToast(`Welcome to ForumHub, ${displayName}!`, 'success');
            return newUser;
        } catch (error) {
            console.error('Signup error:', error);
            throw error;
        }
    },

    // Logout
    logout() {
        this.currentUser = null;
        localStorage.removeItem('forumUser');
        this.updateUI();
        Utils.showToast('You have been logged out', 'info');
        showHome();
    },

    // Update UI based on auth state
    updateUI() {
        const userMenu = document.getElementById('userMenu');
        const guestMenu = document.getElementById('guestMenu');
        
        if (this.isLoggedIn()) {
            userMenu.classList.remove('hidden');
            userMenu.classList.add('flex');
            guestMenu.classList.add('hidden');
            
            document.getElementById('userAvatar').src = this.currentUser.avatar_url;
            document.getElementById('userDisplayName').textContent = this.currentUser.display_name;
        } else {
            userMenu.classList.add('hidden');
            guestMenu.classList.remove('hidden');
            guestMenu.classList.add('flex');
        }
    },

    // Update user reputation
    async updateReputation(userId, change) {
        try {
            const user = await API.getUser(userId);
            const newReputation = (user.reputation || 0) + change;
            await API.updateUser(userId, { reputation: newReputation });
            
            // Update current user if it's them
            if (this.currentUser && this.currentUser.id === userId) {
                this.currentUser.reputation = newReputation;
                localStorage.setItem('forumUser', JSON.stringify(this.currentUser));
            }
        } catch (error) {
            console.error('Update reputation error:', error);
        }
    }
};

// Auth UI Handlers
function showLogin() {
    document.getElementById('loginModal').classList.remove('hidden');
}

function showSignup() {
    document.getElementById('signupModal').classList.remove('hidden');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

async function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    try {
        await Auth.login(username, password);
        closeModal('loginModal');
        document.getElementById('loginForm').reset();
    } catch (error) {
        Utils.showToast(error.message || 'Login failed', 'error');
    }
}

async function handleSignup(event) {
    event.preventDefault();
    
    const username = document.getElementById('signupUsername').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const displayName = document.getElementById('signupDisplayName').value.trim();
    const password = document.getElementById('signupPassword').value;
    
    try {
        await Auth.signup(username, email, displayName, password);
        closeModal('signupModal');
        document.getElementById('signupForm').reset();
    } catch (error) {
        Utils.showToast(error.message || 'Signup failed', 'error');
    }
}

function logout() {
    Auth.logout();
}

function toggleUserDropdown() {
    const dropdown = document.getElementById('userDropdown');
    dropdown.classList.toggle('hidden');
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('userDropdown');
    const userMenu = document.querySelector('[onclick="toggleUserDropdown()"]');
    
    if (dropdown && !dropdown.contains(e.target) && !userMenu?.contains(e.target)) {
        dropdown.classList.add('hidden');
    }
});
