import { Client, Databases, Storage, ID, Permission, Role } from 'node-appwrite';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from the same directory or parent
dotenv.config({ path: resolve(__dirname, '.env') });
dotenv.config({ path: resolve(__dirname, '../.env') });
dotenv.config({ path: resolve(__dirname, '../../.env') });

const PROJECT_ID = process.env.APPWRITE_PROJECT_ID;
const API_ENDPOINT = process.env.APPWRITE_API_ENDPOINT;
const API_KEY = process.env.APPWRITE_SAATHI_API_KEY;

if (!PROJECT_ID || !API_ENDPOINT || !API_KEY) {
    console.error('Error: Missing required environment variables (APPWRITE_PROJECT_ID, APPWRITE_API_ENDPOINT, APPWRITE_SAATHI_API_KEY)');
    process.exit(1);
}

const client = new Client()
    .setEndpoint(API_ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);

const databases = new Databases(client);
const storage = new Storage(client);

const DB_ID = 'saathi-db';
const BUCKET_ID = 'saathi-storage';

const COLLECTIONS = {
    users: 'users',
    workers: 'workers',
    jobs: 'jobs',
    posts: 'posts',
    reviews: 'reviews',
    invites: 'invites',
    applications: 'applications'
};







// --- Helper Functions ---



async function createAttributes(colId, attrs) {
    for (const attr of attrs) {
        try {
            if (attr.type === 'string') {
                await databases.createStringAttribute(DB_ID, colId, attr.key, attr.size, attr.required, attr.default);
            } else if (attr.type === 'integer') {
                await databases.createIntegerAttribute(DB_ID, colId, attr.key, attr.required, 0, 999999999, attr.default);
            } else if (attr.type === 'double') {
                await databases.createFloatAttribute(DB_ID, colId, attr.key, attr.required, 0, 999999999, attr.default);
            } else if (attr.type === 'boolean') {
                await databases.createBooleanAttribute(DB_ID, colId, attr.key, attr.required, attr.default);
            }
            console.log(`Created/Verified attribute ${attr.key} in ${colId}`);
            await new Promise(r => setTimeout(r, 200)); // Rate limit buffer
        } catch (error) {
            if (error.code !== 409) console.error(`Failed to create attr ${attr.key} in ${colId}:`, error.message);
        }
    }
}

async function createIndex(colId, key, type, attrs) {
    try {
        await databases.createIndex(DB_ID, colId, key, type, attrs);
        console.log(`Created/Verified index ${key} in ${colId}`);
        await new Promise(r => setTimeout(r, 500));
    } catch (error) {
        if (error.code !== 409) console.error(`Failed to create index ${key} in ${colId}:`, error.message);
    }
}

async function ensureCollection(colId, permissions) {
    try {
        await databases.getCollection(DB_ID, colId);
        console.log(`Collection ${colId} exists.`);
        // Update permissions to ensure they are correct
        await databases.updateCollection(DB_ID, colId, colId, permissions, true);
        console.log(`Updated permissions for ${colId}`);
    } catch (error) {
        if (error.code === 404) {
            console.log(`Creating Collection ${colId}...`);
            await databases.createCollection(DB_ID, colId, colId, permissions, true);
        } else {
            throw error;
        }
    }
}

// --- Commands ---

async function setup() {
    console.log('Starting Backend Setup...');

    // 1. Database
    try {
        await databases.get(DB_ID);
        console.log(`Database ${DB_ID} exists.`);
    } catch (error) {
        if (error.code === 404) {
            console.log(`Creating Database ${DB_ID}...`);
            await databases.create(DB_ID, DB_ID);
        } else {
            throw error;
        }
    }

    // 2. Collections
    const userPerms = [
        Permission.read(Role.any()),
        Permission.update(Role.users()),
        Permission.delete(Role.users())
    ];
    // Note: Users collection usually doesn't need create permission for users if handled by Auth,
    // but if we store extra profile data, we might need it or use a Function.
    const publicWritePerms = [
        Permission.read(Role.any()),
        Permission.create(Role.users()),
        Permission.update(Role.users()),
        Permission.delete(Role.users())
    ];

    // Users
    await ensureCollection(COLLECTIONS.users, publicWritePerms);
    await createAttributes(COLLECTIONS.users, [
        { key: 'email', type: 'string', size: 255, required: false },
        { key: 'displayName', type: 'string', size: 255, required: false },
        { key: 'photoURL', type: 'string', size: 2048, required: false },
        { key: 'role', type: 'string', size: 50, required: true },
        { key: 'pincode', type: 'string', size: 10, required: true },
        { key: 'category', type: 'string', size: 100, required: false },
        { key: 'experience', type: 'double', required: false },
        { key: 'bio', type: 'string', size: 5000, required: false },
        { key: 'rating', type: 'double', required: false },
        { key: 'createdAt', type: 'string', size: 100, required: true },
        { key: 'phone', type: 'string', size: 20, required: false },
        { key: 'phoneVerified', type: 'boolean', required: false, default: false }
    ]);
    await createIndex(COLLECTIONS.users, 'idx_role', 'key', ['role']);
    await createIndex(COLLECTIONS.users, 'idx_pincode', 'key', ['pincode']);
    await createIndex(COLLECTIONS.users, 'idx_category', 'key', ['category']);

    // Workers
    await ensureCollection(COLLECTIONS.workers, publicWritePerms);
    await createAttributes(COLLECTIONS.workers, [
        { key: 'category', type: 'string', size: 100, required: true },
        { key: 'experience', type: 'integer', required: false, default: null },
        { key: 'dailyRateMin', type: 'integer', required: true, default: 0 },
        { key: 'dailyRateMax', type: 'integer', required: false, default: null },
        { key: 'bio', type: 'string', size: 500, required: false },
        { key: 'isAvailable', type: 'boolean', required: false, default: true }
    ]);

    // Jobs
    await ensureCollection(COLLECTIONS.jobs, publicWritePerms);
    await createAttributes(COLLECTIONS.jobs, [
        { key: 'title', type: 'string', size: 255, required: true },
        { key: 'description', type: 'string', size: 5000, required: true },
        { key: 'category', type: 'string', size: 100, required: true },
        { key: 'budget', type: 'double', required: true },
        { key: 'location', type: 'string', size: 10, required: true },
        { key: 'status', type: 'string', size: 50, required: true },
        { key: 'postedBy', type: 'string', size: 255, required: true },
        { key: 'postedByName', type: 'string', size: 255, required: true },
        { key: 'createdAt', type: 'string', size: 100, required: true }
    ]);
    await createIndex(COLLECTIONS.jobs, 'idx_category', 'key', ['category']);
    await createIndex(COLLECTIONS.jobs, 'idx_location', 'key', ['location']);
    await createIndex(COLLECTIONS.jobs, 'idx_status', 'key', ['status']);
    await createIndex(COLLECTIONS.jobs, 'idx_created', 'key', ['createdAt']);

    // Posts
    await ensureCollection(COLLECTIONS.posts, [Permission.read(Role.any()), Permission.create(Role.users())]);
    await createAttributes(COLLECTIONS.posts, [
        { key: 'content', type: 'string', size: 5000, required: true },
        { key: 'authorId', type: 'string', size: 255, required: true },
        { key: 'authorName', type: 'string', size: 255, required: true },
        { key: 'type', type: 'string', size: 50, required: true },
        { key: 'likes', type: 'integer', required: false, default: 0 },
        { key: 'createdAt', type: 'string', size: 100, required: true }
    ]);
    await createIndex(COLLECTIONS.posts, 'idx_created', 'key', ['createdAt']);

    // Reviews
    await ensureCollection(COLLECTIONS.reviews, [Permission.read(Role.any()), Permission.create(Role.users())]);
    await createAttributes(COLLECTIONS.reviews, [
        { key: 'workerId', type: 'string', size: 255, required: true },
        { key: 'rating', type: 'integer', required: true },
        { key: 'comment', type: 'string', size: 1000, required: true },
        { key: 'reviewerName', type: 'string', size: 255, required: true },
        { key: 'createdAt', type: 'string', size: 100, required: true },
        { key: 'citizenId', type: 'string', size: 50, required: true },
        { key: 'jobId', type: 'string', size: 50, required: true }
    ]);
    await createIndex(COLLECTIONS.reviews, 'idx_worker', 'key', ['workerId']);

    // Applications
    await ensureCollection(COLLECTIONS.applications, publicWritePerms);
    await createAttributes(COLLECTIONS.applications, [
        { key: 'jobId', type: 'string', size: 50, required: true },
        { key: 'workerId', type: 'string', size: 50, required: true },
        { key: 'status', type: 'string', size: 20, required: true },
        { key: 'jobTitle', type: 'string', size: 100, required: false },
        { key: 'jobLocation', type: 'string', size: 10, required: false },
        { key: 'workerName', type: 'string', size: 100, required: false },
        { key: 'workerPhone', type: 'string', size: 20, required: false }
    ]);

    // Invites
    await ensureCollection(COLLECTIONS.invites, publicWritePerms);
    await createAttributes(COLLECTIONS.invites, [
        { key: 'citizenId', type: 'string', size: 50, required: true },
        { key: 'citizenName', type: 'string', size: 100, required: true },
        { key: 'workerId', type: 'string', size: 50, required: true },
        { key: 'workType', type: 'string', size: 50, required: true },
        { key: 'customWorkType', type: 'string', size: 100, required: false },
        { key: 'price', type: 'integer', required: true },
        { key: 'date', type: 'string', size: 50, required: true },
        { key: 'description', type: 'string', size: 1000, required: false },
        { key: 'createdAt', type: 'string', size: 50, required: true },
        { key: 'status', type: 'string', size: 20, required: true },
        { key: 'citizenPhone', type: 'string', size: 20, required: false },
        { key: 'workerPhone', type: 'string', size: 20, required: false }
    ]);

    // 3. Storage
    try {
        await storage.getBucket(BUCKET_ID);
        console.log(`Bucket ${BUCKET_ID} exists.`);
    } catch (error) {
        if (error.code === 404) {
            console.log(`Creating Bucket ${BUCKET_ID}...`);
            await storage.createBucket(
                BUCKET_ID,
                BUCKET_ID,
                [Permission.read(Role.any()), Permission.write(Role.users())],
                false,
                true,
                undefined,
                ['jpg', 'png', 'jpeg', 'webp']
            );
        } else {
            throw error;
        }
    }

    console.log('Backend Setup Complete! 🚀');
}

async function check() {
    console.log('Checking Backend Status...');

    // Check Collections
    try {
        const response = await databases.listCollections(DB_ID);
        console.log('Collections:', response.collections.map(c => `${c.name} (${c.$id})`).join(', '));
    } catch (e) {
        console.error('Error checking collections:', e.message);
    }

    // Check Storage
    try {
        const response = await storage.listFiles(BUCKET_ID);
        console.log(`Storage bucket ${BUCKET_ID} has ${response.total} files (listing limited).`);
    } catch (e) {
        console.error('Error checking storage:', e.message);
    }
}

// --- Main ---

const command = process.argv[2];

switch (command) {
    case 'setup':
        setup();
        break;
    case 'check':
        check();
        break;
    default:
        console.log('Usage: node manage_backend.js [setup|check]');
        process.exit(1);
}
