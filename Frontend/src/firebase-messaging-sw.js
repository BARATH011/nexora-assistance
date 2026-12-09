//try {
// importScripts('https://www.gstatic.com/firebasejs/9.17.1/firebase-app.js');
// importScripts('https://www.gstatic.com/firebasejs/9.17.1/firebase-messaging.js');

// importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app.js');
// importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging.js');



importScripts('https://www.gstatic.com/firebasejs/8.10.0/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/8.10.0/firebase-messaging.js');

console.log('Service Worker Loaded');

console.log('Firebase App Loaded');
const firebaseConfig = {
  apiKey: "AIzaSyBEdkY4LSw6-EVJMt1CRXy6q3aHmCotlTE",
  authDomain: "cprofit-cd366.firebaseapp.com",
  projectId: "cprofit-cd366",
  storageBucket: "cprofit-cd366.appspot.com",
  messagingSenderId: "169618215088",
  appId: "1:169618215088:web:bb705d77481380a02d6b75",
  measurementId: "G-569B56GP0R"
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();



messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);

  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: payload.notification.icon
  };



  self.registration.showNotification(notificationTitle, notificationOptions);
});

// } catch (error) {
//   console.error('Failed to load Firebase script:', error);
// }

