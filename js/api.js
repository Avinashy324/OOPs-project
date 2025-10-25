// ======= CONFIG =======
const API_KEY = 'gWtBU0cUply6bX9vau9opkdxo2XeH2qWX9cxslaX'; // your API key

// ======= API HELPER =======
const API = {
    // Centralized headers
    getHeaders(extra = {}) {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_KEY}`,
            ...extra
        };
    },

    // Base API methods
    async get(table, id = null, params = {}) {
        try {
            let url = `tables/${table}`;
            if (id) {
                url += `/${id}`;
            } else if (Object.keys(params).length > 0) {
                const queryString = new URLSearchParams(params).toString();
                url += `?${queryString}`;
            }
            
            const response = await fetch(url, { headers: this.getHeaders() });
            if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
            return await response.json();
        } catch (error) {
            console.error('API GET Error:', error);
            throw error;
        }
    },

    async post(table, data) {
        try {
            const response = await fetch(`tables/${table}`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(data)
            });
            if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
            return await response.json();
        } catch (error) {
            console.error('API POST Error:', error);
            throw error;
        }
    },

    async put(table, id, data) {
        try {
            const response = await fetch(`tables/${table}/${id}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(data)
            });
            if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
            return await response.json();
        } catch (error) {
            console.error('API PUT Error:', error);
            throw error;
        }
    },

    async patch(table, id, data) {
        try {
            const response = await fetch(`tables/${table}/${id}`, {
                method: 'PATCH',
                headers: this.getHeaders(),
                body: JSON.stringify(data)
            });
            if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
            return await response.json();
        } catch (error) {
            console.error('API PATCH Error:', error);
            throw error;
        }
    },

    async delete(table, id) {
        try {
            const response = await fetch(`tables/${table}/${id}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
            return true;
        } catch (error) {
            console.error('API DELETE Error:', error);
            throw error;
        }
    },

    // Specialized methods for our forum
    async getAllPosts(params = {}) {
        const defaultParams = { page: 1, limit: 50, sort: '-created_at' };
        return await this.get('posts', null, { ...defaultParams, ...params });
    },

    async getPost(postId) {
        return await this.get('posts', postId);
    },

    async createPost(postData) {
        return await this.post('posts', postData);
    },

    async updatePost(postId, postData) {
        return await this.patch('posts', postId, postData);
    },

    async deletePost(postId) {
        return await this.delete('posts', postId);
    },

    async getComments(postId) {
        return await this.get('comments', null, { search: postId, limit: 100 });
    },

    async createComment(commentData) {
        return await this.post('comments', commentData);
    },

    async updateComment(commentId, commentData) {
        return await this.patch('comments', commentId, commentData);
    },

    async deleteComment(commentId) {
        return await this.delete('comments', commentId);
    },

    async getUser(userId) {
        return await this.get('users', userId);
    },

    async createUser(userData) {
        return await this.post('users', userData);
    },

    async updateUser(userId, userData) {
        return await this.patch('users', userId, userData);
    },

    async getAllUsers() {
        return await this.get('users', null, { limit: 100 });
    },

    async getVotes(userId = null) {
        const params = userId ? { search: userId, limit: 100 } : { limit: 100 };
        return await this.get('votes', null, params);
    },

    async createVote(voteData) {
        return await this.post('votes', voteData);
    },

    async deleteVote(voteId) {
        return await this.delete('votes', voteId);
    },

    async getCategories() {
        return await this.get('categories', null, { limit: 100 });
    },

    async createCategory(categoryData) {
        return await this.post('categories', categoryData);
    }
};

// ======= UTILITIES =======
const Utils = {
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    formatDate(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        if (seconds < 60) return 'just now';
        if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
        if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
        if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    },

    formatNumber(num) {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    },

    sanitizeHtml(html) {
        const div = document.createElement('div');
        div.textContent = html;
        return div.innerHTML;
    },

    getAvatarUrl(name) {
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=FF5722&color=fff&size=128`;
    },

    simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString(36);
    },

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'toastSlideIn 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
};
