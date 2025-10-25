// UI Module - View Management and Display Functions

const UI = {
    // Show/hide views
    showView(viewId) {
        document.querySelectorAll('.view-container').forEach(view => {
            view.classList.add('hidden');
        });
        document.getElementById(viewId).classList.remove('hidden');
    },

    // Load categories
    async loadCategories() {
        try {
            const response = await API.getCategories();
            const categories = response.data || [];
            
            // Update sidebar category list
            const categoryList = document.getElementById('categoryList');
            categoryList.innerHTML = `
                <div class="category-item ${!Posts.currentCategoryFilter ? 'active' : ''}" 
                     onclick="filterByCategory(null)">
                    <span class="category-icon">📋</span>
                    <div class="flex-1">
                        <div class="font-medium">All Posts</div>
                    </div>
                </div>
                ${categories.map(cat => `
                    <div class="category-item ${Posts.currentCategoryFilter === cat.name ? 'active' : ''}" 
                         onclick="filterByCategory('${cat.name}')">
                        <span class="category-icon">${cat.icon}</span>
                        <div class="flex-1">
                            <div class="font-medium">${cat.name}</div>
                            <div class="text-xs text-gray-500">${cat.post_count || 0} posts</div>
                        </div>
                    </div>
                `).join('')}
            `;
            
            // Update create post category dropdown
            const postCategory = document.getElementById('postCategory');
            if (postCategory) {
                postCategory.innerHTML = `
                    <option value="">Select a category</option>
                    ${categories.map(cat => `
                        <option value="${cat.name}">${cat.icon} ${cat.name}</option>
                    `).join('')}
                `;
            }
        } catch (error) {
            console.error('Load categories error:', error);
        }
    },

    // Load forum stats
    async loadStats() {
        try {
            const [postsResponse, usersResponse, commentsResponse] = await Promise.all([
                API.getAllPosts(),
                API.getAllUsers(),
                API.get('comments', null, { limit: 1000 })
            ]);
            
            const posts = postsResponse.data || [];
            const users = usersResponse.data || [];
            const comments = commentsResponse.data || [];
            
            document.getElementById('totalPosts').textContent = Utils.formatNumber(posts.length);
            document.getElementById('totalUsers').textContent = Utils.formatNumber(users.length);
            document.getElementById('totalComments').textContent = Utils.formatNumber(comments.length);
            
            // Active today (posts in last 24 hours)
            const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
            const activeToday = posts.filter(p => p.created_at > oneDayAgo).length;
            document.getElementById('activeToday').textContent = activeToday;
        } catch (error) {
            console.error('Load stats error:', error);
        }
    },

    // Load trending topics
    async loadTrending() {
        try {
            const response = await API.getAllPosts();
            const posts = response.data || [];
            
            // Get top trending posts
            const trending = posts
                .sort((a, b) => {
                    const ageA = Date.now() - a.created_at;
                    const ageB = Date.now() - b.created_at;
                    const scoreA = ((a.upvotes - a.downvotes) + a.comment_count * 2) / (ageA / 3600000 + 2);
                    const scoreB = ((b.upvotes - b.downvotes) + b.comment_count * 2) / (ageB / 3600000 + 2);
                    return scoreB - scoreA;
                })
                .slice(0, 5);
            
            const trendingTopics = document.getElementById('trendingTopics');
            trendingTopics.innerHTML = trending.map((post, index) => `
                <div class="trending-item cursor-pointer hover:bg-gray-50 p-2 rounded transition" 
                     onclick="showPostDetail('${post.id}')">
                    <div class="flex items-start gap-2">
                        <span class="text-2xl font-bold text-gray-300">${index + 1}</span>
                        <div class="flex-1 min-w-0">
                            <h4 class="font-medium text-gray-900 text-sm line-clamp-2">
                                ${Utils.sanitizeHtml(post.title)}
                            </h4>
                            <div class="text-xs text-gray-500 mt-1">
                                ${Utils.formatNumber(post.upvotes - post.downvotes)} points • 
                                ${post.comment_count || 0} comments
                            </div>
                        </div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Load trending error:', error);
        }
    },

    // Load categories grid view
    async loadCategoriesView() {
        try {
            const response = await API.getCategories();
            const categories = response.data || [];
            
            const categoriesGrid = document.getElementById('categoriesGrid');
            categoriesGrid.innerHTML = categories.map(cat => `
                <div class="bg-white rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition" 
                     onclick="filterByCategory('${cat.name}')">
                    <div class="flex items-center gap-4 mb-3">
                        <span class="text-4xl">${cat.icon}</span>
                        <div>
                            <h3 class="text-xl font-bold text-gray-900">${cat.name}</h3>
                            <p class="text-sm text-gray-600">${cat.post_count || 0} posts</p>
                        </div>
                    </div>
                    <p class="text-gray-600 text-sm">${cat.description}</p>
                </div>
            `).join('');
        } catch (error) {
            console.error('Load categories view error:', error);
        }
    }
};

// View Navigation Functions
function showHome() {
    UI.showView('homeView');
    Posts.loadPosts();
}

function showCreatePost() {
    if (!Auth.isLoggedIn()) {
        Utils.showToast('Please login to create posts', 'error');
        showLogin();
        return;
    }
    
    UI.showView('createPostView');
    document.getElementById('postFormTitle').textContent = 'Create New Post';
    document.getElementById('postForm').reset();
}

async function showPostDetail(postId) {
    try {
        UI.showView('postDetailView');
        
        const post = await API.getPost(postId);
        await Posts.incrementViewCount(postId);
        
        const score = post.upvotes - post.downvotes;
        const userVote = Posts.userVotes[post.id];
        const upvoted = userVote && userVote.vote_type === 'upvote';
        const downvoted = userVote && userVote.vote_type === 'downvote';
        const isAuthor = Auth.isLoggedIn() && Auth.getCurrentUser().id === post.user_id;
        
        // Load comments
        await Comments.loadComments(postId);
        const commentsHtml = Comments.renderComments();
        
        document.getElementById('postDetailView').innerHTML = `
            <div class="bg-white rounded-lg shadow-md p-6 mb-6">
                <div class="flex items-center justify-between mb-4">
                    <button onclick="showHome()" class="text-forum-blue hover:text-blue-600 font-medium">
                        <i class="fas fa-arrow-left mr-2"></i> Back to Posts
                    </button>
                    ${isAuthor ? `
                        <div class="flex gap-2">
                            <button onclick="editPost('${post.id}')" class="text-gray-600 hover:text-forum-orange">
                                <i class="fas fa-edit mr-1"></i> Edit
                            </button>
                            <button onclick="Posts.deletePost('${post.id}')" class="text-gray-600 hover:text-red-600">
                                <i class="fas fa-trash mr-1"></i> Delete
                            </button>
                        </div>
                    ` : ''}
                </div>
                
                <div class="flex items-center gap-2 mb-4">
                    <span class="category-badge">${post.category}</span>
                    <span class="text-sm text-gray-600">
                        Posted by <span class="font-medium text-gray-900">${post.username}</span>
                        • ${Utils.formatDate(post.created_at)}
                    </span>
                    ${post.edited_at ? '<span class="text-xs text-gray-500">(edited)</span>' : ''}
                </div>
                
                <h1 class="text-3xl font-bold text-gray-900 mb-4">${Utils.sanitizeHtml(post.title)}</h1>
                
                ${post.tags && post.tags.length > 0 ? `
                    <div class="flex flex-wrap gap-2 mb-6">
                        ${post.tags.map(tag => `<span class="tag">#${tag}</span>`).join('')}
                    </div>
                ` : ''}
                
                <div class="rich-content mb-6">
                    ${Utils.sanitizeHtml(post.content)}
                </div>
                
                <div class="flex items-center gap-6 pt-6 border-t border-gray-200">
                    <div class="flex items-center gap-2">
                        <button class="vote-btn ${upvoted ? 'upvoted' : ''}" 
                                onclick="Posts.vote('${post.id}', 'upvote')" 
                                ${!Auth.isLoggedIn() ? 'disabled' : ''}>
                            <i class="fas fa-arrow-up"></i>
                        </button>
                        <span class="vote-score ${score > 0 ? 'positive' : score < 0 ? 'negative' : ''} text-lg">
                            ${Utils.formatNumber(score)}
                        </span>
                        <button class="vote-btn ${downvoted ? 'downvoted' : ''}" 
                                onclick="Posts.vote('${post.id}', 'downvote')" 
                                ${!Auth.isLoggedIn() ? 'disabled' : ''}>
                            <i class="fas fa-arrow-down"></i>
                        </button>
                    </div>
                    
                    <span class="text-gray-600">
                        <i class="fas fa-comment mr-1"></i>
                        ${post.comment_count || 0} comments
                    </span>
                    
                    <span class="text-gray-600">
                        <i class="fas fa-eye mr-1"></i>
                        ${Utils.formatNumber(post.view_count || 0)} views
                    </span>
                </div>
            </div>
            
            <!-- Comments Section -->
            <div class="bg-white rounded-lg shadow-md p-6">
                <h2 class="text-2xl font-bold text-gray-900 mb-6">
                    Comments (${post.comment_count || 0})
                </h2>
                
                <!-- Add Comment Form -->
                ${Auth.isLoggedIn() ? `
                    <div class="mb-8">
                        <textarea id="newCommentContent" 
                                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-forum-blue focus:ring-2 focus:ring-forum-blue focus:ring-opacity-50" 
                                  rows="4" placeholder="Share your thoughts..."></textarea>
                        <button onclick="submitComment()" 
                                class="mt-3 px-6 py-2 bg-forum-orange text-white rounded-lg hover:bg-orange-600 transition font-medium">
                            <i class="fas fa-paper-plane mr-2"></i> Post Comment
                        </button>
                    </div>
                ` : `
                    <div class="mb-8 p-4 bg-gray-50 rounded-lg text-center">
                        <p class="text-gray-600 mb-3">Please login to join the discussion</p>
                        <button onclick="showLogin()" class="px-6 py-2 bg-forum-blue text-white rounded-lg hover:bg-blue-600 transition font-medium">
                            Login to Comment
                        </button>
                    </div>
                `}
                
                <!-- Comments List -->
                <div id="commentsList">
                    ${commentsHtml}
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Show post detail error:', error);
        Utils.showToast('Failed to load post', 'error');
        showHome();
    }
}

function showProfile() {
    if (!Auth.isLoggedIn()) return;
    
    UI.showView('profileView');
    const user = Auth.getCurrentUser();
    
    document.getElementById('profileView').innerHTML = `
        <div class="bg-white rounded-lg shadow-md p-8">
            <div class="flex items-center gap-6 mb-8">
                <img src="${user.avatar_url}" alt="${user.display_name}" class="user-avatar-large">
                <div>
                    <h2 class="text-3xl font-bold text-gray-900">${user.display_name}</h2>
                    <p class="text-gray-600">@${user.username}</p>
                    <div class="flex items-center gap-4 mt-2">
                        <span class="text-forum-orange font-bold text-lg">
                            <i class="fas fa-star mr-1"></i> ${user.reputation || 0} reputation
                        </span>
                        <span class="text-gray-600">
                            <i class="fas fa-calendar mr-1"></i> Joined ${Utils.formatDate(user.joined_date)}
                        </span>
                    </div>
                </div>
            </div>
            
            ${user.bio ? `
                <div class="mb-6">
                    <h3 class="text-lg font-bold text-gray-900 mb-2">Bio</h3>
                    <p class="text-gray-600">${Utils.sanitizeHtml(user.bio)}</p>
                </div>
            ` : ''}
            
            <div class="flex gap-3">
                <button onclick="showHome()" class="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition">
                    Back to Home
                </button>
                <button onclick="showSettings()" class="px-6 py-2 bg-forum-blue text-white rounded-lg hover:bg-blue-600 transition">
                    <i class="fas fa-cog mr-2"></i> Edit Profile
                </button>
            </div>
        </div>
    `;
}

function showMyPosts() {
    if (!Auth.isLoggedIn()) return;
    
    showHome();
    // Filter to show only current user's posts
    // This could be enhanced with a specific view
}

function showSettings() {
    Utils.showToast('Settings page coming soon!', 'info');
}

function showCategories() {
    UI.showView('categoriesView');
    UI.loadCategoriesView();
}

// Filter by category
function filterByCategory(category) {
    Posts.currentCategoryFilter = category;
    Posts.displayPosts();
    UI.loadCategories();
    showHome();
}

// Submit comment
async function submitComment() {
    const content = document.getElementById('newCommentContent').value.trim();
    
    if (!content) {
        Utils.showToast('Please enter a comment', 'error');
        return;
    }
    
    const success = await Comments.createComment(content);
    if (success) {
        document.getElementById('newCommentContent').value = '';
        showPostDetail(Comments.currentPostId);
    }
}

// Edit post
async function editPost(postId) {
    try {
        const post = await API.getPost(postId);
        
        UI.showView('createPostView');
        document.getElementById('postFormTitle').textContent = 'Edit Post';
        document.getElementById('postTitle').value = post.title;
        document.getElementById('postCategory').value = post.category;
        document.getElementById('postContent').value = post.content;
        document.getElementById('postTags').value = post.tags ? post.tags.join(', ') : '';
        
        // Override submit handler
        const form = document.getElementById('postForm');
        form.onsubmit = async (e) => {
            e.preventDefault();
            
            const title = document.getElementById('postTitle').value.trim();
            const category = document.getElementById('postCategory').value;
            const content = document.getElementById('postContent').value.trim();
            const tagsInput = document.getElementById('postTags').value.trim();
            const tags = tagsInput ? tagsInput.split(',').map(t => t.trim()).filter(t => t) : [];
            
            await Posts.savePost({ title, category, content, tags }, postId);
            
            // Restore original submit handler
            form.onsubmit = submitPost;
        };
    } catch (error) {
        console.error('Edit post error:', error);
        Utils.showToast('Failed to load post for editing', 'error');
    }
}

// Search functionality
let searchTimeout;
document.getElementById('searchInput')?.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        const query = e.target.value.trim().toLowerCase();
        if (query) {
            const filtered = Posts.allPosts.filter(post => 
                post.title.toLowerCase().includes(query) ||
                post.content.toLowerCase().includes(query) ||
                post.username.toLowerCase().includes(query) ||
                (post.tags && post.tags.some(tag => tag.toLowerCase().includes(query)))
            );
            
            const postsList = document.getElementById('postsList');
            postsList.innerHTML = filtered.map(post => Posts.renderPostCard(post)).join('');
            
            if (filtered.length === 0) {
                postsList.innerHTML = '<p class="text-gray-500 text-center py-8">No posts found matching your search.</p>';
            }
        } else {
            Posts.displayPosts();
        }
    }, 300);
});
