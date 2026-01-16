// DO NOT EXPOSE YOUR API KEY
// For more information on how to use environment variables, see https://nextjs.org/docs/app/building-your-application/configuring/environment-variables
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// When you are ready to deploy your app, you will need to
// popular your environment variables with your project's Firebase credentials.
// For more information on how to get your Firebase credentials, see
// https://firebase.google.com/docs/web/setup#add-sdks-initialize

export { firebaseConfig };
