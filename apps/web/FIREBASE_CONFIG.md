# Firebase Configuration

## Environment Variables Setup

Create a `.env.local` file in this directory with the following Firebase configuration:

```bash
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyDeAhAhSTzbxl9QU-0hzH1TRzaysKeZy0U
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=bbgapp-dev.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=bbgapp-dev
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=bbgapp-dev.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=62144596500
NEXT_PUBLIC_FIREBASE_APP_ID=1:62144596500:web:89479dc43e528583073501
```

## Getting Firebase Config

If you need to regenerate these values, run:
```bash
firebase apps:sdkconfig WEB 1:62144596500:web:89479dc43e528583073501
```

## Services Configured

✅ **Authentication** - Magic link authentication
✅ **Firestore** - Database with security rules
✅ **Storage** - File storage with security rules
✅ **Functions** - Cloud functions for backend logic
✅ **Hosting** - Web app deployment
✅ **Extensions** - Image resizing for photos
