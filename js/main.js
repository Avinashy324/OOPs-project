// Main Application Entry Point

// Initialize application when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
    console.log('ForumHub initializing...');
    
    // Initialize authentication
    Auth.init();
    
    // Load initial data
    await initializeData();
    
    // Load UI components
    await UI.loadCategories();
    await UI.loadStats();
    await UI.loadTrending();
    
    // Load posts
    await Posts.loadPosts();
    
    // Show home view
    showHome();
    
    console.log('ForumHub ready!');
});

// Initialize sample data if needed
async function initializeData() {
    try {
        // Check if categories exist
        const categoriesResponse = await API.getCategories();
        const categories = categoriesResponse.data || [];
        
        if (categories.length === 0) {
            console.log('No categories found, creating default categories...');
            await createDefaultCategories();
        }
        
        // Check if any posts exist
        const postsResponse = await API.getAllPosts();
        const posts = postsResponse.data || [];
        
        if (posts.length === 0) {
            console.log('No posts found, creating sample data...');
            await createSampleData();
        }
    } catch (error) {
        console.error('Initialize data error:', error);
    }
}

// Create default categories
async function createDefaultCategories() {
    const defaultCategories = [
        {
            id: Utils.generateId(),
            name: 'Technology',
            description: 'Discuss the latest in tech, software, hardware, and innovations',
            icon: '💻',
            post_count: 0
        },
        {
            id: Utils.generateId(),
            name: 'Science',
            description: 'Share and discuss scientific discoveries and research',
            icon: '🔬',
            post_count: 0
        },
        {
            id: Utils.generateId(),
            name: 'Programming',
            description: 'Code, development, and programming discussions',
            icon: '👨‍💻',
            post_count: 0
        },
        {
            id: Utils.generateId(),
            name: 'Gaming',
            description: 'Video games, esports, and gaming culture',
            icon: '🎮',
            post_count: 0
        },
        {
            id: Utils.generateId(),
            name: 'Entertainment',
            description: 'Movies, TV shows, music, and entertainment news',
            icon: '🎬',
            post_count: 0
        },
        {
            id: Utils.generateId(),
            name: 'Business',
            description: 'Business, entrepreneurship, and career discussions',
            icon: '💼',
            post_count: 0
        },
        {
            id: Utils.generateId(),
            name: 'Health & Fitness',
            description: 'Health tips, fitness routines, and wellness',
            icon: '💪',
            post_count: 0
        },
        {
            id: Utils.generateId(),
            name: 'Travel',
            description: 'Share travel experiences and destination tips',
            icon: '✈️',
            post_count: 0
        },
        {
            id: Utils.generateId(),
            name: 'Food',
            description: 'Recipes, restaurants, and culinary discussions',
            icon: '🍕',
            post_count: 0
        },
        {
            id: Utils.generateId(),
            name: 'Art & Design',
            description: 'Creative work, design principles, and artistic expression',
            icon: '🎨',
            post_count: 0
        }
    ];
    
    for (const category of defaultCategories) {
        await API.createCategory(category);
    }
    
    console.log('Default categories created');
}

// Create sample data for demonstration
async function createSampleData() {
    // Create sample users
    const sampleUsers = [
        {
            id: Utils.generateId(),
            username: 'tech_guru',
            email: 'tech@example.com',
            display_name: 'Tech Guru',
            password: Utils.simpleHash('password123'),
            bio: 'Technology enthusiast and software developer',
            avatar_url: Utils.getAvatarUrl('Tech Guru'),
            reputation: 150,
            joined_date: Date.now() - (30 * 24 * 60 * 60 * 1000)
        },
        {
            id: Utils.generateId(),
            username: 'science_fan',
            email: 'science@example.com',
            display_name: 'Science Fan',
            password: Utils.simpleHash('password123'),
            bio: 'Passionate about science and discovery',
            avatar_url: Utils.getAvatarUrl('Science Fan'),
            reputation: 85,
            joined_date: Date.now() - (20 * 24 * 60 * 60 * 1000)
        },
        {
            id: Utils.generateId(),
            username: 'game_master',
            email: 'gaming@example.com',
            display_name: 'Game Master',
            password: Utils.simpleHash('password123'),
            bio: 'Professional gamer and streamer',
            avatar_url: Utils.getAvatarUrl('Game Master'),
            reputation: 200,
            joined_date: Date.now() - (60 * 24 * 60 * 60 * 1000)
        }
    ];
    
    for (const user of sampleUsers) {
        await API.createUser(user);
    }
    
    // Create sample posts
    const samplePosts = [
        {
            id: Utils.generateId(),
            user_id: sampleUsers[0].id,
            username: sampleUsers[0].username,
            title: 'The Future of Artificial Intelligence: What to Expect in 2025',
            content: `Artificial Intelligence is evolving at an unprecedented pace. In this post, I'll discuss the key trends we can expect to see in AI development over the next year.

Key Areas of Development:
- Large Language Models becoming more efficient
- AI integration in everyday applications
- Ethical AI and responsible development
- Edge computing and on-device AI

What are your thoughts on where AI is heading? Let's discuss!`,
            category: 'Technology',
            tags: ['AI', 'machine-learning', 'future-tech'],
            upvotes: 45,
            downvotes: 3,
            view_count: 892,
            comment_count: 12,
            created_at: Date.now() - (2 * 24 * 60 * 60 * 1000)
        },
        {
            id: Utils.generateId(),
            user_id: sampleUsers[1].id,
            username: sampleUsers[1].username,
            title: 'Breakthrough in Quantum Computing: IBM Announces New Processor',
            content: `IBM has just announced their latest quantum processor with 1000+ qubits. This is a major milestone in quantum computing technology.

The new processor features:
- Enhanced error correction
- Improved coherence times
- Better scalability for complex computations

This could revolutionize fields like cryptography, drug discovery, and climate modeling. What applications are you most excited about?`,
            category: 'Science',
            tags: ['quantum-computing', 'IBM', 'technology'],
            upvotes: 67,
            downvotes: 2,
            view_count: 1234,
            comment_count: 18,
            created_at: Date.now() - (1 * 24 * 60 * 60 * 1000)
        },
        {
            id: Utils.generateId(),
            user_id: sampleUsers[2].id,
            username: sampleUsers[2].username,
            title: 'Best Programming Languages to Learn in 2025',
            content: `As we move into 2025, here are the programming languages I recommend learning:

1. Python - Still the king for AI/ML and data science
2. TypeScript - Essential for modern web development
3. Rust - Growing fast for systems programming
4. Go - Perfect for cloud and backend services
5. Swift/Kotlin - Mobile development powerhouses

Each has its strengths and use cases. What language are you focusing on this year?`,
            category: 'Programming',
            tags: ['programming', 'career', 'learning'],
            upvotes: 89,
            downvotes: 5,
            view_count: 2156,
            comment_count: 34,
            created_at: Date.now() - (3 * 24 * 60 * 60 * 1000)
        },
        {
            id: Utils.generateId(),
            user_id: sampleUsers[0].id,
            username: sampleUsers[0].username,
            title: 'Building a Full-Stack Web Application: A Complete Guide',
            content: `I recently completed a full-stack web application project and wanted to share my experience and learnings.

Tech Stack Used:
- Frontend: React with TypeScript
- Backend: Node.js with Express
- Database: PostgreSQL
- Deployment: Docker + AWS

Key Lessons Learned:
- Always plan your database schema carefully
- Write tests from the beginning
- Document your API endpoints
- Use environment variables for configuration

Happy to answer any questions about the development process!`,
            category: 'Programming',
            tags: ['web-development', 'full-stack', 'tutorial'],
            upvotes: 124,
            downvotes: 7,
            view_count: 3421,
            comment_count: 42,
            created_at: Date.now() - (5 * 24 * 60 * 60 * 1000)
        },
        {
            id: Utils.generateId(),
            user_id: sampleUsers[2].id,
            username: sampleUsers[2].username,
            title: 'Review: The Latest AAA Game Release - Is It Worth Your Money?',
            content: `I've spent 50+ hours with the latest AAA title and here's my honest review.

Pros:
- Stunning graphics and art direction
- Engaging storyline with meaningful choices
- Smooth gameplay mechanics
- Great sound design and voice acting

Cons:
- Some performance issues on older hardware
- A few bugs that need patches
- Multiplayer could use more content

Overall Rating: 8.5/10

Would I recommend it? Absolutely, especially if you're a fan of the genre.`,
            category: 'Gaming',
            tags: ['game-review', 'AAA', 'recommendation'],
            upvotes: 78,
            downvotes: 12,
            view_count: 1876,
            comment_count: 28,
            created_at: Date.now() - (4 * 24 * 60 * 60 * 1000)
        },
        {
            id: Utils.generateId(),
            user_id: sampleUsers[1].id,
            username: sampleUsers[1].username,
            title: 'Understanding Climate Change: What the Latest Research Shows',
            content: `Recent studies have provided new insights into climate change patterns and their impacts.

Key Findings:
- Global temperatures continue to rise
- Ocean acidification is accelerating
- Renewable energy adoption is increasing
- Individual actions do make a difference

We need to stay informed and take action. What steps are you taking to reduce your carbon footprint?`,
            category: 'Science',
            tags: ['climate-change', 'environment', 'research'],
            upvotes: 56,
            downvotes: 8,
            view_count: 1543,
            comment_count: 21,
            created_at: Date.now() - (6 * 24 * 60 * 60 * 1000)
        }
    ];
    
    for (const post of samplePosts) {
        await API.createPost(post);
    }
    
    // Update category post counts
    const categoriesResponse = await API.getCategories();
    const categories = categoriesResponse.data || [];
    
    for (const category of categories) {
        const postCount = samplePosts.filter(p => p.category === category.name).length;
        await API.patch('categories', category.id, { post_count: postCount });
    }
    
    console.log('Sample data created successfully');
}

// Utility function to refresh data
async function refreshData() {
    await UI.loadStats();
    await UI.loadTrending();
    await Posts.loadPosts();
}

// Export for console debugging
window.ForumHub = {
    Auth,
    Posts,
    Comments,
    UI,
    API,
    Utils,
    refresh: refreshData
};

console.log('ForumHub API available via window.ForumHub');
