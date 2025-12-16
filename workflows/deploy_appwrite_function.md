---
description: How to deploy the Appwrite Function
---

# Deploy Appwrite Function

Follow these steps to deploy the `notify_workers` function to your Appwrite project.

## 1. Install Appwrite CLI
If you haven't installed the CLI yet, run:
```bash
npm install -g appwrite-cli
```

## 2. Configure CLI Endpoint & Login
If you are using a specific Appwrite region (e.g., Toronto), set the endpoint first:
```bash
appwrite client --endpoint https://tor.cloud.appwrite.io/v1
```

Then authenticate:
```bash
appwrite login
```
Follow the browser prompts to authorize.

## 3. Deploy the Function
Navigate to the backend directory:
```bash
cd backend
```

Run the deployment command:
```bash
appwrite deploy function
```
- Select `notify_workers` when prompted (or select all).
- Confirm the deployment.

## 4. Configure Environment Variables
After deployment, go to your **Appwrite Console** > **Functions** > **notify_workers** > **Settings** > **Configuration**.

Add the following Environment Variables:
- `APPWRITE_API_ENDPOINT`: `https://cloud.appwrite.io/v1` (or your endpoint)
- `APPWRITE_PROJECT_ID`: `67494f14003d159f816c`
- `APPWRITE_API_KEY`: (The API Key you created earlier with `functions.write` scope)

## 5. Verify
Post a new job in the SaathiConnect app. Check the **Logs** tab in the Function settings to see if it triggered and found workers.
