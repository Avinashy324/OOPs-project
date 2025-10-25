# Contributing to ForumHub

Thank you for your interest in contributing to ForumHub! This guide will help you understand the project structure and how to add new features.

## 📋 Table of Contents
- [Project Architecture](#project-architecture)
- [Code Style](#code-style)
- [Adding Features](#adding-features)
- [Testing](#testing)
- [Best Practices](#best-practices)

## 🏗️ Project Architecture

### File Structure
```
forumhub/
├── index.html          # Main HTML structure and modals
├── css/
│   └── style.css      # Custom CSS styles
├── js/
│   ├── api.js         # API helper functions and utilities
│   ├── auth.js        # Authentication and session management
│   ├── posts.js       # Post CRUD operations and voting
│   ├── comments.js    # Comment system with threading
│   ├── ui.js          # View management and rendering
│   └── main.js        # Application initialization
├── README.md          # Full documentation
├── QUICKSTART.md      # Quick start guide
└── CONTRIBUTING.md    # This file
```

### Module Responsibilities

**api.js** - API Layer
- RESTful Table API wrapper functions
- HTTP methods (GET, POST, PUT, PATCH, DELETE)
- Utility functions (date formatting, ID generation)
- Error handling

**auth.js** - Authentication
- User login/logout
- Session management
- User registration
- Reputation updates
- UI state updates

**posts.js** - Post Management
- Post CRUD operations
- Voting logic for posts
- Post filtering and sorting
- View count tracking

**comments.js** - Comment System
- Comment CRUD operations
- Nested reply functionality
- Voting logic for comments
- Threaded comment rendering

**ui.js** - User Interface
- View navigation and management
- Dynamic content rendering
- Category management
- Statistics display
- Search functionality

**main.js** - Application Bootstrap
- App initialization
- Sample data creation
- Module coordination
- Global exports for debugging

## 🎨 Code Style

### JavaScript Guidelines

#### Naming Conventions
```javascript
// Use camelCase for variables and functions
const userName = 'John';
function loadUserData() { }

// Use PascalCase for classes/modules
const Auth = { };
const Posts = { };

// Use UPPER_CASE for constants
const MAX_POSTS = 100;
const API_ENDPOINT = '/api';
```

#### Async/Await Pattern
```javascript
// ✅ Good: Use async/await with try-catch
async function loadData() {
    try {
        const response = await API.get('posts');
        return response.data;
    } catch (error) {
        console.error('Error:', error);
        Utils.showToast('Failed to load data', 'error');
    }
}

// ❌ Avoid: Promise chains
function loadData() {
    return API.get('posts')
        .then(response => response.data)
        .catch(error => console.error(error));
}
```

#### Function Documentation
```javascript
/**
 * Create a new post
 * @param {Object} postData - Post data object
 * @param {string} postData.title - Post title
 * @param {string} postData.content - Post content
 * @param {string} postData.category - Post category
 * @returns {Promise<Object>} Created post object
 */
async function createPost(postData) {
    // Implementation
}
```

### CSS Guidelines

#### Class Naming
- Use Tailwind utility classes for styling
- Custom classes for component-specific styles
- BEM methodology for complex components

```css
/* Component-level styles */
.post-card { }
.post-card__header { }
.post-card__content { }

/* State classes */
.active { }
.disabled { }
.hidden { }
```

### HTML Guidelines
- Use semantic HTML5 elements
- Add ARIA labels for accessibility
- Keep structure clean and readable

```html
<!-- ✅ Good: Semantic and accessible -->
<article class="post-card" role="article" aria-labelledby="post-title-123">
    <header class="post-header">
        <h3 id="post-title-123">Post Title</h3>
    </header>
    <section class="post-content">
        <!-- Content -->
    </section>
</article>

<!-- ❌ Avoid: Non-semantic divs -->
<div class="post">
    <div class="top">
        <div>Post Title</div>
    </div>
</div>
```

## ➕ Adding Features

### Example: Adding a "Save Post" Feature

#### Step 1: Update Data Model
Add a new table schema in `main.js`:
```javascript
await API.post('tables/saved_posts', {
    schema: {
        id: 'text',
        user_id: 'text',
        post_id: 'text',
        saved_at: 'datetime'
    }
});
```

#### Step 2: Create API Functions
Add to `api.js`:
```javascript
async savePost(userId, postId) {
    return await this.post('saved_posts', {
        id: Utils.generateId(),
        user_id: userId,
        post_id: postId,
        saved_at: Date.now()
    });
},

async getSavedPosts(userId) {
    return await this.get('saved_posts', null, { 
        search: userId 
    });
}
```

#### Step 3: Add Business Logic
Create new module or add to `posts.js`:
```javascript
const SavedPosts = {
    async save(postId) {
        if (!Auth.isLoggedIn()) {
            Utils.showToast('Please login to save posts', 'error');
            return;
        }
        
        try {
            await API.savePost(Auth.getCurrentUser().id, postId);
            Utils.showToast('Post saved!', 'success');
            this.refreshUI();
        } catch (error) {
            console.error('Save error:', error);
            Utils.showToast('Failed to save post', 'error');
        }
    },
    
    async loadSaved() {
        const response = await API.getSavedPosts(
            Auth.getCurrentUser().id
        );
        return response.data || [];
    }
};
```

#### Step 4: Update UI
Add button to post card in `posts.js`:
```javascript
<button onclick="SavedPosts.save('${post.id}')" 
        class="text-gray-600 hover:text-forum-orange">
    <i class="fas fa-bookmark mr-1"></i>
    Save
</button>
```

#### Step 5: Add View
Create new view in `ui.js`:
```javascript
async function showSavedPosts() {
    UI.showView('savedPostsView');
    const saved = await SavedPosts.loadSaved();
    // Render saved posts
}
```

### Example: Adding User Notifications

#### Step 1: Table Schema
```javascript
TableSchemaUpdate({
    name: 'notifications',
    fields: [
        { name: 'id', type: 'text' },
        { name: 'user_id', type: 'text' },
        { name: 'type', type: 'text' },
        { name: 'content', type: 'text' },
        { name: 'read', type: 'bool' },
        { name: 'created_at', type: 'datetime' }
    ]
});
```

#### Step 2: Notification Logic
```javascript
const Notifications = {
    async create(userId, type, content) {
        return await API.post('notifications', {
            id: Utils.generateId(),
            user_id: userId,
            type: type,
            content: content,
            read: false,
            created_at: Date.now()
        });
    },
    
    async markAsRead(notificationId) {
        return await API.patch('notifications', notificationId, {
            read: true
        });
    }
};
```

## 🧪 Testing

### Manual Testing Checklist

Before submitting changes:

- [ ] Test with logged-in user
- [ ] Test with logged-out user
- [ ] Test on mobile device/responsive view
- [ ] Test in different browsers
- [ ] Check browser console for errors
- [ ] Verify data persistence
- [ ] Test edge cases (empty states, long text, etc.)

### Testing Tools

Use browser DevTools:
```javascript
// Access app modules via console
window.ForumHub.Auth.getCurrentUser();
window.ForumHub.Posts.allPosts;
window.ForumHub.refresh();
```

### Debug Mode
Add to `main.js` for development:
```javascript
window.DEBUG = true;

// In other files
if (window.DEBUG) {
    console.log('Debug info:', data);
}
```

## ✅ Best Practices

### Error Handling
Always handle errors gracefully:
```javascript
try {
    const result = await API.someOperation();
    // Success handling
} catch (error) {
    console.error('Operation failed:', error);
    Utils.showToast('Operation failed', 'error');
    // Fallback behavior
}
```

### User Feedback
Provide feedback for all actions:
```javascript
// Loading states
Utils.showToast('Loading...', 'info');

// Success
Utils.showToast('Post created successfully', 'success');

// Errors
Utils.showToast('Failed to create post', 'error');
```

### Performance
- Minimize DOM operations
- Use event delegation where possible
- Cache data when appropriate
- Lazy load content

```javascript
// ✅ Good: Cache DOM queries
const postsList = document.getElementById('postsList');
posts.forEach(post => {
    postsList.innerHTML += renderPost(post);
});

// ❌ Bad: Query DOM repeatedly
posts.forEach(post => {
    document.getElementById('postsList').innerHTML += renderPost(post);
});
```

### Accessibility
- Add ARIA labels
- Ensure keyboard navigation
- Use semantic HTML
- Test with screen readers

```html
<button 
    onclick="Posts.vote('123', 'upvote')"
    aria-label="Upvote this post"
    class="vote-btn">
    <i class="fas fa-arrow-up" aria-hidden="true"></i>
</button>
```

## 🔧 Common Patterns

### Creating a New View
```javascript
// 1. Add HTML container in index.html
<div id="myNewView" class="view-container hidden">
    <!-- Content -->
</div>

// 2. Add show function in ui.js
function showMyNewView() {
    UI.showView('myNewView');
    // Load data and render
}

// 3. Add navigation link
<a href="#" onclick="showMyNewView(); return false;">
    My Feature
</a>
```

### Adding a New Table
```javascript
// 1. Define schema
await TableSchemaUpdate({
    name: 'my_table',
    fields: [
        { name: 'id', type: 'text' },
        // ... other fields
    ]
});

// 2. Add API methods in api.js
async getMyData() {
    return await this.get('my_table');
}

// 3. Use in your code
const data = await API.getMyData();
```

## 🐛 Debugging Tips

### Common Issues

**Issue**: Changes not reflecting
- **Solution**: Hard refresh (Ctrl+Shift+R)
- Clear localStorage: `localStorage.clear()`

**Issue**: API errors
- **Solution**: Check network tab in DevTools
- Verify table schema exists
- Check data format

**Issue**: State management issues
- **Solution**: Use `window.ForumHub` to inspect state
- Check localStorage for session data

### Useful Console Commands
```javascript
// View current user
ForumHub.Auth.getCurrentUser()

// View all posts
ForumHub.Posts.allPosts

// Refresh all data
ForumHub.refresh()

// Clear all data
localStorage.clear()
location.reload()
```

## 📝 Code Review Checklist

- [ ] Code follows project style guide
- [ ] No console errors
- [ ] Features work as expected
- [ ] Responsive design maintained
- [ ] Accessibility considered
- [ ] Error handling implemented
- [ ] User feedback provided
- [ ] Comments added for complex logic
- [ ] No hardcoded values
- [ ] Performance optimized

## 🎯 Feature Ideas

Looking for something to contribute? Try these:

### Easy
- Add post/comment edit history
- Implement user avatar upload
- Add keyboard shortcuts
- Create loading skeletons
- Add dark mode toggle

### Medium
- Implement rich text editor
- Add image upload for posts
- Create admin dashboard
- Build notification system
- Add user mentions

### Advanced
- Implement real-time updates
- Add advanced search filters
- Create moderation tools
- Build analytics dashboard
- Add multi-language support

## 📞 Questions?

If you have questions or need help:
1. Check existing documentation
2. Review similar existing code
3. Use browser DevTools to debug
4. Test incrementally

---

**Happy Coding! 🚀**

Thank you for contributing to ForumHub!
