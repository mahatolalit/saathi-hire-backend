import { Client, Databases, Query } from 'node-appwrite';

export default async ({ req, res, log, error }) => {
    const client = new Client()
        .setEndpoint(process.env.APPWRITE_API_ENDPOINT)
        .setProject(process.env.APPWRITE_PROJECT_ID)
        .setKey(process.env.APPWRITE_API_KEY);

    const databases = new Databases(client);

    if (req.method === 'GET') {
        return res.send('Worker Notification Function is Active');
    }

    try {
        const job = JSON.parse(req.body);
        const { $id, title, category, location, postedByName } = job;

        log(`New Job Posted: ${title} (${category}) in ${location}`);

        // Find matching workers
        const workers = await databases.listDocuments(
            'saathi-db',
            'users',
            [
                Query.equal('role', 'worker'),
                Query.equal('pincode', location),
                Query.equal('category', category)
            ]
        );

        log(`Found ${workers.total} matching workers.`);

        // Simulate sending notifications
        for (const worker of workers.documents) {
            log(`[SIMULATION] Sending notification to ${worker.displayName} (${worker.email || 'No Email'})`);
            // In a real app, use Appwrite Messaging here:
            // await messaging.createEmail(ID.unique(), "New Job Alert!", "...", [worker.$id]);
        }

        return res.json({
            success: true,
            matches: workers.total
        });

    } catch (err) {
        error("Error processing job notification: " + err.message);
        return res.json({ success: false, error: err.message }, 500);
    }
};
