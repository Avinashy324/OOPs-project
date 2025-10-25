// Comments Module

const Comments = {
    currentPostId: null,
    allComments: [],
    userVotes: {},

    // Load comments for a post
    async loadComments(postId) {
        try {
            this.currentPostId = postId;
            const response = await API.getComments(postId);
            this.allComments = (response.data || []).filter(c => c.post_id === postId);
            
            // Load user votes if logged in
            if (Auth.isLoggedIn()) {
                await this.loadUserVotes();
            }
            
            return this.allComments;
        } catch (error) {
            console.error('Load comments error:', error);
            return [];
        }
    },

    // Load user's comment votes
    async loadUserVotes() {
        try {
            const response = await API.getVotes();
            const votes = response.data || [];
            
            this.userVotes = {};
            votes.forEach(vote => {
                if (vote.user_id === Auth.getCurrentUser().id && vote.target_type === 'comment') {
                    this.userVotes[vote.target_id] = vote;
                }
            });
        } catch (error) {
            console.error('Load comment votes error:', error);
        }
    },

    // Render comments tree
    renderComments() {
        const topLevelComments = this.allComments.filter(c => !c.parent_comment_id);
        const html = topLevelComments.map(comment => this.renderComment(comment)).join('');
        return html || '<p class="text-gray-500 text-center py-8">No comments yet. Be the first to comment!</p>';
    },

    // Render single comment with replies
    renderComment(comment, isReply = false) {
        const score = comment.upvotes - comment.downvotes;
        const userVote = this.userVotes[comment.id];
        const upvoted = userVote && userVote.vote_type === 'upvote';
        const downvoted = userVote && userVote.vote_type === 'downvote';
        const isAuthor = Auth.isLoggedIn() && Auth.getCurrentUser().id === comment.user_id;
        
        const replies = this.allComments.filter(c => c.parent_comment_id === comment.id);
        
        return `
            <div class="comment ${isReply ? 'reply' : ''}" id="comment-${comment.id}">
                <div class="comment-header">
                    <img src="${Utils.getAvatarUrl(comment.username)}" alt="${comment.username}" class="comment-avatar">
                    <div>
                        <span class="comment-author">${comment.username}</span>
                        <span class="comment-time">${Utils.formatDate(comment.created_at)}</span>
                        ${comment.edited_at ? '<span class="text-xs text-gray-500 ml-2">(edited)</span>' : ''}
                    </div>
                </div>
                
                <div class="comment-content rich-content">
                    ${Utils.sanitizeHtml(comment.content)}
                </div>
                
                <div class="comment-actions">
                    <button class="comment-action" onclick="Comments.vote('${comment.id}', 'upvote')" 
                            ${!Auth.isLoggedIn() ? 'disabled' : ''}>
                        <i class="fas fa-arrow-up ${upvoted ? 'text-forum-orange' : ''}"></i>
                        <span>${score > 0 ? '+' : ''}${score}</span>
                    </button>
                    <button class="comment-action" onclick="Comments.vote('${comment.id}', 'downvote')" 
                            ${!Auth.isLoggedIn() ? 'disabled' : ''}>
                        <i class="fas fa-arrow-down ${downvoted ? 'text-forum-blue' : ''}"></i>
                    </button>
                    ${Auth.isLoggedIn() ? `
                        <button class="comment-action" onclick="Comments.showReplyForm('${comment.id}')">
                            <i class="fas fa-reply"></i>
                            <span>Reply</span>
                        </button>
                    ` : ''}
                    ${isAuthor ? `
                        <button class="comment-action" onclick="Comments.editComment('${comment.id}')">
                            <i class="fas fa-edit"></i>
                            <span>Edit</span>
                        </button>
                        <button class="comment-action text-red-600" onclick="Comments.deleteComment('${comment.id}')">
                            <i class="fas fa-trash"></i>
                            <span>Delete</span>
                        </button>
                    ` : ''}
                </div>
                
                <!-- Reply Form (hidden by default) -->
                <div id="reply-form-${comment.id}" class="hidden mt-4">
                    <textarea id="reply-content-${comment.id}" 
                              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-forum-blue focus:ring-2 focus:ring-forum-blue focus:ring-opacity-50" 
                              rows="3" placeholder="Write your reply..."></textarea>
                    <div class="flex gap-2 mt-2">
                        <button onclick="Comments.submitReply('${comment.id}')" 
                                class="px-4 py-2 bg-forum-orange text-white rounded-lg hover:bg-orange-600 transition text-sm font-medium">
                            Post Reply
                        </button>
                        <button onclick="Comments.hideReplyForm('${comment.id}')" 
                                class="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition text-sm">
                            Cancel
                        </button>
                    </div>
                </div>
                
                <!-- Replies -->
                ${replies.length > 0 ? replies.map(reply => this.renderComment(reply, true)).join('') : ''}
            </div>
        `;
    },

    // Show reply form
    showReplyForm(commentId) {
        if (!Auth.isLoggedIn()) {
            Utils.showToast('Please login to reply', 'error');
            return;
        }
        
        // Hide all other reply forms
        document.querySelectorAll('[id^="reply-form-"]').forEach(form => {
            form.classList.add('hidden');
        });
        
        document.getElementById(`reply-form-${commentId}`).classList.remove('hidden');
        document.getElementById(`reply-content-${commentId}`).focus();
    },

    // Hide reply form
    hideReplyForm(commentId) {
        document.getElementById(`reply-form-${commentId}`).classList.add('hidden');
        document.getElementById(`reply-content-${commentId}`).value = '';
    },

    // Submit reply
    async submitReply(parentCommentId) {
        const content = document.getElementById(`reply-content-${parentCommentId}`).value.trim();
        
        if (!content) {
            Utils.showToast('Please enter a reply', 'error');
            return;
        }
        
        const commentData = {
            id: Utils.generateId(),
            post_id: this.currentPostId,
            user_id: Auth.getCurrentUser().id,
            username: Auth.getCurrentUser().username,
            parent_comment_id: parentCommentId,
            content: content,
            upvotes: 0,
            downvotes: 0,
            created_at: Date.now()
        };
        
        try {
            await API.createComment(commentData);
            this.hideReplyForm(parentCommentId);
            
            // Reload comments
            await this.loadComments(this.currentPostId);
            
            // Update comment count
            const post = await API.getPost(this.currentPostId);
            await API.updatePost(this.currentPostId, {
                comment_count: (post.comment_count || 0) + 1
            });
            
            // Re-render post detail view
            showPostDetail(this.currentPostId);
            Utils.showToast('Reply posted successfully', 'success');
        } catch (error) {
            console.error('Submit reply error:', error);
            Utils.showToast('Failed to post reply', 'error');
        }
    },

    // Create new comment
    async createComment(content) {
        if (!Auth.isLoggedIn()) {
            Utils.showToast('Please login to comment', 'error');
            return;
        }
        
        const commentData = {
            id: Utils.generateId(),
            post_id: this.currentPostId,
            user_id: Auth.getCurrentUser().id,
            username: Auth.getCurrentUser().username,
            parent_comment_id: '',
            content: content,
            upvotes: 0,
            downvotes: 0,
            created_at: Date.now()
        };
        
        try {
            await API.createComment(commentData);
            
            // Update comment count
            const post = await API.getPost(this.currentPostId);
            await API.updatePost(this.currentPostId, {
                comment_count: (post.comment_count || 0) + 1
            });
            
            // Reload comments
            await this.loadComments(this.currentPostId);
            
            Utils.showToast('Comment posted successfully', 'success');
            return true;
        } catch (error) {
            console.error('Create comment error:', error);
            Utils.showToast('Failed to post comment', 'error');
            return false;
        }
    },

    // Vote on comment
    async vote(commentId, voteType) {
        if (!Auth.isLoggedIn()) {
            Utils.showToast('Please login to vote', 'error');
            return;
        }
        
        try {
            const comment = this.allComments.find(c => c.id === commentId);
            if (!comment) return;
            
            const currentVote = this.userVotes[commentId];
            
            if (currentVote) {
                if (currentVote.vote_type === voteType) {
                    await API.deleteVote(currentVote.id);
                    delete this.userVotes[commentId];
                    
                    if (voteType === 'upvote') {
                        comment.upvotes--;
                        await Auth.updateReputation(comment.user_id, -1);
                    } else {
                        comment.downvotes--;
                        await Auth.updateReputation(comment.user_id, 1);
                    }
                } else {
                    await API.deleteVote(currentVote.id);
                    
                    if (currentVote.vote_type === 'upvote') {
                        comment.upvotes--;
                        await Auth.updateReputation(comment.user_id, -1);
                    } else {
                        comment.downvotes--;
                        await Auth.updateReputation(comment.user_id, 1);
                    }
                    
                    const newVote = await API.createVote({
                        id: Utils.generateId(),
                        user_id: Auth.getCurrentUser().id,
                        target_id: commentId,
                        target_type: 'comment',
                        vote_type: voteType
                    });
                    
                    this.userVotes[commentId] = newVote;
                    
                    if (voteType === 'upvote') {
                        comment.upvotes++;
                        await Auth.updateReputation(comment.user_id, 1);
                    } else {
                        comment.downvotes++;
                        await Auth.updateReputation(comment.user_id, -1);
                    }
                }
            } else {
                const newVote = await API.createVote({
                    id: Utils.generateId(),
                    user_id: Auth.getCurrentUser().id,
                    target_id: commentId,
                    target_type: 'comment',
                    vote_type: voteType
                });
                
                this.userVotes[commentId] = newVote;
                
                if (voteType === 'upvote') {
                    comment.upvotes++;
                    await Auth.updateReputation(comment.user_id, 1);
                } else {
                    comment.downvotes++;
                    await Auth.updateReputation(comment.user_id, -1);
                }
            }
            
            await API.updateComment(commentId, {
                upvotes: comment.upvotes,
                downvotes: comment.downvotes
            });
            
            // Re-render post detail
            showPostDetail(this.currentPostId);
        } catch (error) {
            console.error('Vote error:', error);
            Utils.showToast('Failed to register vote', 'error');
        }
    },

    // Edit comment
    editComment(commentId) {
        const comment = this.allComments.find(c => c.id === commentId);
        if (!comment) return;
        
        const newContent = prompt('Edit your comment:', comment.content);
        if (newContent === null || newContent.trim() === '') return;
        
        this.updateComment(commentId, newContent.trim());
    },

    // Update comment
    async updateComment(commentId, content) {
        try {
            await API.updateComment(commentId, {
                content: content,
                edited_at: Date.now()
            });
            
            await this.loadComments(this.currentPostId);
            showPostDetail(this.currentPostId);
            Utils.showToast('Comment updated successfully', 'success');
        } catch (error) {
            console.error('Update comment error:', error);
            Utils.showToast('Failed to update comment', 'error');
        }
    },

    // Delete comment
    async deleteComment(commentId) {
        if (!confirm('Are you sure you want to delete this comment?')) {
            return;
        }
        
        try {
            // Find all child comments
            const findChildren = (parentId) => {
                return this.allComments.filter(c => c.parent_comment_id === parentId);
            };
            
            const deleteRecursively = async (id) => {
                const children = findChildren(id);
                for (const child of children) {
                    await deleteRecursively(child.id);
                }
                await API.deleteComment(id);
            };
            
            await deleteRecursively(commentId);
            
            // Update comment count
            const post = await API.getPost(this.currentPostId);
            const deletedCount = 1 + findChildren(commentId).length;
            await API.updatePost(this.currentPostId, {
                comment_count: Math.max(0, (post.comment_count || 0) - deletedCount)
            });
            
            await this.loadComments(this.currentPostId);
            showPostDetail(this.currentPostId);
            Utils.showToast('Comment deleted successfully', 'success');
        } catch (error) {
            console.error('Delete comment error:', error);
            Utils.showToast('Failed to delete comment', 'error');
        }
    }
};
