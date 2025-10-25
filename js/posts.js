// Posts Module

const Posts = {
    currentFilter: 'hot',
    currentCategoryFilter: null,
    allPosts: [],
    userVotes: {},

    // Load all posts
    async loadPosts() {
        try {
            document.getElementById('loadingPosts').classList.remove('hidden');
            document.getElementById('postsList').innerHTML = '';
            
            const response = await API.getAllPosts();
            this.allPosts = response.data || [];
            
            // Load user votes if logged in
            if (Auth.isLoggedIn()) {
                await this.loadUserVotes();
            }
            
            this.displayPosts();
            document.getElementById('loadingPosts').classList.add('hidden');
        } catch (error) {
            console.error('Load posts error:', error);
            document.getElementById('loadingPosts').classList.add('hidden');
            Utils.showToast('Failed to load posts', 'error');
        }
    },

    // Load user's votes
    async loadUserVotes() {
        try {
            const response = await API.getVotes();
            const votes = response.data || [];
            
            this.userVotes = {};
            votes.forEach(vote => {
                if (vote.user_id === Auth.getCurrentUser().id) {
                    this.userVotes[vote.target_id] = vote;
                }
            });
        } catch (error) {
            console.error('Load votes error:', error);
        }
    },

    // Display posts based on filter
    displayPosts() {
        let posts = [...this.allPosts];
        
        // Apply category filter
        if (this.currentCategoryFilter) {
            posts = posts.filter(p => p.category === this.currentCategoryFilter);
        }
        
        // Apply sorting
        switch (this.currentFilter) {
            case 'hot':
                posts.sort((a, b) => {
                    const scoreA = (a.upvotes - a.downvotes) + (a.comment_count * 2);
                    const scoreB = (b.upvotes - b.downvotes) + (b.comment_count * 2);
                    return scoreB - scoreA;
                });
                break;
            case 'new':
                posts.sort((a, b) => b.created_at - a.created_at);
                break;
            case 'top':
                posts.sort((a, b) => (b.upvotes - b.downvotes) - (a.upvotes - a.downvotes));
                break;
            case 'trending':
                posts.sort((a, b) => {
                    const ageA = Date.now() - a.created_at;
                    const ageB = Date.now() - b.created_at;
                    const scoreA = ((a.upvotes - a.downvotes) + a.comment_count) / (ageA / 3600000 + 2);
                    const scoreB = ((b.upvotes - b.downvotes) + b.comment_count) / (ageB / 3600000 + 2);
                    return scoreB - scoreA;
                });
                break;
        }
        
        const postsList = document.getElementById('postsList');
        const emptyPosts = document.getElementById('emptyPosts');
        
        if (posts.length === 0) {
            postsList.innerHTML = '';
            emptyPosts.classList.remove('hidden');
        } else {
            emptyPosts.classList.add('hidden');
            postsList.innerHTML = posts.map(post => this.renderPostCard(post)).join('');
        }
    },

    // Render post card
    renderPostCard(post) {
        const score = post.upvotes - post.downvotes;
        const userVote = this.userVotes[post.id];
        const upvoted = userVote && userVote.vote_type === 'upvote';
        const downvoted = userVote && userVote.vote_type === 'downvote';
        
        return `
            <div class="post-card p-4">
                <div class="flex gap-4">
                    <!-- Vote Section -->
                    <div class="flex flex-col items-center">
                        <button class="vote-btn ${upvoted ? 'upvoted' : ''}" 
                                onclick="Posts.vote('${post.id}', 'upvote')" 
                                ${!Auth.isLoggedIn() ? 'disabled' : ''}>
                            <i class="fas fa-arrow-up"></i>
                        </button>
                        <div class="vote-score ${score > 0 ? 'positive' : score < 0 ? 'negative' : ''}">
                            ${Utils.formatNumber(score)}
                        </div>
                        <button class="vote-btn ${downvoted ? 'downvoted' : ''}" 
                                onclick="Posts.vote('${post.id}', 'downvote')" 
                                ${!Auth.isLoggedIn() ? 'disabled' : ''}>
                            <i class="fas fa-arrow-down"></i>
                        </button>
                    </div>
                    
                    <!-- Post Content -->
                    <div class="flex-1 min-w-0" onclick="showPostDetail('${post.id}')">
                        <div class="flex items-center gap-2 mb-2">
                            <span class="category-badge">
                                ${post.category}
                            </span>
                            <span class="text-sm text-gray-600">
                                Posted by <span class="font-medium text-gray-900">${post.username}</span>
                                • ${Utils.formatDate(post.created_at)}
                            </span>
                        </div>
                        
                        <h3 class="text-xl font-bold text-gray-900 mb-2 hover:text-forum-orange cursor-pointer">
                            ${Utils.sanitizeHtml(post.title)}
                        </h3>
                        
                        <p class="text-gray-600 mb-3 line-clamp-2">
                            ${Utils.sanitizeHtml(post.content.substring(0, 200))}${post.content.length > 200 ? '...' : ''}
                        </p>
                        
                        ${post.tags && post.tags.length > 0 ? `
                            <div class="flex flex-wrap gap-2 mb-3">
                                ${post.tags.map(tag => `<span class="tag">#${tag}</span>`).join('')}
                            </div>
                        ` : ''}
                        
                        <div class="flex items-center gap-6 text-sm text-gray-600">
                            <span>
                                <i class="fas fa-comment mr-1"></i>
                                ${post.comment_count || 0} comments
                            </span>
                            <span>
                                <i class="fas fa-eye mr-1"></i>
                                ${Utils.formatNumber(post.view_count || 0)} views
                            </span>
                            <span>
                                <i class="fas fa-share mr-1"></i>
                                Share
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    // Vote on post
    async vote(postId, voteType) {
        if (!Auth.isLoggedIn()) {
            Utils.showToast('Please login to vote', 'error');
            return;
        }
        
        try {
            const post = this.allPosts.find(p => p.id === postId);
            if (!post) return;
            
            const currentVote = this.userVotes[postId];
            
            // Remove existing vote if clicking same button
            if (currentVote) {
                if (currentVote.vote_type === voteType) {
                    await API.deleteVote(currentVote.id);
                    delete this.userVotes[postId];
                    
                    if (voteType === 'upvote') {
                        post.upvotes--;
                        await Auth.updateReputation(post.user_id, -1);
                    } else {
                        post.downvotes--;
                        await Auth.updateReputation(post.user_id, 1);
                    }
                } else {
                    // Change vote
                    await API.deleteVote(currentVote.id);
                    
                    if (currentVote.vote_type === 'upvote') {
                        post.upvotes--;
                        await Auth.updateReputation(post.user_id, -1);
                    } else {
                        post.downvotes--;
                        await Auth.updateReputation(post.user_id, 1);
                    }
                    
                    const newVote = await API.createVote({
                        id: Utils.generateId(),
                        user_id: Auth.getCurrentUser().id,
                        target_id: postId,
                        target_type: 'post',
                        vote_type: voteType
                    });
                    
                    this.userVotes[postId] = newVote;
                    
                    if (voteType === 'upvote') {
                        post.upvotes++;
                        await Auth.updateReputation(post.user_id, 1);
                    } else {
                        post.downvotes++;
                        await Auth.updateReputation(post.user_id, -1);
                    }
                }
            } else {
                // New vote
                const newVote = await API.createVote({
                    id: Utils.generateId(),
                    user_id: Auth.getCurrentUser().id,
                    target_id: postId,
                    target_type: 'post',
                    vote_type: voteType
                });
                
                this.userVotes[postId] = newVote;
                
                if (voteType === 'upvote') {
                    post.upvotes++;
                    await Auth.updateReputation(post.user_id, 1);
                } else {
                    post.downvotes++;
                    await Auth.updateReputation(post.user_id, -1);
                }
            }
            
            await API.updatePost(postId, {
                upvotes: post.upvotes,
                downvotes: post.downvotes
            });
            
            this.displayPosts();
        } catch (error) {
            console.error('Vote error:', error);
            Utils.showToast('Failed to register vote', 'error');
        }
    },

    // Create or update post
    async savePost(postData, postId = null) {
        try {
            if (postId) {
                // Update existing post
                postData.edited_at = Date.now();
                await API.updatePost(postId, postData);
                Utils.showToast('Post updated successfully', 'success');
            } else {
                // Create new post
                postData.id = Utils.generateId();
                postData.user_id = Auth.getCurrentUser().id;
                postData.username = Auth.getCurrentUser().username;
                postData.upvotes = 0;
                postData.downvotes = 0;
                postData.view_count = 0;
                postData.comment_count = 0;
                postData.created_at = Date.now();
                
                await API.createPost(postData);
                Utils.showToast('Post created successfully', 'success');
            }
            
            await this.loadPosts();
            showHome();
        } catch (error) {
            console.error('Save post error:', error);
            Utils.showToast('Failed to save post', 'error');
        }
    },

    // Delete post
    async deletePost(postId) {
        if (!confirm('Are you sure you want to delete this post?')) {
            return;
        }
        
        try {
            await API.deletePost(postId);
            Utils.showToast('Post deleted successfully', 'success');
            await this.loadPosts();
            showHome();
        } catch (error) {
            console.error('Delete post error:', error);
            Utils.showToast('Failed to delete post', 'error');
        }
    },

    // Increment view count
    async incrementViewCount(postId) {
        try {
            const post = await API.getPost(postId);
            await API.updatePost(postId, {
                view_count: (post.view_count || 0) + 1
            });
        } catch (error) {
            console.error('Increment view error:', error);
        }
    }
};

// Filter posts
function filterPosts(filter) {
    Posts.currentFilter = filter;
    
    // Update active tab
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.dataset.filter === filter) {
            tab.classList.add('active');
        }
    });
    
    Posts.displayPosts();
}

// Submit post form
async function submitPost(event) {
    event.preventDefault();
    
    if (!Auth.isLoggedIn()) {
        Utils.showToast('Please login to create posts', 'error');
        return;
    }
    
    const title = document.getElementById('postTitle').value.trim();
    const category = document.getElementById('postCategory').value;
    const content = document.getElementById('postContent').value.trim();
    const tagsInput = document.getElementById('postTags').value.trim();
    const tags = tagsInput ? tagsInput.split(',').map(t => t.trim()).filter(t => t) : [];
    
    const postData = {
        title,
        category,
        content,
        tags
    };
    
    await Posts.savePost(postData);
}
